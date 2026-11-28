import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';

/* ------------------------------------------------------------------ *
 *  Pelican on a bicycle — a small seaside daydream in three.js
 * ------------------------------------------------------------------ */

const canvas = document.querySelector('#scene');
const renderer = new THREE.WebGLRenderer({
  canvas,
  antialias: true,
  alpha: true,
  powerPreference: 'high-performance',
});
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 0.96;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const scene = new THREE.Scene();
scene.fog = new THREE.Fog(0xecc9a1, 26, 78);

const camera = new THREE.PerspectiveCamera(34, window.innerWidth / window.innerHeight, 0.1, 200);
const controls = new OrbitControls(camera, renderer.domElement);
controls.target.set(0.35, 2.5, 0);
controls.enableDamping = true;
controls.dampingFactor = 0.055;
controls.enablePan = false;
controls.minDistance = 5;
controls.maxDistance = 18;
controls.minPolarAngle = 0.45;
controls.maxPolarAngle = Math.PI / 2 - 0.035;
controls.rotateSpeed = 0.62;
controls.zoomSpeed = 0.75;
controls.autoRotate = false;

const HOME_CAMERA = new THREE.Vector3(3.4, 3.55, 10.0);

function frameCamera() {
  const aspect = window.innerWidth / window.innerHeight;
  camera.fov = aspect < 0.9 ? 45 : aspect < 1.25 ? 39 : 34;
  camera.aspect = aspect;
  camera.position.copy(HOME_CAMERA);
  if (aspect < 0.8) camera.position.set(6.4, 4.1, 11.4);
  camera.updateProjectionMatrix();
  controls.target.set(0.35, 2.5, 0);
  controls.update();
}
frameCamera();

/* ------------------------------------------------------------------ *
 *  Palette + material helpers
 * ------------------------------------------------------------------ */

const C = {
  cream: 0xf3e7d1,
  shell: 0xe8dac0,
  featherShadow: 0xcfc2a9,
  beak: 0xea8f2c,
  beakDeep: 0xce6e19,
  pouch: 0xf2a33a,
  leg: 0xe18b34,
  teal: 0x2f7d75,
  tealDeep: 0x1e5e59,
  coral: 0xe4634d,
  saddle: 0x7f5239,
  tire: 0x263431,
  brass: 0xd8ad62,
  basket: 0xc3995f,
  grass: 0x8aa965,
  grassDeep: 0x72945b,
  path: 0xebc994,
  sea: 0x5fa6ac,
  white: 0xfffaf0,
  ink: 0x1d3a34,
};

function material(color, opts = {}) {
  return new THREE.MeshStandardMaterial({
    color,
    roughness: 0.78,
    metalness: 0,
    ...opts,
  });
}

const M = {
  cream: material(C.cream, { roughness: 0.82 }),
  shell: material(C.shell, { roughness: 0.9, side: THREE.DoubleSide }),
  featherShadow: material(C.featherShadow, { roughness: 0.94, side: THREE.DoubleSide }),
  beak: material(C.beak, { roughness: 0.52, emissive: 0xc9640c, emissiveIntensity: 0.35 }),
  beakDeep: material(C.beakDeep, { roughness: 0.62 }),
  pouch: material(C.pouch, { roughness: 0.62, emissive: 0xe98a16, emissiveIntensity: 0.42 }),
  leg: material(C.leg, { roughness: 0.7 }),
  teal: material(C.teal, { roughness: 0.38, metalness: 0.25 }),
  tealDeep: material(C.tealDeep, { roughness: 0.42, metalness: 0.22 }),
  coral: material(C.coral, { roughness: 0.8, side: THREE.DoubleSide }),
  saddle: material(C.saddle, { roughness: 0.62 }),
  tire: material(C.tire, { roughness: 0.9 }),
  brass: material(C.brass, { roughness: 0.28, metalness: 0.7 }),
  basket: material(C.basket, { roughness: 0.92 }),
  ink: material(C.ink, { roughness: 0.7 }),
  eye: material(0x171d1b, { roughness: 0.3 }),
  white: material(C.white, { roughness: 0.8 }),
};

const _up = new THREE.Vector3(0, 1, 0);
const _dir = new THREE.Vector3();

