import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { TransformControls } from 'three/addons/controls/TransformControls.js';
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js';

const viewport = document.getElementById('viewport');
const loadingScreen = document.getElementById('loading-screen');
const statusText = document.getElementById('status-text');
const objectCount = document.getElementById('object-count');
const sceneTree = document.getElementById('scene-tree');
const hierarchyCount = document.getElementById('hierarchy-count');
const toastEl = document.getElementById('toast');

let toastTimer;
function toast(message) {
  toastEl.textContent = message;
  toastEl.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.remove('show'), 2100);
}
function setStatus(message) { statusText.textContent = message; }

const scene = new THREE.Scene();
scene.background = new THREE.Color(0xa9b8a6);
scene.fog = new THREE.Fog(0xa9b8a6, 34, 85);

const camera = new THREE.OrthographicCamera(-17, 17, 10, -10, 0.1, 160);
camera.position.set(18, 20, 22);
camera.lookAt(0, 0, 0);

const renderer = new THREE.WebGLRenderer({ antialias: false, alpha: false });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.08;
viewport.appendChild(renderer.domElement);

const orbit = new OrbitControls(camera, renderer.domElement);
orbit.enableDamping = true;
orbit.dampingFactor = 0.07;
orbit.maxPolarAngle = Math.PI * 0.48;
orbit.minDistance = 9;
orbit.maxDistance = 65;
orbit.target.set(0, 0, 0);

const hemi = new THREE.HemisphereLight(0xe4f0e6, 0x6e624c, 1.65);
scene.add(hemi);
const sun = new THREE.DirectionalLight(0xffe2b8, 2.7);
sun.position.set(-12, 24, 14);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.camera.left = -24;
sun.shadow.camera.right = 24;
sun.shadow.camera.top = 24;
sun.shadow.camera.bottom = -24;
sun.shadow.bias = -0.00035;
sun.target.position.set(0, 0, 0);
scene.add(sun, sun.target);

const groundMat = new THREE.MeshStandardMaterial({ color: 0x879a70, roughness: 1 });
const ground = new THREE.Mesh(new THREE.PlaneGeometry(100, 100), groundMat);
ground.rotation.x = -Math.PI / 2;
ground.position.y = -0.08;
ground.receiveShadow = true;
scene.add(ground);

const grid = new THREE.GridHelper(80, 80, 0x536b58, 0x71856e);
grid.position.y = -0.055;
grid.material.transparent = true;
grid.material.opacity = 0.25;
scene.add(grid);

const assetsRoot = new THREE.Group();
assetsRoot.name = 'Procedural Assets';
scene.add(assetsRoot);

const transform = new TransformControls(camera, renderer.domElement);
scene.add(transform.getHelper());
transform.setMode('translate');
transform.setSpace('world');
transform.addEventListener('dragging-changed', (event) => { orbit.enabled = !event.value; });
transform.addEventListener('objectChange', () => {
  syncInspectorFromObject();
  if (selectionHelper) selectionHelper.update();
});
let selectionHelper = null;
let selected = null;
let objectSerial = 1;
let currentMode = 'select';
const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();

const mats = {
  wall: new THREE.MeshStandardMaterial({ color: 0xcbb18a, roughness: 1 }),
  plaster: new THREE.MeshStandardMaterial({ color: 0xe0c99f, roughness: 1 }),
  roof: new THREE.MeshStandardMaterial({ color: 0x68463a, roughness: 1 }),
  roofEdge: new THREE.MeshStandardMaterial({ color: 0x4a332c, roughness: 1 }),
  wood: new THREE.MeshStandardMaterial({ color: 0x654633, roughness: 1 }),
  darkWood: new THREE.MeshStandardMaterial({ color: 0x3e3028, roughness: 1 }),
  stone: new THREE.MeshStandardMaterial({ color: 0x8d8e7c, roughness: 1 }),
  stoneDark: new THREE.MeshStandardMaterial({ color: 0x626d62, roughness: 1 }),
  leaf: new THREE.MeshStandardMaterial({ color: 0x557c50, roughness: 1 }),
  leafLight: new THREE.MeshStandardMaterial({ color: 0x78945c, roughness: 1 }),
  trunk: new THREE.MeshStandardMaterial({ color: 0x654a35, roughness: 1 }),
  water: new THREE.MeshStandardMaterial({ color: 0x668f91, roughness: 0.3, metalness: 0.05 }),
  gold: new THREE.MeshStandardMaterial({ color: 0xc99a4f, roughness: 0.55, emissive: 0x6d3e10, emissiveIntensity: 0.15 }),
  lantern: new THREE.MeshStandardMaterial({ color: 0xffc66f, emissive: 0xff9a32, emissiveIntensity: 1.8 })
};

