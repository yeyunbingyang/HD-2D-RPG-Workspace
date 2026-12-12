# GitHub 首次上传说明

目标仓库：<https://github.com/yeyunbingyang/HD-2D-RPG-Workspace>
目标分支：`main`

## 一键上传（Windows）

1. 解压整个 `HD-2D-RPG-Workspace-v0.4-source.zip`。
2. 确认 `PUSH_TO_GITHUB.bat` 与 `README.md` 位于解压目录根目录。
3. 双击运行 `PUSH_TO_GITHUB.bat`。
4. 首次使用时按提示填写 Git commit 作者名称和邮箱。
5. 如果 Git Credential Manager 弹出 GitHub 登录/授权窗口，完成授权。
6. 脚本会初始化 Git、设置 `origin`、提交文件并推送 `main` 分支。

## 安全说明

- 脚本不会使用 `--force`，不会强制覆盖远端分支。
- 目标仓库在准备时为空；如果运行前远端已出现新提交，Git 会拒绝非快进推送，届时应先检查并合并远端内容。
- Git 作者名称和邮箱仅写入这个项目的本地 `.git/config`。
- 请勿将 GitHub Personal Access Token 写入脚本或提交到仓库。

## 命令行等效操作

```powershell
git init
git branch -M main
git remote add origin https://github.com/yeyunbingyang/HD-2D-RPG-Workspace.git
git add -A
git commit -m "Initial import: HD-2D RPG Workspace v0.4"
git push -u origin main
```