function addMesh(parent, geometry, mat, position = [0, 0, 0], rotation = [0, 0, 0], scale = [1, 1, 1]) {
  const mesh = new THREE.Mesh(geometry, mat);
  mesh.position.set(...position);
  mesh.rotation.set(...rotation);
  mesh.scale.set(...scale);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

function sphere(parent, radius, mat, position, scale = [1, 1, 1], segments = 20) {
  return addMesh(
    parent,
    new THREE.SphereGeometry(radius, segments, Math.round(segments * 0.7)),
    mat,
    position,
    [0, 0, 0],
    scale,
  );
}

function cylinderBetween(parent, start, end, radius, mat, radialSegments = 10) {
  const a = new THREE.Vector3(...start);
  const b = new THREE.Vector3(...end);
  const length = a.distanceTo(b);
  const geo = new THREE.CylinderGeometry(radius, radius, length, radialSegments, 1);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.copy(a).add(b).multiplyScalar(0.5);
  mesh.quaternion.setFromUnitVectors(_up, _dir.copy(b).sub(a).normalize());
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

function makeBone(radiusTop, radiusBottom, mat, segments = 9) {
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(radiusTop, radiusBottom, 1, segments, 1), mat);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

function taper(parent, height, radiusTop, radiusBottom, mat, position, rotation = [0, 0, 0], scale = [1, 1, 1]) {
  return addMesh(parent, new THREE.CylinderGeometry(radiusTop, radiusBottom, height, 12), mat, position, rotation, scale);
}

/* ------------------------------------------------------------------ *
 *  Sky, light, sea and land
 * ------------------------------------------------------------------ */

// A soft painted sun far behind the ocean.
function makeGlowTexture(inner = 'rgba(255,247,210,1)', mid = 'rgba(255,205,124,.72)') {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(128, 128, 0, 128, 128, 128);
  g.addColorStop(0, inner);
  g.addColorStop(0.16, inner);
  g.addColorStop(0.38, mid);
  g.addColorStop(1, 'rgba(255,196,130,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 256);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

const sunGroup = new THREE.Group();
sunGroup.position.set(-1.8, 10.4, -48);
const sunGlow = new THREE.Sprite(
  new THREE.SpriteMaterial({
    map: makeGlowTexture(),
    color: 0xfff1c8,
    transparent: true,
    depthWrite: false,
    fog: false,
    opacity: 0.55,
  }),
);
sunGlow.scale.set(12.5, 12.5, 1);
sunGroup.add(sunGlow);
const sunCore = new THREE.Sprite(
  new THREE.SpriteMaterial({
    map: makeGlowTexture('rgba(255,255,247,1)', 'rgba(255,232,188,.58)'),
    color: 0xfff9e8,
    transparent: true,
    depthWrite: false,
    fog: false,
  }),
);
sunCore.scale.set(4.8, 4.8, 1);
sunGroup.add(sunCore);
scene.add(sunGroup);

const hemi = new THREE.HemisphereLight(0xcae5f4, 0x78694d, 0.9);
scene.add(hemi);

const key = new THREE.DirectionalLight(0xffdfae, 2.25);
key.position.set(8, 13, 10);
key.castShadow = true;
key.shadow.mapSize.set(2048, 2048);
key.shadow.camera.left = -8;
key.shadow.camera.right = 8;
key.shadow.camera.top = 9;
key.shadow.camera.bottom = -4;
key.shadow.camera.near = 1;
key.shadow.camera.far = 40;
key.shadow.bias = -0.0007;
key.shadow.normalBias = 0.025;
key.target.position.set(0, 1.4, 0);
scene.add(key, key.target);

const rim = new THREE.DirectionalLight(0xff9c61, 1.35);
rim.position.set(-9, 7, -12);
rim.target.position.set(0, 2, 0);
scene.add(rim, rim.target);

const fill = new THREE.DirectionalLight(0xb7dcf1, 0.6);
fill.position.set(-5, 4, 9);
scene.add(fill);

// Sea.
const sea = addMesh(
  scene,
  new THREE.PlaneGeometry(170, 85, 1, 1),
  material(C.sea, { roughness: 0.3, metalness: 0.12 }),
  [0, -0.22, -49],
  [-Math.PI / 2, 0, 0],
  [1, 1, 1],
);
sea.receiveShadow = false;
sea.castShadow = false;

// A glint path on the water, made from lazy little ribbons.
const waterGlints = new THREE.Group();
for (let i = 0; i < 26; i++) {
  const x = 13.5 + (Math.random() - 0.5) * 17 + (i % 3) * 0.4;
  const z = -12 - Math.random() * 31;
  const w = 0.6 + Math.random() * 3.6;
  const glint = addMesh(
    waterGlints,
    new THREE.PlaneGeometry(w, 0.045),
    new THREE.MeshBasicMaterial({
      color: 0xffecc4,
      transparent: true,
      opacity: 0.16 + Math.random() * 0.28,
      depthWrite: false,
      fog: true,
    }),
    [x, -0.17, z],
    [-Math.PI / 2, 0, 0],
  );
  glint.castShadow = false;
  glint.receiveShadow = false;
  glint.userData.phase = Math.random() * Math.PI * 2;
  glint.userData.baseOpacity = glint.material.opacity;
}
scene.add(waterGlints);

// Long shoreline band.
addMesh(
  scene,
  new THREE.PlaneGeometry(150, 2.2, 1, 1),
  material(0xe6c898, { roughness: 1 }),
  [0, -0.09, -8.2],
  [-Math.PI / 2, 0, 0],
);

// Meadow.
const meadow = addMesh(
  scene,
  new THREE.PlaneGeometry(120, 44, 1, 1),
  material(C.grass, { roughness: 1 }),
  [0, -0.13, 12.4],
  [-Math.PI / 2, 0, 0],
);
meadow.receiveShadow = true;

// A few soft uneven fields in the distance. The rider only ever travels
// a short way, so these are made long enough to line the whole ride.
const fieldMats = [material(0x87a964, { roughness: 1 }), material(0x9fba75, { roughness: 1 })];
for (let i = 0; i < 6; i++) {
  const field = addMesh(
    scene,
    new THREE.CircleGeometry(7 + i * 1.2, 28),
    fieldMats[i % 2],
    [-25 + i * 11, -0.08 + i * 0.003, 20 + (i % 2) * 7],
    [-Math.PI / 2, 0, 0],
    [4.2, 0.36, 1],
  );
  field.castShadow = false;
}

/* Distant islands and lighthouse. */
function island(x, z, sx, sy, sz, color) {
  const group = new THREE.Group();
  const hill = addMesh(
    group,
    new THREE.IcosahedronGeometry(1, 1),
    material(color, { roughness: 1, flatShading: true }),
    [0, 0, 0],
    [0, 0, 0],
    [sx, sy, sz],
  );
  hill.castShadow = false;
  hill.receiveShadow = false;
  group.position.set(x, -0.35, z);
  scene.add(group);
  return group;
}
island(-18, -39, 15, 4.4, 7, 0x91a98b);
island(-7, -49, 10, 2.6, 5, 0xa6b6a0);
island(19, -55, 18, 3, 8, 0xb0bda8);

const lighthouse = new THREE.Group();
lighthouse.position.set(-14.8, 2.9, -35);
island(-14.8, -35, 4.3, 1.8, 3.1, 0x7d917c);
const towerMat = new THREE.MeshStandardMaterial({ color: 0xf4ead5, roughness: 0.9 });
const stripeMat = new THREE.MeshStandardMaterial({ color: 0xd9604c, roughness: 0.8 });
const tower = addMesh(lighthouse, new THREE.CylinderGeometry(0.36, 0.57, 3.2, 12), towerMat, [0, 1.6, 0]);
addMesh(lighthouse, new THREE.CylinderGeometry(0.4, 0.45, 0.55, 12), stripeMat, [0, 2.4, 0]);
addMesh(lighthouse, new THREE.CylinderGeometry(0.48, 0.48, 0.12, 12), material(0x354c45), [0, 3.25, 0]);
addMesh(lighthouse, new THREE.CylinderGeometry(0.31, 0.36, 0.62, 8), material(0xffedb7, { emissive: 0xffc66c, emissiveIntensity: 0.5 }), [0, 3.58, 0]);
addMesh(lighthouse, new THREE.ConeGeometry(0.43, 0.46, 12), stripeMat, [0, 4.05, 0]);
const lamp = addMesh(lighthouse, new THREE.SphereGeometry(0.2, 12, 8), new THREE.MeshBasicMaterial({ color: 0xffd27a }), [0, 3.6, 0]);
tower.castShadow = false;
lamp.castShadow = false;
lighthouse.traverse((o) => { if (o.isMesh) o.castShadow = false; });
scene.add(lighthouse);

/* A little sailboat far out at sea. */
const boats = [];
function makeSailboat(x, z, scale, yaw) {
  const boat = new THREE.Group();
  const hullMat = material(0xc8614d, { roughness: 0.7 });
  const sailMat = material(0xfff3dd, { roughness: 0.9, side: THREE.DoubleSide, flatShading: true });
  const hull = addMesh(boat, new THREE.CapsuleGeometry(0.18, 0.7, 3, 8), hullMat, [0, 0.1, 0], [0, 0, Math.PI / 2], [1, 1.1, 0.5]);
  hull.castShadow = false;
  addMesh(boat, new THREE.CylinderGeometry(0.025, 0.035, 1.55, 5), material(0x7e5c3c), [0, 0.95, 0]).castShadow = false;
  const sailShape = new THREE.Shape();
  sailShape.moveTo(0, 0);
  sailShape.lineTo(0.95, 0);
  sailShape.quadraticCurveTo(0.55, 0.7, 0, 1.45);
  sailShape.closePath();
  const sail = addMesh(boat, new THREE.ShapeGeometry(sailShape, 8), sailMat, [0.02, 0.4, 0], [0, 0, 0]);
  sail.castShadow = false;
  const jibShape = new THREE.Shape();
  jibShape.moveTo(0, 0);
  jibShape.lineTo(-0.62, 0);
  jibShape.quadraticCurveTo(-0.28, 0.6, 0, 1.1);
  jibShape.closePath();
  addMesh(boat, new THREE.ShapeGeometry(jibShape, 8), sailMat, [-0.03, 0.48, 0.03], [0, 0, 0]).castShadow = false;
  boat.position.set(x, -0.18, z);
  boat.rotation.y = yaw;
  boat.scale.setScalar(scale);
  boat.userData = { baseY: -0.18, phase: Math.random() * 6 };
  scene.add(boat);
  boats.push(boat);
}
makeSailboat(7.2, -23.5, 0.78, 0.35);
makeSailboat(-16.5, -31, 0.5, -0.28);

/* Clouds. */
const cloudMat = new THREE.MeshStandardMaterial({ color: 0xfff5e5, roughness: 1, flatShading: true });
const clouds = [];
function makeCloud(x, y, z, scale) {
  const cloud = new THREE.Group();
  const puffData = [
    [-1.2, 0, 0, 1.1], [-0.2, 0.32, 0.05, 1.45], [1.05, -0.05, 0, 0.95],
    [0.35, -0.2, 0.15, 1.2], [-0.85, -0.3, -0.2, 0.8],
  ];
  puffData.forEach(([px, py, pz, s]) => {
    const puff = addMesh(cloud, new THREE.IcosahedronGeometry(1, 1), cloudMat, [px, py, pz], [0, 0, 0], [s * 1.3, s * 0.6, s]);
    puff.castShadow = false;
    puff.receiveShadow = false;
  });
  cloud.position.set(x, y, z);
  cloud.scale.setScalar(scale);
  cloud.userData.speed = 0.11 + Math.random() * 0.08;
  cloud.userData.baseX = x;
  cloud.userData.range = 7 + Math.random() * 8;
  scene.add(cloud);
  clouds.push(cloud);
}
makeCloud(-24, 12, -36, 1.15);
makeCloud(-8, 15.5, -46, 0.8);
makeCloud(17, 14, -42, 1.3);
makeCloud(30, 10.8, -34, 0.72);
makeCloud(-34, 8.8, -31, 0.55);

/* ------------------------------------------------------------------ *
 *  Path — individually placed stone slabs with a gentle curve
 * ------------------------------------------------------------------ */

/* ------------------------------------------------------------------ *
 *  The road loop
 *
 *  The pelican rides in place while the seaside scrolls underneath, so
 *  the afternoon never runs out. Slabs, curbs, flowers, grass, stones
 *  and trees live in "road space": `ax` is their absolute distance along
 *  the path, `lateral` their offset to the side. Every frame each item is
 *  placed at its absolute position minus the distance ridden, and loops
 *  back to the far side once it slips behind the rider — seamless,
 *  because the path itself repeats every ROAD_SPAN units.
 * ------------------------------------------------------------------ */

const ROAD_SPAN = 60;
const RIDE_SPEED = 2.9; // world units ridden per second
const WHEEL_RADIUS = 0.86;
const GEAR_RATIO = 1.35; // wheel turns per crank turn
const PATH_WAVE = (Math.PI * 2) / ROAD_SPAN;

let rideDistance = 0;

function pathZ(x) {
  return Math.sin(x * PATH_WAVE) * 0.85 + Math.sin(x * PATH_WAVE * 3) * 0.2;
}
function pathSlope(x) {
  return (
    Math.cos(x * PATH_WAVE) * 0.85 * PATH_WAVE +
    Math.cos(x * PATH_WAVE * 3) * 0.2 * PATH_WAVE * 3
  );
}
// Yaw about +y that turns a slab — or the bike — along the path.
function pathYaw(x) {
  return -Math.atan(pathSlope(x));
}

const roadMeshes = [];
const roadInstanced = [];

function addRoadMesh(mesh, ax, lateral, { y = 0, facesPath = false } = {}) {
  roadMeshes.push({ mesh, ax, lateral, y, facesPath });
  return mesh;
}

function addRoadInstanced(mesh, items) {
  // The instance matrices move every frame, so the bounding sphere
  // computed at build time would cull things that are now off-screen —
  // or, worse, hide the whole patch just as it slides into view.
  mesh.frustumCulled = false;
  roadInstanced.push({ mesh, items });
  return mesh;
}

// Bring an item back round when it leaves the loop behind or ahead.
function wrapRoadX(item) {
  const half = ROAD_SPAN / 2;
  if (item.ax - rideDistance < -half) item.ax += ROAD_SPAN;
  else if (item.ax - rideDistance > half) item.ax -= ROAD_SPAN;
  return item.ax - rideDistance;
}

const roadDummy = new THREE.Object3D();

function updateRoad(dt) {
  // The path repeats every ROAD_SPAN, so the odometer can roll over too
  // and keep the arithmetic exact however long the page stays open.
  rideDistance = (rideDistance + dt * RIDE_SPEED) % ROAD_SPAN;
  const baseZ = pathZ(rideDistance);

  for (const item of roadMeshes) {
    const x = wrapRoadX(item);
    item.mesh.position.set(x, item.y, pathZ(item.ax) - baseZ + item.lateral);
    if (item.facesPath) item.mesh.rotation.y = pathYaw(item.ax);
  }

  for (const { mesh, items } of roadInstanced) {
    for (let i = 0; i < items.length; i++) {
      const item = items[i];
      const x = wrapRoadX(item);
      roadDummy.position.set(x, item.y, pathZ(item.ax) - baseZ + item.lateral);
      roadDummy.quaternion.copy(item.quat);
      roadDummy.scale.copy(item.scale);
      roadDummy.updateMatrix();
      mesh.setMatrixAt(i, roadDummy.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  }

  // The rider turns into the bends and leans a little as it goes.
  const yaw = pathYaw(rideDistance);
  bike.rotation.y = yaw;
  bike.rotation.x = -yaw * 0.22;
}

const pathGroup = new THREE.Group();
const slabGeo = new THREE.BoxGeometry(1.02, 0.055, 2.75);
const slabCount = Math.round(ROAD_SPAN / 1.06);
for (let i = 0; i < slabCount; i++) {
  const ax = -ROAD_SPAN / 2 + i * (ROAD_SPAN / slabCount);
  const shade = 0.92 + ((Math.sin(i * 12.3) + 1) / 2) * 0.1;
  const color = new THREE.Color(C.path).multiplyScalar(shade);
  const slab = addMesh(
    pathGroup,
    slabGeo,
    material(color, { roughness: 0.98 }),
    [ax, -0.005, pathZ(ax)],
    [0, pathYaw(ax), 0],
  );
  slab.castShadow = false;
  addRoadMesh(slab, ax, 0, { y: -0.005, facesPath: true });
}
scene.add(pathGroup);

// Path curbs: tiny pale stones.
for (let i = 0; i < slabCount; i += 2) {
  const ax = -ROAD_SPAN / 2 + i * (ROAD_SPAN / slabCount);
  [-1.56, 1.56].forEach((side, index) => {
    const stone = addMesh(
      scene,
      new THREE.DodecahedronGeometry(0.12 + (index ? 0.01 : 0), 0),
      material(0xd8b985, { roughness: 1, flatShading: true }),
      [ax, 0.08, pathZ(ax) + side],
      [Math.random(), Math.random(), Math.random()],
      [1.1, 0.6, 0.8],
    );
    stone.castShadow = false;
    addRoadMesh(stone, ax, side, { y: 0.08 });
  });
}

/* ------------------------------------------------------------------ *
 *  Grass, flowers, pebbles
 * ------------------------------------------------------------------ */

let seed = 0;
function rand() {
  seed = (seed * 16807 + 17) % 2147483647;
  return (seed - 1) / 2147483646;
}

const flowerColors = [0xf2a35c, 0xf5d16d, 0xf4e3c1, 0xd47b74, 0xbba5cc];
const flowerSpots = [];
for (let i = 0; i < 90; i++) {
  const ax = -18 + rand() * 36;
  const lateral = -6.5 + rand() * 18;
  if (Math.abs(lateral) < 1.8) continue;
  flowerSpots.push({ ax, lateral, s: 0.7 + rand() * 0.9, color: flowerColors[Math.floor(rand() * flowerColors.length)] });
}

const stemGeo = new THREE.CylinderGeometry(0.012, 0.018, 0.26, 4);
const stemMat = material(0x5f814f, { roughness: 1 });
const flowerHeadGeo = new THREE.DodecahedronGeometry(0.075, 0);
const stems = new THREE.InstancedMesh(stemGeo, stemMat, flowerSpots.length);
const heads = new THREE.InstancedMesh(flowerHeadGeo, material(0xffffff, { roughness: 0.9, flatShading: true }), flowerSpots.length);
const dummy = new THREE.Object3D();
const stemRoad = [];
const headRoad = [];
flowerSpots.forEach((p, i) => {
  const y = 0.02;
  stemRoad.push({ ax: p.ax, lateral: p.lateral, y: y + 0.13 * p.s, quat: new THREE.Quaternion(), scale: new THREE.Vector3(p.s, p.s, p.s) });
  dummy.rotation.set(0, rand() * Math.PI, (rand() - 0.5) * 0.2);
  stemRoad[i].quat.setFromEuler(dummy.rotation);

  headRoad.push({ ax: p.ax, lateral: p.lateral, y: y + 0.27 * p.s, quat: new THREE.Quaternion(), scale: new THREE.Vector3(p.s, p.s, p.s) });
  dummy.rotation.set(rand() * 2, rand() * 2, rand() * 2);
  headRoad[i].quat.setFromEuler(dummy.rotation);

  heads.setColorAt(i, new THREE.Color(p.color));
});
stems.castShadow = false;
heads.castShadow = false;
heads.receiveShadow = true;
scene.add(stems, heads);
addRoadInstanced(stems, stemRoad);
addRoadInstanced(heads, headRoad);

const grassGeo = new THREE.ConeGeometry(0.045, 0.42, 3);
const grassRoad = [];
const grassCount = 360;
for (let i = 0; i < grassCount; i++) {
  const ax = -26 + rand() * 52;
  const lateral = -7 + rand() * 25;
  const quat = new THREE.Quaternion();
  let scale;
  let y;
  if (Math.abs(lateral) < 1.7) {
    scale = new THREE.Vector3(0.001, 0.001, 0.001);
    y = 0;
  } else {
    const s = 0.55 + rand() * 1.1;
    quat.setFromEuler(new THREE.Euler((rand() - 0.5) * 0.35, rand() * Math.PI, (rand() - 0.5) * 0.4));
    scale = new THREE.Vector3(0.65 + rand() * 0.7, s, 0.65 + rand() * 0.7);
    y = 0.18 * s;
  }
  grassRoad.push({ ax, lateral, y, quat, scale });
}
const grass = new THREE.InstancedMesh(grassGeo, material(0x6f9254, { roughness: 1, flatShading: true }), grassCount);
grass.castShadow = false;
grass.receiveShadow = true;
scene.add(grass);
addRoadInstanced(grass, grassRoad);

// A handful of bigger stones near the path.
for (let i = 0; i < 22; i++) {
  const side = i % 2 ? 1 : -1;
  const ax = -15 + rand() * 30;
  const lateral = side * (2 + rand() * 3.5);
  const stone = addMesh(
    scene,
    new THREE.DodecahedronGeometry(0.12 + rand() * 0.2, 0),
    material(rand() > 0.5 ? 0xb7ac92 : 0x9d9b82, { roughness: 1, flatShading: true }),
    [ax, 0.03, pathZ(ax) + lateral],
    [rand() * 2, rand() * 2, rand() * 2],
    [1, 0.45, 0.8],
  );
  stone.castShadow = false;
  addRoadMesh(stone, ax, lateral, { y: 0.03 });
}

/* ------------------------------------------------------------------ *
 *  Background trees
 * ------------------------------------------------------------------ */

const trunkMat = material(0x73523c, { roughness: 1 });
const leafMats = [
  material(0x557f57, { roughness: 1, flatShading: true }),
  material(0x688d5f, { roughness: 1, flatShading: true }),
  material(0x47735a, { roughness: 1, flatShading: true }),
];

const windTrees = [];
function makeTree(ax, lateral, height, spread, tint = 0) {
  const tree = new THREE.Group();
  const trunkH = height * 0.56;
  addMesh(tree, new THREE.CylinderGeometry(0.09, 0.16, trunkH, 7), trunkMat, [0, trunkH / 2, 0]);
  const crown = new THREE.Group();
  crown.position.y = trunkH * 0.9;
  const blobs = [
    [0, 0.3, 0, 0.98], [-0.55, -0.18, 0.1, 0.72], [0.52, -0.08, -0.05, 0.78],
    [-0.18, -0.5, -0.2, 0.66], [0.3, 0.55, 0.18, 0.58],
  ];
  blobs.forEach(([bx, by, bz, s]) => {
    const blob = addMesh(
      crown,
      new THREE.IcosahedronGeometry(1, 1),
      leafMats[tint % leafMats.length],
      [bx * spread, by * spread + spread * 0.8, bz * spread],
      [rand() * 0.3, rand() * 0.4, rand() * 0.3],
      [s * spread, s * spread * 0.82, s * spread],
    );
    blob.castShadow = true;
    blob.receiveShadow = true;
  });
  tree.add(crown);
  tree.userData.phase = rand() * Math.PI * 2;
  scene.add(tree);
  windTrees.push(tree);
  addRoadMesh(tree, ax, lateral, { y: -0.1 });
  return tree;
}
makeTree(7.6, -11.2, 4.0, 1.25, 1);
makeTree(11.6, -13.6, 2.8, 0.9, 0);
makeTree(-18.2, -12.5, 2.6, 0.8, 2);
makeTree(-26.4, -14.8, 3.4, 1.05, 1);
makeTree(20.8, -10.4, 3.1, 1.0, 2);
makeTree(-6.5, -16.9, 3.7, 1.1, 0);
makeTree(26.2, -15.6, 2.7, 0.85, 1);

// Seagulls.
const gulls = [];
function makeGull(x, y, z, scale, speed, radius, phase) {
  const gull = new THREE.Group();
  const bodyMat = material(0xfbf3e4, { roughness: 0.9 });
  const wingMat = material(0xf6edda, { roughness: 0.9, side: THREE.DoubleSide });
  const body = addMesh(gull, new THREE.SphereGeometry(0.14, 10, 7), bodyMat, [0, 0, 0], [0, 0, 0], [1.7, 0.65, 0.7]);
  const beak = addMesh(gull, new THREE.ConeGeometry(0.035, 0.16, 5), material(0xe6a23c), [0.3, -0.015, 0], [0, 0, -Math.PI / 2]);
  body.castShadow = false;
  beak.castShadow = false;
  const wings = [];
  [-1, 1].forEach((s) => {
    const pivot = new THREE.Group();
    pivot.position.set(0, 0.03, s * 0.04);
    const wing = addMesh(pivot, new THREE.PlaneGeometry(0.62, 0.22), wingMat, [0.2, 0, s * 0.27], [Math.PI / 2, 0, s * 0.12]);
    wing.castShadow = false;
    wings.push(pivot);
    gull.add(pivot);
  });
  gull.position.set(x, y, z);
  gull.scale.setScalar(scale);
  gull.userData = { speed, radius, phase, baseY: y, wings };
  scene.add(gull);
  gulls.push(gull);
}
makeGull(0, 7, -13, 1.2, 0.22, 7, 0);
makeGull(0, 8.7, -23, 0.85, 0.17, 10, 2.2);
makeGull(0, 6.2, -8, 0.7, 0.25, 4.5, 4.4);

/* ------------------------------------------------------------------ *
 *  Bicycle
 * ------------------------------------------------------------------ */

const bike = new THREE.Group();
bike.position.y = 0.02;
scene.add(bike);

const wheelCenters = {
  rear: new THREE.Vector3(-1.48, 0.9, 0),
  front: new THREE.Vector3(1.48, 0.9, 0),
};
const wheelRadius = 0.86;

function makeWheel(center, withCrankCog = false) {
  const wheel = new THREE.Group();
  wheel.position.copy(center);

  addMesh(wheel, new THREE.TorusGeometry(wheelRadius, 0.065, 8, 44), M.tire);
  addMesh(wheel, new THREE.TorusGeometry(wheelRadius - 0.065, 0.026, 6, 40), material(0xe6d7bd, { roughness: 0.8 }));
  addMesh(wheel, new THREE.TorusGeometry(wheelRadius - 0.15, 0.023, 5, 36), M.brass);

  const spokeMat = material(0xd9dfd5, { roughness: 0.4, metalness: 0.55 });
  for (let i = 0; i < 16; i++) {
    const angle = (i / 16) * Math.PI * 2;
    const inner = new THREE.Vector3(Math.cos(angle) * 0.12, Math.sin(angle) * 0.12, 0);
    const outer = new THREE.Vector3(Math.cos(angle) * (wheelRadius - 0.15), Math.sin(angle) * (wheelRadius - 0.15), 0);
    const spoke = cylinderBetween(wheel, inner.toArray(), outer.toArray(), 0.0075, spokeMat, 4);
    spoke.castShadow = false;
  }
  addMesh(wheel, new THREE.CylinderGeometry(0.11, 0.11, 0.2, 12), M.brass, [0, 0, 0], [Math.PI / 2, 0, 0]);
  addMesh(wheel, new THREE.CylinderGeometry(0.045, 0.045, 0.32, 8), material(0x4b5550, { metalness: 0.6, roughness: 0.4 }), [0, 0, 0], [Math.PI / 2, 0, 0]);

  if (withCrankCog) {
    addMesh(wheel, new THREE.TorusGeometry(0.13, 0.025, 5, 16), M.brass);
  }

  bike.add(wheel);
  return wheel;
}

const rearWheel = makeWheel(wheelCenters.rear, true);
const frontWheel = makeWheel(wheelCenters.front, false);

// Fenders — cream arcs floating just above the tyres.
function makeFender(center, startAngle, length) {
  const fender = addMesh(
    bike,
    new THREE.TorusGeometry(wheelRadius + 0.09, 0.045, 6, 28, length),
    material(0xf0dfc0, { roughness: 0.6, metalness: 0.08 }),
    [center.x, center.y, center.z],
    [0, 0, startAngle],
  );
  fender.scale.z = 1.8;
  return fender;
}
makeFender(wheelCenters.rear, Math.PI * 0.2, Math.PI * 0.7);
makeFender(wheelCenters.front, Math.PI * 0.15, Math.PI * 0.7);

// Frame geometry.
const frame = new THREE.Group();
bike.add(frame);
const crank = new THREE.Vector3(0, 0.84, 0);
const seatCluster = new THREE.Vector3(-0.43, 1.95, 0);
const headTop = new THREE.Vector3(0.96, 1.83, 0);
const headBottom = new THREE.Vector3(1.17, 1.25, 0);
const seatTop = new THREE.Vector3(-0.53, 2.16, 0);

const tubeR = 0.048;
cylinderBetween(frame, wheelCenters.rear.toArray(), crank.toArray(), tubeR * 0.8, M.teal);
cylinderBetween(frame, crank.toArray(), headBottom.toArray(), tubeR, M.teal);
cylinderBetween(frame, wheelCenters.rear.toArray(), seatCluster.toArray(), tubeR * 0.8, M.teal);
cylinderBetween(frame, seatCluster.toArray(), headTop.toArray(), tubeR * 0.9, M.teal);
cylinderBetween(frame, crank.toArray(), seatCluster.toArray(), tubeR * 0.9, M.tealDeep);
cylinderBetween(frame, seatCluster.toArray(), seatTop.toArray(), 0.035, M.brass);
cylinderBetween(frame, headTop.toArray(), headBottom.toArray(), 0.058, M.tealDeep);
cylinderBetween(frame, headBottom.toArray(), wheelCenters.front.toArray(), 0.036, M.teal);
// rear dropout struts
cylinderBetween(frame, wheelCenters.rear.toArray(), [-1.38, 0.99, 0.15], 0.021, M.brass, 6);
cylinderBetween(frame, wheelCenters.rear.toArray(), [-1.38, 0.99, -0.15], 0.021, M.brass, 6);

// Chainring + chain.
const chainring = new THREE.Group();
chainring.position.copy(crank);
bike.add(chainring);
addMesh(chainring, new THREE.TorusGeometry(0.28, 0.035, 7, 28), M.brass);
for (let i = 0; i < 5; i++) {
  const a = (i / 5) * Math.PI * 2;
  addMesh(chainring, new THREE.CylinderGeometry(0.018, 0.018, 0.05, 5), M.brass, [Math.cos(a) * 0.2, Math.sin(a) * 0.2, 0.03], [Math.PI / 2, 0, 0]);
}
addMesh(chainring, new THREE.CylinderGeometry(0.055, 0.055, 0.16, 10), M.brass, [0, 0, 0], [Math.PI / 2, 0, 0]);
cylinderBetween(bike, [0, 1.1, 0.045], [-1.48, 1.0, 0.045], 0.012, material(0x5c625b, { metalness: 0.7, roughness: 0.45 }), 5);
cylinderBetween(bike, [0, 0.58, 0.045], [-1.48, 0.8, 0.045], 0.012, material(0x5c625b, { metalness: 0.7, roughness: 0.45 }), 5);

// Saddle.
const saddle = new THREE.Group();
saddle.position.set(-0.55, 2.19, 0);
addMesh(saddle, new THREE.SphereGeometry(1, 20, 12), M.saddle, [0, 0, 0], [0, 0, 0], [0.38, 0.1, 0.22]);
addMesh(saddle, new THREE.SphereGeometry(1, 16, 10), M.saddle, [0.23, -0.005, 0], [0, 0, 0], [0.24, 0.075, 0.12]);
addMesh(saddle, new THREE.CylinderGeometry(0.035, 0.045, 0.18, 8), M.brass, [0, -0.1, 0]);
bike.add(saddle);

// Rear rack.
const rack = new THREE.Group();
bike.add(rack);
[-0.3, 0.3].forEach((z) => {
  cylinderBetween(rack, [-1.35, 1.02, z], [-1.35, 1.38, z], 0.018, M.brass, 6);
  cylinderBetween(rack, [-1.35, 1.38, z], [-0.48, 1.6, z * 0.65], 0.018, M.brass, 6);
  cylinderBetween(rack, [-1.35, 1.38, z], [-0.75, 1.37, z * 0.8], 0.016, M.brass, 6);
});
cylinderBetween(rack, [-1.35, 1.38, -0.3], [-1.35, 1.38, 0.3], 0.016, M.brass, 6);
addMesh(rack, new THREE.BoxGeometry(0.52, 0.04, 0.56), M.brass, [-0.95, 1.36, 0]);

// Handlebar.
const handlebarCurve = new THREE.CatmullRomCurve3([
  new THREE.Vector3(1.13, 2.2, 0.46),
  new THREE.Vector3(1.03, 2.23, 0.25),
  new THREE.Vector3(1.01, 2.23, 0),
  new THREE.Vector3(1.03, 2.23, -0.25),
  new THREE.Vector3(1.13, 2.2, -0.46),
]);
addMesh(bike, new THREE.TubeGeometry(handlebarCurve, 24, 0.036, 8, false), M.brass);
cylinderBetween(bike, [0.98, 2.22, 0], [0.96, 1.9, 0], 0.035, material(0x4e5953, { metalness: 0.55, roughness: 0.4 }), 8);
[-1, 1].forEach((s) => {
  addMesh(bike, new THREE.CylinderGeometry(0.05, 0.05, 0.17, 10), M.saddle, [1.135, 2.2, s * 0.44], [Math.PI / 2, 0, 0]);
});

// A little brass bell.
const bell = new THREE.Group();
bell.position.set(0.94, 2.27, 0.25);
addMesh(bell, new THREE.CylinderGeometry(0.012, 0.012, 0.08, 5), M.brass, [0, -0.03, 0]);
addMesh(bell, new THREE.SphereGeometry(0.09, 14, 8, 0, Math.PI * 2, 0, Math.PI * 0.62), material(0xf2c96e, { metalness: 0.75, roughness: 0.2 }), [0, 0.01, 0]);
addMesh(bell, new THREE.SphereGeometry(0.025, 8, 6), M.brass, [0, 0.1, 0]);
addMesh(bell, new THREE.BoxGeometry(0.1, 0.015, 0.02), material(0x8d6a35, { metalness: 0.6, roughness: 0.3 }), [0.06, 0.055, 0], [0, 0, -0.25]);
bike.add(bell);

// Wicker basket on the front.
const basket = new THREE.Group();
basket.position.set(1.36, 1.72, 0);
bike.add(basket);
addMesh(basket, new THREE.BoxGeometry(0.76, 0.05, 0.62), M.basket, [0, -0.24, 0]);
const slatMat = material(0xb48a54, { roughness: 0.95 });
for (let side = -1; side <= 1; side += 2) {
  for (let i = 0; i < 6; i++) {
    const z = -0.28 + i * 0.112;
    addMesh(basket, new THREE.BoxGeometry(0.035, 0.44, 0.035), slatMat, [side * 0.36, -0.01, z], [0.05 * side, 0, 0]);
  }
  for (let i = 0; i < 2; i++) {
    addMesh(basket, new THREE.BoxGeometry(0.045, 0.045, 0.6), slatMat, [side * 0.36, -0.16 + i * 0.3, 0]);
  }
}
for (let i = -2; i <= 2; i++) {
  addMesh(basket, new THREE.BoxGeometry(0.045, 0.045, 0.62), slatMat, [i * 0.15, -0.2, 0]);
  addMesh(basket, new THREE.BoxGeometry(0.045, 0.045, 0.62), slatMat, [i * 0.15, 0.06, 0]);
  addMesh(basket, new THREE.BoxGeometry(0.045, 0.42, 0.035), slatMat, [i * 0.15, -0.08, 0.3]);
  addMesh(basket, new THREE.BoxGeometry(0.045, 0.42, 0.035), slatMat, [i * 0.15, -0.08, -0.3]);
}
cylinderBetween(bike, [1.1, 1.98, 0.24], [1.34, 1.9, 0.24], 0.012, M.brass, 5);
cylinderBetween(bike, [1.1, 1.98, -0.24], [1.34, 1.9, -0.24], 0.012, M.brass, 5);

// Today's catch — a fish in the basket.
const fish = new THREE.Group();
fish.position.set(0.02, 0.09, 0.06);
fish.rotation.set(0.15, -0.15, -0.48);
fish.scale.setScalar(0.72);
const fishMat = material(0x7faebc, { roughness: 0.42, metalness: 0.18 });
const fishBelly = material(0xd8e7df, { roughness: 0.55 });
addMesh(fish, new THREE.SphereGeometry(1, 16, 10), fishMat, [0, 0, 0], [0, 0, 0], [0.3, 0.095, 0.07]);
addMesh(fish, new THREE.SphereGeometry(1, 12, 8), fishBelly, [0.01, -0.02, 0.025], [0, 0, 0], [0.26, 0.05, 0.035]);
const tail = new THREE.Shape();
tail.moveTo(0, 0);
tail.lineTo(-0.17, 0.15);
tail.lineTo(-0.13, 0);
tail.lineTo(-0.17, -0.15);
tail.closePath();
const tailGeo = new THREE.ExtrudeGeometry(tail, { depth: 0.015, bevelEnabled: false });
addMesh(fish, tailGeo, fishMat, [-0.28, 0, 0]);
addMesh(fish, new THREE.SphereGeometry(0.035, 8, 6), M.eye, [0.23, 0.03, 0.05]);
addMesh(fish, new THREE.SphereGeometry(0.013, 6, 4), M.white, [0.245, 0.042, 0.075]);
const fin = addMesh(fish, new THREE.ConeGeometry(0.05, 0.12, 4), fishMat, [0.02, 0.1, 0], [0, 0, 0.25]);
fin.scale.z = 0.4;
basket.add(fish);

// A tiny baguette beside the fish.
const baguette = new THREE.Group();
baguette.position.set(-0.05, 0.2, -0.17);
baguette.rotation.set(0, 0.15, -0.9);
addMesh(baguette, new THREE.CapsuleGeometry(0.055, 0.46, 3, 8), material(0xd49b55, { roughness: 0.85 }), [0, 0, 0]);
for (let i = 0; i < 3; i++) {
  addMesh(baguette, new THREE.BoxGeometry(0.03, 0.09, 0.1), material(0xf0c27a), [-0.1 + i * 0.1, 0.04, 0.01], [0, 0, 0.55]);
}
basket.add(baguette);

// Crank arms and pedals.
const crankRight = new THREE.Group();
crankRight.position.set(crank.x, crank.y, 0.29);
bike.add(crankRight);
addMesh(crankRight, new THREE.BoxGeometry(0.52, 0.045, 0.04), M.brass, [0.22, 0, 0]);
const pedalRight = new THREE.Group();
pedalRight.position.set(0.46, 0, 0);
crankRight.add(pedalRight);
addMesh(pedalRight, new THREE.BoxGeometry(0.16, 0.04, 0.16), M.ink, [0, 0, 0]);
addMesh(pedalRight, new THREE.BoxGeometry(0.17, 0.02, 0.17), M.brass, [0, -0.028, 0]);

const crankLeft = new THREE.Group();
crankLeft.position.set(crank.x, crank.y, -0.29);
bike.add(crankLeft);
addMesh(crankLeft, new THREE.BoxGeometry(0.52, 0.045, 0.04), M.brass, [0.22, 0, 0]);
const pedalLeft = new THREE.Group();
pedalLeft.position.set(0.46, 0, 0);
crankLeft.add(pedalLeft);
addMesh(pedalLeft, new THREE.BoxGeometry(0.16, 0.04, 0.16), M.ink, [0, 0, 0]);
addMesh(pedalLeft, new THREE.BoxGeometry(0.17, 0.02, 0.17), M.brass, [0, -0.028, 0]);

/* ------------------------------------------------------------------ *
 *  Pelican
 * ------------------------------------------------------------------ */

const rider = new THREE.Group();
rider.position.y = 0;
bike.add(rider);

// Body (two overlapping ovals make a friendly pear shape).
const bodyGroup = new THREE.Group();
bodyGroup.position.set(-0.1, 2.98, 0);
bodyGroup.rotation.z = -0.17;
rider.add(bodyGroup);
sphere(bodyGroup, 1, M.cream, [0, 0, 0], [0.62, 0.74, 0.485], 30);

// Tail feathers.
const tailGroup = new THREE.Group();
tailGroup.position.set(-0.55, 2.96, 0);
tailGroup.rotation.z = 0.05;
rider.add(tailGroup);
function featherGeometry(length, width) {
  const s = new THREE.Shape();
  s.moveTo(0, 0);
  s.bezierCurveTo(length * 0.22, width * 0.58, length * 0.62, width * 0.5, length, 0);
  s.bezierCurveTo(length * 0.62, -width * 0.5, length * 0.22, -width * 0.58, 0, 0);
  return new THREE.ExtrudeGeometry(s, { depth: 0.018, bevelEnabled: false, curveSegments: 4 });
}
const tailFeatherGeo = featherGeometry(0.76, 0.32);
for (let i = 0; i < 5; i++) {
  const f = addMesh(
    tailGroup,
    tailFeatherGeo,
    i % 2 ? M.featherShadow : M.shell,
    [0, 0, 0],
    [0, Math.PI + (i - 2) * 0.22, -0.18 + Math.abs(i - 2) * 0.08],
  );
  f.position.z = (i - 2) * 0.055;
  f.scale.setScalar(0.82 + Math.abs(i - 2) * 0.05);
}

// Neck.
const neckCurve = new THREE.CatmullRomCurve3([
  new THREE.Vector3(0.17, 3.4, 0.02),
  new THREE.Vector3(0.27, 3.65, 0.02),
  new THREE.Vector3(0.35, 3.91, 0.01),
  new THREE.Vector3(0.49, 4.16, 0),
  new THREE.Vector3(0.69, 4.3, 0),
]);
addMesh(rider, new THREE.TubeGeometry(neckCurve, 24, 0.18, 12, false), M.cream);
sphere(rider, 0.23, M.cream, [0.2, 3.48, 0], [1, 1.2, 1], 18);

// Head group.
const headGroup = new THREE.Group();
headGroup.position.set(0.8, 4.34, 0);
headGroup.rotation.z = 0.02;
rider.add(headGroup);
sphere(headGroup, 0.305, M.cream, [0, 0, 0], [1, 0.96, 0.9], 26);
// cheeks
sphere(headGroup, 0.19, M.shell, [0.015, -0.13, 0.1], [1, 0.78, 0.8], 16);

// Beak — a tapered, slightly drooping wedge built ring by ring.
function billGeometry(length, baseWidth, baseHeight, droop) {
  const rings = 9;
  const sides = 10;
  const positions = [];
  const indices = [];
  for (let i = 0; i < rings; i++) {
    const t = i / (rings - 1);
    const x = t * length;
    const y = -0.015 - Math.pow(t, 1.7) * droop;
    const w = baseWidth * (1 - t * 0.7) * (0.54 + 0.46 * Math.sqrt(1 - t * 0.92));
    const h = baseHeight * (1 - t * 0.55) * (0.55 + 0.45 * Math.sqrt(1 - t * 0.9));
    for (let j = 0; j < sides; j++) {
      const a = (j / sides) * Math.PI * 2;
      positions.push(x, y + Math.sin(a) * h, Math.cos(a) * w);
    }
  }
  for (let i = 0; i < rings - 1; i++) {
    for (let j = 0; j < sides; j++) {
      const a = i * sides + j;
      const b = i * sides + ((j + 1) % sides);
      const c = (i + 1) * sides + j;
      const d = (i + 1) * sides + ((j + 1) % sides);
      indices.push(a, b, c, b, d, c);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

const beakGroup = new THREE.Group();
beakGroup.position.set(0.2, -0.035, 0);
beakGroup.rotation.z = -0.015;
headGroup.add(beakGroup);

const upperBill = addMesh(beakGroup, billGeometry(1.2, 0.195, 0.16, 0.21), M.beak);
// Bill ridge.
addMesh(
  beakGroup,
  new THREE.TubeGeometry(
    new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.02, 0.12, 0),
      new THREE.Vector3(0.42, 0.1, 0),
      new THREE.Vector3(0.83, 0.03, 0),
      new THREE.Vector3(1.16, -0.15, 0),
    ]),
    12,
    0.012,
    5,
    false,
  ),
  M.beakDeep,
);

// The pouch: a long, soft hammock beneath the bill.
function pouchGeometry() {
  const rings = 10;
  const sides = 12;
  const positions = [];
  const indices = [];
  const length = 1.06;
  for (let i = 0; i < rings; i++) {
    const t = i / (rings - 1);
    const x = t * length + 0.01;
    const sag = Math.sin(Math.min(1, t * 1.1) * Math.PI) * 0.38;
    const y = -0.11 - sag + Math.pow(t, 1.6) * 0.08;
    const w = 0.225 * Math.sin(Math.min(1, t * 1.1) * Math.PI) ** 0.32 + 0.012;
    const h = 0.14 * Math.sin(Math.min(1, t * 1.1) * Math.PI) ** 0.42 + 0.012;
    for (let j = 0; j < sides; j++) {
      const a = (j / sides) * Math.PI * 2;
      positions.push(x, y + Math.sin(a) * h * 0.7 + Math.cos(a) * 0.008, Math.cos(a) * w);
    }
  }
  for (let i = 0; i < rings - 1; i++) {
    for (let j = 0; j < sides; j++) {
      const a = i * sides + j;
      const b = i * sides + ((j + 1) % sides);
      const c = (i + 1) * sides + j;
      const d = (i + 1) * sides + ((j + 1) % sides);
      indices.push(a, b, c, b, d, c);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}
const pouch = addMesh(beakGroup, pouchGeometry(), M.pouch);
pouch.position.y = -0.04;
// Tip hook.
addMesh(beakGroup, new THREE.ConeGeometry(0.045, 0.16, 6), M.beakDeep, [1.19, -0.25, 0], [0, 0, 2.5]);

// Eyes and brow.
[-1, 1].forEach((s) => {
  sphere(headGroup, 0.059, M.eye, [0.155, 0.06, s * 0.235], [0.7, 1, 0.55], 12);
  sphere(headGroup, 0.019, M.white, [0.188, 0.085, s * 0.263], [1, 1, 0.6], 8);
  const brow = addMesh(
    headGroup,
    new THREE.SphereGeometry(0.09, 10, 6),
    M.shell,
    [0.11, 0.118, s * 0.23],
    [0, 0, 0.18],
    [1.2, 0.25, 0.7],
  );
  brow.castShadow = false;
});

// Helmet.
const helmet = new THREE.Group();
helmet.position.set(-0.01, 0.2, 0);
helmet.rotation.z = -0.02;
headGroup.add(helmet);
const helmetMat = material(0x2b6d6b, { roughness: 0.38, metalness: 0.15 });
const lid = addMesh(
  helmet,
  new THREE.SphereGeometry(0.335, 22, 12, 0, Math.PI * 2, 0, Math.PI * 0.52),
  helmetMat,
  [0, 0, 0],
  [0, 0, 0],
  [1.05, 0.95, 1],
);
lid.castShadow = true;
addMesh(helmet, new THREE.CylinderGeometry(0.35, 0.36, 0.055, 22), M.cream, [0, 0.02, 0]);
// cream racing stripe
addMesh(helmet, new THREE.BoxGeometry(0.5, 0.032, 0.085), M.cream, [0.02, 0.175, 0], [0, 0, -0.24]);
// helmet brim
const brim = addMesh(helmet, new THREE.CylinderGeometry(0.38, 0.38, 0.026, 22, 1, false, 0, Math.PI), M.tealDeep, [0.03, 0.055, 0], [0, 0, -0.1]);
brim.scale.z = 1.02;
// goggles resting on the front
const goggleGroup = new THREE.Group();
goggleGroup.position.set(0.26, 0.165, 0);
goggleGroup.rotation.z = -0.55;
helmet.add(goggleGroup);
[-1, 1].forEach((s) => {
  addMesh(goggleGroup, new THREE.TorusGeometry(0.085, 0.022, 6, 16), material(0x3d3930, { roughness: 0.5 }), [0, 0, s * 0.13], [0, Math.PI / 2, 0]);
  addMesh(goggleGroup, new THREE.CircleGeometry(0.075, 16), material(0xe6b365, { roughness: 0.18, metalness: 0.25, transparent: true, opacity: 0.82 }), [0.003, 0, s * 0.13], [0, Math.PI / 2, 0]);
});
addMesh(goggleGroup, new THREE.BoxGeometry(0.022, 0.04, 0.13), material(0x3d3930, { roughness: 0.55 }), [0, 0, 0]);

// Scarf collar and trailing ribbons.
const scarfMat = material(C.coral, { roughness: 0.88, side: THREE.DoubleSide });
const neckDir = new THREE.Vector3(0.3, 0.75, 0).normalize();
const collar = addMesh(rider, new THREE.TorusGeometry(0.2, 0.06, 8, 18), scarfMat, [0.31, 3.72, 0]);
collar.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), neckDir);
addMesh(rider, new THREE.SphereGeometry(0.09, 10, 8), scarfMat, [0.34, 3.64, 0.19], [1.1, 0.9, 0.8]);
const scarfRoot = new THREE.Vector3(0.34, 3.65, 0.19);
const scarfRibbons = [];

function createScarfRibbon({ width, length, zOffset, phase, taper }) {
  const segments = 22;
  const positions = new Float32Array((segments + 1) * 2 * 3);
  const indices = [];
  for (let i = 0; i < segments; i++) {
    const a = i * 2;
    const b = i * 2 + 1;
    const c = (i + 1) * 2;
    const d = (i + 1) * 2 + 1;
    indices.push(a, c, b, b, c, d);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setIndex(indices);
  const mesh = new THREE.Mesh(geo, scarfMat);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  rider.add(mesh);
  const ribbon = { mesh, geo, segments, width, length, zOffset, phase, taper };
  scarfRibbons.push(ribbon);
  return ribbon;
}

createScarfRibbon({ width: 0.13, length: 1.45, zOffset: 0.0, phase: 0.0, taper: 0.62 });
createScarfRibbon({ width: 0.075, length: 1.08, zOffset: 0.045, phase: 1.7, taper: 0.52 });

// Wings: one wing rests on the handlebar, the near wing is folded
// against the body with its dark flight feathers showing.
const wingMat = material(C.cream, { roughness: 0.88, side: THREE.DoubleSide, flatShading: true });
const wingShadowMat = material(C.shell, { roughness: 0.92, side: THREE.DoubleSide, flatShading: true });
const wingTipMat = material(0x6f7a6c, { roughness: 0.92, side: THREE.DoubleSide, flatShading: true });
const wingTipCreamMat = material(0xd9c8ab, { roughness: 0.9, side: THREE.DoubleSide, flatShading: true });
const wingRoots = [];

function limb(wing, a, b, sx, sy, mat) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(1, 18, 12), mat);
  m.position.copy(a).add(b).multiplyScalar(0.5);
  m.scale.set(sx, sy, sy * 0.64);
  m.quaternion.setFromUnitVectors(new THREE.Vector3(1, 0, 0), _dir.copy(b).sub(a).normalize());
  m.castShadow = true;
  m.receiveShadow = true;
  wing.add(m);
  return m;
}

// The far wing reaches down to the grip.
{
  const side = -1;
  const wing = new THREE.Group();
  const shoulder = new THREE.Vector3(0.03, 3.35, side * 0.43);
  const elbow = new THREE.Vector3(0.68, 2.94, side * 0.56);
  const wrist = new THREE.Vector3(1.14, 2.31, side * 0.41);

  limb(wing, shoulder, elbow, 0.37, 0.15, M.cream);
  limb(wing, elbow, wrist, 0.3, 0.112, M.shell);

  // A couple of cream feathers trailing under the forearm.
  for (let i = 0; i < 2; i++) {
    const f = new THREE.Mesh(featherGeometry(0.46, 0.14), i ? wingShadowMat : wingMat);
    f.position.set(0.8 - i * 0.04, 2.82 - i * 0.02, side * 0.6);
    f.quaternion.setFromUnitVectors(
      new THREE.Vector3(1, 0, 0),
      new THREE.Vector3(-0.94, 0.3 - i * 0.08, side * 0.05).normalize(),
    );
    f.castShadow = true;
    wing.add(f);
  }

  sphere(wing, 0.12, M.cream, [shoulder.x, shoulder.y, shoulder.z], [1.1, 1, 1], 14);
  sphere(wing, 0.098, M.shell, [wrist.x, wrist.y, wrist.z], [1.2, 0.82, 0.9], 12);
  cylinderBetween(wing, [1.1, 2.34, side * 0.43], [1.16, 2.26, side * 0.4], 0.045, M.shell, 6);
  rider.add(wing);
  wingRoots.push({ group: wing, side, folded: false });
}

// The near wing is folded neatly over the ribs.
{
  const side = 1;
  const wing = new THREE.Group();
  const z = 0.545;

  // A soft covert shield.
  const shield = new THREE.Shape();
  shield.moveTo(0.33, 3.36);
  shield.bezierCurveTo(0.25, 3.12, 0.12, 2.92, -0.06, 2.76);
  shield.bezierCurveTo(0.05, 2.58, 0.18, 2.5, 0.35, 2.45);
  shield.bezierCurveTo(0.4, 2.76, 0.4, 3.13, 0.33, 3.36);
  const shieldMesh = new THREE.Mesh(new THREE.ShapeGeometry(shield, 16), wingShadowMat);
  shieldMesh.position.z = z;
  shieldMesh.castShadow = true;
  shieldMesh.receiveShadow = true;
  wing.add(shieldMesh);

  // Four broad flight feathers sweeping toward the tail, with soft
  // grey-green ends instead of hard black points.
  const featherSpecs = [
    [0.29, 2.99, -0.72, -0.45, 0.74, 0.2],
    [0.22, 2.94, -0.62, -0.61, 0.8, 0.2],
    [0.14, 2.89, -0.5, -0.74, 0.74, 0.19],
    [0.05, 2.84, -0.36, -0.84, 0.64, 0.17],
  ];
  featherSpecs.forEach(([baseX, baseY, dx, dy, len, width], i) => {
    const base = new THREE.Vector3(baseX, baseY, z + 0.01 + i * 0.008);
    const dir = new THREE.Vector3(dx, dy, 0).normalize();
    const dark = new THREE.Mesh(featherGeometry(len, width), wingTipMat);
    dark.position.copy(base);
    dark.quaternion.setFromUnitVectors(new THREE.Vector3(1, 0, 0), dir);
    dark.castShadow = true;
    wing.add(dark);

    const cream = new THREE.Mesh(featherGeometry(len * 0.7, width * 0.92), wingTipCreamMat);
    cream.position.copy(base);
    cream.position.z += 0.008;
    cream.quaternion.copy(dark.quaternion);
    cream.castShadow = true;
    wing.add(cream);
  });

  // A few small coverts along the shoulder for a layered look.
  for (let i = 0; i < 3; i++) {
    const f = new THREE.Mesh(featherGeometry(0.3, 0.13), i === 1 ? M.cream : wingMat);
    f.position.set(0.25 - i * 0.02, 3.2 - i * 0.03, z + 0.028 + i * 0.005);
    f.quaternion.setFromUnitVectors(
      new THREE.Vector3(1, 0, 0),
      new THREE.Vector3(-0.8, -0.55, 0).normalize(),
    );
    f.castShadow = true;
    wing.add(f);
  }

  rider.add(wing);
  wingRoots.push({ group: wing, side, folded: true });
}

// Legs.
function makeLeg(side) {
  const leg = new THREE.Group();
  const thigh = makeBone(0.1, 0.058, M.cream, 10);
  const shin = makeBone(0.048, 0.034, M.leg, 8);
  leg.add(thigh, shin);

  const knee = new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 8), M.leg);
  knee.castShadow = true;
  leg.add(knee);

  const hipPuff = new THREE.Mesh(new THREE.SphereGeometry(0.095, 10, 8), M.shell);
  hipPuff.castShadow = true;
  leg.add(hipPuff);

  // A flat, three-toed webbed foot.
  const foot = new THREE.Group();
  for (let i = -1; i <= 1; i++) {
    const toe = new THREE.Mesh(new THREE.ConeGeometry(0.032, 0.19, 4), M.leg);
    toe.rotation.z = -Math.PI / 2;
    toe.rotation.y = i * 0.3;
    toe.position.set(0.08, 0, i * 0.045);
    toe.castShadow = true;
    foot.add(toe);
  }
  const webbing = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.018, 0.15), M.leg);
  webbing.position.x = 0.04;
  webbing.castShadow = true;
  foot.add(webbing);
  const ankle = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 6), M.leg);
  ankle.castShadow = true;
  foot.add(ankle);

  leg.add(foot);
  rider.add(leg);
  return { group: leg, thigh, shin, knee, hipPuff, foot, side };
}
const legs = [makeLeg(-1), makeLeg(1)];
const legState = {
  thighLength: 0.93,
  shinLength: 1.06,
  hip: new THREE.Vector3(-0.13, 2.35, 0.32),
  pedalRadius: 0.46,
};