function mesh(geometry, material, name = '') {
  const obj = new THREE.Mesh(geometry, material);
  obj.name = name;
  obj.castShadow = true;
  obj.receiveShadow = true;
  return obj;
}
function box(parent, w, h, d, material, x, y, z, name = '') {
  const obj = mesh(new THREE.BoxGeometry(w, h, d), material, name);
  obj.position.set(x, y, z);
  parent.add(obj);
  return obj;
}
function addRoofTileLines(group, side, roofY, halfWidth, length, angle) {
  const count = 9;
  for (let i = 0; i <= count; i++) {
    const t = i / count;
    const x = side * (0.08 + t * (halfWidth - 0.08));
    const y = roofY - t * 1.42;
    const line = mesh(new THREE.BoxGeometry(0.035, 0.045, length + 0.05), mats.roofEdge, 'roof-rib');
    line.position.set(x, y, 0);
    line.rotation.z = side < 0 ? angle : -angle;
    group.add(line);
  }
}

function createHouse() {
  const g = new THREE.Group();
  g.userData.assetType = 'house';
  g.userData.displayName = '中式民居';
  // Per-building material instances: inspector edits stay local to this house.
  const houseWall = mats.wall.clone();
  const houseRoof = mats.roof.clone();
  // Foundation and wall mass.
  box(g, 4.7, 0.32, 3.95, mats.stone, 0, 0.16, 0, 'stone-foundation');
  box(g, 4.05, 2.35, 3.35, houseWall, 0, 1.48, 0, 'wall-main');
  // Gable ends, front and back.
  const shape = new THREE.Shape();
  shape.moveTo(-2.02, 0);
  shape.lineTo(2.02, 0);
  shape.lineTo(0, 1.55);
  shape.closePath();
  const gableGeo = new THREE.ShapeGeometry(shape);
  const frontGable = mesh(gableGeo, houseWall, 'gable-front');
  frontGable.position.set(0, 2.64, 1.68);
  g.add(frontGable);
  const backGable = mesh(gableGeo, houseWall, 'gable-back');
  backGable.position.set(0, 2.64, -1.68);
  backGable.rotation.y = Math.PI;
  g.add(backGable);
  // Two sloping roof panels, ridge beam and eaves.
  const angle = Math.atan2(1.55, 2.45);
  const panelLength = Math.sqrt(2.45 * 2.45 + 1.55 * 1.55);
  const leftRoof = mesh(new THREE.BoxGeometry(panelLength + 0.55, 0.16, 4.05), houseRoof, 'roof-left');
  leftRoof.position.set(-1.25, 3.36, 0);
  leftRoof.rotation.z = angle;
  g.add(leftRoof);
  const rightRoof = mesh(new THREE.BoxGeometry(panelLength + 0.55, 0.16, 4.05), houseRoof, 'roof-right');
  rightRoof.position.set(1.25, 3.36, 0);
  rightRoof.rotation.z = -angle;
  g.add(rightRoof);
  box(g, 0.2, 0.2, 4.3, mats.roofEdge, 0, 4.15, 0, 'roof-ridge');
  box(g, 0.18, 0.18, 4.35, mats.wood, -2.42, 2.63, 0, 'left-eave');
  box(g, 0.18, 0.18, 4.35, mats.wood, 2.42, 2.63, 0, 'right-eave');
  addRoofTileLines(g, -1, 4.12, 2.45, 4.0, angle);
  addRoofTileLines(g, 1, 4.12, 2.45, 4.0, angle);
  // Front door and wood frame.
  box(g, 0.92, 1.75, 0.12, mats.darkWood, 0, 1.12, 1.72, 'front-door');
  box(g, 1.12, 0.12, 0.16, mats.wood, 0, 2.03, 1.74, 'door-lintel');
  box(g, 0.12, 1.95, 0.16, mats.wood, -0.57, 1.08, 1.74, 'door-frame-left');
  box(g, 0.12, 1.95, 0.16, mats.wood, 0.57, 1.08, 1.74, 'door-frame-right');
  // Windows.
  for (const x of [-1.35, 1.35]) {
    box(g, 0.62, 0.7, 0.1, mats.darkWood, x, 1.72, 1.72, 'window-dark');
    box(g, 0.07, 0.74, 0.13, mats.gold, x, 1.72, 1.79, 'window-mullion');
    box(g, 0.66, 0.07, 0.13, mats.gold, x, 1.72, 1.79, 'window-mullion');
  }
  // Steps and columns.
  box(g, 1.5, 0.18, 0.52, mats.stoneDark, 0, 0.1, 2.05, 'front-step');
  for (const x of [-1.9, 1.9]) {
    const col = mesh(new THREE.CylinderGeometry(0.11, 0.13, 2.5, 8), mats.wood, 'porch-column');
    col.position.set(x, 1.35, 1.95);
    g.add(col);
  }
  // Small plaque.
  box(g, 0.56, 0.3, 0.06, mats.darkWood, 0, 2.37, 1.76, 'sign-board');
  return g;
}

