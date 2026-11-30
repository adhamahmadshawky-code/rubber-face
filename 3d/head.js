// Procedurally sculpted boy's head — geometry only.
// Head space: y up, +z toward the viewer, chin at y=-1, crown at y=+1.
import * as THREE from './three.module.min.js';

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
export function ss(a, b, x) { let t = (x - a) / (b - a); t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }
function gauss(p, c, s) {
  const dx = (p.x - c[0]) / s[0], dy = (p.y - c[1]) / s[1], dz = (p.z - c[2]) / s[2];
  return Math.exp(-(dx * dx + dy * dy + dz * dz));
}

export const M = {
  brow: 0.275, eyeY: 0.105, eyeX: 0.275, eyeR: 0.150,
  apertureX: 0.166, apertureY: 0.094,
  mouth: -0.40, chin: -0.80, earX: 0.72, earY: 0.0
};

// where the eyeballs sit: 0.078 behind the face surface at the eye
function eyeCentre(side) {
  const dir = new THREE.Vector3(side * M.eyeX, M.eyeY, 1.0).normalize();
  const base = sculptDir(dir);
  return new THREE.Vector3(side * M.eyeX, M.eyeY, base.z - 0.100);
}
export const EYES = [eyeCentre(-1), eyeCentre(1)];

// ---------------------------------------------------------------- sculpt
export function sculptDir(d) {
  const y0 = d.y, z0 = d.z;
  let x = d.x * 0.775, y = y0;
  if (y < 0) y *= 0.95;
  let z = z0 * 0.865;

  x *= 1 - 0.05 * ss(0.45, 1.0, y0);
  const jt = ss(-0.30, -0.95, y0);
  x *= 1 - 0.20 * Math.pow(jt, 1.4);
  z *= 1 - 0.16 * Math.pow(jt, 2.2);
  z *= 1 - 0.08 * ss(0.15, 1.0, z0);
  z -= 0.02 * ss(-0.1, 0.7, y0) * ss(-0.15, -0.9, z0);
  z -= 0.05 * ss(0.35, 0.95, y0) * ss(0.3, 1.0, z0);

  const p = new THREE.Vector3(x, y, z);
  const n = p.clone().normalize();
  const push = (c, s, a, dir) => {
    const w = gauss(p, c, s);
    if (w < 0.0006) return;
    const dd = dir ? new THREE.Vector3(dir[0], dir[1], dir[2]).normalize() : n;
    p.addScaledVector(dd, a * w);
  };

  // brow ridge
  push([0, 0.325, 0.62], [0.38, 0.075, 0.40], 0.060, [0, 0, 1]);
  // eye sockets (deeper, so the lids can hold a real eyeball)
  push([-0.285, 0.135, 0.66], [0.185, 0.125, 0.34], -0.095, [0, 0, 1]);
  push([0.285, 0.135, 0.66], [0.185, 0.125, 0.34], -0.095, [0, 0, 1]);
  // cheekbones
  push([-0.465, -0.03, 0.52], [0.19, 0.14, 0.30], 0.060);
  push([0.465, -0.03, 0.52], [0.19, 0.14, 0.30], 0.060);
  // cheeks
  push([-0.34, -0.24, 0.62], [0.22, 0.17, 0.28], 0.055);
  push([0.34, -0.24, 0.62], [0.22, 0.17, 0.28], 0.055);
  // temples
  push([-0.60, 0.30, 0.22], [0.17, 0.19, 0.26], -0.030);
  push([0.60, 0.30, 0.22], [0.17, 0.19, 0.26], -0.030);
  // nose bridge
  push([0, 0.16, 0.84], [0.045, 0.21, 0.24], 0.100, [0, 0, 1]);
  // nose tip
  push([0, -0.060, 0.90], [0.058, 0.052, 0.17], 0.135, [0, 0, 1]);
  // nostril wings
  push([-0.075, -0.118, 0.86], [0.042, 0.036, 0.13], 0.070, [0, 0, 1]);
  push([0.075, -0.118, 0.86], [0.042, 0.036, 0.13], 0.070, [0, 0, 1]);
  // nostril dents
  push([-0.048, -0.145, 0.90], [0.022, 0.016, 0.09], -0.028, [0, 0, 1]);
  push([0.048, -0.145, 0.90], [0.022, 0.016, 0.09], -0.028, [0, 0, 1]);
  // under the nose
  push([0, -0.205, 0.88], [0.048, 0.026, 0.13], -0.026, [0, 0, 1]);
  // upper lip mound
  push([0, -0.345, 0.84], [0.13, 0.045, 0.17], 0.032, [0, 0, 1]);
  // lower lip mound
  push([0, -0.455, 0.84], [0.12, 0.050, 0.17], 0.042, [0, 0, 1]);
  // mouth line groove
  push([0, -0.398, 0.86], [0.135, 0.016, 0.15], -0.030, [0, 0, 1]);
  // chin crease then the chin
  push([0, -0.505, 0.82], [0.11, 0.035, 0.15], -0.022, [0, 0, 1]);
  push([0, -0.62, 0.62], [0.20, 0.13, 0.28], 0.055, [0, 0, 1]);
  // jaw corners + jawline crease
  push([-0.40, -0.55, 0.28], [0.16, 0.14, 0.26], 0.030);
  push([0.40, -0.55, 0.28], [0.16, 0.14, 0.26], 0.030);
  push([0, -0.78, 0.44], [0.26, 0.13, 0.30], 0.045);
  // jawline: a crease from the ear down to the chin
  push([-0.44, -0.42, 0.42], [0.20, 0.10, 0.26], -0.022);
  push([0.44, -0.42, 0.42], [0.20, 0.10, 0.26], -0.022);
  // tuck the very bottom back
  push([0, -0.98, 0.10], [0.40, 0.16, 0.40], -0.06);

  return p;
}