function solveLeg(side, pedal, bob = 0, phase = 0) {
  const hip = new THREE.Vector3(legState.hip.x, legState.hip.y + bob, side * 0.33);
  // A hand-animated knee track keeps the leg reading like a cheerful
  // cyclist instead of an over-stretched IK scarecrow.
  const knee = new THREE.Vector3(
    hip.x + 0.42 + Math.cos(phase) * 0.07,
    hip.y - 0.66 + Math.sin(phase) * 0.06,
    side * 0.42,
  );
  const target = new THREE.Vector3(pedal.x, pedal.y + 0.025, side * 0.305);
  return { hip, knee, foot: target };
}

function placeBone(mesh, from, to, radius = null) {
  const len = from.distanceTo(to);
  mesh.position.copy(from).add(to).multiplyScalar(0.5);
  mesh.quaternion.setFromUnitVectors(_up, _dir.copy(to).sub(from).normalize());
  mesh.scale.set(radius ? radius : 1, len, radius ? radius : 1);
}

function updateLegs(crankAngle, bob) {
  legs.forEach((leg) => {
    const phase = crankAngle + (leg.side < 0 ? Math.PI : 0);
    const pedal = new THREE.Vector3(
      crank.x + Math.cos(phase) * legState.pedalRadius,
      crank.y + Math.sin(phase) * legState.pedalRadius,
      leg.side * 0.29,
    );
    const solved = solveLeg(leg.side, pedal, bob, phase);
    placeBone(leg.thigh, solved.hip, solved.knee);
    placeBone(leg.shin, solved.knee, solved.foot);
    leg.knee.position.copy(solved.knee);
    leg.hipPuff.position.copy(solved.hip);
    leg.foot.position.copy(solved.foot).add(new THREE.Vector3(0.0, 0.015, 0));
    leg.foot.scale.setScalar(1.35);
    leg.foot.rotation.z = Math.sin(phase) * 0.08;
    leg.foot.rotation.y = leg.side * 0.25;
  });
}

