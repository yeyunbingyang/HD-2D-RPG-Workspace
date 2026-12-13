# HD-2D 武侠 RPG 制作工作台

本项目现已整合为一个统一入口，包含建模工作台、技术知识库、技术路线地图和版本中心。

## 启动

Windows：
1. 在项目根目录双击 `启动研发工作台.bat`。
2. 浏览器访问 `http://localhost:8000`。

启动脚本会运行 `server.py`，除静态页面外，还提供仅监听本机的 Git 远程同步 API。请勿改回普通 `py -m http.server`，否则版本中心的远程 Git 功能不可用。

也可手动运行：

```powershell
py server.py --host 127.0.0.1 --port 8000
```

远程同步要求本机安装 Git for Windows。

建模工作台首次运行需要联网加载 Three.js。知识库截图保存在 `docs/assets/knowledge/`，可离线查看。

## 风栖渡 · HD-2D 场景模板

启动工作台后，在「建模工作台」右上角点击「风栖渡场景模板」，或直接访问 [本地场景](http://localhost:8000/templates/windward/)。按空格播放导览，点击锁形图标后可在同一机位对比六种渲染阶段。

[模板源码与改造指南](templates/windward/) · [下载独立离线版和源码](templates/windward/windward.zip?raw=true)

模板可整目录复制，使用本地 Three.js 和 WebGL 2，独立于建模器的场景 JSON 与历史快照运行。

## v0.3 新增：参数化中式民居

选择场景中的“中式民居”，右侧检查器会出现参数化建筑编辑器：
- 建筑主体：宽度、进深、墙体高度、台基高度。
- 屋顶与飞檐：屋脊起拱、左右出檐、前后出檐、屋面厚度、屋顶/前廊开关。
- 门窗：门洞宽高、窗户数量、门窗显示开关。
- 材质：墙体、屋面、木构件、台基独立配色。
- 参数会随场景 JSON 保存；复制建筑会保留参数。

## 顶部导航

- **建模工作台**：Three.js 原生程序建模器。当前使用独立 iframe 加载版本快照。
- **技术知识库**：接入 `docs/knowledge.html`，保留原 HTML 的章节、图表、图片和交互。
- **技术路线地图**：R-001 至 R-024 功能编号，明确已实现、部分实现、待开发。
- **版本中心**：运行任一历史模型器快照、下载 ZIP、切回最新稳定版本；新增远程 Git 仓库地址、分支、Fetch、Pull 和备份管理。

## 重要目录

- `modeler/`：当前开发工作副本。
- `server.py`：本地静态资源服务和 Git 同步 API。
- `.gitignore`：忽略本地配置、备份和构建缓存。
- `docs/knowledge.html`：此前知识性 HTML。
- `versions/v0.1/project/`：知识库整合前的原始建模器，禁止覆盖。
- `versions/v0.2/project/`：知识库整合后的完整快照，禁止覆盖。
- `versions/v0.3/project/`：参数化建筑编辑器快照，禁止覆盖。
- `versions/v0.4/project/`：远程仓库管理版快照，禁止覆盖。
- `releases/`：可分发 ZIP 包。
- `version-manifest.json`：版本中心索引。
- `CHANGELOG.md`：版本修改记录。
- `TECHNICAL_ROADMAP.md`：技术路线与功能编号。
- `VERSIONING.md`：版本规范。
- `scripts/publish-version.ps1`：发布新版本、生成快照与 ZIP 的脚本。

## 版本原则

每次迭代都在根目录工作副本开发；旧版本快照永不覆盖。完成验证后，用唯一版本号发布新快照。版本中心的“切换”只加载对应快照，不会改写其他版本。

## v0.4 新增：远程 Git 仓库管理

1. 安装 Git for Windows，并通过 `启动研发工作台.bat` 启动本地服务。
2. 打开「版本中心 → 远程仓库管理」，填写仓库 HTTPS / SSH 地址和目标分支（默认 `main`）。
3. 点击「保存仓库地址」，再点击「初始化本地 Git」。
4. 点击「检查远程更新」查看远程提交。
5. 首次同步且本地尚无 Git 提交时，使用「首次同步（备份后以远程为准）」；它会先备份当前工作区，再将目标远程分支检出到工作区。
6. 已有关联提交后，使用「拉取远程代码」。拉取要求工作区干净、当前分支与目标分支一致，且提交历史可快进；不会自动合并分叉历史。

私有仓库认证请使用 Git Credential Manager 或 SSH Key。首次访问 HTTPS 私有仓库时，Git Credential Manager 可触发浏览器登录；SSH 用户请先在终端确认 SSH Key 和主机指纹可用。不要把 Token / 密码直接写入远程 URL。