function createPavilion() {
  const g = new THREE.Group();
  g.userData.assetType = 'pavilion';
  g.userData.displayName = '四角亭';
  box(g, 4.4, 0.25, 4.4, mats.stone, 0, 0.12, 0, 'pavilion-base');
  for (const x of [-1.65, 1.65]) for (const z of [-1.65, 1.65]) {
    const p = mesh(new THREE.CylinderGeometry(0.13, 0.17, 3.2, 8), mats.wood, 'pavilion-column');
    p.position.set(x, 1.72, z); g.add(p);
  }
  const roof = mesh(new THREE.ConeGeometry(3.0, 1.65, 4), mats.roof, 'pavilion-roof');
  roof.position.y = 3.95; roof.rotation.y = Math.PI / 4; g.add(roof);
  const cap = mesh(new THREE.ConeGeometry(0.25, 0.35, 4), mats.gold, 'pavilion-cap');
  cap.position.y = 4.95; g.add(cap);
  return g;
}

function createTree(type = 'tree') {
  const g = new THREE.Group();
  g.userData.assetType = type;
  g.userData.displayName = type === 'pine' ? '松树' : '树木';
  const height = type === 'pine' ? 3.4 : 2.8;
  const trunk = mesh(new THREE.CylinderGeometry(0.16, 0.24, height, 7), mats.trunk, 'tree-trunk');
  trunk.position.y = height / 2; g.add(trunk);
  if (type === 'pine') {
    for (let i = 0; i < 4; i++) {
      const cone = mesh(new THREE.ConeGeometry(1.05 - i * 0.13, 1.35, 7), i % 2 ? mats.leaf : mats.leafLight, 'pine-crown');
      cone.position.set(0, 1.55 + i * 0.65, 0);
      g.add(cone);
    }
  } else {
    const crown1 = mesh(new THREE.IcosahedronGeometry(1.15, 1), mats.leaf, 'tree-crown');
    crown1.position.set(0, height + 0.35, 0); crown1.scale.set(1.0, 0.86, 0.95); g.add(crown1);
    const crown2 = mesh(new THREE.IcosahedronGeometry(0.78, 1), mats.leafLight, 'tree-crown');
    crown2.position.set(-0.52, height + 0.55, 0.25); g.add(crown2);
    const crown3 = mesh(new THREE.IcosahedronGeometry(0.72, 1), mats.leaf, 'tree-crown');
    crown3.position.set(0.52, height + 0.65, -0.2); g.add(crown3);
  }
  return g;
}