// A very subtle contact shadow keeps the bike glued to the ground.
const shadowTex = (() => {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 128;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(128, 64, 4, 128, 64, 120);
  g.addColorStop(0, 'rgba(49,49,32,.34)');
  g.addColorStop(0.5, 'rgba(49,49,32,.16)');
  g.addColorStop(1, 'rgba(49,49,32,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 128);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
})();
const contactShadow = addMesh(
  scene,
  new THREE.PlaneGeometry(4.2, 1.5),
  new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false, opacity: 0.8 }),
  [0, 0.045, 0],
  [-Math.PI / 2, 0, 0],
);
contactShadow.castShadow = false;

// Pollen / dust motes.
const moteCount = 70;
const moteGeo = new THREE.BufferGeometry();
const motePositions = new Float32Array(moteCount * 3);
const moteSeeds = [];
for (let i = 0; i < moteCount; i++) {
  const x = -6 + Math.random() * 12;
  const y = 0.4 + Math.random() * 5.5;
  const z = -3 + Math.random() * 7;
  motePositions[i * 3] = x;
  motePositions[i * 3 + 1] = y;
  motePositions[i * 3 + 2] = z;
  moteSeeds.push({ x, y, z, p: Math.random() * Math.PI * 2 });
}
moteGeo.setAttribute('position', new THREE.BufferAttribute(motePositions, 3));
const motes = new THREE.Points(
  moteGeo,
  new THREE.PointsMaterial({ color: 0xffedc2, size: 0.045, transparent: true, opacity: 0.75, depthWrite: false }),
);
scene.add(motes);