// ---------------------------------------------------------------- surface lookup
export function makeSampler(geo) {
  const N = 220;
  const x0 = -0.95, x1 = 0.95, y0 = -1.1, y1 = 1.1;
  const grid = new Float32Array(N * N).fill(-9);
  const pos = geo.attributes.position;
  const v = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    if (v.z <= 0) continue;
    const gx = Math.floor((v.x - x0) / (x1 - x0) * N);
    const gy = Math.floor((v.y - y0) / (y1 - y0) * N);
    if (gx < 0 || gy < 0 || gx >= N || gy >= N) continue;
    const k = gy * N + gx;
    if (v.z > grid[k]) grid[k] = v.z;
  }
  function z(x, y) {
    const gx = Math.floor((x - x0) / (x1 - x0) * N);
    const gy = Math.floor((y - y0) / (y1 - y0) * N);
    let best = -9;
    for (let dy = -2; dy <= 2; dy++) {
      for (let dx = -2; dx <= 2; dx++) {
        const i = gx + dx, j = gy + dy;
        if (i < 0 || j < 0 || i >= N || j >= N) continue;
        const val = grid[j * N + i];
        if (val > best) best = val;
      }
    }
    return best > -8 ? best : 0.5;
  }
  return { z };
}

// eye aperture test, in (x, y) face coordinates
function inAperture(x, y, side) {
  const cx = side * M.eyeX;
  // the outer corner sits a little higher
  const tilt = -0.10 * (x - cx) / M.apertureX;
  const dy = (y - M.eyeY - tilt * 0.06) / M.apertureY;
  const dx = (x - cx) / M.apertureX;
  // almond: wider than tall, pointed at the corners
  const r = Math.pow(Math.abs(dx), 1.6) + Math.pow(Math.abs(dy), 2.4);
  return r < 1;
}

// ---------------------------------------------------------------- head mesh
export function buildHead(segW = 184, segH = 140) {
  const geo = new THREE.SphereGeometry(1, segW, segH);
  const pos = geo.attributes.position;
  const v = new THREE.Vector3();
  const pts = [];
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i).normalize();
    const p = sculptDir(v);
    pos.setXYZ(i, p.x, p.y, p.z);
    pts.push(p);
  }

  geo.computeVertexNormals();
  paintSkin(geo, pts);
  return geo;
}