function createRock() {
  const g = new THREE.Group();
  g.userData.assetType = 'rock';
  g.userData.displayName = '岩石';
  const geo = new THREE.DodecahedronGeometry(0.85, 0);
  const r = mesh(geo, mats.stoneDark, 'rock-mesh');
  r.scale.set(1.2, 0.72, 0.9);
  r.rotation.set(0.2, 0.6, 0.1);
  g.add(r);
  return g;
}
function createBush() {
  const g = new THREE.Group();
  g.userData.assetType = 'bush';
  g.userData.displayName = '灌木';
  for (let i = 0; i < 5; i++) {
    const b = mesh(new THREE.IcosahedronGeometry(0.43 + (i % 2) * 0.1, 0), i % 2 ? mats.leafLight : mats.leaf, 'bush-leaf');
    b.position.set(Math.cos(i * 1.25) * 0.38, 0.35 + (i % 2) * 0.12, Math.sin(i * 1.25) * 0.35);
    g.add(b);
  }
  return g;
}
function createWall() {
  const g = new THREE.Group();
  g.userData.assetType = 'wall';
  g.userData.displayName = '木质围墙';
  box(g, 4.5, 1.35, 0.22, mats.wood, 0, 0.82, 0, 'fence-panel');
  for (let x of [-2.1, 0, 2.1]) {
    const p = mesh(new THREE.BoxGeometry(0.18, 1.75, 0.28), mats.darkWood, 'fence-post');
    p.position.set(x, 0.92, 0); g.add(p);
    const cap = mesh(new THREE.BoxGeometry(0.28, 0.12, 0.36), mats.gold, 'fence-cap');
    cap.position.set(x, 1.85, 0); g.add(cap);
  }
  return g;
}
function createGate() {
  const g = new THREE.Group();
  g.userData.assetType = 'gate';
  g.userData.displayName = '牌楼门';
  for (const x of [-1.65, 1.65]) {
    const col = mesh(new THREE.BoxGeometry(0.42, 3.3, 0.42), mats.wood, 'gate-post');
    col.position.set(x, 1.65, 0); g.add(col);
    const base = mesh(new THREE.BoxGeometry(0.72, 0.3, 0.72), mats.stone, 'gate-base');
    base.position.set(x, 0.15, 0); g.add(base);
  }
  box(g, 4.2, 0.38, 0.75, mats.wood, 0, 3.18, 0, 'gate-beam');
  const roof = mesh(new THREE.ConeGeometry(2.55, 1.05, 4), mats.roof, 'gate-roof');
  roof.position.y = 3.9; roof.rotation.y = Math.PI / 4; g.add(roof);
  box(g, 1.25, 0.42, 0.12, mats.darkWood, 0, 2.75, 0.43, 'gate-plaque');
  return g;
}
function createWell() {
  const g = new THREE.Group();
  g.userData.assetType = 'well';
  g.userData.displayName = '石井';
  const ring = mesh(new THREE.CylinderGeometry(0.9, 0.95, 0.62, 12, 1, true), mats.stone, 'well-ring');
  ring.position.y = 0.38; g.add(ring);
  const water = mesh(new THREE.CircleGeometry(0.78, 24), mats.water, 'well-water');
  water.rotation.x = -Math.PI / 2; water.position.y = 0.58; g.add(water);
  for (const x of [-0.78, 0.78]) {
    const post = mesh(new THREE.CylinderGeometry(0.08, 0.1, 1.75, 7), mats.wood, 'well-post');
    post.position.set(x, 1.45, 0); g.add(post);
  }
  const beam = mesh(new THREE.CylinderGeometry(0.09, 0.09, 1.8, 7), mats.wood, 'well-beam');
  beam.rotation.z = Math.PI / 2; beam.position.y = 2.25; g.add(beam);
  return g;
}
function createLantern() {
  const g = new THREE.Group();
  g.userData.assetType = 'lantern';
  g.userData.displayName = '灯笼柱';
  const post = mesh(new THREE.CylinderGeometry(0.08, 0.12, 2.5, 7), mats.darkWood, 'lantern-post');
  post.position.y = 1.25; g.add(post);
  const body = mesh(new THREE.BoxGeometry(0.48, 0.62, 0.48), mats.lantern, 'lantern-glow');
  body.position.y = 2.75; g.add(body);
  const top = mesh(new THREE.ConeGeometry(0.42, 0.25, 4), mats.darkWood, 'lantern-top');
  top.position.y = 3.18; top.rotation.y = Math.PI / 4; g.add(top);
  const light = new THREE.PointLight(0xffb65b, 3.2, 8, 2);
  light.position.y = 2.75; g.add(light);
  return g;
}
function createPath() {
  const g = new THREE.Group();
  g.userData.assetType = 'path';
  g.userData.displayName = '石板路';
  const colors = [0x999b88, 0xaaa58f, 0x878f80, 0xb2a78f];
  for (let i = 0; i < 7; i++) {
    const slab = mesh(new THREE.BoxGeometry(1.25 + Math.random() * 0.3, 0.12, 0.78 + Math.random() * 0.22),
      new THREE.MeshStandardMaterial({ color: colors[i % colors.length], roughness: 1 }), 'path-stone');
    slab.position.set((Math.random() - 0.5) * 0.22, 0.03, i * 0.92 - 2.7);
    slab.rotation.y = (Math.random() - 0.5) * 0.16;
    g.add(slab);
  }
  return g;
}
function createRockCluster() {
  const g = new THREE.Group();
  g.userData.assetType = 'rockcluster';
  g.userData.displayName = '石堆';
  for (let i = 0; i < 6; i++) {
    const r = mesh(new THREE.DodecahedronGeometry(0.45 + Math.random() * 0.3, 0), i % 2 ? mats.stone : mats.stoneDark, 'cluster-rock');
    r.position.set((Math.random() - 0.5) * 1.6, 0.2 + Math.random() * 0.2, (Math.random() - 0.5) * 1.2);
    r.scale.set(1.1, 0.7 + Math.random() * 0.4, 0.9);
    g.add(r);
  }
  return g;
}