/* ------------------------------------------------------------------ *
 *  Interaction: bell + reset view
 * ------------------------------------------------------------------ */

let audioCtx = null;
function ringBell() {
  if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  if (audioCtx.state === 'suspended') audioCtx.resume();
  const now = audioCtx.currentTime;
  const gain = audioCtx.createGain();
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(0.25, now + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 1.6);
  gain.connect(audioCtx.destination);
  [1940, 2680, 3520, 4210].forEach((freq, i) => {
    const osc = audioCtx.createOscillator();
    const g = audioCtx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);
    osc.frequency.exponentialRampToValueAtTime(freq * 0.994, now + 1.4);
    g.gain.value = [0.52, 0.26, 0.12, 0.06][i];
    osc.connect(g).connect(gain);
    osc.start(now);
    osc.stop(now + 1.7);
  });

  // A little expanding ring in the 3D world.
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(0.08, 0.11, 28),
    new THREE.MeshBasicMaterial({ color: 0xffd681, transparent: true, opacity: 0.9, side: THREE.DoubleSide, depthWrite: false }),
  );
  ring.position.copy(bell.position);
  ring.position.y += 0.1;
  ring.rotation.x = -Math.PI / 2.8;
  scene.add(ring);
  rings.push({ mesh: ring, age: 0 });

  bellPulse = 1;
  const btn = document.querySelector('#bell');
  btn.classList.remove('ringing');
  void btn.offsetWidth;
  btn.classList.add('ringing');
}
const rings = [];
let bellPulse = 0;

