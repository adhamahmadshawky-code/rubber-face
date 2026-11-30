import * as THREE from './three.module.min.js';
import { buildHead, buildEar, buildEye, buildHair, buildHairLocks, buildNeck, buildShoulders, makeSampler, M, EYES, ss } from './head.js';

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const $ = (id) => document.getElementById(id);

// ---------------------------------------------------------------- renderer
const canvas = $('c');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.08;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 60);
camera.position.set(0, 0.02, 6.6);

// ---------------------------------------------------------------- lights
scene.add(new THREE.HemisphereLight(0xfff2e2, 0x6a5850, 0.55));

const key = new THREE.DirectionalLight(0xfff2e0, 3.3);
key.position.set(2.9, 4.2, 3.0);
scene.add(key);

const fill = new THREE.DirectionalLight(0xc3d2ff, 0.45);
fill.position.set(-3.4, 0.4, 2.4);
scene.add(fill);

const rim = new THREE.DirectionalLight(0xeaf2ff, 3.0);
rim.position.set(-2.0, 2.4, -4.2);
scene.add(rim);

const under = new THREE.DirectionalLight(0xffd9b8, 0.35);
under.position.set(0.6, -2.4, 1.6);
scene.add(under);

// ---------------------------------------------------------------- textures
function noiseNormalTexture() {
  const S = 256;
  const c = document.createElement('canvas'); c.width = c.height = S;
  const ctx = c.getContext('2d');
  const img = ctx.createImageData(S, S);
  const h = new Float32Array(S * S);
  // value noise, three octaves, tiling
  const rnd = (x, y) => {
    const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
    return s - Math.floor(s);
  };
  const vnoise = (x, y) => {
    const xi = Math.floor(x), yi = Math.floor(y);
    const xf = x - xi, yf = y - yi;
    const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
    const a = rnd(xi, yi), b = rnd(xi + 1, yi), cc = rnd(xi, yi + 1), d = rnd(xi + 1, yi + 1);
    return a * (1 - u) * (1 - v) + b * u * (1 - v) + cc * (1 - u) * v + d * u * v;
  };
  for (let y = 0; y < S; y++) {
    for (let x = 0; x < S; x++) {
      let n = 0;
      n += vnoise(x / 8, y / 8) * 0.55;
      n += vnoise(x / 3.1, y / 3.1) * 0.3;
      n += vnoise(x / 1.7, y / 1.7) * 0.15;
      h[y * S + x] = n;
    }
  }
  for (let y = 0; y < S; y++) {
    for (let x = 0; x < S; x++) {
      const l = h[y * S + ((x - 1 + S) % S)], r = h[y * S + ((x + 1) % S)];
      const u = h[((y - 1 + S) % S) * S + x], d = h[((y + 1) % S) * S + x];
      const nx = (l - r) * 2.2, ny = (u - d) * 2.2, nz = 1;
      const len = Math.hypot(nx, ny, nz);
      const i = (y * S + x) * 4;
      img.data[i] = ((nx / len) * 0.5 + 0.5) * 255;
      img.data[i + 1] = ((ny / len) * 0.5 + 0.5) * 255;
      img.data[i + 2] = ((nz / len) * 0.5 + 0.5) * 255;
      img.data[i + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(7, 5);
  return t;
}

function irisTexture() {
  const S = 256;
  const c = document.createElement('canvas'); c.width = c.height = S;
  const ctx = c.getContext('2d');
  const cx = S / 2, cy = S / 2, R = S / 2;
  ctx.fillStyle = '#3b2317';
  ctx.fillRect(0, 0, S, S);
  const g = ctx.createRadialGradient(cx, cy, R * 0.12, cx, cy, R);
  g.addColorStop(0, '#7a4a22');
  g.addColorStop(0.35, '#5d3418');
  g.addColorStop(0.75, '#3a2011');
  g.addColorStop(0.95, '#1b0f08');
  g.addColorStop(1, '#120a05');
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.fill();
  // fibres
  for (let i = 0; i < 900; i++) {
    const a = Math.random() * Math.PI * 2;
    const r0 = R * (0.16 + Math.random() * 0.16);
    const r1 = R * (0.55 + Math.random() * 0.44);
    const light = Math.random() < 0.5;
    ctx.strokeStyle = light ? `rgba(190,140,80,${0.06 + Math.random() * 0.20})` : `rgba(20,10,5,${0.06 + Math.random() * 0.22})`;
    ctx.lineWidth = 0.6 + Math.random() * 1.4;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0);
    ctx.lineTo(cx + Math.cos(a + 0.02) * r1, cy + Math.sin(a + 0.02) * r1);
    ctx.stroke();
  }
  // limbal ring
  const lg = ctx.createRadialGradient(cx, cy, R * 0.72, cx, cy, R);
  lg.addColorStop(0, 'rgba(10,6,3,0)');
  lg.addColorStop(1, 'rgba(10,6,3,0.95)');
  ctx.fillStyle = lg;
  ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.fill();
  // pupil
  ctx.fillStyle = '#08050a';
  ctx.beginPath(); ctx.arc(cx, cy, R * 0.40, 0, Math.PI * 2); ctx.fill();
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function scleraTexture() {
  const S = 256;
  const c = document.createElement('canvas'); c.width = c.height = S;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#f6f2ec';
  ctx.fillRect(0, 0, S, S);
  // faint veins towards the edges
  for (let i = 0; i < 26; i++) {
    const y = Math.random() * S;
    ctx.strokeStyle = `rgba(200,120,120,${0.05 + Math.random() * 0.12})`;
    ctx.lineWidth = 0.5 + Math.random();
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.bezierCurveTo(S * 0.3, y + (Math.random() - 0.5) * 40, S * 0.6, y + (Math.random() - 0.5) * 40, S, y + (Math.random() - 0.5) * 20);
    ctx.stroke();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

// ---------------------------------------------------------------- deform uniforms
const MAXI = 8;
const U = {
  uAnchor: { value: Array.from({ length: MAXI }, () => new THREE.Vector3()) },
  uOffset: { value: Array.from({ length: MAXI }, () => new THREE.Vector3()) },
  uRadius: { value: new Float32Array(MAXI) },
  uWeight: { value: new Float32Array(MAXI) },
  uVol: { value: 0 },
  uRipple: { value: new THREE.Vector3(0, 0, 0) },
  uBlink: { value: 0 }
};

const DEFORM_GLSL = `
uniform vec3 uAnchor[${MAXI}];
uniform vec3 uOffset[${MAXI}];
uniform float uRadius[${MAXI}];
uniform float uWeight[${MAXI}];
uniform float uVol;
uniform vec3 uRipple;
uniform float uBlink;
vec3 fBlink(vec3 p){
  if (uBlink < 0.001) return p;
  for (int s = 0; s < 2; s++){
    float cx = (s == 0) ? -0.285 : 0.285;
    float front = smoothstep(0.30, 0.52, p.z);
    float w = exp(-pow((p.x - cx) / 0.165, 2.0)) * exp(-pow((p.y - 0.145) / 0.105, 2.0)) * front;
    if (w > 0.002){
      float upper = smoothstep(0.10, 0.24, p.y);
      float lower = 1.0 - smoothstep(0.06, 0.17, p.y);
      p.y -= uBlink * (0.105 * upper - 0.030 * lower) * w;
      p.z += uBlink * 0.050 * w;
    }
  }
  return p;
}
vec3 fDeform(vec3 p){
  vec3 d = vec3(0.0);
  for(int i=0;i<${MAXI};i++){
    if (uWeight[i] <= 0.001) continue;
    float r = length(p - uAnchor[i]) / max(uRadius[i], 0.06);
    float f = 1.0 / (1.0 + r*r*r);
    d += uOffset[i] * (f * uWeight[i]);
  }
  vec3 rad = normalize(p + vec3(0.0001, 0.0001, 0.0001));
  float rip = sin(p.y * uRipple.z + uRipple.y) * uRipple.x;
  return fBlink(p + d + rad * (rip + uVol));
}
vec3 fNormal(vec3 p, vec3 n){
  vec3 t1 = normalize(cross(n, vec3(0.0,1.0,0.0)) + vec3(0.0001, 0.0001, 0.0001));
  vec3 t2 = normalize(cross(n, t1));
  float e = 0.016;
  vec3 a1 = fDeform(p + t1*e), a2 = fDeform(p - t1*e);
  vec3 b1 = fDeform(p + t2*e), b2 = fDeform(p - t2*e);
  vec3 nn = normalize(cross(a1-a2, b1-b2));
  return dot(nn, n) < 0.0 ? -nn : nn;
}
`;

function patch(mat) {
  mat.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, U);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\n' + DEFORM_GLSL)
      .replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\n  objectNormal = fNormal(position, objectNormal);')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n  transformed = fDeform(position);');
  };
  mat.customProgramCacheKey = () => 'facedeform';
  return mat;
}

// ---------------------------------------------------------------- materials
const nrm = noiseNormalTexture();
const skinMat = patch(new THREE.MeshPhysicalMaterial({
  vertexColors: true, roughness: 0.52, metalness: 0.0,
  clearcoat: 0.10, clearcoatRoughness: 0.65,
  sheen: 0.35, sheenRoughness: 0.85, sheenColor: new THREE.Color(0xffcbb0),
  normalMap: nrm, normalScale: new THREE.Vector2(0.07, 0.07)
}));
const lipMat = patch(new THREE.MeshPhysicalMaterial({
  color: 0xb0665f, roughness: 0.34, clearcoat: 0.7, clearcoatRoughness: 0.35,
  normalMap: nrm, normalScale: new THREE.Vector2(0.15, 0.15)
}));
const cavityMat = patch(new THREE.MeshStandardMaterial({ color: 0x3a1216, roughness: 0.95 }));
const browMat = patch(new THREE.MeshStandardMaterial({ color: 0x2c1e16, roughness: 0.9 }));
const hairMat = patch(new THREE.MeshPhysicalMaterial({
  color: 0x2e1d14, roughness: 0.82, metalness: 0.0,
  clearcoat: 0.04, clearcoatRoughness: 0.8, side: THREE.DoubleSide,
  normalMap: nrm, normalScale: new THREE.Vector2(0.35, 0.35)
}));
const skinPlain = new THREE.MeshPhysicalMaterial({
  color: 0xf0c4a2, roughness: 0.62, metalness: 0.0,
  clearcoat: 0.10, clearcoatRoughness: 0.65,
  sheen: 0.35, sheenRoughness: 0.85, sheenColor: new THREE.Color(0xffcbb0),
  normalMap: nrm, normalScale: new THREE.Vector2(0.07, 0.07)
});
const neckMat = new THREE.MeshPhysicalMaterial({
  color: 0xe9bb9a, roughness: 0.62, metalness: 0.0, clearcoat: 0.06, clearcoatRoughness: 0.65
});
const collarMat = new THREE.MeshPhysicalMaterial({
  color: 0xe6b394, roughness: 0.66, metalness: 0.0, vertexColors: true,
  clearcoat: 0.05, clearcoatRoughness: 0.7, side: THREE.DoubleSide
});
function eyeTexture() {
  const S = 512;
  const c = document.createElement('canvas'); c.width = c.height = S;
  const ctx = c.getContext('2d');
  const cx = S / 2, cy = S / 2;

  // sclera
  ctx.fillStyle = '#f7f2ec';
  ctx.fillRect(0, 0, S, S);
  let g = ctx.createRadialGradient(cx, cy, S * 0.10, cx, cy, S * 0.52);
  g.addColorStop(0, 'rgba(255,255,255,0)');
  g.addColorStop(0.55, 'rgba(206,176,164,0.16)');
  g.addColorStop(1, 'rgba(150,120,112,0.42)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, S, S);
  // shadow under the upper lid
  g = ctx.createLinearGradient(0, 0, 0, S * 0.55);
  g.addColorStop(0, 'rgba(120,90,80,0.42)');
  g.addColorStop(1, 'rgba(120,90,80,0)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, S, S * 0.55);

  // iris: a tall ellipse because the plate is squashed 2:1 on screen
  const irx = S * 0.195, iry = S * 0.455;
  const ig = ctx.createRadialGradient(cx, cy, iry * 0.16, cx, cy, iry);
  ig.addColorStop(0, '#8a5a2c');
  ig.addColorStop(0.35, '#6a3f1c');
  ig.addColorStop(0.72, '#43260f');
  ig.addColorStop(0.93, '#1d1007');
  ig.addColorStop(1, '#120a05');
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(irx / iry, 1);
  ctx.fillStyle = ig;
  ctx.beginPath(); ctx.arc(0, 0, iry, 0, Math.PI * 2); ctx.fill();
  ctx.restore();

  // fibres
  for (let i = 0; i < 900; i++) {
    const a = Math.random() * Math.PI * 2;
    const r0 = 0.2 + Math.random() * 0.25;
    const r1 = 0.6 + Math.random() * 0.4;
    const light = Math.random() < 0.5;
    ctx.strokeStyle = light ? `rgba(214,164,102,${0.05 + Math.random() * 0.16})` : `rgba(16,8,4,${0.05 + Math.random() * 0.2})`;
    ctx.lineWidth = 0.8 + Math.random() * 1.6;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * r0 * irx, cy + Math.sin(a) * r0 * iry);
    ctx.lineTo(cx + Math.cos(a + 0.04) * r1 * irx, cy + Math.sin(a + 0.04) * r1 * iry);
    ctx.stroke();
  }
  // limbal ring
  ctx.save();
  ctx.translate(cx, cy); ctx.scale(irx / iry, 1);
  const lg = ctx.createRadialGradient(0, 0, iry * 0.80, 0, 0, iry);
  lg.addColorStop(0, 'rgba(10,6,3,0)');
  lg.addColorStop(1, 'rgba(10,6,3,0.92)');
  ctx.fillStyle = lg;
  ctx.beginPath(); ctx.arc(0, 0, iry, 0, Math.PI * 2); ctx.fill();
  ctx.restore();

  // pupil
  ctx.save();
  ctx.translate(cx, cy); ctx.scale(irx / iry, 1);
  ctx.fillStyle = '#07040a';
  ctx.beginPath(); ctx.arc(0, 0, iry * 0.40, 0, Math.PI * 2); ctx.fill();
  ctx.restore();

  // catchlight
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.beginPath();
  ctx.ellipse(cx - irx * 0.42, cy - iry * 0.42, S * 0.030, S * 0.040, -0.3, 0, Math.PI * 2);
  ctx.fill();

  // upper lid line, drawn inside the feather ring so it survives
  ctx.strokeStyle = 'rgba(38,24,18,0.92)';
  ctx.lineWidth = S * 0.038;
  ctx.beginPath();
  ctx.ellipse(cx, cy, S * 0.430, S * 0.430, 0, Math.PI * 1.04, Math.PI * 1.96);
  ctx.stroke();
  // soft lid shadow under it
  const ls = ctx.createLinearGradient(0, cy - S * 0.42, 0, cy - S * 0.05);
  ls.addColorStop(0, 'rgba(70,44,34,0.55)');
  ls.addColorStop(1, 'rgba(70,44,34,0)');
  ctx.fillStyle = ls;
  ctx.fillRect(cx - S * 0.5, cy - S * 0.42, S, S * 0.40);
  // lower lid line, thinner and lighter
  ctx.strokeStyle = 'rgba(70,44,34,0.42)';
  ctx.lineWidth = S * 0.020;
  ctx.beginPath();
  ctx.ellipse(cx, cy, S * 0.430, S * 0.430, 0, Math.PI * 0.16, Math.PI * 0.84);
  ctx.stroke();

  // feather the outer 7% so the plate melts into the skin
  const g2 = ctx.createRadialGradient(cx, cy, S * 0.395, cx, cy, S * 0.50);
  g2.addColorStop(0, 'rgba(0,0,0,0)');
  g2.addColorStop(1, 'rgba(0,0,0,1)');
  ctx.globalCompositeOperation = 'destination-out';
  ctx.fillStyle = g2;
  ctx.fillRect(0, 0, S, S);
  ctx.globalCompositeOperation = 'source-over';

  try { window.__eyeTex = c.toDataURL('image/png'); } catch (e) {}
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
const eyeMat = new THREE.MeshPhysicalMaterial({
  map: eyeTexture(), transparent: true, roughness: 0.50, metalness: 0.0,
  clearcoat: 0.0, specularIntensity: 0.12, specularColor: new THREE.Color(0xcfcfcf),
  depthWrite: false, depthTest: false
});
const scleraMat = new THREE.MeshPhysicalMaterial({
  map: scleraTexture(), color: 0xffffff, roughness: 0.18, clearcoat: 1, clearcoatRoughness: 0.04
});
const irisMat = new THREE.MeshPhysicalMaterial({
  map: irisTexture(), roughness: 0.22, clearcoat: 1, clearcoatRoughness: 0.02
});
const pupilMat = new THREE.MeshBasicMaterial({ color: 0x050307 });

// ---------------------------------------------------------------- head assembly
const headGroup = new THREE.Group();
scene.add(headGroup);

const headGeo = buildHead(224, 168);
const headMesh = new THREE.Mesh(headGeo, skinMat);
headGroup.add(headMesh);
const S = makeSampler(headGeo);

function bake(group) {
  group.updateMatrixWorld(true);
  group.traverse((o) => {
    if (o.isMesh) {
      o.geometry.applyMatrix4(o.matrix);
      o.position.set(0, 0, 0);
      o.quaternion.identity();
      o.scale.set(1, 1, 1);
    }
  });
}

for (const side of [-1, 1]) {
  const ear = buildEar(side);
  ear.traverse((o) => { if (o.isMesh) o.material = skinMat; });
  bake(ear);
  headGroup.add(ear);
}

// mouth line: a thin dark curve so the mouth is not a soft smear
(function () {
  const zc = S.z(0, -0.385);
  const pts = [];
  for (let i = 0; i <= 12; i++) {
    const t = i / 12;
    const x = (t - 0.5) * 0.34;
    const y = -0.385 - 0.004 * Math.cos((t - 0.5) * Math.PI);
    pts.push(new THREE.Vector3(x, y, S.z(x, y) + 0.004));
  }
  const geo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, 0.0052, 6, false);
  const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: 0x8b4a3e, roughness: 0.7 }));
  headGroup.add(m);
})();