const constructors = {
  house: createHouse, pavilion: createPavilion, tree: () => createTree('tree'),
  pine: () => createTree('pine'), rock: createRock, bush: createBush,
  wall: createWall, gate: createGate, well: createWell, lantern: createLantern,
  path: createPath, rockcluster: createRockCluster
};
const labels = {
  house: '中式民居', pavilion: '四角亭', tree: '树木', pine: '松树',
  rock: '岩石', bush: '灌木', wall: '木质围墙', gate: '牌楼门',
  well: '石井', lantern: '灯笼柱', path: '石板路', rockcluster: '石堆'
};
const symbols = {house:'⌂',pavilion:'⌑',tree:'♣',pine:'♠',rock:'◆',bush:'✿',wall:'▤',gate:'门',well:'◎',lantern:'灯',path:'▦',rockcluster:'⬟'};

function createAsset(type, position = null, name = null) {
  const factory = constructors[type];
  if (!factory) return null;
  const root = factory();
  root.name = name || `${labels[type] || type} ${objectSerial++}`;
  root.userData.assetType = type;
  root.userData.displayName = labels[type] || type;
  if (position) root.position.set(position.x, position.y, position.z);
  else root.position.set((Math.random() - 0.5) * 5, 0, (Math.random() - 0.5) * 5);
  assetsRoot.add(root);
  refreshSceneTree();
  updateObjectCount();
  selectObject(root);
  setStatus(`已创建：${root.name}`);
  return root;
}