document.querySelector('#bell').addEventListener('click', ringBell);
document.querySelector('#reset').addEventListener('click', () => {
  frameCamera();
  resetTween = 1;
});
let resetTween = 0;

// Rest the pelican for a moment without leaving the scene.
let paused = false;
function setPaused(next) {
  paused = next;
  document.body.classList.toggle('paused', paused);
  document.querySelector('#pause').setAttribute('aria-pressed', String(paused));
  document.querySelector('#pause .label').textContent = paused ? '继续骑行' : '停下来';
}
document.querySelector('#pause').addEventListener('click', () => setPaused(!paused));

window.addEventListener('keydown', (e) => {
  if (e.code === 'Space') {
    e.preventDefault();
    ringBell();
  }
  if (e.code === 'KeyR') {
    frameCamera();
    resetTween = 1;
  }
  if (e.code === 'KeyP') setPaused(!paused);
});

/* ------------------------------------------------------------------ *
 *  Resize
 * ------------------------------------------------------------------ */

window.addEventListener('resize', () => {
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.fov = camera.aspect < 0.9 ? 45 : camera.aspect < 1.25 ? 39 : 34;
  camera.updateProjectionMatrix();
});

/* ------------------------------------------------------------------ *
 *  Animation
 * ------------------------------------------------------------------ */

