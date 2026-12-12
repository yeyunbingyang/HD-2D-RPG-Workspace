# 版本与回退规范

## 目录约定

```text
hd2d-threejs-modeler/
├── index.html                 # 研发工作台入口
├── portal.css / portal.js     # 顶部导航、路线图、版本中心
├── server.py                  # 本地 HTTP 服务与 Git 远程同步 API
├── .gitignore                 # 本地配置与备份排除规则
├── .hd2d/                     # 本机远程仓库设置（不提交）
├── backups/                   # 拉取前工作区备份（不提交）
├── modeler/                   # 当前开发工作副本（只在这里修改建模器）
├── docs/knowledge.html         # 技术知识库原文
├── versions/
│   ├── v0.1/project/          # 原始建模器基线，不可修改
│   ├── v0.2/project/          # 整合管理版快照，不可修改
│   ├── v0.3/project/          # 参数化建筑版快照，不可修改
│   └── v0.4/project/          # 远程仓库管理版快照，不可修改
├── releases/                  # 可下载 ZIP 版本包
├── version-manifest.json      # 版本中心读取的索引
├── CHANGELOG.md               # 每版变更记录
└── TECHNICAL_ROADMAP.md       # 功能编号和实现状态
```

## 当前版本

- v0.1：修改前基线，原始独立 Three.js 建模器。
- v0.2：知识库、技术路线地图、版本中心整合版。
- v0.3：参数化中式民居编辑器。
- v0.4：远程仓库管理版；本次迭代的当前版本。

## 后续迭代流程

1. 确认当前稳定快照存在于 `versions/`，不要直接编辑历史快照。
2. 只在根目录工作副本上开发；建模功能修改 `modeler/`，工作台功能修改 `index.html`、`portal.css`、`portal.js`、`server.py` 等根目录文件。
3. 功能通过验证后执行 `scripts/publish-version.ps1`。
4. 脚本会把当前工作树复制到新的 `versions/vX.Y/project/`，并生成 ZIP、更新 `version-manifest.json` 与 `CHANGELOG.md`。
5. 版本中心可将工作台 iframe 切换到任一快照；切换不覆盖工作文件。
6. 若要把历史版本恢复为新的开发基线，运行安全恢复脚本；脚本会先自动备份当前工作副本，再恢复目标快照。不要删除旧版本。

## 恢复源码命令

```powershell
powershell -ExecutionPolicy Bypass -File .\\scripts\\restore-version.ps1 -Version "0.1"
```

恢复脚本会把当前 `modeler/` 先备份到 `history/checkpoints/`，再恢复目标快照；不会修改历史快照本身。

## 发布命令

```powershell
powershell -ExecutionPolicy Bypass -File .\\scripts\\publish-version.ps1 `
  -Version "0.5" `
  -Title "地形笔刷原型" `
  -Summary "新增 Tilemap 地形绘制和自动拼接基础" `
  -Changes "R-016 地形绘制" "R-017 Autotile 基础规则"
```

版本号必须唯一。脚本遇到已存在的版本目录会停止，不会覆盖。