function hairNoise() {
  const N = 256;
  const c = document.createElement('canvas'); c.width = c.height = N;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#808080'; ctx.fillRect(0, 0, N, N);
  for (let i = 0; i < 2600; i++) {
    const x = Math.random() * N, y = Math.random() * N;
    const len = 6 + Math.random() * 26;
    const v = Math.random() < 0.5 ? 0 : 255;
    ctx.strokeStyle = `rgba(${v},${v},${v},${0.10 + Math.random() * 0.22})`;
    ctx.lineWidth = 0.7 + Math.random() * 1.3;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + (Math.random() - 0.5) * 3, y + len); ctx.stroke();
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(9, 5);
  return t;
}
hairMat.bumpMap = hairNoise();
hairMat.bumpScale = 0.012;
hairMat.roughness = 0.72;
const hair = new THREE.Mesh(buildHair(), hairMat);
headGroup.add(hair);
const neck = buildNeck();
neck.traverse((o) => { if (o.isMesh) o.material = neckMat; });
bake(neck);
headGroup.add(neck);
const shoulders = buildShoulders();
bake(shoulders);
headGroup.add(shoulders);

// eyes ride the face but never stretch
const eyeGroups = [];
const eyeCenters = {};
for (const side of [-1, 1]) {
  const center = EYES[side < 0 ? 0 : 1].clone();
  eyeCenters[side] = center;
  const eye = buildEye(side, S);
  eye.traverse((o) => { if (o.isMesh) { o.material = eyeMat; o.renderOrder = 6; } });
  if (location.search.includes('dbg')) {
    eye.traverse((o) => { if (o.isMesh) o.material = new THREE.MeshBasicMaterial({ map: eyeMat.map, transparent: true, depthWrite: false, depthTest: false }); });
  }
  eye.userData.rest = new THREE.Vector3(side * M.eyeX, M.eyeY, S.z(side * M.eyeX, M.eyeY));
  headGroup.add(eye);
  eyeGroups.push(eye);

}

