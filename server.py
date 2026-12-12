#!/usr/bin/env python3
"""Local workspace server with a small, safe Git remote API.

Binds to loopback only. Git operations are explicit, fast-forward-only by default,
and every operation that replaces workspace files creates a ZIP checkpoint first.
"""
from __future__ import annotations

import argparse
import json
import os
import re
import shutil
import subprocess
import sys
import time
import zipfile
from datetime import datetime
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlparse, unquote

ROOT = Path(os.environ.get("HD2D_WORKSPACE_ROOT", Path(__file__).resolve().parent)).resolve()
CONFIG_DIR = ROOT / ".hd2d"
CONFIG_FILE = CONFIG_DIR / "remote.json"
BACKUP_DIR = ROOT / "backups" / "remote-sync"
REMOTE_NAME = "origin"
MAX_BODY = 32 * 1024


def read_config() -> dict:
    try:
        data = json.loads(CONFIG_FILE.read_text(encoding="utf-8"))
        return {
            "remote_url": str(data.get("remote_url", "")).strip(),
            "branch": str(data.get("branch", "main")).strip() or "main",
            "remote_name": REMOTE_NAME,
        }
    except (OSError, json.JSONDecodeError, AttributeError):
        return {"remote_url": "", "branch": "main", "remote_name": REMOTE_NAME}


def write_config(remote_url: str, branch: str) -> None:
    CONFIG_DIR.mkdir(parents=True, exist_ok=True)
    temp = CONFIG_FILE.with_suffix(".tmp")
    temp.write_text(
        json.dumps({"remote_url": remote_url, "branch": branch, "remote_name": REMOTE_NAME}, ensure_ascii=False, indent=2),
        encoding="utf-8",
    )
    temp.replace(CONFIG_FILE)


def validate_branch(branch: str) -> str:
    branch = branch.strip()
    if not branch or len(branch) > 200 or not re.fullmatch(r"[A-Za-z0-9][A-Za-z0-9._/-]*", branch):
        raise ValueError("分支名称无效。请使用 main、master、develop 或 feature/xxx 这样的名称。")
    if branch.startswith("-") or ".." in branch or "//" in branch or branch.endswith("/") or branch.endswith("."):
        raise ValueError("分支名称不符合 Git ref 规则。")
    return branch


def validate_remote_url(value: str) -> str:
    value = value.strip()
    if not value or len(value) > 2048 or any(ch.isspace() for ch in value):
        raise ValueError("请输入有效的远程仓库地址。")
    # HTTPS / SSH / git protocol / file URL, plus the common scp-style SSH syntax.
    if re.fullmatch(r"[A-Za-z0-9_.-]+@[A-Za-z0-9_.-]+:[A-Za-z0-9_./-]+(?:\.git)?", value):
        return value
    parsed = urlparse(value)
    if parsed.scheme not in {"https", "ssh", "git", "file"}:
        raise ValueError("支持 HTTPS、SSH、git:// 或 file:// 仓库地址。")
    if parsed.scheme != "file" and not parsed.netloc:
        raise ValueError("远程仓库地址缺少主机名。")
    if parsed.password or (parsed.username and parsed.scheme != "ssh"):
        raise ValueError("请勿把访问令牌或密码写进仓库 URL；请使用 Git Credential Manager 或 SSH Key。")
    if parsed.scheme != "file" and not parsed.path:
        raise ValueError("远程仓库地址缺少仓库路径。")
    return value


def git_available() -> bool:
    return shutil.which("git") is not None


def run_git(args: list[str], *, check: bool = True, timeout: int = 300) -> subprocess.CompletedProcess:
    if not git_available():
        raise RuntimeError("未检测到 Git。请先安装 Git for Windows，并重新启动工作台。")
    env = os.environ.copy()
    env["GIT_TERMINAL_PROMPT"] = "0"
    # Git Credential Manager may still open its browser-based sign-in flow; SSH keys/agent remain usable.
    env.setdefault("GIT_SSH_COMMAND", "ssh -o BatchMode=yes")
    proc = subprocess.run(
        ["git", *args], cwd=ROOT, env=env, text=True,
        stdout=subprocess.PIPE, stderr=subprocess.PIPE, timeout=timeout,
        encoding="utf-8", errors="replace",
    )
    if check and proc.returncode != 0:
        message = (proc.stderr or proc.stdout or "Git 命令执行失败。\n").strip()
        raise RuntimeError(message[-5000:])
    return proc


