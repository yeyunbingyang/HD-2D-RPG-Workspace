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
  {id:'R-012',name:'版本快照与运行版本切换',status:'done',desc:'保留各版本的独立快照；版本中心可切换历史模型器并下载版本包。'},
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
  {id:'R-023',name:'战斗、剧情与存档系统',status:'todo',desc:'待实现回合制战斗、技能、角色状态、对话事件、任务和持久化存档。'},
  {id:'R-024',name:'远程 Git 仓库与代码同步',status:'done',desc:'版本中心可设置 HTTPS/SSH 远程仓库和目标分支；支持本地 Git 初始化、Fetch 检查、分支跟踪、首次同步备份和 fast-forward-only 拉取。'}
];

let manifest = null;
const previewVersionKey = 'hd2d-preview-version';
const legacyVersion = localStorage.getItem('hd2d-active-version');
// v0.4 会自动保存默认版本，升级时让这些会话进入新的稳定版。
let activeVersionId = localStorage.getItem(previewVersionKey) ?? (legacyVersion === '0.4' ? null : legacyVersion);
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
      currentVersion:'0.4.1',
      versions:[
        {id:'0.1',title:'Three.js 原生建模原型',date:'2026-12-12',summary:'知识库整合前的独立建模器，作为不可变基线保留。',status:'archived',modelerPath:'./versions/v0.1/project/index.html',packagePath:'./releases/v0.1.zip',changes:['原生几何建模','场景对象编辑','JSON 保存 / GLB 导出']},
        {id:'0.2',title:'知识库与研发管理整合版',date:'2026-12-12',summary:'接入知识性 HTML、技术路线地图、版本中心和历史快照。',status:'archived',modelerPath:'./versions/v0.2/project/modeler/index.html',packagePath:'./releases/v0.2.zip',changes:['顶部导航整合','知识库接入','技术路线编号','版本快照与切换']},
        {id:'0.3',title:'参数化中式民居编辑器',date:'2026-12-12',summary:'建筑主体、屋顶、门窗和材质独立调参。',status:'archived',modelerPath:'./versions/v0.3/project/modeler/index.html',packagePath:'./releases/v0.3.zip',changes:['R-013 参数化建筑']},
        {id:'0.4',title:'远程仓库管理版',date:'2026-12-12',summary:'版本中心新增远程 Git 仓库配置、更新检查、分支跟踪和安全拉取。',status:'archived',modelerPath:'./versions/v0.4/project/modeler/index.html',packagePath:'./releases/v0.4.zip',changes:['R-024 Git 远程同步','本地仓库初始化','Fetch / Pull','拉取前自动备份']},
        {id:'0.4.1',title:'建模工作台修复版',date:'2026-12-12',summary:'修复属性面板旋转输入；导入失败时保留当前场景。',status:'current',modelerPath:'./modeler/index.html',packagePath:'./releases/v0.4.1.zip',changes:['修复旋转输入','导入失败保留当前场景']}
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
  localStorage.setItem(previewVersionKey, id === manifest.currentVersion ? '' : id);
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

// v0.4 · Local Git remote management. Git commands are executed by server.py,
// never in the browser. The local server binds to loopback only.
const remoteEl = (id) => document.getElementById(id);
const escapeHTML = (value) => String(value ?? '').replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
function remoteFeedback(message, kind = '') {
  const el = remoteEl('remote-feedback');
  if (!el) return;
  el.className = `remote-feedback ${kind}`.trim();
  el.textContent = message;
}
async function remoteRequest(path, body) {
  const options = body === undefined ? {cache:'no-store'} : {
    method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify(body), cache:'no-store'
  };
  const response = await fetch(path, options);
  let data;
  try { data = await response.json(); }
  catch { throw new Error('本地 Git 服务没有返回有效响应。请使用「启动研发工作台.bat」启动 v0.4 服务。'); }
  if (!response.ok || !data.ok) throw new Error(data.error || `请求失败（HTTP ${response.status}）`);
  return data;
}
function renderRemoteCommits(commits = []) {
  const host = remoteEl('remote-commits');
  if (!host) return;
  if (!commits.length) {
    host.innerHTML = '<span class="remote-empty">没有待拉取提交，或尚未执行 Fetch。</span>';
    return;
  }
  host.innerHTML = commits.map(item => `<div class="remote-commit"><code>${escapeHTML(item.hash)}</code><span title="${escapeHTML(item.subject)}">${escapeHTML(item.subject)}</span><time>${escapeHTML(item.date)}</time></div>`).join('');
}
function renderRemoteStatus(data) {
  const badge = remoteEl('git-service-badge');
  const dot = remoteEl('remote-state-dot');
  const title = remoteEl('remote-state-title');
  const detail = remoteEl('remote-state-detail');
  if (!data.git_available) {
    badge.textContent = '未检测到 Git';
    title.textContent = '需要安装 Git';
    detail.textContent = '请安装 Git for Windows，重新启动工作台后再配置远程仓库。';
    dot.className = 'remote-state-dot error';
  } else if (data.nested_repo) {
    badge.textContent = '检测到上级仓库';
    title.textContent = '已阻止操作';
    detail.textContent = '当前工程位于另一个 Git 仓库内部。为避免误改上级项目，远程同步已禁用。';
    dot.className = 'remote-state-dot error';
  } else if (!data.is_repo) {
    badge.textContent = 'Git 已安装';
    title.textContent = data.remote_url ? '等待初始化本地仓库' : '尚未连接远程仓库';
    detail.textContent = data.remote_url ? '仓库地址已保存。点击「初始化本地 Git」，再 Fetch 检查远程分支。' : '先设置远程仓库地址，再初始化本地 Git 仓库。';
    dot.className = 'remote-state-dot warn';
  } else {
    badge.textContent = 'Git 服务正常';
    title.textContent = data.remote_url ? '本地仓库已就绪' : '本地仓库已初始化';
    detail.textContent = data.dirty
      ? `工作区有 ${data.dirty_files.length} 项未提交修改。为防止覆盖，拉取前请先提交或暂存。`
      : (data.remote_branch_exists ? `已读取 origin/${data.target_branch}。检查远程提交后可安全快进拉取。` : `尚未获取 origin/${data.target_branch}；请先检查远程更新。`);
    dot.className = data.dirty ? 'remote-state-dot warn' : 'remote-state-dot ok';
  }
  if (remoteEl('remote-url') && document.activeElement !== remoteEl('remote-url')) remoteEl('remote-url').value = data.remote_url || '';
  if (remoteEl('remote-branch') && document.activeElement !== remoteEl('remote-branch')) remoteEl('remote-branch').value = data.target_branch || 'main';
  const branchOptions = remoteEl('remote-branch-options');
  if (branchOptions) branchOptions.innerHTML = (data.remote_branches || []).map(branch => `<option value="${escapeHTML(branch)}"></option>`).join('');
  remoteEl('remote-current-branch').textContent = `本地：${data.branch || '未创建'} · 目标：${data.target_branch || 'main'}`;
  remoteEl('remote-ahead').textContent = data.local_ahead == null ? '—' : data.local_ahead;
  remoteEl('remote-behind').textContent = data.remote_ahead == null ? '—' : data.remote_ahead;
  remoteEl('remote-dirty').textContent = data.is_repo ? (data.dirty ? `${data.dirty_files.length}+ 项` : '干净') : '—';
  remoteEl('remote-init').classList.toggle('hidden', !!data.is_repo || !!data.nested_repo);
  remoteEl('remote-init').disabled = !data.git_available || !!data.nested_repo;
  remoteEl('remote-fetch').disabled = !data.is_repo || !data.remote_url;
  const canSwitch = !!(data.is_repo && data.remote_branch_exists && data.branch !== data.target_branch && !data.dirty);
  remoteEl('remote-switch').classList.toggle('hidden', !canSwitch);
  remoteEl('remote-switch').disabled = !canSwitch;
  const bootstrap = !!(data.is_repo && !data.has_commit && data.remote_branch_exists);
  remoteEl('remote-bootstrap').classList.toggle('hidden', !bootstrap);
  remoteEl('remote-pull').classList.toggle('hidden', bootstrap);
  remoteEl('remote-pull').disabled = !data.can_pull;
  renderRemoteCommits(data.commits || []);
}
async function refreshRemoteStatus(showMessage = false) {
  try {
    const data = await remoteRequest('/api/git/status');
    renderRemoteStatus(data);
    if (showMessage) remoteFeedback('本地仓库状态已刷新。', 'success');
    return data;
  } catch (error) {
    const badge = remoteEl('git-service-badge');
    if (badge) badge.textContent = '本地 API 不可用';
    if (remoteEl('remote-state-title')) remoteEl('remote-state-title').textContent = '请通过本地启动脚本运行';
    if (remoteEl('remote-state-dot')) remoteEl('remote-state-dot').className = 'remote-state-dot error';
    if (remoteEl('remote-state-detail')) remoteEl('remote-state-detail').textContent = 'Git 操作需要 server.py 提供本地 API；直接双击 HTML 或使用普通静态服务器无法执行 Git。';
    remoteFeedback(error.message, 'error');
    return null;
  }
}
async function saveRemoteConfig(show = true) {
  const remote_url = remoteEl('remote-url').value.trim();
  const branch = remoteEl('remote-branch').value.trim() || 'main';
  const data = await remoteRequest('/api/git/config', {remote_url, branch});
  renderRemoteStatus(data);
  if (show) remoteFeedback(data.message || '远程仓库设置已保存。', 'success');
  return data;
}
remoteEl('remote-save').addEventListener('click', async () => {
  try { await saveRemoteConfig(true); }
  catch (error) { remoteFeedback(error.message, 'error'); }
});
remoteEl('remote-init').addEventListener('click', async () => {
  try {
    await saveRemoteConfig(false);
    const data = await remoteRequest('/api/git/init', {branch:remoteEl('remote-branch').value.trim() || 'main'});
    renderRemoteStatus(data);
    remoteFeedback(data.message, 'success');
  } catch (error) { remoteFeedback(error.message, 'error'); }
});
remoteEl('remote-fetch').addEventListener('click', async () => {
  const button = remoteEl('remote-fetch');
  button.disabled = true; button.textContent = '正在检查…';
  try {
    await saveRemoteConfig(false);
    const data = await remoteRequest('/api/git/fetch', {branch:remoteEl('remote-branch').value.trim() || 'main'});
    renderRemoteStatus(data);
    remoteFeedback(data.message + (data.remote_ahead != null ? ` 本地领先 ${data.local_ahead || 0}，远程待拉取 ${data.remote_ahead || 0} 个提交。` : ''), 'success');
  } catch (error) { remoteFeedback(error.message, 'error'); }
  finally { button.textContent = '检查远程更新'; await refreshRemoteStatus(); }
});
remoteEl('remote-switch').addEventListener('click', async () => {
  const branch = remoteEl('remote-branch').value.trim() || 'main';
  if (!confirm(`确定切换本地工作分支并跟踪 origin/${branch}？\n仅允许工作区干净时切换。`)) return;
  try {
    await saveRemoteConfig(false);
    const data = await remoteRequest('/api/git/switch', {branch});
    renderRemoteStatus(data); remoteFeedback(data.message, 'success');
  } catch (error) { remoteFeedback(error.message, 'error'); }
});
remoteEl('remote-pull').addEventListener('click', async () => {
  const branch = remoteEl('remote-branch').value.trim() || 'main';
  if (!confirm(`拉取 origin/${branch} 的远程代码？\n操作前会自动备份当前工程；仅执行 fast-forward，不自动合并冲突。`)) return;
  const button = remoteEl('remote-pull'); button.disabled = true; button.textContent = '正在拉取…';
  let reloadAfterPull = false;
  try {
    await saveRemoteConfig(false);
    const data = await remoteRequest('/api/git/pull', {branch});
    renderRemoteStatus(data);
    remoteFeedback(data.message + ' 页面即将重新载入以应用更新；如果 server.py 也有更新，请重新启动工作台服务。', 'success');
    reloadAfterPull = !!data.backup;
  } catch (error) { remoteFeedback(error.message, 'error'); }
  finally {
    button.textContent = '拉取远程代码';
    await refreshRemoteStatus();
    if (reloadAfterPull) window.setTimeout(() => window.location.reload(), 1800);
  }
});
remoteEl('remote-bootstrap').addEventListener('click', async () => {
  const branch = remoteEl('remote-branch').value.trim() || 'main';
  if (!confirm(`首次同步将把本地工程文件替换为 origin/${branch} 的内容。\n操作前会创建完整 ZIP 备份；仅适用于本地尚无 Git 提交的情况。\n确定继续？`)) return;
  const button = remoteEl('remote-bootstrap'); button.disabled = true; button.textContent = '正在首次同步…';
  let reloadAfterBootstrap = false;
  try {
    await saveRemoteConfig(false);
    const data = await remoteRequest('/api/git/bootstrap', {branch});
    renderRemoteStatus(data);
    remoteFeedback(data.message + ' 页面即将重新载入；如果 server.py 也有更新，请重新启动工作台服务。', 'success');
    reloadAfterBootstrap = !!data.backup;
  } catch (error) { remoteFeedback(error.message, 'error'); }
  finally {
    button.textContent = '首次同步（备份后以远程为准）';
    await refreshRemoteStatus();
    if (reloadAfterBootstrap) window.setTimeout(() => window.location.reload(), 1800);
  }
});
remoteEl('remote-refresh').addEventListener('click', () => refreshRemoteStatus(true));
refreshRemoteStatus();

renderRoadmap();
loadManifest();