// soft shadow on the backdrop
(function () {
  const S = 256;
  const c = document.createElement('canvas'); c.width = c.height = S;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, S / 2);
  g.addColorStop(0, 'rgba(120,80,60,0.30)');
  g.addColorStop(0.55, 'rgba(120,80,60,0.10)');
  g.addColorStop(1, 'rgba(120,80,60,0)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, S, S);
  const tex = new THREE.CanvasTexture(c);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 4.4),
    new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false }));
  m.position.set(0.18, -0.42, -1.25);
  scene.add(m);
})();

// ---------------------------------------------------------------- parts / physics
const PARTS = [
  { id: 'nose', p: new THREE.Vector3(0, -0.08, S.z(0, -0.08) + 0.01), sig: 0.40 },
  { id: 'cheekL', p: new THREE.Vector3(-0.38, -0.20, S.z(-0.38, -0.20)), sig: 0.44 },
  { id: 'cheekR', p: new THREE.Vector3(0.38, -0.20, S.z(0.38, -0.20)), sig: 0.44 },
  { id: 'mouth', p: new THREE.Vector3(0, -0.40, S.z(0, -0.40) + 0.01), sig: 0.32 },
  { id: 'chin', p: new THREE.Vector3(0, -0.72, S.z(0, -0.72)), sig: 0.38 },
  { id: 'earL', p: new THREE.Vector3(-0.70, 0.0, 0.0), sig: 0.30 },
  { id: 'earR', p: new THREE.Vector3(0.70, 0.0, 0.0), sig: 0.30 }
];
const handles = PARTS.map((p, i) => ({
  i, id: p.id, rest: p.p, sig: p.sig,
  off: new THREE.Vector3(), vel: new THREE.Vector3(), target: new THREE.Vector3(),
  grabbed: false, phase: Math.random() * 6.28
}));