const clock = new THREE.Clock();
let elapsed = 0;
let crankAngle = 0.2;
let wheelAngle = 0;
let loaded = false;

function updateScarf(time) {
  scarfRibbons.forEach((ribbon, ribbonIndex) => {
    const { geo, segments, width, length, zOffset, phase, taper } = ribbon;
    const positions = geo.attributes.position.array;
    for (let i = 0; i <= segments; i++) {
      const t = i / segments;
      const x = scarfRoot.x - t * length;
      const y = scarfRoot.y - t * 0.1 + Math.sin(time * 6.4 - t * 7.2 + phase) * 0.075 * t;
      const z = scarfRoot.z + zOffset + Math.sin(time * 4.7 - t * 5.8 + phase) * 0.16 * t + t * 0.055;
      const w = width * (1 - taper * t) * (1 + Math.sin(time * 5.4 - t * 6 + phase) * 0.09);
      const twist = Math.sin(time * 3.1 - t * 5.5 + phase) * 0.52 * t;
      const dx = Math.cos(twist) * w;
      const dz = Math.sin(twist) * w;
      const idx = i * 6;
      positions[idx] = x;
      positions[idx + 1] = y + dx;
      positions[idx + 2] = z + dz;
      positions[idx + 3] = x;
      positions[idx + 4] = y - dx;
      positions[idx + 5] = z - dz;
    }
    geo.attributes.position.needsUpdate = true;
    geo.computeVertexNormals();
  });
}