function updateObjectCount() {
  const count = assetsRoot.children.length;
  objectCount.textContent = `${count} OBJECTS`;
  hierarchyCount.textContent = count;
}
function refreshSceneTree() {
  sceneTree.innerHTML = '';
  if (!assetsRoot.children.length) {
    sceneTree.innerHTML = '<div class="empty-tree">场景中暂无模型</div>';
    updateObjectCount();
    return;
  }
  for (const obj of [...assetsRoot.children].reverse()) {
    const type = obj.userData.assetType || 'object';
    const button = document.createElement('button');
    button.className = `tree-item${obj === selected ? ' selected' : ''}`;
    button.innerHTML = `<span class="tree-symbol">${symbols[type] || '◇'}</span><span class="tree-name"></span><span class="tree-kind">${type.toUpperCase()}</span>`;
    button.querySelector('.tree-name').textContent = obj.name;
    button.addEventListener('click', () => selectObject(obj));
    sceneTree.appendChild(button);
  }
  updateObjectCount();
}
function selectObject(obj) {
  selected = obj;
  transform.detach();
  if (selectionHelper) {
    scene.remove(selectionHelper);
    selectionHelper.geometry.dispose();
    selectionHelper.material.dispose();
    selectionHelper = null;
  }
  if (obj) {
    selectionHelper = new THREE.BoxHelper(obj, 0xf6d28a);
    selectionHelper.material.depthTest = false;
    selectionHelper.material.transparent = true;
    selectionHelper.material.opacity = 0.9;
    scene.add(selectionHelper);
    if (currentMode !== 'select') transform.attach(obj);
  }
  document.getElementById('empty-inspector').classList.toggle('hidden', !!obj);
  document.getElementById('inspector').classList.toggle('hidden', !obj);
  document.getElementById('selected-type').textContent = obj ? (labels[obj.userData.assetType] || '对象') : '未选择';
  document.getElementById('house-materials').classList.toggle('hidden', !obj || obj.userData.assetType !== 'house');
  if (obj) syncInspectorFromObject();
  refreshSceneTree();
}
function syncInspectorFromObject() {
  if (!selected) return;
  document.getElementById('object-name').value = selected.name;
  const set = (id, value) => { document.getElementById(id).value = Number(value).toFixed(2); };
  set('pos-x', selected.position.x); set('pos-y', selected.position.y); set('pos-z', selected.position.z);
  set('rot-x', THREE.MathUtils.radToDeg(selected.rotation.x));
  set('rot-y', THREE.MathUtils.radToDeg(selected.rotation.y));
  set('rot-z', THREE.MathUtils.radToDeg(selected.rotation.z));
  set('scale-x', selected.scale.x); set('scale-y', selected.scale.y); set('scale-z', selected.scale.z);
  if (selected.userData.assetType === 'house') {
    const wall = selected.getObjectByName('wall-main');
    const roof = selected.getObjectByName('roof-left');
    if (wall) document.getElementById('wall-color').value = `#${wall.material.color.getHexString()}`;
    if (roof) document.getElementById('roof-color').value = `#${roof.material.color.getHexString()}`;
  }
}
function setMode(mode) {
  currentMode = mode;
  document.querySelectorAll('.mode-btn').forEach(btn => btn.classList.toggle('active', btn.dataset.mode === mode));
  if (mode === 'select') transform.detach();
  else {
    transform.setMode(mode);
    if (selected) transform.attach(selected);
  }
  setStatus(`工具：${({select:'选择',translate:'移动',rotate:'旋转',scale:'缩放'})[mode]}`);
}
function focusSelected() {
  if (!selected) return;
  const box3 = new THREE.Box3().setFromObject(selected);
  const center = box3.getCenter(new THREE.Vector3());
  orbit.target.copy(center);
  camera.position.copy(center.clone().add(new THREE.Vector3(18, 20, 22)));
  camera.lookAt(center);
  orbit.update();
}
function removeSelected() {
  if (!selected) return;
  const name = selected.name;
  assetsRoot.remove(selected);
  selected.traverse(o => {
    if (o.geometry) o.geometry.dispose();
  });
  selectObject(null);
  toast(`已删除 ${name}`);
}
function duplicateSelected() {
  if (!selected) return;
  const source = selected;
  const type = source.userData.assetType;
  const rotation = source.rotation.clone();
  const scale = source.scale.clone();
  const copy = createAsset(type, {x:source.position.x + 2.2, y:source.position.y, z:source.position.z + 1.4});
  if (copy) {
    copy.rotation.copy(rotation);
    copy.scale.copy(scale);
    toast('对象已复制');
  }
}
function addDefaultScene() {
  const house = createAsset('house', {x:-2.5,y:0,z:0}, '村口客栈');
  createAsset('tree', {x:4.4,y:0,z:-1.8}, '村口古树');
  createAsset('pine', {x:5.2,y:0,z:2.4}, '山边松树');
  createAsset('well', {x:2.1,y:0,z:3.5}, '村中水井');
  createAsset('wall', {x:-5.5,y:0,z:-3.3}, '院落围墙');
  createAsset('path', {x:0.1,y:0,z:4.8}, '入村石板路');
  createAsset('lantern', {x:-0.1,y:0,z:1.8}, '客栈灯笼');
  selectObject(house);
  focusSelected();
}