// a poke dent uses its own slot
const poke = { off: new THREE.Vector3(), vel: new THREE.Vector3(), anchor: new THREE.Vector3(), life: 0 };

const slosh = { rx: 0, rz: 0, vx: 0, vz: 0 };
const ripple = { amp: 0, phase: 0, freq: 9.5 };
const MAX_PULL = 0.52;

// volume samples for the water feel
const volSamples = (function () {
  const pos = headGeo.attributes.position;
  const nrmA = headGeo.attributes.normal;
  const step = Math.max(1, Math.floor(pos.count / 900));
  const out = [];
  const v = new THREE.Vector3(), n = new THREE.Vector3();
  for (let i = 0; i < pos.count; i += step) {
    v.fromBufferAttribute(pos, i);
    n.fromBufferAttribute(nrmA, i);
    out.push({ p: v.clone(), n: n.clone() });
  }
  return out;
})();

function cpuField(p, out) {
  out.set(0, 0, 0);
  for (let i = 0; i < MAXI; i++) {
    const w = U.uWeight.value[i];
    if (w <= 0.001) continue;
    const r = p.distanceTo(U.uAnchor.value[i]) / Math.max(U.uRadius.value[i], 0.06);
    out.addScaledVector(U.uOffset.value[i], 1.0 / (1.0 + r * r * r) * w);
  }
  return out;
}

