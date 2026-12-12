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

const DEFAULT_HOUSE_CONFIG = {
  width: 4.05,
  depth: 3.35,
  wallHeight: 2.35,
  foundationHeight: 0.32,
  roofRise: 1.55,
  roofOverhang: 0.48,
  eaveDepth: 0.48,
  roofThickness: 0.16,
  doorWidth: 0.92,
  doorHeight: 1.75,
  windowCount: 2,
  showRoof: true,
  showDoor: true,
  showWindows: true,
  porch: true,
  wallColor: '#cbb18a',
  roofColor: '#68463a',
  trimColor: '#654633',
  foundationColor: '#8d8e7c'
};

function createHouse(config = {}) {
  const c = { ...DEFAULT_HOUSE_CONFIG, ...config };
  c.width = THREE.MathUtils.clamp(Number(c.width) || DEFAULT_HOUSE_CONFIG.width, 3.2, 6.8);
  c.depth = THREE.MathUtils.clamp(Number(c.depth) || DEFAULT_HOUSE_CONFIG.depth, 2.6, 6.0);
  c.wallHeight = THREE.MathUtils.clamp(Number(c.wallHeight) || DEFAULT_HOUSE_CONFIG.wallHeight, 1.6, 3.6);
  c.foundationHeight = THREE.MathUtils.clamp(Number(c.foundationHeight) || DEFAULT_HOUSE_CONFIG.foundationHeight, 0.12, 0.6);
  c.roofRise = THREE.MathUtils.clamp(Number(c.roofRise) || DEFAULT_HOUSE_CONFIG.roofRise, 0.65, 2.6);
  c.roofOverhang = THREE.MathUtils.clamp(Number(c.roofOverhang) || DEFAULT_HOUSE_CONFIG.roofOverhang, 0.12, 1.1);
  c.eaveDepth = THREE.MathUtils.clamp(Number(c.eaveDepth) || DEFAULT_HOUSE_CONFIG.eaveDepth, 0.12, 1.2);
  c.roofThickness = THREE.MathUtils.clamp(Number(c.roofThickness) || DEFAULT_HOUSE_CONFIG.roofThickness, 0.06, 0.35);
  c.doorWidth = THREE.MathUtils.clamp(Number(c.doorWidth) || DEFAULT_HOUSE_CONFIG.doorWidth, 0.5, Math.min(1.8, c.width * 0.48));
  c.doorHeight = THREE.MathUtils.clamp(Number(c.doorHeight) || DEFAULT_HOUSE_CONFIG.doorHeight, 1.0, Math.min(2.8, c.wallHeight * 0.92));
  c.windowCount = Math.round(THREE.MathUtils.clamp(Number(c.windowCount) || 0, 0, 4));

  const g = new THREE.Group();
  g.userData.assetType = 'house';
  g.userData.displayName = '参数化中式民居';
  g.userData.houseConfig = c;

  // 每栋建筑使用独立材质，避免修改一栋房屋时污染其他资产。
  const houseMats = {
    wall: mats.wall.clone(),
    roof: mats.roof.clone(),
    trim: mats.wood.clone(),
    door: mats.darkWood.clone(),
    foundation: mats.stone.clone(),
    window: mats.gold.clone()
  };
  houseMats.wall.color.set(c.wallColor);
  houseMats.roof.color.set(c.roofColor);
  houseMats.trim.color.set(c.trimColor);
  houseMats.foundation.color.set(c.foundationColor);
  g.userData.houseMaterials = houseMats;

  const W = c.width;
  const D = c.depth;
  const H = c.wallHeight;
  const F = c.foundationHeight;
  const O = c.roofOverhang;
  const E = c.eaveDepth;
  const wallTop = F + H;
  const roofHalf = W / 2 + O;
  const roofDepth = D + E * 2;

  // 01 · 基础与墙体
  box(g, W + 0.42, F, D + 0.42, houseMats.foundation, 0, F / 2, 0, 'stone-foundation');
  box(g, W, H, D, houseMats.wall, 0, F + H / 2, 0, 'wall-main');

  // 02 · 山墙：前后两片独立几何面，屋脊高度由 roofRise 控制。
  const gableShape = new THREE.Shape();
  gableShape.moveTo(-W / 2, 0);
  gableShape.lineTo(W / 2, 0);
  gableShape.lineTo(0, c.roofRise);
  gableShape.closePath();
  const gableGeometry = new THREE.ShapeGeometry(gableShape);
  const frontGable = mesh(gableGeometry, houseMats.wall, 'gable-front');
  frontGable.position.set(0, wallTop, D / 2);
  g.add(frontGable);
  const backGable = mesh(gableGeometry.clone(), houseMats.wall, 'gable-back');
  backGable.position.set(0, wallTop, -D / 2);
  backGable.rotation.y = Math.PI;
  g.add(backGable);

  // 03 · 双坡屋顶与屋脊。坡面宽度、起翘高度、厚度和前后出檐均独立控制。
  if (c.showRoof) {
    const slopeLength = Math.sqrt(roofHalf * roofHalf + c.roofRise * c.roofRise);
    const angle = Math.atan2(c.roofRise, roofHalf);
    for (const side of [-1, 1]) {
      const roofPanel = mesh(
        new THREE.BoxGeometry(slopeLength + 0.12, c.roofThickness, roofDepth),
        houseMats.roof,
        side < 0 ? 'roof-left' : 'roof-right'
      );
      roofPanel.position.set(side * roofHalf / 2, wallTop + c.roofRise / 2, 0);
      roofPanel.rotation.z = side < 0 ? angle : -angle;
      g.add(roofPanel);

      // 屋面纵向瓦垄：沿屋面深度方向重复，随屋顶尺寸同步变化。
      const ribCount = 8;
      for (let i = 0; i <= ribCount; i++) {
        const t = i / ribCount;
        const x = side * (0.08 + t * (roofHalf - 0.08));
        const y = wallTop + c.roofRise - t * c.roofRise;
        const rib = mesh(
          new THREE.BoxGeometry(0.045, Math.max(0.045, c.roofThickness * 0.42), roofDepth + 0.06),
          houseMats.trim,
          'roof-rib'
        );
        rib.position.set(x, y, 0);
        rib.rotation.z = side < 0 ? angle : -angle;
        g.add(rib);
      }
    }

    box(g, 0.22, 0.22, roofDepth + 0.12, houseMats.trim, 0, wallTop + c.roofRise, 0, 'roof-ridge');

    // 左右檐口梁 + 前后檐口封边。
    box(g, 0.18, 0.18, roofDepth + 0.08, houseMats.trim, -roofHalf, wallTop + 0.02, 0, 'eave-left');
    box(g, 0.18, 0.18, roofDepth + 0.08, houseMats.trim, roofHalf, wallTop + 0.02, 0, 'eave-right');
    box(g, W + O * 2 + 0.12, 0.15, 0.16, houseMats.trim, 0, wallTop + 0.02, D / 2 + E, 'eave-front');
    box(g, W + O * 2 + 0.12, 0.15, 0.16, houseMats.trim, 0, wallTop + 0.02, -D / 2 - E, 'eave-back');
  }

  // 04 · 正门组件，可独立开关并调整宽、高。
  if (c.showDoor) {
    const doorW = c.doorWidth;
    const doorH = c.doorHeight;
    const frontZ = D / 2 + 0.055;
    box(g, doorW, doorH, 0.12, houseMats.door, 0, F + doorH / 2, frontZ, 'front-door');
    box(g, doorW + 0.22, 0.12, 0.16, houseMats.trim, 0, F + doorH + 0.08, frontZ + 0.015, 'door-lintel');
    box(g, 0.12, doorH + 0.14, 0.16, houseMats.trim, -doorW / 2 - 0.06, F + doorH / 2, frontZ + 0.015, 'door-frame-left');
    box(g, 0.12, doorH + 0.14, 0.16, houseMats.trim, doorW / 2 + 0.06, F + doorH / 2, frontZ + 0.015, 'door-frame-right');
    // 门环与门板分缝，避免门只是一个纯色方块。
    const ring = mesh(new THREE.TorusGeometry(0.055, 0.014, 5, 10), houseMats.window, 'door-ring');
    ring.position.set(doorW * 0.28, F + doorH * 0.52, frontZ + 0.075);
    g.add(ring);
  }

  // 05 · 正立面窗格：避开门洞，数量 0–4 可调。
  if (c.showWindows && c.windowCount > 0) {
    const windowW = Math.min(0.62, W * 0.17);
    const windowH = Math.min(0.72, H * 0.34);
    const windowY = F + H * 0.68;
    const frontZ = D / 2 + 0.06;
    const sideSlots = [];
    const perSide = Math.ceil(c.windowCount / 2);
    const minOffset = c.doorWidth / 2 + 0.38 + windowW / 2;
    const maxOffset = Math.max(minOffset, W / 2 - windowW / 2 - 0.12);
    for (let i = 0; i < perSide; i++) {
      const t = perSide <= 1 ? 0.5 : i / (perSide - 1);
      const offset = THREE.MathUtils.lerp(minOffset, maxOffset, t);
      if (offset + windowW / 2 <= W / 2 + 0.02) sideSlots.push(-offset);
      if (offset + windowW / 2 <= W / 2 + 0.02 && sideSlots.length < c.windowCount) sideSlots.push(offset);
    }
    const positions = sideSlots.slice(0, c.windowCount);
    positions.forEach((x, index) => {
      box(g, windowW, windowH, 0.08, houseMats.door, x, windowY, frontZ, `window-dark-${index}`);
      box(g, 0.055, windowH + 0.06, 0.1, houseMats.window, x, windowY, frontZ + 0.055, `window-mullion-v-${index}`);
      box(g, windowW + 0.06, 0.055, 0.1, houseMats.window, x, windowY, frontZ + 0.055, `window-mullion-h-${index}`);
      box(g, windowW + 0.16, 0.08, 0.16, houseMats.trim, x, windowY - windowH / 2 - 0.05, frontZ + 0.02, `window-sill-${index}`);
    });
  }

  // 06 · 前廊立柱：与屋檐和墙体尺寸联动。
  if (c.porch && c.showRoof) {
    const porchZ = D / 2 + E * 0.72;
    const colHeight = Math.max(1.0, H - 0.08);
    for (const x of [-W * 0.39, W * 0.39]) {
      const column = mesh(
        new THREE.CylinderGeometry(0.10, 0.13, colHeight, 8),
        houseMats.trim,
        'porch-column'
      );
      column.position.set(x, F + colHeight / 2, porchZ);
      g.add(column);
      box(g, 0.34, 0.12, 0.34, houseMats.trim, x, F + 0.08, porchZ, 'porch-column-foot');
    }
  }

  // 07 · 台阶与门匾
  box(g, Math.max(1.25, c.doorWidth + 0.5), 0.16, 0.5, houseMats.foundation, 0, 0.08, D / 2 + 0.28, 'front-step');
  if (c.showDoor) {
    box(g, Math.min(0.72, W * 0.22), 0.28, 0.07, houseMats.door, 0, F + H - 0.22, D / 2 + 0.075, 'sign-board');
  }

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

function buildAsset(type, position, name, assetConfig) {
  if (!Object.hasOwn(constructors, type)) return null;
  const factory = constructors[type];
  const root = type === 'house' ? createHouse(assetConfig || {}) : factory();
  root.name = name || `${labels[type] || type} ${objectSerial++}`;
  root.userData.assetType = type;
  root.userData.displayName = labels[type] || type;
  if (position) root.position.set(position.x, position.y, position.z);
  else root.position.set((Math.random() - 0.5) * 5, 0, (Math.random() - 0.5) * 5);
  return root;
}

function createAsset(type, position = null, name = null, assetConfig = null) {
  const root = buildAsset(type, position, name, assetConfig);
  if (!root) return null;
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
function disposeAsset(obj) {
  obj.traverse(child => {
    if (child.geometry) child.geometry.dispose();
  });
  const owned = obj.userData.houseMaterials;
  if (owned) Object.values(owned).forEach(material => material.dispose());
}

function rebuildSelectedHouse(patch = {}) {
  if (!selected || selected.userData.assetType !== 'house') return;
  const old = selected;
  const oldIndex = assetsRoot.children.indexOf(old);
  const config = { ...old.userData.houseConfig, ...patch };
  const replacement = createHouse(config);
  replacement.name = old.name;
  replacement.position.copy(old.position);
  replacement.rotation.copy(old.rotation);
  replacement.scale.copy(old.scale);
  replacement.userData.assetType = 'house';
  replacement.userData.displayName = '中式民居';
  assetsRoot.remove(old);
  assetsRoot.add(replacement);
  // Keep the scene-tree order stable after replacing the procedural geometry.
  const newIndex = assetsRoot.children.indexOf(replacement);
  assetsRoot.children.splice(newIndex, 1);
  assetsRoot.children.splice(Math.max(0, oldIndex), 0, replacement);
  disposeAsset(old);
  selectObject(replacement);
  if (selectionHelper) selectionHelper.update();
  setStatus('建筑参数已更新');
}

function syncHouseControls() {
  if (!selected || selected.userData.assetType !== 'house') return;
  const c = selected.userData.houseConfig || DEFAULT_HOUSE_CONFIG;
  document.querySelectorAll('[data-house-param]').forEach(input => {
    const key = input.dataset.houseParam;
    if (input.type === 'checkbox') input.checked = !!c[key];
    else input.value = c[key];
    const output = document.querySelector(`[data-house-value="${key}"]`);
    if (output) output.textContent = input.type === 'checkbox' ? (input.checked ? '开启' : '关闭') : String(c[key]);
  });
  document.querySelectorAll('[data-house-color]').forEach(input => {
    input.value = c[input.dataset.houseColor] || '#ffffff';
  });
}

function updateSelectedHouseColor(key, color) {
  if (!selected || selected.userData.assetType !== 'house') return;
  selected.userData.houseConfig[key] = color;
  const matKey = ({ wallColor:'wall', roofColor:'roof', trimColor:'trim', foundationColor:'foundation' })[key];
  const material = selected.userData.houseMaterials?.[matKey];
  if (material) material.color.set(color);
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
  if (obj && obj.userData.assetType === 'house') syncHouseControls();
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
  if (selected.userData.assetType === 'house') syncHouseControls();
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
  const assetConfig = type === 'house' ? { ...source.userData.houseConfig } : null;
  const copy = createAsset(type, {x:source.position.x + 2.2, y:source.position.y, z:source.position.z + 1.4}, null, assetConfig);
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
      houseConfig: obj.userData.assetType === 'house' ? { ...obj.userData.houseConfig } : undefined,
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
      if (!Array.isArray(data?.objects)) throw new Error('场景缺少对象列表');
      const isVector = vector => Array.isArray(vector) && vector.length === 3 && vector.every(Number.isFinite);
      const valid = data.objects.every(item => item && typeof item.type === 'string'
        && Object.hasOwn(constructors, item.type)
        && (item.name == null || typeof item.name === 'string')
        && isVector(item.position) && isVector(item.rotation) && isVector(item.scale));
      if (!valid) throw new Error('场景包含未知资产或无效的变换数值');

      const imported = data.objects.map(item => {
        const legacyHouseConfig = item.type === 'house' && !item.houseConfig ? {
          wallColor: item.materials?.wall ? `#${item.materials.wall}` : DEFAULT_HOUSE_CONFIG.wallColor,
          roofColor: item.materials?.roof ? `#${item.materials.roof}` : DEFAULT_HOUSE_CONFIG.roofColor
        } : null;
        const [x, y, z] = item.position;
        const obj = buildAsset(item.type, {x, y, z}, item.name, item.houseConfig || legacyHouseConfig);
        obj.rotation.set(...item.rotation);
        obj.scale.set(...item.scale);
        return obj;
      });
      for (const child of [...assetsRoot.children]) {
        assetsRoot.remove(child);
        disposeAsset(child);
      }
      for (const obj of imported) assetsRoot.add(obj);
      selectObject(imported[0] ?? null);
      focusSelected();
      setStatus('场景已载入');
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
  ['pos-x','position','x'],['pos-y','position','y'],['pos-z','position','z'],
  ['rot-x','rotation','x'],['rot-y','rotation','y'],['rot-z','rotation','z'],
  ['scale-x','scale','x'],['scale-y','scale','y'],['scale-z','scale','z']
];
transformFields.forEach(([id, prop, axis]) => {
  document.getElementById(id).addEventListener('change', e => {
    if (!selected) return;
    const value = Number(e.target.value);
    if (!Number.isFinite(value)) return;
    if (prop === 'rotation') selected.rotation[axis] = THREE.MathUtils.degToRad(value);
    else selected[prop][axis] = prop === 'scale' ? Math.max(0.1, value) : value;
    if (selectionHelper) selectionHelper.update();
  });
});
document.querySelectorAll('[data-house-param]').forEach(input => {
  input.addEventListener('input', e => {
    if (!selected || selected.userData.assetType !== 'house') return;
    const key = e.currentTarget.dataset.houseParam;
    const value = e.currentTarget.type === 'checkbox'
      ? e.currentTarget.checked
      : (e.currentTarget.type === 'range' && key === 'windowCount' ? parseInt(e.currentTarget.value, 10) : Number(e.currentTarget.value));
    const output = document.querySelector(`[data-house-value="${key}"]`);
    if (output) output.textContent = e.currentTarget.type === 'checkbox' ? (value ? '开启' : '关闭') : String(value);
    rebuildSelectedHouse({ [key]: value });
  });
});
document.querySelectorAll('[data-house-color]').forEach(input => {
  input.addEventListener('input', e => updateSelectedHouseColor(e.currentTarget.dataset.houseColor, e.currentTarget.value));
});
document.getElementById('reset-house').addEventListener('click', () => {
  if (selected?.userData.assetType === 'house') rebuildSelectedHouse({ ...DEFAULT_HOUSE_CONFIG });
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
