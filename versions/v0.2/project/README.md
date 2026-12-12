# HD-2D 武侠 RPG 制作工作台

本项目现已整合为一个统一入口，包含建模工作台、技术知识库、技术路线地图和版本中心。

## 启动

Windows：
1. 在项目根目录双击 `启动研发工作台.bat`。
2. 浏览器访问 `http://localhost:8000`。

也可手动运行：

```powershell
py -m http.server 8000
```

首次运行需要联网加载 Three.js CDN 与知识库中的外部截图。

## 顶部导航

- **建模工作台**：Three.js 原生程序建模器。当前使用独立 iframe 加载版本快照。
- **技术知识库**：接入 `docs/knowledge.html`，保留原 HTML 的章节、图表、图片和交互。
- **技术路线地图**：R-001 至 R-023 功能编号，明确已实现、部分实现、待开发。
- **版本中心**：运行任一历史模型器快照、下载 ZIP、切回最新稳定版本。

## 重要目录

- `modeler/`：当前开发工作副本。
- `docs/knowledge.html`：此前知识性 HTML。
- `versions/v0.1/project/`：知识库整合前的原始建模器，禁止覆盖。
- `versions/v0.2/project/`：本次整合后的完整快照，禁止覆盖。
- `releases/`：可分发 ZIP 包。
- `version-manifest.json`：版本中心索引。
- `CHANGELOG.md`：版本修改记录。
- `TECHNICAL_ROADMAP.md`：技术路线与功能编号。
- `VERSIONING.md`：版本规范。
- `scripts/publish-version.ps1`：发布新版本、生成快照与 ZIP 的脚本。

## 版本原则

每次迭代都在根目录工作副本开发；旧版本快照永不覆盖。完成验证后，用唯一版本号发布新快照。版本中心的“切换”只加载对应快照，不会改写其他版本。