def repo_root() -> Path | None:
    if not git_available():
        return None
    proc = run_git(["rev-parse", "--show-toplevel"], check=False, timeout=15)
    if proc.returncode != 0:
        return None
    try:
        return Path(proc.stdout.strip()).resolve()
    except OSError:
        return None


def ensure_local_excludes() -> None:
    """Keep app-local config and backups out of Git even if the remote lacks .gitignore."""
    info_path = run_git(["rev-parse", "--git-path", "info/exclude"], timeout=15).stdout.strip()
    exclude_file = (ROOT / info_path).resolve()
    exclude_file.parent.mkdir(parents=True, exist_ok=True)
    existing = exclude_file.read_text(encoding="utf-8", errors="replace") if exclude_file.exists() else ""
    required = [".hd2d/", "backups/", "history/", "__pycache__/", "*.pyc", "server.py", "启动研发工作台.bat", ".gitignore"]
    missing = [item for item in required if item not in existing.splitlines()]
    if missing:
        with exclude_file.open("a", encoding="utf-8") as stream:
            if existing and not existing.endswith("\n"):
                stream.write("\n")
            stream.write("\n# HD-2D local-only workspace files\n" + "\n".join(missing) + "\n")


def require_repo() -> None:
    top = repo_root()
    if top is None:
        raise RuntimeError("当前工程还没有初始化 Git 仓库。请先点击「初始化本地仓库」。")
    if top != ROOT:
        raise RuntimeError(f"检测到工程位于上级 Git 仓库 {top} 内。为避免误操作，不会修改上级仓库。")
    ensure_local_excludes()


def head_exists() -> bool:
    return run_git(["rev-parse", "--verify", "HEAD"], check=False, timeout=15).returncode == 0


def current_branch() -> str:
    proc = run_git(["branch", "--show-current"], check=False, timeout=15)
    return proc.stdout.strip() if proc.returncode == 0 else ""


def ensure_remote(config: dict) -> None:
    remote_url = config.get("remote_url", "")
    if not remote_url:
        raise RuntimeError("尚未设置远程仓库地址。请先填写 URL 并保存。")
    existing = run_git(["remote", "get-url", REMOTE_NAME], check=False, timeout=15)
    if existing.returncode == 0:
        if existing.stdout.strip() != remote_url:
            run_git(["remote", "set-url", REMOTE_NAME, remote_url])
    else:
        run_git(["remote", "add", REMOTE_NAME, remote_url])


def remote_ref(branch: str) -> str:
    return f"refs/remotes/{REMOTE_NAME}/{branch}"


def branch_exists_remote(branch: str) -> bool:
    return run_git(["show-ref", "--verify", "--quiet", remote_ref(branch)], check=False, timeout=15).returncode == 0


def working_changes() -> list[str]:
    proc = run_git(["status", "--porcelain=v1", "--untracked-files=all"], check=False, timeout=30)
    if proc.returncode != 0:
        return []
    return [line[3:] if len(line) > 3 else line for line in proc.stdout.splitlines() if line.strip()]


def compare_remote(branch: str) -> tuple[int | None, int | None]:
    if not head_exists() or not branch_exists_remote(branch):
        return None, None
    proc = run_git(["rev-list", "--left-right", "--count", f"HEAD...{REMOTE_NAME}/{branch}"], check=False, timeout=30)
    if proc.returncode != 0:
        return None, None
    try:
        left, right = proc.stdout.strip().split()
        return int(left), int(right)
    except (ValueError, TypeError):
        return None, None


def remote_commits(branch: str, limit: int = 8) -> list[dict]:
    if not branch_exists_remote(branch):
        return []
    revision = f"HEAD..{REMOTE_NAME}/{branch}" if head_exists() else f"{REMOTE_NAME}/{branch}"
    proc = run_git(["log", f"--format=%h%x1f%s%x1f%cs", f"-n{limit}", revision], check=False, timeout=30)
    if proc.returncode != 0:
        return []
    items = []
    for line in proc.stdout.splitlines():
        parts = line.split("\x1f", 2)
        if len(parts) == 3:
            items.append({"hash": parts[0], "subject": parts[1], "date": parts[2]})
    return items


