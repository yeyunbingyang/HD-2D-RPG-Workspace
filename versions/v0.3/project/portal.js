const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => [...document.querySelectorAll(selector)];

const ROADMAP = [
  {id:'R-001',name:'Three.js 原生几何建模',status:'done',desc:'用 BoxGeometry、ConeGeometry、CylinderGeometry、ShapeGeometry、DodecahedronGeometry 和 Mesh 直接生成资产，不依赖预制 GLB。'},
  {id:'R-002',name:'12 类程序化场景资产',status:'done',desc:'中式民居、亭子、围墙、牌楼门、树木、松树、岩石、灌木、水井、灯笼柱、石板路、石堆。'},
  {id:'R-003',name:'等距视角与场景观察',status:'done',desc:'正交摄像机、OrbitControls、旋转观察、缩放和场景聚焦。'},
  {id:'R-004',name:'对象选择与变换工具',status:'done',desc:'Raycaster 选取对象；TransformControls 支持移动、旋转和缩放。'},
  {id:'R-005',name:'场景层级与属性检查器',status:'done',desc:'层级树、对象命名、位置/旋转/缩放数值编辑；民居墙体和屋顶颜色可调。'},
  {id:'R-006',name:'对象复制与删除',status:'done',desc:'支持复制当前对象并保留变换、删除对象。'},
  {id:'R-007',name:'场景 JSON 保存与载入',status:'done',desc:'保存对象类型、名称、变换和民居颜色参数，并可重新载入。'},
  {id:'R-008',name:'GLB 资产导出',status:'done',desc:'通过 Three.js GLTFExporter 导出当前程序化 Mesh 资产；GLB 是导出格式，不是建模前置。'},
  {id:'R-009',name:'实时基础光照与阴影',status:'done',desc:'HemisphereLight、DirectionalLight、阴影贴图、地面接收阴影和雾效。'},
  {id:'R-010',name:'统一顶部导航与知识库接入',status:'done',desc:'知识性 HTML 作为顶部一级导航嵌入，保留独立 HTML 可单独打开。'},
  {id:'R-011',name:'技术路线地图与编号追踪',status:'done',desc:'记录实现、部分实现、待开发状态，含依赖路线和版本变更前后对照。'},
  {id:'R-012',name:'版本快照与运行版本切换',status:'done',desc:'保留 v0.1 原始项目快照；v0.2 整合版独立归档；版本中心可切换历史模型器并下载版本包。'},
  {id:'R-013',name:'参数化中式民居编辑器',status:'done',desc:'Three.js 原生重建墙体、台基、山墙、双坡屋顶、前后/左右出檐、门框、窗格和前廊；尺寸、开关与材质颜色独立调节，参数随场景 JSON 保存。'},
  {id:'R-014',name:'程序化资产随机变体',status:'partial',desc:'部分道具和石板路使用随机参数；尚未提供统一随机种子、变体预览和参数面板。'},
  {id:'R-015',name:'像素风材质与贴图密度',status:'todo',desc:'待实现低分辨率贴图、NearestFilter、像素密度规范、调色板与材质实例管理。'},
  {id:'R-016',name:'Tilemap 地形绘制',status:'todo',desc:'待实现网格笔刷、草地/泥地/石路/水面图层、地形数据保存。'},
  {id:'R-017',name:'Autotile 自动边缘拼接',status:'todo',desc:'待实现邻域规则、边缘/角块、坡面、悬崖侧壁和河岸过渡。'},
  {id:'R-018',name:'人物 Sprite Sheet 动画',status:'todo',desc:'待实现 4/8 方向图集、帧动画、角色朝向、脚底锚点和排序遮挡。'},
  {id:'R-019',name:'昼夜与局部动态光源',status:'todo',desc:'待实现时间轴、太阳角度、环境色变化、灯笼点光源和夜间氛围。'},
  {id:'R-020',name:'撤销/重做与网格吸附',status:'todo',desc:'待实现命令栈、Ctrl+Z/Ctrl+Y、位置/旋转/缩放吸附和多对象操作。'},
  {id:'R-021',name:'场景分块与性能管理',status:'todo',desc:'待实现 InstancedMesh、Chunk、LOD、资源释放和大地图性能测试。'},
  {id:'R-022',name:'RPG 移动/碰撞/寻路',status:'todo',desc:'待实现角色控制器、碰撞体、导航网格或网格寻路、交互范围。'},
  {id:'R-023',name:'战斗、剧情与存档系统',status:'todo',desc:'待实现回合制战斗、技能、角色状态、对话事件、任务和持久化存档。'}
];

let manifest = null;
let activeVersionId = localStorage.getItem('hd2d-active-version') || '0.2';
let activeVersion = null;

function setPage(page) {
  $$('.page').forEach(el => el.classList.toggle('active', el.id === `page-${page}`));
  $$('.nav-item').forEach(el => el.classList.toggle('active', el.dataset.page === page));
  if (page === 'knowledge') {
    const frame = $('#knowledge-frame');
    if (!frame.dataset.loaded) frame.dataset.loaded = '1';
  }
}
$$('[data-page]').forEach(el => el.addEventListener('click', () => setPage(el.dataset.page)));
$('#header-version-link').addEventListener('click', () => setPage('versions'));