function paintSkin(geo, pts) {
  const colors = new Float32Array(pts.length * 3);
  const base = new THREE.Color(0xf3c8a6);
  const warm = new THREE.Color(0xe3a184);
  const dark = new THREE.Color(0x8a5645);
  const lipCol = new THREE.Color(0xc07a72);
  const lipDark = new THREE.Color(0x9c5450);
  const browCol = new THREE.Color(0x3b271b);
  const c = new THREE.Color();

  const aoBlobs = [
    { c: [-0.285, 0.045, 0.70], s: [0.135, 0.048, 0.24], a: 0.34 },
    { c: [0.285, 0.045, 0.70], s: [0.135, 0.048, 0.24], a: 0.34 },
    { c: [-0.30, 0.235, 0.66], s: [0.17, 0.050, 0.22], a: 0.26 },
    { c: [0.30, 0.235, 0.66], s: [0.17, 0.050, 0.22], a: 0.26 },
    { c: [-0.075, -0.150, 0.90], s: [0.030, 0.030, 0.10], a: 0.85 },
    { c: [0.075, -0.150, 0.90], s: [0.030, 0.030, 0.10], a: 0.85 },
    { c: [0, -0.222, 0.88], s: [0.065, 0.022, 0.11], a: 0.40 },
    { c: [0, -0.985, 0.18], s: [0.34, 0.13, 0.34], a: 0.55 },
    { c: [-0.60, 0.02, -0.05], s: [0.08, 0.24, 0.26], a: 0.35 },
    { c: [0.60, 0.02, -0.05], s: [0.08, 0.24, 0.26], a: 0.35 },
    { c: [-0.24, -0.29, 0.72], s: [0.10, 0.10, 0.18], a: 0.12 },
    { c: [0.24, -0.29, 0.72], s: [0.10, 0.10, 0.18], a: 0.12 }
  ];
  const warmBlobs = [
    { c: [-0.34, -0.19, 0.68], s: [0.14, 0.12, 0.20], a: 0.50 },
    { c: [0.34, -0.19, 0.68], s: [0.14, 0.12, 0.20], a: 0.50 },
    { c: [0, -0.075, 0.94], s: [0.08, 0.08, 0.16], a: 0.55 },
    { c: [-0.72, 0.0, 0.0], s: [0.08, 0.16, 0.16], a: 0.90 },
    { c: [0.72, 0.0, 0.0], s: [0.08, 0.16, 0.16], a: 0.90 },
    { c: [-0.30, 0.10, 0.72], s: [0.10, 0.06, 0.16], a: 0.30 },
    { c: [0.30, 0.10, 0.72], s: [0.10, 0.06, 0.16], a: 0.30 }
  ];

  for (let i = 0; i < pts.length; i++) {
    const p = pts[i];
    c.copy(base);
    c.offsetHSL(0, 0, 0.018 * ss(-0.3, 0.9, p.y));
    for (const b of warmBlobs) c.lerp(warm, b.a * gauss(p, b.c, b.s));
    for (const b of aoBlobs) c.lerp(dark, b.a * gauss(p, b.c, b.s));

    // ---- lips, painted straight onto the surface ----
    if (p.z > 0.45 && p.y < -0.30 && p.y > -0.52 && Math.abs(p.x) < 0.26) {
      const ax = p.x / 0.175;
      const ayU = (p.y + 0.372) / 0.034;   // upper lip band
      const ayL = (p.y + 0.452) / 0.040;   // lower lip band
      const edge = Math.pow(Math.abs(ax), 2.2);
      let m = 0;
      if (edge < 1) {
        // cupid's bow: dip the middle of the upper lip
        const bow = 0.35 * Math.exp(-Math.pow(p.x / 0.05, 2));
        const up = Math.max(0, 1 - Math.pow(Math.abs(ayU + bow), 2.2));
        const lo = Math.max(0, 1 - Math.pow(Math.abs(ayL), 2.2));
        m = Math.max(up, lo) * (1 - edge);
      }
      if (m > 0) {
        c.lerp(lipCol, Math.min(1, m * 2.2));
        // the line between the lips
        const line = Math.exp(-Math.pow((p.y + 0.404) / 0.012, 2)) * (1 - edge);
        c.lerp(lipDark, Math.min(0.95, line * 1.8));
      }
    }

    // ---- eyelid crease ----
    if (p.z > 0.45) {
      for (const side of [-1, 1]) {
        const bx = (p.x - side * M.eyeX) / 0.155;
        const creaseY = M.eyeY + 0.098 - 0.028 * bx * bx;
        const d = Math.abs(p.y - creaseY) / 0.014;
        if (Math.abs(bx) < 1.05) {
          const m = Math.exp(-d * d) * (1 - Math.pow(Math.abs(bx), 3)) * 0.42;
          c.lerp(dark, m);
        }
      }
    }

    // ---- brows ----
    if (p.z > 0.35) {
      for (const side of [-1, 1]) {
        const bx = (p.x - side * 0.27) / 0.185;
        const by = (p.y - (0.318 - 0.050 * bx * bx)) / 0.026;
        const shape = Math.pow(Math.abs(bx), 2.2) + Math.pow(Math.abs(by), 2.6);
        if (shape < 1.6) {
          const m = clamp(1.25 - shape * 0.9, 0, 1) * 0.88;
          c.lerp(browCol, m);
        }
      }
    }

    const m2 = Math.sin(p.x * 17.3 + p.y * 11.1) * Math.sin(p.y * 23.7 - p.z * 15.3);
    c.offsetHSL(0, 0.006 * m2, 0.008 * m2);
    colors[i * 3] = c.r; colors[i * 3 + 1] = c.g; colors[i * 3 + 2] = c.b;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
}

// ---------------------------------------------------------------- neck
export function buildNeck() {
  const g = new THREE.Group();
  const geo = new THREE.CylinderGeometry(0.30, 0.40, 0.90, 36, 8, true);
  const pos = geo.attributes.position;
  const v = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    // slightly oval, wider at the base
    const t = (v.y + 0.525) / 1.05;
    v.x *= 1.0 - 0.05 * t;
    v.z *= 0.92 - 0.05 * t;
    v.y -= 0.475;
    pos.setXYZ(i, v.x, v.y, v.z);
  }
  geo.computeVertexNormals();
  const m = new THREE.Mesh(geo);
  m.position.set(0, -0.60, -0.08);
  g.add(m);
  g.traverse(o => { if (o.isMesh) o.castShadow = false; });
  return g;
}