function sceneToJSON() {
  return {
    format: 'hd2d-threejs-scene',
    version: 1,
    objects: assetsRoot.children.map(obj => ({
      type: obj.userData.assetType,
      name: obj.name,
      position: obj.position.toArray(),
      rotation: [obj.rotation.x, obj.rotation.y, obj.rotation.z],
      scale: obj.scale.toArray(),
      materials: obj.userData.assetType === 'house' ? {
        wall: obj.getObjectByName('wall-main')?.material.color.getHexString(),
        roof: obj.getObjectByName('roof-left')?.material.color.getHexString()
      } : undefined
    }))
  };
}
function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = filename; a.click();
  URL.revokeObjectURL(url);
}
function saveJSON() {
  const data = JSON.stringify(sceneToJSON(), null, 2);
  downloadBlob(new Blob([data], {type:'application/json'}), 'wuxia-village-scene.json');
  toast('场景 JSON 已导出');
}
function loadJSONFile(file) {
  const reader = new FileReader();
  reader.onload = () => {
    try {
      const data = JSON.parse(reader.result);
      if (!data || !Array.isArray(data.objects)) throw new Error('invalid');
      for (const child of [...assetsRoot.children]) assetsRoot.remove(child);
      selected = null;
      for (const item of data.objects) {
        const obj = createAsset(item.type, {x:item.position[0],y:item.position[1],z:item.position[2]}, item.name);
        obj.rotation.set(...item.rotation);
        obj.scale.set(...item.scale);
        if (item.materials && item.type === 'house') {
          for (const part of ['wall-main','gable-front','gable-back']) {
            const m = obj.getObjectByName(part)?.material;
            if (m && item.materials.wall) m.color.set(`#${item.materials.wall}`);
          }
          for (const part of ['roof-left','roof-right']) {
            const m = obj.getObjectByName(part)?.material;
            if (m && item.materials.roof) m.color.set(`#${item.materials.roof}`);
          }
        }
      }
      if (assetsRoot.children.length) selectObject(assetsRoot.children[0]);
      else selectObject(null);
      focusSelected();
      toast('场景已载入');
    } catch (err) {
      console.error(err);
      toast('JSON 格式不正确或版本不兼容');
    }
  };
  reader.readAsText(file);
}
function exportGLB() {
  const exporter = new GLTFExporter();
  setStatus('正在导出 GLB...');
  exporter.parse(assetsRoot, (result) => {
    const blob = new Blob([result], {type:'model/gltf-binary'});
    downloadBlob(blob, 'wuxia-village-assets.glb');
    setStatus('GLB 导出完成');
    toast('GLB 模型资产已导出');
  }, (error) => {
    console.error(error);
    setStatus('GLB 导出失败');
    toast('GLB 导出失败，请查看控制台');
  }, {binary:true, onlyVisible:true});
}

renderer.domElement.addEventListener('pointerdown', (event) => {
  if (event.button !== 0 || transform.dragging) return;
  const rect = renderer.domElement.getBoundingClientRect();
  pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
  pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
  raycaster.setFromCamera(pointer, camera);
  const hits = raycaster.intersectObjects(assetsRoot.children, true);
  if (hits.length) {
    let root = hits[0].object;
    while (root.parent && root.parent !== assetsRoot) root = root.parent;
    if (root.parent === assetsRoot) selectObject(root);
  } else {
    selectObject(null);
  }
});