function animate() {
  requestAnimationFrame(animate);
  // The generous cap only exists to stop a hidden tab from lurching when
  // it comes back. A tight cap would quietly make the ride go slower on
  // a slow machine, since the step is what drives the distance travelled.
  const realDt = Math.min(clock.getDelta(), 0.25);
  // Pausing freezes the pelican mid-pedal. The camera, the bell and the
  // reset tween keep working, so you can still look around while it rests.
  const dt = paused ? 0 : realDt;
  elapsed += dt;

  // Rolling resistance keeps the wheels honest: one turn of the wheel
  // covers exactly one circumference of road, and one crank turn is
  // GEAR_RATIO turns of the wheel.
  const distance = dt * RIDE_SPEED;
  wheelAngle += distance / WHEEL_RADIUS;
  crankAngle += distance / WHEEL_RADIUS / GEAR_RATIO;

  updateRoad(dt);

  rearWheel.rotation.z = -wheelAngle;
  frontWheel.rotation.z = -wheelAngle;
  chainring.rotation.z = -crankAngle;

  const bob = Math.sin(crankAngle * 2) * 0.018 + Math.sin(elapsed * 1.7) * 0.006;
  rider.position.y = bob;
  bodyGroup.rotation.z = -0.16 + Math.sin(crankAngle * 2) * 0.012;
  headGroup.rotation.y = Math.sin(elapsed * 0.62) * 0.13 + Math.sin(elapsed * 0.23) * 0.05;
  headGroup.rotation.x = Math.sin(elapsed * 0.7 + 0.8) * 0.028;
  headGroup.rotation.z = 0.02 + Math.sin(elapsed * 1.3) * 0.008;
  pouch.scale.y = 1 + Math.sin(elapsed * 2.1) * 0.025;
  beakGroup.rotation.y = Math.sin(elapsed * 0.62) * 0.07;

  crankRight.rotation.z = -crankAngle;
  crankLeft.rotation.z = -crankAngle + Math.PI;
  pedalRight.rotation.z = crankAngle;
  pedalLeft.rotation.z = crankAngle - Math.PI;
  updateLegs(-crankAngle, bob);

  updateScarf(elapsed);

  wingRoots.forEach(({ group, folded }) => {
    if (folded) {
      group.rotation.z = Math.sin(elapsed * 2.2) * 0.012;
      group.rotation.x = Math.sin(elapsed * 1.4 + 0.6) * 0.01;
    } else {
      group.rotation.z = Math.sin(elapsed * 1.6) * 0.006;
    }
  });

  // Tail flutter.
  tailGroup.rotation.y = Math.sin(elapsed * 2.2) * 0.025;
  tailGroup.rotation.z = 0.05 + Math.sin(elapsed * 1.9) * 0.02;

  // Wind in the distant trees.
  windTrees.forEach((tree, i) => {
    tree.rotation.z = Math.sin(elapsed * 0.7 + i * 1.7) * 0.011;
    tree.rotation.x = Math.sin(elapsed * 0.5 + i * 0.9) * 0.006;
  });

  // Boats bob on the horizon.
  boats.forEach((boat) => {
    boat.position.y = boat.userData.baseY + Math.sin(elapsed * 0.7 + boat.userData.phase) * 0.035;
    boat.rotation.z = Math.sin(elapsed * 0.45 + boat.userData.phase) * 0.025;
  });

  // Clouds drift.
  clouds.forEach((cloud, i) => {
    cloud.position.x += dt * cloud.userData.speed;
    if (cloud.position.x > cloud.userData.baseX + cloud.userData.range) {
      cloud.position.x = cloud.userData.baseX - cloud.userData.range;
    }
    cloud.position.y += Math.sin(elapsed * 0.18 + i * 2) * dt * 0.018;
  });

  // Sea glints.
  waterGlints.children.forEach((glint) => {
    glint.material.opacity = glint.userData.baseOpacity * (0.62 + Math.sin(elapsed * 1.7 + glint.userData.phase) * 0.38);
    glint.position.x += Math.sin(elapsed * 0.2 + glint.userData.phase) * dt * 0.02;
  });

  // Gulls circle lazily.
  gulls.forEach((gull) => {
    const d = gull.userData;
    const a = elapsed * d.speed + d.phase;
    gull.position.x = Math.cos(a) * d.radius;
    gull.position.z = -11 - Math.sin(a) * d.radius * 0.55;
    gull.position.y = d.baseY + Math.sin(elapsed * 0.6 + d.phase) * 0.35;
    gull.rotation.y = -a + Math.PI / 2;
    const flap = Math.sin(elapsed * 8 + d.phase) * 0.6;
    d.wings[0].rotation.z = 0.15 + flap;
    d.wings[1].rotation.z = -0.15 - flap;
  });

  // Motes.
  const pos = motes.geometry.attributes.position.array;
  moteSeeds.forEach((p, i) => {
    pos[i * 3] = p.x + Math.sin(elapsed * 0.25 + p.p) * 0.9;
    pos[i * 3 + 1] = p.y + Math.sin(elapsed * 0.4 + p.p) * 0.35;
    pos[i * 3 + 2] = p.z + Math.cos(elapsed * 0.2 + p.p) * 0.5;
  });
  motes.geometry.attributes.position.needsUpdate = true;

  // Bell pulse. These run on the real step so a bell rung while paused
  // still blooms and fades instead of hanging in the air forever.
  bellPulse *= 1 - realDt * 2.2;
  bell.scale.setScalar(1 + bellPulse * 0.14);
  rings.forEach((r) => {
    r.age += realDt;
    r.mesh.scale.setScalar(1 + r.age * 8);
    r.mesh.material.opacity = Math.max(0, 0.8 - r.age * 1.3);
    r.mesh.position.y += realDt * 0.08;
  });
  for (let i = rings.length - 1; i >= 0; i--) {
    if (rings[i].age > 0.7) {
      scene.remove(rings[i].mesh);
      rings[i].mesh.geometry.dispose();
      rings[i].mesh.material.dispose();
      rings.splice(i, 1);
    }
  }

  // When the reset button is pressed and controls are untouched, ease home.
  if (resetTween > 0) {
    resetTween = Math.max(0, resetTween - dt * 1.25);
    camera.position.lerp(HOME_CAMERA, 0.08);
    controls.target.lerp(new THREE.Vector3(0.35, 2.3, 0), 0.12);
  }

  controls.update();
  renderer.render(scene, camera);

  if (!loaded) {
    loaded = true;
    document.body.classList.add('ready');
  }
}

animate();

// Exposed only for gentle debugging / playful tinkering.
window.__pelican = {
  scene, camera, controls, renderer, rider, legs, wingRoots,
  crankRight, crankLeft, pedalRight, pedalLeft,
  bike, rearWheel, frontWheel, roadMeshes, roadInstanced,
  get rideDistance() { return rideDistance; },
  set rideDistance(v) { rideDistance = v; },
  RIDE_SPEED, ROAD_SPAN,
};

// Pause raf cost when tab is hidden, but keep the scene feeling continuous.
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) clock.getDelta();
});