def make_backup(label: str = "pre-pull") -> Path:
    BACKUP_DIR.mkdir(parents=True, exist_ok=True)
    stamp = datetime.now().strftime("%Y%m%d-%H%M%S")
    target = BACKUP_DIR / f"{label}-{stamp}.zip"
    excluded_dirs = {".git", ".hd2d", "node_modules", "__pycache__", ".pytest_cache", ".venv", "venv", "backups"}
    with zipfile.ZipFile(target, "w", zipfile.ZIP_DEFLATED) as archive:
        for path in ROOT.rglob("*"):
            if not path.is_file():
                continue
            rel = path.relative_to(ROOT)
            if any(part in excluded_dirs for part in rel.parts) or path.suffix == ".pyc":
                continue
            archive.write(path, rel.as_posix())
    return target


def restore_backup(backup: Path) -> None:
    excluded = {".git", ".hd2d", "backups"}
    for path in list(ROOT.iterdir()):
        if path.name in excluded:
            continue
        if path.is_dir():
            shutil.rmtree(path, ignore_errors=True)
        else:
            try:
                path.unlink()
            except OSError:
                pass
    with zipfile.ZipFile(backup, "r") as archive:
        archive.extractall(ROOT)


def git_status_payload() -> dict:
    config = read_config()
    available = git_available()
    top = repo_root() if available else None
    is_repo = top == ROOT
    nested_repo = top is not None and top != ROOT
    if is_repo:
        ensure_local_excludes()
    branch = current_branch() if is_repo else ""
    changes = working_changes() if is_repo else []
    actual_remote = ""
    if is_repo:
        remote = run_git(["remote", "get-url", REMOTE_NAME], check=False, timeout=15)
        if remote.returncode == 0:
            actual_remote = remote.stdout.strip()
    target = config["branch"]
    exists = is_repo and branch_exists_remote(target)
    ahead, behind = compare_remote(target) if exists else (None, None)
    remote_branches = []
    if is_repo:
        branch_proc = run_git(["branch", "-r", "--format=%(refname:short)"], check=False, timeout=15)
        if branch_proc.returncode == 0:
            remote_branches = sorted({line.strip()[len(REMOTE_NAME)+1:] for line in branch_proc.stdout.splitlines() if line.strip().startswith(REMOTE_NAME + "/") and not line.strip().startswith(REMOTE_NAME + "/HEAD ->")})
    return {
        "git_available": available,
        "is_repo": is_repo,
        "nested_repo": nested_repo,
        "remote_name": REMOTE_NAME,
        "remote_url": actual_remote or config["remote_url"],
        "branch": branch,
        "target_branch": target,
        "has_commit": head_exists() if is_repo else False,
        "dirty": bool(changes),
        "dirty_files": changes[:30],
        "remote_branch_exists": exists,
        "remote_branches": remote_branches,
        "local_ahead": ahead,
        "remote_ahead": behind,
        "can_pull": bool(is_repo and head_exists() and not changes and exists and branch == target and behind and behind > 0 and (ahead == 0)),
        "commits": remote_commits(target) if exists else [],
    }