const _v = new THREE.Vector3();
const _v2 = new THREE.Vector3();
const _v3 = new THREE.Vector3();
function deformedPoint(p, out) {
  cpuField(p, _v2);
  out.copy(p).add(_v2);
  out.addScaledVector(_v3.copy(p).normalize(), ripple.amp * Math.sin(p.y * ripple.freq + ripple.phase) + U.uVol.value);
  return out;
}

// ---------------------------------------------------------------- sizing
let W = 1, H = 1, DPR = 1, camDist = 6.6;
function resize() {
  W = window.innerWidth; H = window.innerHeight;
  DPR = Math.min(2, window.devicePixelRatio || 1);
  renderer.setSize(W, H, false);
  renderer.setPixelRatio(DPR);
  camera.aspect = W / H;
  const aspect = W / H;
  const frac = aspect > 1.15 ? 0.80 : (aspect > 0.85 ? 0.72 : 0.66);
  const headH = 1.98;
  camDist = headH / (2 * Math.tan((camera.fov * Math.PI / 180) / 2)) / frac;
  camera.position.set(0, 0.06, camDist);
  camera.lookAt(0, 0.04, 0);
  camera.updateProjectionMatrix();
  const fx = $('fx');
  fx.width = Math.round(W * DPR); fx.height = Math.round(H * DPR);
  fx.style.width = W + 'px'; fx.style.height = H + 'px';
}
window.addEventListener('resize', resize);
window.addEventListener('orientationchange', () => setTimeout(resize, 250));

const _p3 = new THREE.Vector3();
function project(p) {
  _p3.copy(p).project(camera);
  return { x: (_p3.x * 0.5 + 0.5) * W, y: (-_p3.y * 0.5 + 0.5) * H };
}

// ---------------------------------------------------------------- game state
const state = {
  mode: 'intro', score: 0, best: 0, timeLeft: 45, streak: 0,
  ring: null, startedAt: 0, shake: 0
};
try { state.best = parseInt(localStorage.getItem('rubberface3d.best') || '0', 10) || 0; } catch (e) { state.best = 0; }

const floaters = [];
const fx = $('fx');
const fxc = fx.getContext('2d');

// ---------------------------------------------------------------- audio
const sfx = (function () {
  let ac = null, on = true;
  function ensure() {
    if (!ac) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ac = new AC();
    }
    if (ac.state === 'suspended') ac.resume();
    return ac;
  }
  function tone(freq, dur, type, vol, slideTo) {
    if (!on) return;
    const a = ensure(); if (!a) return;
    const o = a.createOscillator(), g = a.createGain();
    o.type = type || 'triangle';
    o.frequency.setValueAtTime(freq, a.currentTime);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, a.currentTime + dur);
    g.gain.setValueAtTime(0.0001, a.currentTime);
    g.gain.exponentialRampToValueAtTime(vol || 0.13, a.currentTime + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, a.currentTime + dur);
    o.connect(g); g.connect(a.destination);
    o.start(); o.stop(a.currentTime + dur + 0.02);
  }
  return {
    enable() { ensure(); },
    toggle() { on = !on; if (on) ensure(); return on; },
    isOn() { return on; },
    pluck(s) { tone(150 + Math.min(420, s * 320), 0.22, 'sine', 0.09, 90); },
    hit(streak) {
      const base = 523.25;
      const mult = [1, 1.122, 1.26, 1.335, 1.498][Math.min(4, (streak - 1) % 5)];
      tone(base * mult, 0.13, 'sine', 0.15);
      setTimeout(() => tone(base * mult * 1.5, 0.16, 'sine', 0.11), 70);
    },
    poke() { tone(110, 0.16, 'sine', 0.09, 55); },
    tick() { tone(880, 0.05, 'square', 0.04); },
    over() { tone(392, 0.16, 'sine', 0.13); setTimeout(() => tone(311, 0.24, 'sine', 0.12), 140); }
  };
})();

// ---------------------------------------------------------------- HUD
const elScore = $('score'), elTime = $('time'), elBest = $('best'), elBest2 = $('best2');
const elTimerPill = $('timerpill'), elBar = $('timerbar'), elBarI = elBar.firstElementChild;
function updateHud() {
  elScore.textContent = state.score;
  elBest.textContent = state.best;
  elBest2.textContent = state.best;
}
let lastShownTime = -1;
function updateTimer() {
  const s = Math.max(0, Math.ceil(state.timeLeft));
  if (s !== lastShownTime) {
    lastShownTime = s;
    elTime.textContent = s;
    elTimerPill.classList.toggle('low', s <= 8);
    elBar.classList.toggle('low', s <= 8);
  }
  elBarI.style.width = clamp(state.timeLeft / 45, 0, 1) * 100 + '%';
}

// ---------------------------------------------------------------- input
let dragId = null, dragHandle = null, dragStart = new THREE.Vector3(), dragTarget = new THREE.Vector3();
const ray = new THREE.Raycaster();

function pointerPos(e) {
  const r = canvas.getBoundingClientRect();
  return { x: e.clientX - r.left, y: e.clientY - r.top };
}