// ---------------------------------------------------------------- shoulders
export function buildShoulders() {
  const g = new THREE.Group();
  const shirt = new THREE.MeshPhysicalMaterial({ color: 0x4b6b73, roughness: 0.82, metalness: 0.0, clearcoat: 0.05 });
  const body = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 32), shirt);
  body.scale.set(1.45, 0.72, 0.80);
  body.position.set(0, -2.02, -0.10);
  g.add(body);
  const chest = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 1.25, 1.2, 40, 4, true), shirt);
  chest.position.set(0, -2.55, -0.10);
  g.add(chest);
  // collar
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.075, 12, 40), shirt);
  collar.rotation.x = Math.PI / 2;
  collar.position.set(0, -1.62, -0.10);
  g.add(collar);
  g.traverse(o => { if (o.isMesh) o.castShadow = false; });
  return g;
}

// ---------------------------------------------------------------- ears
export function buildEar(side) {
  const g = new THREE.Group();
  const ex = side * 0.735;
  const ez = -0.03;
  const ey = 0.0;

  const shell = new THREE.SphereGeometry(1, 30, 24);
  const sp = shell.attributes.position;
  const v = new THREE.Vector3();
  for (let i = 0; i < sp.count; i++) {
    v.fromBufferAttribute(sp, i);
    const wide = 1 - 0.22 * ss(0.2, 0.9, v.y);
    const nx = v.x * 0.042;
    const ny = v.y * 0.165;
    const nz = v.z * 0.135 * wide;
    const cup = Math.exp(-(v.x * v.x * 3.0 + (v.y + 0.1) * (v.y + 0.1) * 1.2)) * 0.032;
    sp.setXYZ(i, nx, ny, nz - cup);
  }
  shell.computeVertexNormals();
  const shellMesh = new THREE.Mesh(shell);
  shellMesh.position.set(ex, ey, ez);
  shellMesh.rotation.set(0.10, side * -0.5, side * 0.05);
  g.add(shellMesh);

  const rimPts = [];
  for (let i = 0; i <= 24; i++) {
    const t = i / 24;
    const a = -Math.PI * 0.68 + t * Math.PI * 1.36;
    const r = 1 - 0.12 * t;
    rimPts.push(new THREE.Vector3(Math.cos(a) * 0.044 * r, Math.sin(a) * 0.158 * r, 0.090 - 0.040 * Math.sin(a + 1.2)));
  }
  const rim = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(rimPts), 44, 0.014, 8, false));
  rim.position.set(ex, ey, ez);
  rim.rotation.set(0.10, side * -0.5, side * 0.05);
  g.add(rim);

  const concha = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 16));
  concha.scale.set(0.026, 0.052, 0.022);
  concha.position.set(ex + side * -0.014, ey - 0.012, ez + 0.058);
  concha.rotation.set(0.10, side * -0.5, side * 0.05);
  g.add(concha);

  const lobe = new THREE.Mesh(new THREE.SphereGeometry(1, 18, 14));
  lobe.scale.set(0.038, 0.044, 0.032);
  lobe.position.set(ex + side * -0.004, ey - 0.145, ez + 0.032);
  g.add(lobe);

  g.traverse(o => { if (o.isMesh) o.castShadow = false; });
  return g;
}