document.querySelectorAll('[data-add]').forEach(btn => btn.addEventListener('click', () => createAsset(btn.dataset.add)));
document.querySelectorAll('.mode-btn').forEach(btn => btn.addEventListener('click', () => setMode(btn.dataset.mode)));
document.getElementById('focus-selected').addEventListener('click', focusSelected);
document.getElementById('delete-selected').addEventListener('click', removeSelected);
document.getElementById('remove-selected').addEventListener('click', removeSelected);
document.getElementById('duplicate-selected').addEventListener('click', duplicateSelected);
document.getElementById('save-json').addEventListener('click', saveJSON);
document.getElementById('export-glb').addEventListener('click', exportGLB);
document.getElementById('load-json').addEventListener('click', () => document.getElementById('json-file').click());
document.getElementById('json-file').addEventListener('change', e => {
  if (e.target.files[0]) loadJSONFile(e.target.files[0]);
  e.target.value = '';
});
document.getElementById('toggle-grid').addEventListener('click', () => { grid.visible = !grid.visible; toast(grid.visible ? '网格已显示' : '网格已隐藏'); });
document.getElementById('toggle-shadows').addEventListener('click', () => {
  renderer.shadowMap.enabled = !renderer.shadowMap.enabled;
  toast(renderer.shadowMap.enabled ? '实时阴影已开启' : '实时阴影已关闭');
});
document.getElementById('object-name').addEventListener('change', e => {
  if (selected) { selected.name = e.target.value || selected.name; refreshSceneTree(); }
});
const transformFields = [
  ['pos-x','position',0],['pos-y','position',1],['pos-z','position',2],
  ['rot-x','rotation',0],['rot-y','rotation',1],['rot-z','rotation',2],
  ['scale-x','scale',0],['scale-y','scale',1],['scale-z','scale',2]
];
transformFields.forEach(([id, prop, axis]) => {
  document.getElementById(id).addEventListener('change', e => {
    if (!selected) return;
    const value = Number(e.target.value);
    if (!Number.isFinite(value)) return;
    if (prop === 'rotation') selected.rotation.setComponent(axis, THREE.MathUtils.degToRad(value));
    else selected[prop].setComponent(axis, prop === 'scale' ? Math.max(0.1, value) : value);
    if (selectionHelper) selectionHelper.update();
  });
});
document.getElementById('wall-color').addEventListener('input', e => {
  if (!selected) return;
  ['wall-main','gable-front','gable-back'].forEach(n => {
    const o = selected.getObjectByName(n); if (o) o.material.color.set(e.target.value);
  });
});
document.getElementById('roof-color').addEventListener('input', e => {
  if (!selected) return;
  ['roof-left','roof-right'].forEach(n => {
    const o = selected.getObjectByName(n); if (o) o.material.color.set(e.target.value);
  });
});
window.addEventListener('keydown', e => {
  if (['INPUT','TEXTAREA'].includes(document.activeElement.tagName)) return;
  if (e.key.toLowerCase() === 'q') setMode('select');
  if (e.key.toLowerCase() === 'w') setMode('translate');
  if (e.key.toLowerCase() === 'e') setMode('rotate');
  if (e.key.toLowerCase() === 'r') setMode('scale');
  if (e.key === 'Delete' || e.key === 'Backspace') removeSelected();
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'd') { e.preventDefault(); duplicateSelected(); }
});

function resize() {
  const width = viewport.clientWidth;
  const height = viewport.clientHeight;
  const aspect = width / Math.max(1, height);
  const frustumHeight = 20;
  camera.left = -frustumHeight * aspect / 2;
  camera.right = frustumHeight * aspect / 2;
  camera.top = frustumHeight / 2;
  camera.bottom = -frustumHeight / 2;
  camera.updateProjectionMatrix();
  renderer.setSize(width, height, false);
}
window.addEventListener('resize', resize);
resize();

const clock = new THREE.Clock();
function animate() {
  requestAnimationFrame(animate);
  orbit.update();
  if (selectionHelper) selectionHelper.update();
  renderer.render(scene, camera);
}
animate();
addDefaultScene();
updateObjectCount();
setTimeout(() => loadingScreen.classList.add('done'), 550);
setTimeout(() => loadingScreen.remove(), 1050);