function handleScreenPos(h) {
  deformedPoint(h.rest, _v);
  const world = _v.clone().applyMatrix4(headGroup.matrixWorld);
  return project(world);
}

function worldPerPixel() {
  return (2 * Math.tan((camera.fov * Math.PI / 180) / 2) * camDist) / H;
}

canvas.addEventListener('pointerdown', (e) => {
  if (state.mode === 'over') return;
  const p = pointerPos(e);
  let best = -1, bestD = Infinity;
  for (const h of handles) {
    const s = handleScreenPos(h);
    const d = Math.hypot(s.x - p.x, s.y - p.y);
    if (d < bestD) { bestD = d; best = h.i; }
  }
  if (bestD <= 58) {
    const h = handles[best];
    h.grabbed = true;
    dragHandle = h; dragId = e.pointerId;
    dragStart.copy(h.off);
    dragTarget.copy(h.off);
    h._sx = p.x; h._sy = p.y;
    canvas.classList.add('dragging');
    try { canvas.setPointerCapture(e.pointerId); } catch (err) {}
    sfx.pluck(h.off.length());
  } else {
    // poke: dent the face where the finger landed
    const ndc = new THREE.Vector2((p.x / W) * 2 - 1, -(p.y / H) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    const hit = ray.intersectObject(headMesh, false)[0];
    if (hit) {
      poke.anchor.copy(hit.point).applyMatrix4(new THREE.Matrix4().copy(headGroup.matrixWorld).invert());
      poke.off.copy(poke.anchor).normalize().multiplyScalar(-0.16);
      poke.vel.set(0, 0, 0);
      sfx.poke();
    }
  }
  e.preventDefault();
}, { passive: false });

canvas.addEventListener('pointermove', (e) => {
  if (dragHandle === null || e.pointerId !== dragId) return;
  const p = pointerPos(e);
  const wpp = worldPerPixel();
  const dx = (p.x - dragHandle._sx) * wpp;
  const dy = (p.y - dragHandle._sy) * wpp;
  dragHandle._sx = p.x; dragHandle._sy = p.y;
  dragTarget.x += dx;
  dragTarget.y += -dy;
  // a little bulge toward the viewer as the face is stretched out of shape
  const planar = Math.hypot(dragTarget.x, dragTarget.y);
  dragTarget.z = Math.min(0.20, planar * 0.30);
  if (dragTarget.length() > MAX_PULL) dragTarget.setLength(MAX_PULL);
  e.preventDefault();
}, { passive: false });

function endDrag(e) {
  if (dragHandle === null) return;
  if (e && e.pointerId !== dragId) return;
  dragHandle.grabbed = false;
  dragHandle.vel.multiplyScalar(0.8);
  // water kick
  const sp = dragHandle.vel.length();
  ripple.amp = Math.min(0.030, 0.004 + sp * 0.004);
  slosh.vx += dragHandle.vel.y * 0.55;
  slosh.vz -= dragHandle.vel.x * 0.55;
  dragHandle = null; dragId = null;
  canvas.classList.remove('dragging');
  sfx.pluck(0.3);
}
canvas.addEventListener('pointerup', endDrag);
canvas.addEventListener('pointercancel', endDrag);
window.addEventListener('blur', () => endDrag());

// ---------------------------------------------------------------- ring
function ringScreenRadius() {
  const h = project(new THREE.Vector3(0, 0, 0).applyMatrix4(headGroup.matrixWorld));
  const e = project(new THREE.Vector3(0.5, 0, 0).applyMatrix4(headGroup.matrixWorld));
  const r = Math.abs(e.x - h.x);
  return Math.max(24, r * 0.52);
}

function placeRing(hIdx) {
  const h = handles[hIdx];
  // measure from the part's REST spot: that is where a fresh drag starts
  const s = project(h.rest.clone().applyMatrix4(headGroup.matrixWorld));
  const rr = ringScreenRadius();
  // a part can only be pulled MAX_PULL world units; keep the ring well inside that reach
  const reach = project(new THREE.Vector3(MAX_PULL, 0, 0).applyMatrix4(headGroup.matrixWorld)).x
              - project(new THREE.Vector3(0, 0, 0).applyMatrix4(headGroup.matrixWorld)).x;
  const dMin = rr * 1.25, dMax = Math.max(dMin + 4, Math.min(rr * 1.6, reach * 0.72));
  const tryPlace = (margin) => {
    const minY = margin + 76, maxY = H - margin, minX = margin, maxX = W - margin;
    const c = [];
    for (let k = 0; k < 48; k++) {
      const a = (k / 48) * Math.PI * 2 + Math.random() * 0.13;
      const d = dMin + Math.random() * (dMax - dMin);
      const x = s.x + Math.cos(a) * d, y = s.y + Math.sin(a) * d;
      if (x < minX || x > maxX || y < minY || y > maxY) continue;
      c.push({ x, y });
    }
    return c.length ? c[(Math.random() * c.length) | 0] : null;
  };
  const pick = tryPlace(rr + 14) || tryPlace(rr * 0.6) ||
    { x: clamp(s.x + dMin, rr * 0.6, W - rr * 0.6), y: clamp(s.y - dMin, rr * 0.6 + 76, H - rr * 0.6) };
  state.ring = { h: hIdx, x: pick.x, y: pick.y, born: performance.now(), rr };
}

function newRing() {
  // only parts you can actually grab on screen (the ears sit off the edge on narrow phones)
  const ok = [];
  for (const h of handles) {
    const s = project(h.rest.clone().applyMatrix4(headGroup.matrixWorld));
    if (s.x >= 36 && s.x <= W - 36 && s.y >= 90 && s.y <= H - 50) ok.push(h.i);
  }
  const pool = ok.length ? ok : handles.map((h) => h.i);
  let cand = pool.filter((i) => !(state.ring && i === state.ring.h) && i !== state.lastH);
  if (!cand.length) cand = pool;
  const idx = cand[Math.floor(Math.random() * cand.length)];
  state.lastH = idx;
  placeRing(idx);
}

function burst(x, y, n, colors) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2;
    const sp = 60 + Math.random() * 220;
    floaters.push({
      kind: 'dot', x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 40,
      r: 2 + Math.random() * 3.5, life: 0.6 + Math.random() * 0.4, max: 1.0,
      c: colors[(Math.random() * colors.length) | 0]
    });
  }
}