class WorkspaceHandler(SimpleHTTPRequestHandler):
    server_version = "HD2DWorkspace/0.4"

    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(ROOT), **kwargs)

    def log_message(self, fmt, *args):
        sys.stdout.write("[workspace] " + (fmt % args) + "\n")

    def send_json(self, payload: dict, status: int = 200):
        raw = json.dumps(payload, ensure_ascii=False).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(raw)))
        self.send_header("Cache-Control", "no-store")
        self.send_header("X-Content-Type-Options", "nosniff")
        self.end_headers()
        self.wfile.write(raw)

    def read_json(self) -> dict:
        length = int(self.headers.get("Content-Length", "0"))
        if length < 0 or length > MAX_BODY:
            raise ValueError("请求数据过大。")
        raw = self.rfile.read(length) if length else b"{}"
        data = json.loads(raw.decode("utf-8"))
        if not isinstance(data, dict):
            raise ValueError("请求格式无效。")
        return data

    def check_origin(self) -> None:
        origin = self.headers.get("Origin")
        if not origin:
            return
        expected = f"http://{self.headers.get('Host', '')}"
        if origin.rstrip("/") != expected.rstrip("/"):
            raise PermissionError("拒绝来自其他网站的本地 Git 操作请求。")

    def do_GET(self):
        path = unquote(urlparse(self.path).path)
        private_parts = {".git", ".hd2d", "backups"}
        if any(part in private_parts for part in Path(path).parts):
            self.send_error(404, "Not found")
            return
        if path == "/api/git/status":
            try:
                self.send_json({"ok": True, **git_status_payload()})
            except Exception as exc:
                self.send_json({"ok": False, "error": str(exc)}, 500)
            return
        super().do_GET()

    def do_POST(self):
        path = urlparse(self.path).path
        if not path.startswith("/api/git/"):
            self.send_json({"ok": False, "error": "Unknown API endpoint."}, 404)
            return
        try:
            self.check_origin()
            data = self.read_json()
            if path == "/api/git/config":
                remote_url = validate_remote_url(str(data.get("remote_url", "")))
                branch = validate_branch(str(data.get("branch", "main")))
                write_config(remote_url, branch)
                if repo_root() == ROOT:
                    ensure_remote(read_config())
                self.send_json({"ok": True, "message": "远程仓库地址已保存。", **git_status_payload()})
                return

            if path == "/api/git/init":
                config = read_config()
                branch = validate_branch(str(data.get("branch") or config["branch"]))
                if repo_root() is not None:
                    if repo_root() != ROOT:
                        raise RuntimeError("当前目录属于上级 Git 仓库，已停止初始化。")
                    raise RuntimeError("本地 Git 仓库已经初始化，无需重复操作。")
                try:
                    run_git(["init", "--initial-branch", branch], timeout=30)
                except RuntimeError:
                    run_git(["init"], timeout=30)
                    run_git(["checkout", "-b", branch], timeout=30)
                ensure_local_excludes()
                write_config(config["remote_url"], branch)
                if config["remote_url"]:
                    ensure_remote(read_config())
                self.send_json({"ok": True, "message": f"本地 Git 仓库已初始化，默认分支为 {branch}。", **git_status_payload()})
                return

            if path in {"/api/git/fetch", "/api/git/pull", "/api/git/bootstrap", "/api/git/switch"}:
                require_repo()
                config = read_config()
                branch = validate_branch(str(data.get("branch") or config["branch"]))
                ensure_remote(config)
                if path == "/api/git/fetch":
                    run_git(["fetch", "--prune", REMOTE_NAME, branch], timeout=600)
                    if not branch_exists_remote(branch):
                        raise RuntimeError(f"远程仓库中不存在分支 {branch}。请检查分支名称。")
                    ahead, behind = compare_remote(branch)
                    self.send_json({"ok": True, "message": "远程更新检查完成。", "local_ahead": ahead, "remote_ahead": behind, "commits": remote_commits(branch), **git_status_payload()})
                    return

                if path == "/api/git/switch":
                    changes = working_changes()
                    if changes:
                        raise RuntimeError("工作区存在未提交修改或未跟踪文件。请先提交或备份处理，再切换分支。")
                    run_git(["fetch", "--prune", REMOTE_NAME, branch], timeout=600)
                    if not branch_exists_remote(branch):
                        raise RuntimeError(f"远程分支 {branch} 不存在。")
                    local_branch_exists = run_git(["show-ref", "--verify", "--quiet", f"refs/heads/{branch}"], check=False).returncode == 0
                    if local_branch_exists:
                        run_git(["switch", branch])
                    else:
                        run_git(["switch", "--track", "-c", branch, f"{REMOTE_NAME}/{branch}"])
                    run_git(["branch", "--set-upstream-to", f"{REMOTE_NAME}/{branch}", branch], check=False)
                    write_config(config["remote_url"], branch)
                    self.send_json({"ok": True, "message": f"已切换并跟踪远程分支 {branch}。", **git_status_payload()})
                    return

                if path == "/api/git/bootstrap":
                    if head_exists():
                        raise RuntimeError("本地已有提交。为避免覆盖历史，首次覆盖式同步仅适用于尚无本地提交的仓库。")
                    run_git(["fetch", "--prune", REMOTE_NAME, branch], timeout=600)
                    if not branch_exists_remote(branch):
                        raise RuntimeError(f"远程仓库中不存在分支 {branch}。")
                    backup = make_backup("before-first-remote-sync")
                    try:
                        run_git(["clean", "-fd", "-e", ".hd2d/", "-e", "backups/", "-e", "server.py", "-e", "启动研发工作台.bat", "-e", ".gitignore"], timeout=120)
                        run_git(["checkout", "-B", branch, "--track", f"{REMOTE_NAME}/{branch}"], timeout=120)
                    except Exception:
                        restore_backup(backup)
                        raise
                    write_config(config["remote_url"], branch)
                    self.send_json({"ok": True, "message": f"首次同步完成。已先备份本地工程：{backup.relative_to(ROOT)}", "backup": str(backup.relative_to(ROOT)), **git_status_payload()})
                    return

                # Fast-forward-only pull: no automatic merge or rebase.
                if not head_exists():
                    raise RuntimeError("本地仓库尚无提交。请先 Fetch，再使用「首次同步（备份后以远程为准）」接入远程分支。")
                if current_branch() != branch:
                    raise RuntimeError(f"当前本地分支是 {current_branch() or '(detached)'}，目标远程分支是 {branch}。请先点击「切换/跟踪目标分支」。")
                changes = working_changes()
                if changes:
                    preview = "、".join(changes[:6])
                    raise RuntimeError(f"工作区有 {len(changes)} 项未提交修改，已阻止拉取以免覆盖。请先提交或暂存。示例：{preview}")
                run_git(["fetch", REMOTE_NAME, branch], timeout=600)
                if not branch_exists_remote(branch):
                    raise RuntimeError(f"远程分支 {branch} 不存在。")
                ahead, behind = compare_remote(branch)
                if behind == 0:
                    self.send_json({"ok": True, "message": "已经是最新版本，无需拉取。", **git_status_payload()})
                    return
                if ahead and ahead > 0:
                    raise RuntimeError(f"本地领先 {ahead} 个提交，远程领先 {behind} 个提交，分支已经分叉。为避免自动合并，已停止拉取。")
                backup = make_backup("pre-pull")
                run_git(["merge", "--ff-only", f"{REMOTE_NAME}/{branch}"], timeout=600)
                self.send_json({"ok": True, "message": f"远程代码已快进拉取。拉取前备份：{backup.relative_to(ROOT)}", "backup": str(backup.relative_to(ROOT)), **git_status_payload()})
                return

            self.send_json({"ok": False, "error": "Unknown API endpoint."}, 404)
        except PermissionError as exc:
            self.send_json({"ok": False, "error": str(exc)}, 403)
        except (ValueError, json.JSONDecodeError) as exc:
            self.send_json({"ok": False, "error": str(exc)}, 400)
        except subprocess.TimeoutExpired:
            self.send_json({"ok": False, "error": "Git 操作超时。请检查网络、仓库体积或认证状态。"}, 504)
        except Exception as exc:
            self.send_json({"ok": False, "error": str(exc)}, 500)


def main():
    parser = argparse.ArgumentParser(description="HD-2D RPG workspace local server")
    parser.add_argument("--host", default="127.0.0.1")
    parser.add_argument("--port", type=int, default=8000)
    args = parser.parse_args()
    if args.host not in {"127.0.0.1", "localhost"}:
        parser.error("For safety, the workspace server may only bind to localhost.")
    httpd = ThreadingHTTPServer((args.host, args.port), WorkspaceHandler)
    print("=" * 64)
    print("HD-2D 武侠 RPG · 本地研发工作台")
    print(f"工程目录：{ROOT}")
    print(f"访问地址：http://localhost:{args.port}")
    print("Git 远程同步 API：已启用（仅监听本机）")
    print("按 Ctrl+C 停止服务。")
    print("=" * 64)
    try:
        httpd.serve_forever()
    except KeyboardInterrupt:
        print("\n工作台服务已停止。")
    finally:
        httpd.server_close()


if __name__ == "__main__":
    main()
