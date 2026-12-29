// Дворы между домами: тропинки, площадки, лавочки, бельё, гаражи, баки, киоски, фонари, заборчики, клумбы и зима (сугробы, снеговики, гирлянды).
// Всё сшито в куски по 120 м, далёкие куски не рисуются
import * as T from './lib/three.js';
const CELL = 120;
export function decorate(scene, { roads, solids, circles, towns }) {
  let seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647, pick = (a) => a[Math.floor(rnd() * a.length)];
  // быстрый поиск: что лежит рядом
  const grid = (items, box) => { const m = new Map(); for (const it of items) { const [a, b, c, d] = box(it); for (let i = Math.floor(a / 30); i <= Math.floor(b / 30); i++) for (let j = Math.floor(c / 30); j <= Math.floor(d / 30); j++) { const k = i * 10000 + j; if (!m.has(k)) m.set(k, []); m.get(k).push(it); } } return (x, z) => m.get(Math.floor(x / 30) * 10000 + Math.floor(z / 30)) ?? []; };
  const segs = []; for (const r of roads) for (let i = 1; i < r.line.length; i++) segs.push({ a: r.line[i - 1], b: r.line[i], w: r.w, car: !/foot|path|steps|pedestrian/.test(r.kind) });
  const nearSegs = grid(segs, (s) => [Math.min(s.a[0], s.b[0]) - 12, Math.max(s.a[0], s.b[0]) + 12, Math.min(s.a[1], s.b[1]) - 12, Math.max(s.a[1], s.b[1]) + 12]);
  const nearSolids = grid(solids, (s) => [s.box[0] - 8, s.box[1] + 8, s.box[2] - 8, s.box[3] + 8]);
  const within = (P, x, z) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [ax, az] = P[j], [bx, bz] = P[i]; if ((az > z) !== (bz > z) && x < (bx - ax) * (z - az) / (bz - az) + ax) c = !c; } return c; };
  const inHouse = (x, z) => nearSolids(x, z).some((s) => x > s.box[0] && x < s.box[1] && z > s.box[2] && z < s.box[3] && within(s.poly, x, z));
  const off = (x, z, s) => { const ex = s.b[0] - s.a[0], ez = s.b[1] - s.a[1], k = Math.max(0, Math.min(1, ((x - s.a[0]) * ex + (z - s.a[1]) * ez) / (ex * ex + ez * ez || 1))); return [Math.hypot(s.a[0] + ex * k - x, s.a[1] + ez * k - z), s.a[0] + ex * k, s.a[1] + ez * k]; };
  const taken = [], keep = [[20, 0, 170], [740, -718, 60], [826, -604, 60], [-26, -1638, 48], [307, -48, 40], [-756, 382, 45], [38, -350, 45]]; // центр и заправки с парками уже оформлены
  const free = (x, z, r) => {
    if (keep.some(([a, b, q]) => Math.hypot(x - a, z - b) < q) || taken.some(([a, b, q]) => Math.hypot(x - a, z - b) < r + q)) return false;
    if (nearSegs(x, z).some((s) => off(x, z, s)[0] < r + s.w / 2 + (s.car ? 0.8 : 0.2))) return false;
    for (let k = 0; k < 8; k++) if (inHouse(x + Math.cos(k * Math.PI / 4) * (r + 0.5), z + Math.sin(k * Math.PI / 4) * (r + 0.5))) return false;
    return !inHouse(x, z);
  };

  // сборка сетки по кускам
  const cells = new Map();
  const shape = (g) => g.index ? g.toNonIndexed() : g, BOX = shape(new T.BoxGeometry(1, 1, 1)), BALL = shape(new T.SphereGeometry(1, 8, 5)), CYL = shape(new T.CylinderGeometry(1, 1, 1, 8)), CONE = shape(new T.ConeGeometry(1, 1, 8));
  const v = new T.Vector3(), n = new T.Vector3(), c = new T.Color(), M = new T.Matrix4(), N = new T.Matrix3(), Q = new T.Quaternion(), E = new T.Euler();
  let at = { x: 0, z: 0, a: 0 };
  const add = (geo, lx, y, lz, sx, sy, sz, color, glow = false, tilt = 0) => { // lx — вдоль, lz — от стены
    const cos = Math.cos(at.a), sin = Math.sin(at.a), x = at.x + lx * cos + lz * sin, z = at.z - lx * sin + lz * cos;
    const key = `${Math.floor(x / CELL)},${Math.floor(z / CELL)}`; if (!cells.has(key)) cells.set(key, { solid: [[], [], []], glow: [[], [], []] });
    const [P, No, C] = cells.get(key)[glow ? 'glow' : 'solid'];
    M.compose(v.set(x, y, z), Q.setFromEuler(E.set(tilt, at.a, 0, 'YXZ')), n.set(sx, sy, sz)); N.getNormalMatrix(M); c.set(color);
    const p = geo.attributes.position, q = geo.attributes.normal;
    for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(M); P.push(v.x, v.y, v.z); n.fromBufferAttribute(q, i).applyMatrix3(N).normalize(); No.push(n.x, n.y, n.z); C.push(c.r, c.g, c.b); }
  };
  const box = (x, y, z, w, h, d, col, glow, tilt) => add(BOX, x, y, z, w, h, d, col, glow, tilt), ball = (x, y, z, rx, ry, rz, col) => add(BALL, x, y, z, rx, ry, rz, col), cyl = (x, y, z, r, h, col) => add(CYL, x, y, z, r, h, r, col), cone = (x, y, z, r, h, col) => add(CONE, x, y, z, r, h, r, col);
  const wall = (w, d) => { const cos = Math.cos(at.a), sin = Math.sin(at.a), poly = [[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2]].map(([a, b]) => [at.x + a * cos + b * sin, at.z - a * sin + b * cos]); const xs = poly.map((p) => p[0]), zs = poly.map((p) => p[1]); solids.push({ poly, box: [Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)] }); };
  const post = (r) => circles.push([at.x, at.z, r]);
  const SNOW = 0xeef2f8, PAINT = [0xc4453c, 0x2f6fb3, 0xe0a42a, 0x3f8f57, 0x8c5bb0];

  const ITEMS = [ // [радиус, как рисовать]
    [3.2, () => { const col = pick(PAINT); for (const x of [-1.6, 1.6]) for (const z of [-0.5, 0.5]) box(x, 1.1, z, 0.1, 2.3, 0.1, col, false, -z * 0.35); box(0, 2.2, 0, 3.4, 0.1, 0.1, col); for (const x of [-0.6, 0.6]) { for (const s of [-0.22, 0.22]) box(x + s, 1.35, 0, 0.025, 1.7, 0.025, 0x555a60); box(x, 0.5, 0, 0.55, 0.07, 0.3, 0x8a5a30); } post(1.2); }], // качели
    [3.2, () => { const col = pick(PAINT); box(-1.2, 1.5, 0, 1.2, 0.12, 1.2, 0x8a5a30); for (const x of [-1.75, -0.65]) for (const z of [-0.55, 0.55]) box(x, 1.2, z, 0.1, 2.4, 0.1, col); cone(-1.2, 2.75, 0, 1, 0.7, col); add(BOX, 0.7, 0.8, 0, 3, 0.08, 0.8, 0x9fc4dd, false, 0); for (let k = 0; k < 6; k++) box(-1.95, 0.25 * k + 0.2, 0, 0.08, 0.05, 0.8, 0x555a60); wall(2.6, 1.2); }], // горка
    [2.4, () => { for (const s of [-1.8, 1.8]) { for (const z of [-0.4, 0.4]) box(0, 0.22, s + z * 0.1, 0.06, 0.44, 0.06, 0x2b2e33); } for (const z of [-1.4, 1.4]) { box(0, 0.45, z, 1.8, 0.08, 0.45, 0x8a5a30); box(0, 0.8, z + Math.sign(z) * 0.24, 1.8, 0.4, 0.06, 0x8a5a30); for (const x of [-0.75, 0.75]) box(x, 0.22, z, 0.08, 0.44, 0.4, 0x2b2e33); box(0, 0.51, z, 1.7, 0.05, 0.4, SNOW); } box(0, 0.7, 0, 1.1, 0.07, 0.7, 0x8a5a30); box(0, 0.35, 0, 0.12, 0.7, 0.12, 0x2b2e33); post(0.6); }], // лавочки и столик
    [3, () => { for (const x of [-2.2, 2.2]) { box(x, 1.05, 0, 0.09, 2.1, 0.09, 0x6a7076); box(x, 2.05, 0, 0.07, 0.07, 1, 0x6a7076); } for (const z of [-0.4, 0.4]) { box(0, 2.02, z, 4.4, 0.02, 0.02, 0x2b2e33); for (let x = -1.7; x < 1.8; x += 0.55 + rnd() * 0.3) { const h = 0.45 + rnd() * 0.5; box(x, 2 - h / 2, z, 0.4, h, 0.03, pick([0xf2f2ee, 0x7fa7d0, 0xc96f6f, 0x6f8f6a, 0xe0c27a])); } } }], // бельё
    [3, () => { const col = pick([0x8a8f94, 0x7b5a46, 0x55707f, 0x6f7a62]); for (const x of [-1.7, 1.7]) { box(x, 1.25, 0, 3.3, 2.5, 4.6, col); box(x, 1.05, 2.32, 2.6, 2.05, 0.05, 0x4a4d52); box(x, 1.05, 2.35, 0.04, 2.05, 0.03, 0x25272a); box(x, 2.56, 0, 3.45, 0.14, 4.75, SNOW); } wall(6.8, 4.6); }], // гаражи
    [1.8, () => { for (const x of [-1, 0, 1]) { const col = [0x2f7d46, 0xd9a81e, 0x2f6fb3][x + 1]; box(x, 0.65, 0, 0.8, 1.1, 0.75, col); box(x, 1.25, 0, 0.86, 0.12, 0.8, 0x26282b); box(x, 1.34, 0, 0.7, 0.07, 0.65, SNOW); for (const s of [-0.3, 0.3]) box(x + s, 0.06, 0.25, 0.1, 0.12, 0.1, 0x111214); } wall(3, 0.9); }], // баки
    [2.6, () => { const col = pick(PAINT); box(0, 1.25, 0, 3, 2.5, 2.2, 0xe9e6dc); box(0, 0.45, 0, 3.04, 0.9, 2.24, col); box(0, 2.65, 0.15, 3.4, 0.3, 2.8, col); box(0, 1.6, 1.12, 2.2, 0.95, 0.04, 0x2b3a44); box(0, 1.6, 1.15, 2, 0.8, 0.02, 0xffe2a0, true); box(0, 1.08, 1.3, 2.4, 0.08, 0.35, 0x6a7076); box(0, 2.86, 0.15, 3.5, 0.12, 2.9, SNOW); wall(3, 2.2); }], // киоск
    [1, () => { cyl(0, 1.9, 0, 0.07, 3.8, 0x3c4046); box(0, 3.85, 0, 0.5, 0.12, 0.3, 0x3c4046); box(0, 3.77, 0, 0.36, 0.05, 0.22, 0xffd48a, true); ball(0, 0.02, 0, 0.55, 0.18, 0.55, SNOW); post(0.12); }], // фонарь
    [2.6, () => { for (let x = -2.25; x <= 2.3; x += 0.3) box(x, 0.38, 0, 0.08, 0.76, 0.04, pick([0x3f8f57, 0x2f6fb3, 0xd9a81e])); for (const y of [0.25, 0.6]) box(0, y, -0.04, 4.7, 0.07, 0.04, 0x6a5038); for (let x = -2; x <= 2; x += 0.9) ball(x, 0.05, 0.5, 0.6, 0.28, 0.45, SNOW); }], // заборчик
    [1.8, () => { for (let k = 0; k < 14; k++) { const a = k / 14 * Math.PI * 2; box(Math.cos(a) * 1.3, 0.12, Math.sin(a) * 1.3, 0.4, 0.24, 0.4, 0x9b988f); } ball(0, 0.1, 0, 1.2, 0.3, 1.2, SNOW); cone(0, 0.75, 0, 0.55, 1.2, 0x2f5b3c); for (let k = 0; k < 9; k++) { const a = k * 2.4, h = 0.35 + k * 0.1, r = 0.5 * (1 - (h - 0.15) / 1.2); add(BOX, Math.cos(a) * r, h, Math.sin(a) * r, 0.07, 0.07, 0.07, pick([0xff4a3a, 0xffd34d, 0x4ac8ff]), true); } post(0.5); }], // клумба с ёлочкой
    [1.2, () => { ball(0, 0.45, 0, 0.55, 0.5, 0.55, SNOW); ball(0, 1.12, 0, 0.4, 0.38, 0.4, SNOW); ball(0, 1.65, 0, 0.27, 0.27, 0.27, SNOW); add(BOX, 0, 1.66, 0.32, 0.07, 0.07, 0.22, 0xe8762a); for (const x of [-0.09, 0.09]) box(x, 1.74, 0.25, 0.05, 0.05, 0.04, 0x111214); cyl(0, 1.96, 0, 0.19, 0.2, pick(PAINT)); for (const x of [-0.62, 0.62]) box(x, 1.2, 0, 0.55, 0.05, 0.05, 0x5a3d2b); post(0.45); }], // снеговик
    [2, () => { for (let k = 0; k < 5; k++) { const r = 0.5 + rnd() * 0.9; ball((rnd() - 0.5) * 2.4, 0, (rnd() - 0.5) * 1.6, r, r * 0.4, r * 0.8, SNOW); } }] // сугробы
  ];

  // тропинки: светлая утоптанная полоса
  const path = (a, b) => { const d = Math.hypot(b[0] - a[0], b[1] - a[1]); if (d < 3) return; const steps = Math.ceil(d / 6), ang = Math.atan2(b[0] - a[0], b[1] - a[1]); for (let k = 0; k < steps; k++) { at = { x: a[0] + (b[0] - a[0]) * (k + 0.5) / steps, z: a[1] + (b[1] - a[1]) * (k + 0.5) / steps, a: ang }; box(0, 0.006, 0, 1.5, 0.02, d / steps + 0.3, 0x9a9388); if (k % 2) ball((rnd() < 0.5 ? -1 : 1) * 1, 0, 0, 0.35, 0.12, 0.8, SNOW); } };
  const clear = (a, b) => { const d = Math.hypot(b[0] - a[0], b[1] - a[1]); for (let k = 1; k < d; k += 1.5) if (inHouse(a[0] + (b[0] - a[0]) * k / d, a[1] + (b[1] - a[1]) * k / d)) return false; return true; };

  const houses = solids.filter((s) => { const m = Math.max(s.box[1] - s.box[0], s.box[3] - s.box[2]); return m >= 14 && m < 220; });
  let next = 0;
  for (const h of houses) {
    const P = h.poly, mid = [(h.box[0] + h.box[1]) / 2, (h.box[2] + h.box[3]) / 2];
    if (keep.some(([a, b, q]) => Math.hypot(mid[0] - a, mid[1] - b) < q)) continue;
    let paths = 0, sides = 0;
    P.forEach((p, i) => {
      const q = P[(i + 1) % P.length], dx = q[0] - p[0], dz = q[1] - p[1], l = Math.hypot(dx, dz); if (l < 10 || sides >= 3) return;
      let nx = -dz / l, nz = dx / l; const mx = (p[0] + q[0]) / 2, mz = (p[1] + q[1]) / 2; if (within(P, mx + nx, mz + nz)) { nx = -nx; nz = -nz; }
      if (inHouse(mx + nx * 2, mz + nz * 2)) return; sides++;
      const angle = Math.atan2(nx, nz);
      // тропинка от стены к ближайшей дороге
      if (paths < 2) { const from = [mx + nx * 0.6, mz + nz * 0.6]; let best = null, bd = 55; for (const s of segs) { if (Math.abs(s.a[0] - from[0]) > 90 || Math.abs(s.a[1] - from[1]) > 90) continue; const [d, x, z] = off(...from, s); if (d < bd && (x - from[0]) * nx + (z - from[1]) * nz > 0) { bd = d; best = [x, z]; } } if (best && clear(from, best)) { path(from, best); paths++; } }
      // гирлянда на стене
      if (rnd() < 0.55) { at = { x: mx + nx * 0.12, z: mz + nz * 0.12, a: angle }; const half = Math.min(l / 2 - 1, 16); for (let x = -half, k = 0; x <= half; x += 0.55, k++) box(x, 3.15 - Math.abs(Math.sin(k * Math.PI / 5)) * 0.25, 0, 0.11, 0.14, 0.1, [0xff4a3a, 0xffd34d, 0x4ac8ff, 0x6dff8a][k % 4], true); }
      // предметы во дворе вдоль стены
      for (let u = -l / 2 + 5; u <= l / 2 - 5; u += 11) {
        const out = 6 + rnd() * 7, x = mx + dx / l * u + nx * out, z = mz + dz / l * u + nz * out; if (rnd() < 0.2) continue;
        for (let k = 0; k < ITEMS.length; k++) { const [r, draw] = ITEMS[(next + k) % ITEMS.length]; if (!free(x, z, r)) continue; at = { x, z, a: angle }; draw(); taken.push([x, z, r]); next += 5; break; }
      }
    });
  }

  const solid = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, side: T.DoubleSide }), glow = new T.MeshBasicMaterial({ vertexColors: true, toneMapped: false });
  for (const [key, cell] of cells) {
    const [i, j] = key.split(',').map(Number), x = (i + 0.5) * CELL, z = (j + 0.5) * CELL;
    for (const [name, material] of [['solid', solid], ['glow', glow]]) {
      const [P, No, C] = cell[name]; if (!P.length) continue;
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(No, 3)); g.setAttribute('color', new T.Float32BufferAttribute(C, 3)); g.computeBoundingSphere();
      const m = new T.Mesh(g, material); m.receiveShadow = name === 'solid'; scene.add(m); towns.push({ m, x, z, r: CELL * 0.6, near: 68 });
    }
  }
}