// ---------------------------------------------------------------- eyes
// A domed plate that exactly fills the eye aperture, textured with sclera, iris
// and lashes. It never pokes through the face and it takes real specular light.
export function buildEye(side, S) {
  const g = new THREE.Group();
  const cx = side * M.eyeX, cy = M.eyeY;
  const cz = S.z(cx, cy);
  const N = 40, M2 = 5;
  const verts = [], uvs = [], idxs = [];
  for (let ring = 0; ring <= M2; ring++) {
    const rr = ring / M2;
    for (let i = 0; i <= N; i++) {
      const th = (i / N) * Math.PI * 2;
      const ex = Math.cos(th) * M.apertureX * 0.82 * rr;
      const ey = Math.sin(th) * M.apertureY * 0.82 * rr;
      const dome = Math.sqrt(Math.max(0, 1 - rr * rr)) * 0.010;
      // hug the face surface so the plate never floats off it
      const sz = S.z(cx + ex, cy + ey);
      verts.push(cx + ex, cy + ey, Math.min(sz, cz) + 0.016 + dome);
      uvs.push(0.5 + Math.cos(th) * rr * 0.5, 0.5 + Math.sin(th) * rr * 0.5);
    }
  }
  for (let ring = 0; ring < M2; ring++) {
    for (let i = 0; i < N; i++) {
      const a0 = ring * (N + 1) + i, b0 = a0 + N + 1;
      idxs.push(a0, b0, a0 + 1, b0, b0 + 1, a0 + 1);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(idxs);
  geo.computeVertexNormals();
  g.add(new THREE.Mesh(geo));
  g.position.set(0, 0, 0);
  return g;
}

// ---------------------------------------------------------------- hair
// short locks layered over the hair shell so the silhouette reads as hair
export function buildHairLocks(count = 900) {
  const geo = new THREE.ConeGeometry(0.010, 1.0, 5, 1);
  geo.translate(0, 0.5, 0);
  const mat = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const up = new THREE.Vector3(0, 1, 0);
  const mats = [];
  let guard = 0;
  while (mats.length < count && guard++ < count * 12) {
    const a = (Math.random() * 2 - 1) * Math.PI;
    const yh = 0.62 - 0.05 * ss(0.3, 0.9, Math.abs(a)) - 0.20 * ss(0.9, 1.5, Math.abs(a)) - 0.22 * ss(1.5, 2.2, Math.abs(a));
    const yTop = 0.995;
    const y = yTop - Math.random() * (yTop - yh + 0.02);
    const r = Math.sqrt(Math.max(0.02, 1 - y * y));
    const dir = new THREE.Vector3(Math.sin(a) * r, y, Math.cos(a) * r).normalize();
    const p = sculptDir(dir);
    const nrm = p.clone().normalize();
    // only the outside of the skull, and not the face
    if (p.z > 0.30 && p.y < 0.60) continue;
    const base = p.clone().addScaledVector(nrm, 0.075 + Math.random() * 0.02);
    // locks point down and slightly out
    const tangent = new THREE.Vector3(0, -1, 0).addScaledVector(nrm, 0.55).normalize();
    q.setFromUnitVectors(up, tangent);
    const len = 0.030 + Math.random() * 0.040;
    const wid = 0.45 + Math.random() * 0.55;
    mat.compose(base, q, new THREE.Vector3(wid, len, wid));
    mats.push(mat.clone());
  }
  const inst = new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial({ color: 0x2a1a12, roughness: 0.85 }), mats.length);
  mats.forEach((m, i) => inst.setMatrixAt(i, m));
  inst.instanceMatrix.needsUpdate = true;
  inst.castShadow = false;
  return inst;
}

export function buildHair() {
  const A = 132, K = 30;
  const positions = [], indices = [], uvs = [];
  const hairlineY = (a) => {
    const aa = Math.abs(a);
    let y = 0.615 + 0.045 * Math.cos(a * 3.0) + 0.022 * Math.cos(a * 7.0 + 0.7);
    y -= 0.05 * ss(0.25, 0.80, aa);     // temples
    y -= 0.16 * ss(0.80, 1.35, aa);     // above the ears
    y -= 0.22 * ss(1.35, 2.10, aa);     // back
    y -= 0.06 * Math.cos(aa * 5.0) * ss(0.7, 1.5, aa);
    return y;
  };
  for (let i = 0; i <= A; i++) {
    const a = -Math.PI + (i / A) * Math.PI * 2;
    const yh = clamp(hairlineY(a), -0.40, 0.90);
    const phiMax = Math.acos(clamp(yh, -0.95, 0.95));
    for (let k = 0; k <= K; k++) {
      const t = k / K;
      const phi = phiMax * Math.pow(t, 0.9);
      const sp = Math.sin(phi), cp = Math.cos(phi);
      const dir = new THREE.Vector3(sp * Math.sin(a), cp, sp * Math.cos(a)).normalize();
      const p = sculptDir(dir);
      const nrm = p.clone().normalize();
      const body = 0.036 + 0.080 * Math.pow(1 - t, 0.60);
      const fade = 1 - 0.94 * Math.pow(t, 5.0);
      const clump = 0.008 * Math.sin(a * 19.0 + 1.1) * Math.sin(t * 12.0) * Math.min(1, phi * 2.2);
      p.addScaledVector(nrm, (body + clump) * fade);
      const front = Math.max(0, Math.cos(a));
      p.y -= 0.020 * front * Math.pow(t, 2.6);
      p.z += 0.030 * front * Math.pow(t, 3.0);
      positions.push(p.x, p.y, p.z);
      uvs.push(i / A, t);
    }
  }
  for (let i = 0; i < A; i++) {
    for (let k = 0; k < K; k++) {
      const a0 = i * (K + 1) + k, b0 = a0 + K + 1;
      indices.push(a0, b0, a0 + 1, b0, b0 + 1, a0 + 1);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}