function hitRing(h) {
  const rg = state.ring;
  const s = handleScreenPos(h);
  if (Math.hypot(s.x - rg.x, s.y - rg.y) > rg.rr * 1.15) return;
  state.score++; state.streak++;
  floaters.push({ kind: 'text', x: rg.x, y: rg.y, life: 1, max: 1, text: '+1', c: '#12907f' });
  burst(rg.x, rg.y, 22, ['#1FA79A', '#7BD3C6', '#FF6B6B', '#FFC46B']);
  sfx.hit(state.streak);
  updateHud();
  if (state.streak % 3 === 0 && state.timeLeft > 0) {
    state.timeLeft = Math.min(60, state.timeLeft + 2);
    burst(rg.x, rg.y - 30, 10, ['#1FA79A', '#7BD3C6']);
  }
  state.ring = null;
  setTimeout(() => { if (state.mode === 'play') newRing(); }, 200);
}

// ---------------------------------------------------------------- physics step
let tAcc = 0;
function step(dt) {
  // handles
  for (const h of handles) {
    if (h.grabbed) {
      // heavy follow: the pull lags behind the finger like a water balloon
      const k = 95, c = 17;
      _v.copy(dragTarget).sub(h.off).multiplyScalar(k).addScaledVector(h.vel, -c);
      h.vel.addScaledVector(_v, dt);
      h.off.addScaledVector(h.vel, dt);
    } else {
      const k = 52, c = 5.2; // under-damped: wobbles and settles slowly
      _v.copy(h.off).multiplyScalar(-k).addScaledVector(h.vel, -c);
      h.vel.addScaledVector(_v, dt);
      h.off.addScaledVector(h.vel, dt);
    }
    if (h.off.length() > MAX_PULL) {
      h.off.setLength(MAX_PULL);
      h.vel.multiplyScalar(0.4);
    }
  }

  // drag target reset bookkeeping
  if (dragHandle) {
    dragHandle.target.copy(dragTarget);
  }

  // poke dent
  if (poke.off.length() > 0.0005) {
    _v.copy(poke.off).multiplyScalar(-70).addScaledVector(poke.vel, -9);
    poke.vel.addScaledVector(_v, dt);
    poke.off.addScaledVector(poke.vel, dt);
    if (poke.off.length() < 0.0008) { poke.off.set(0, 0, 0); poke.vel.set(0, 0, 0); }
  }

  // hand the current field to the shader
  for (let i = 0; i < handles.length; i++) {
    U.uAnchor.value[i].copy(handles[i].rest);
    U.uOffset.value[i].copy(handles[i].off);
    U.uRadius.value[i] = handles[i].sig;
    U.uWeight.value[i] = 1;
  }
  U.uAnchor.value[7].copy(poke.anchor);
  U.uOffset.value[7].copy(poke.off);
  U.uRadius.value[7] = 0.22;
  U.uWeight.value[7] = poke.off.length() > 0.0005 ? 1 : 0;

  // volume conservation: an outward pull pushes the rest of the face in a touch
  let dv = 0, area = 0;
  for (const s of volSamples) {
    cpuField(s.p, _v);
    dv += _v.dot(s.n);
    area += 1;
  }
  U.uVol.value = clamp(-(dv / Math.max(1, area)) * 0.55, -0.02, 0.02);

  // whole-head slosh
  let fx2 = 0, fy = 0;
  for (const h of handles) { fx2 += h.off.x; fy += h.off.y; }
  const tq = 0.9;
  slosh.vz += (-34 * slosh.rz - 5.0 * slosh.vz - fx2 * tq) * dt;
  slosh.vx += (-34 * slosh.rx - 5.0 * slosh.vx + fy * tq) * dt;
  slosh.rz += slosh.vz * dt;
  slosh.rx += slosh.vx * dt;
  headGroup.rotation.z = slosh.rz * 0.16;
  headGroup.rotation.x = slosh.rx * 0.12;
  headGroup.position.x = -fx2 * 0.05;
  headGroup.position.y = -fy * 0.04;

  // ripple decay
  ripple.phase += dt * ripple.freq;
  ripple.amp *= Math.exp(-dt * 1.6);
  if (ripple.amp < 0.0002) ripple.amp = 0;
  U.uRipple.value.set(ripple.amp, ripple.phase, ripple.freq);

  // eyes ride the face without stretching
  headGroup.updateMatrixWorld();
  U.uBlink.value = eyeGroups[0] ? (eyeGroups[0].userData.blink || 0) : 0;
  for (const eye of eyeGroups) {
    const rest = eye.userData.rest;
    deformedPoint(rest, _v);
    eye.position.copy(_v).sub(rest);

  }
}

