# HD-2D Three.js 原生场景建模器 · Prototype 0.1

这是一个不依赖 Blender、不依赖预制 GLB 的 Three.js 原生程序建模原型。
场景中的建筑、树木、围墙、石井、灯笼和道路都由 `Geometry + Mesh + Material` 实时生成。

## 运行方式

本项目使用浏览器 ES Modules 和 Three.js CDN，不需要 npm，也不需要安装 Blender。

### Windows

1. 解压项目。
2. 在项目根目录打开 PowerShell。
3. 执行：

```powershell
py -m http.server 8000
```

4. 浏览器打开：

```text
http://localhost:8000
```

如果电脑没有 `py` 命令，也可以尝试：

```powershell
python -m http.server 8000
```

> 必须通过本地 HTTP 服务打开，不要直接双击 `index.html`。Three.js 模块通过 CDN 加载，因此首次运行需要网络。

## 当前功能

- 等距正交摄像机，支持旋转、缩放、平移观察。
- 原生程序生成：中式民居、四角亭、围墙、牌楼门、树木、松树、岩石、灌木、水井、灯笼柱、石板路、石堆。
- 点击选中场景对象。
- TransformControls：移动、旋转、缩放。
- 右侧属性面板：名称、位置、旋转、缩放；民居支持墙体和屋顶颜色调整。
- 场景层级树。
- 删除、复制对象。
- 保存/载入 JSON 场景。
- 导出当前程序模型为 GLB。
- 实时方向光阴影和网格显示切换。

## 快捷键

- `Q` 选择
- `W` 移动
- `E` 旋转
- `R` 缩放
- `Delete` 删除
- `Ctrl + D` 复制

## 技术结构

```text
hd2d-threejs-modeler/
├── index.html
├── README.md
└── src/
    ├── main.js       # Three.js 场景、原生几何建模、交互与导出
    └── style.css     # 工作台 UI
```

## 当前限制 / 下一轮计划

当前属于第一轮验证原型，重点证明“无需 Blender/GLB，也能在 Three.js 中直接生成可编辑场景资产”。

暂未实现：
- 网格吸附与精确尺寸输入。
- 墙体、屋顶、门窗的参数化建筑编辑。
- Tilemap 地形笔刷与自动拼接。
- 资源预览、撤销/重做。
- 多对象框选、复制阵列。
- 完整像素材质与统一像素密度。
- 更复杂的中式斗拱、飞檐和屋脊结构。

下一阶段建议先增强建筑参数化编辑和地形笔刷，而不是过早引入外部模型。
