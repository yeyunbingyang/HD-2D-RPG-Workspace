# 风栖渡 · 山河绘卷

一套可以独立运行、复制和改造的 HD-2D 山水场景。像素树冠和三维木桥同处一片河谷，倒影由镜像相机实时生成。离开渡口后，程序按世界坐标生成和回收地形区块。

![枫林秋渡的 HD-2D 实时渲染，木桥通向临河客栈，左岸停着一艘乌篷船](./preview.png)

## 运行

- 在仓库根目录启动 `python server.py --host 127.0.0.1 --port 8000`，或在 Windows 双击 `启动研发工作台.bat`。点击建模工作台右上角的「风栖渡场景模板」。
- 单独使用时，将整个目录复制到新项目，在复制后的目录运行 `python -m http.server 8000 --bind 127.0.0.1`，打开 [本地首页](http://127.0.0.1:8000/)。
- 只想离线体验时，可[下载离线包](./windward.zip?raw=true)，解压后直接打开 `Windward.html`。其中的 `source/` 存放模块化源码。离线包是本次交付的快照，修改目录内代码后请通过本地服务查看改动。

使用桌面浏览器并开启硬件加速，需要 WebGL 2。依赖和字体随模板提供，无需安装 npm 包或连接 CDN。

## 试三个机位

以下链接使用工作台默认端口。点右侧五幅小景切换意境，拖动底部时间轴切换渲染阶段。切换场景前后可以保留相同的观景位置。

| 入口 | 适合观察 |
| --- | --- |
| [桥头 · 秋渡](http://127.0.0.1:8000/templates/windward/?view=bridge&look=autumn&stage=1) | 锁定视角，切换像素、体素、低多边形、青绿绘景、光影和电影质感 |
| [乌篷 · 江南](http://127.0.0.1:8000/templates/windward/?view=boat&look=rain&stage=5) | 船体起伏、雨丝和水面反射 |
| [云端 · 盛唐](http://127.0.0.1:8000/templates/windward/?view=peak&look=tang&stage=6) | 宫阙、天灯和焰火 |

空格播放或暂停，鼠标拖动环视，滚轮变焦。按 1 到 6 直接换幕。自由探索时用 WASD 飞行，Q 和 E 升降，按住 Shift 加速。按 C 切换定点观景，P 保存纯风景 PNG，H 隐藏界面，R 复位。

## 做成自己的场景

1. 复制 `templates/windward/` 为 `templates/my-valley/`，在复制后的目录修改。用 `/templates/my-valley/` 访问副本。两套场景可以共用工作台的本地服务。
2. 在 `index.html` 修改标题和标志，在 `chapters.js` 修改六幕标题与制作手记。字体是中文子集，新增文字缺字时会使用系统字体。
3. 在 `world.js` 的 `elevation(x, z)` 调整河道和台地。在 `scatterTile` 中修改客栈等建筑的位置时，一起调整对应的 `plateau`，避免地基悬空。
4. 在 `journey.js` 调整 `route` 和 `vistas`。每个导览关键帧由相机坐标和注视点坐标组成，均按 X、Y、Z 排列，Y 轴向上。
5. 打开[制作手记](http://127.0.0.1:8000/templates/windward/#making)，逐层核对网格、水土、草木、建筑、舟荷与光雾。查看副本时将路径换成副本目录。

| URL 参数 | 可选值 |
| --- | --- |
| `stage` | `1` 至 `6`，默认为 HD-2D |
| `look` | `autumn` 枫林秋渡、`rain` 江南烟雨、`immortal` 青绿仙山、`tang` 盛唐灯夜、`ink` 水墨江山 |
| `view` | `bridge` 桥头、`lotus` 荷塘、`boat` 乌篷、`inn` 客栈、`peak` 云端。省略时进入电影导览 |

### 文件索引

| 文件 | 用途 |
| --- | --- |
| `index.html`、`style.css`、`app.js` | 场景入口、界面与输入控制 |
| `world.js`、`trees.js`、`garden.js` | 地形区块、树木、竹林和荷塘 |
| `architecture.js`、`district.js`、`riverlife.js` | 桥梁、塔楼、各地建筑、乌篷船与牌坊 |
| `sky.js`、`poetry.js`、`water.js`、`finish.js` | 天空、天气、倒影和画面合成 |
| `journey.js`、`chapters.js`、`stamps.js`、`sound.js` | 镜头与氛围、手记、选景图标和声音 |

模板是独立的 Three.js 场景，不能直接作为场景 JSON 导入建模器。将目录部署到静态服务器时，请保留相对路径与第三方许可文件。

[Three.js r170](./THREE-LICENSE.txt) · [马善政毛笔字体](./font-license.txt) · [思源宋体系列 Noto Serif SC](./song-license.txt) · [Lucide 图标](./icons-license.txt)