// ---------------------------------------------------------------- drawing overlay
function drawFx(t) {
  if (window.__still) state.ring = null;
  fxc.setTransform(DPR, 0, 0, DPR, 0, 0);
  fxc.clearRect(0, 0, W, H);
  const rg = state.ring;
  if (rg) {
    const h = handles[rg.h];
    const s = handleScreenPos(h);
    const pulse = 0.5 + 0.5 * Math.sin(t * 5.2);
    fxc.save();
    fxc.setLineDash([7, 9]);
    fxc.lineWidth = 2;
    fxc.strokeStyle = 'rgba(31,167,154,' + (0.25 + pulse * 0.22) + ')';
    fxc.beginPath(); fxc.moveTo(s.x, s.y); fxc.lineTo(rg.x, rg.y); fxc.stroke();
    fxc.restore();

    fxc.save();
    fxc.shadowColor = 'rgba(31,167,154,.45)';
    fxc.shadowBlur = 14;
    fxc.beginPath();
    fxc.arc(rg.x, rg.y, rg.rr * (1 + pulse * 0.06), 0, Math.PI * 2);
    fxc.lineWidth = 3;
    fxc.strokeStyle = 'rgba(31,167,154,' + (0.72 + pulse * 0.28) + ')';
    fxc.stroke();
    fxc.restore();
  }
  for (let i = floaters.length - 1; i >= 0; i--) {
    const f = floaters[i];
    f.life -= 1 / 60;
    if (f.life <= 0) { floaters.splice(i, 1); continue; }
    if (f.kind === 'dot') {
      f.x += f.vx / 60; f.y += f.vy / 60; f.vy += 240 / 60;
      fxc.globalAlpha = Math.max(0, f.life / f.max);
      fxc.fillStyle = f.c;
      fxc.beginPath(); fxc.arc(f.x, f.y, f.r, 0, Math.PI * 2); fxc.fill();
      fxc.globalAlpha = 1;
    } else {
      fxc.globalAlpha = Math.max(0, Math.min(1, f.life * 1.6));
      fxc.fillStyle = f.c;
      fxc.font = '800 ' + Math.round(W * 0.055) + 'px "Cairo",system-ui,sans-serif';
      fxc.textAlign = 'center';
      fxc.textBaseline = 'middle';
      fxc.fillText(f.text, f.x, f.y - (1 - f.life) * 60);
      fxc.globalAlpha = 1;
    }
  }
}

// ---------------------------------------------------------------- loop
let last = performance.now(), booted = false;
let clock = 0;
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  clock += dt;

  step(dt);

  // idle life
  headGroup.position.y += Math.sin(clock * 1.1) * 0.004;
  headGroup.rotation.y = Math.sin(clock * 0.5) * 0.05 + slosh.rz * 0.3;

  // blink timer
  for (const eye of eyeGroups) {
    eye.userData.blinkT = (eye.userData.blinkT ?? (2 + Math.random() * 3)) - dt;
    if (eye.userData.blinkT <= 0) {
      eye.userData.blinkPhase = (eye.userData.blinkPhase ?? -1);
      if (eye.userData.blinkPhase < 0) {
        eye.userData.blinkPhase = 0;
      }
    }
    if ((eye.userData.blinkPhase ?? -1) >= 0) {
      eye.userData.blinkPhase += dt;
      const bp = eye.userData.blinkPhase;
      const dur = 0.16;
      eye.userData.blink = bp < dur / 2 ? bp / (dur / 2) : 1 - (bp - dur / 2) / (dur / 2);
      if (bp > dur) {
        eye.userData.blinkPhase = -1;
        eye.userData.blink = 0;
        eye.userData.blinkT = 2.4 + Math.random() * 3.6;
      }
    } else {
      eye.userData.blink = 0;
    }
    // eyes look toward the finger a little
    if (dragHandle) {
      const s = handleScreenPos(dragHandle);
      eye.rotation.y = clamp((s.x - W / 2) / W * 0.5, -0.16, 0.16);
      eye.rotation.x = clamp((s.y - H * 0.45) / H * 0.4, -0.12, 0.12);
    } else {
      eye.rotation.y *= 0.92; eye.rotation.x *= 0.92;
    }
  }

  // game clock
  if (state.mode === 'play') {
    state.timeLeft -= dt;
    if (state.timeLeft <= 0) {
      state.timeLeft = 0;
      endRound();
    }
    updateTimer();
    if (state.ring) {
      const th = handles[state.ring.h];
      const s = handleScreenPos(th);
      if (Math.hypot(s.x - state.ring.x, s.y - state.ring.y) < state.ring.rr * 1.05) hitRing(th);
    }
  }

  drawFx(clock);
  renderer.render(scene, camera);

  if (!booted) {
    booted = true;
    $('boot').classList.add('gone');
    setTimeout(() => $('boot').remove(), 600);
  }
  requestAnimationFrame(frame);
}

// ---------------------------------------------------------------- round flow
function startRound() {
  state.mode = 'play';
  state.score = 0; state.streak = 0; state.timeLeft = 45;
  updateHud(); updateTimer();
  $('intro').classList.remove('on');
  $('over').classList.remove('on');
  state.ring = null;
  newRing();
  sfx.enable();
}
function endRound() {
  state.mode = 'over';
  state.ring = null;
  const isBest = state.score > state.best;
  if (isBest) {
    state.best = state.score;
    try { localStorage.setItem('rubberface3d.best', String(state.best)); } catch (e) {}
  }
  $('finalScore').textContent = state.score;
  $('newbest').classList.toggle('on', isBest && state.score > 0);
  updateHud();
  $('over').classList.add('on');
  sfx.over();
}

$('start').addEventListener('click', startRound);
$('again').addEventListener('click', startRound);
$('reset').addEventListener('click', () => {
  for (const h of handles) { h.off.set(0, 0, 0); h.vel.set(0, 0, 0); }
  ripple.amp = 0; slosh.rx = slosh.rz = slosh.vx = slosh.vz = 0;
});
$('mute').addEventListener('click', () => {
  const on = sfx.toggle();
  $('mute').textContent = on ? '🔊' : '🔇';
});

resize();
updateHud();
requestAnimationFrame(frame);

// expose a little state for automated checks
window.__game = { state, handles, startRound, endRound, handleScreenPos, camera, headGroup };