function renderRoadmap() {
  const groups = {
    done: ROADMAP.filter(x => x.status === 'done'),
    partial: ROADMAP.filter(x => x.status === 'partial'),
    todo: ROADMAP.filter(x => x.status === 'todo')
  };
  $('#metric-done').textContent = groups.done.length;
  $('#metric-partial').textContent = groups.partial.length;
  $('#metric-todo').textContent = groups.todo.length;
  $('#done-count').textContent = groups.done.length;
  $('#partial-count').textContent = groups.partial.length;
  $('#todo-count').textContent = groups.todo.length;
  const labels = {done:'已实现',partial:'部分实现',todo:'待开发'};
  const makeItem = item => `<div class="task-item ${item.status}">
    <div class="task-top"><span class="task-id">${item.id}</span><span class="task-name">${item.name}</span><span class="task-status">${labels[item.status]}</span></div>
    <p class="task-desc">${item.desc}</p></div>`;
  $('#done-list').innerHTML = groups.done.map(makeItem).join('');
  $('#partial-list').innerHTML = groups.partial.map(makeItem).join('');
  $('#todo-list').innerHTML = groups.todo.map(makeItem).join('');
}

async function loadManifest() {
  try {
    const response = await fetch('./version-manifest.json', {cache:'no-store'});
    if (!response.ok) throw new Error('manifest unavailable');
    manifest = await response.json();
  } catch (error) {
    console.warn(error);
    manifest = {
      currentVersion:'0.2',
      versions:[
        {id:'0.1',title:'Three.js 原生建模原型',date:'2026-12-12',summary:'知识库整合前的独立建模器，作为不可变基线保留。',status:'archived',modelerPath:'./versions/v0.1/project/index.html',packagePath:'./releases/v0.1.zip',changes:['原生几何建模','场景对象编辑','JSON 保存 / GLB 导出']},
        {id:'0.2',title:'知识库与研发管理整合版',date:'2026-12-12',summary:'接入知识性 HTML、技术路线地图、版本中心和历史快照。',status:'current',modelerPath:'./versions/v0.2/project/modeler/index.html',packagePath:'./releases/v0.2.zip',changes:['顶部导航整合','知识库接入','技术路线编号','版本快照与切换']}
      ]
    };
  }
  const known = manifest.versions.some(v => v.id === activeVersionId);
  if (!known) activeVersionId = manifest.currentVersion;
  renderVersions();
  switchWorkbenchVersion(activeVersionId, false);
}

function versionById(id) {
  return manifest.versions.find(v => v.id === id);
}
function switchWorkbenchVersion(id, navigate = true) {
  const v = versionById(id);
  if (!v) return;
  activeVersionId = id;
  activeVersion = v;
  localStorage.setItem('hd2d-active-version', id);
  $('#workbench-frame').src = v.modelerPath;
  $('#header-version').textContent = `v${v.id}`;
  $('#workbench-version').textContent = `v${v.id}`;
  $('#footer-version').textContent = `WORKSPACE v${manifest.currentVersion} · RUNNING v${v.id}`;
  $('#active-version-title').textContent = `v${v.id} · ${v.title}`;
  $('#active-version-summary').textContent = v.summary;
  $('#return-current').classList.toggle('hidden', id === manifest.currentVersion);
  renderVersions();
  if (navigate) setPage('workbench');
}
function renderVersions() {
  if (!manifest) return;
  const sorted = [...manifest.versions].sort((a,b) => {
    const aa = a.id.split('.').map(Number), bb = b.id.split('.').map(Number);
    for (let i=0;i<Math.max(aa.length,bb.length);i++) if ((aa[i]||0)!==(bb[i]||0)) return (bb[i]||0)-(aa[i]||0);
    return 0;
  });
  $('#version-list').innerHTML = sorted.map(v => {
    const active = v.id === activeVersionId;
    const current = v.id === manifest.currentVersion;
    return `<article class="version-card ${active?'active':''}">
      <div class="version-card-head"><span class="version-number">v${v.id}</span><span class="version-state ${active?'active':''}">${active?'正在运行':current?'当前稳定版':'历史快照'}</span></div>
      <h3>${v.title}</h3><p>${v.summary}</p>
      <div class="version-meta"><span>${v.date}</span><span>${v.id === '0.1'?'修改前基线':'版本快照'}</span></div>
      <div class="version-changes">${(v.changes||[]).map(c=>`<span class="change-chip">${c}</span>`).join('')}</div>
      <div class="version-actions">
        <button class="switch" data-switch-version="${v.id}">${active?'重新载入此版本':'切换到此版本'}</button>
        <a href="${v.packagePath}" download>下载版本包 ↓</a>
        ${current && active ? '<span class="change-chip">稳定基线</span>' : ''}
      </div>
    </article>`;
  }).join('');
  $$('[data-switch-version]').forEach(btn => btn.addEventListener('click', () => {
    switchWorkbenchVersion(btn.dataset.switchVersion, true);
  }));
}
$('#restore-latest').addEventListener('click', () => switchWorkbenchVersion(manifest.currentVersion, true));
$('#return-current').addEventListener('click', () => switchWorkbenchVersion(manifest.currentVersion, true));

renderRoadmap();
loadManifest();
