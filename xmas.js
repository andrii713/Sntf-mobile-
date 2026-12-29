// Новый год в Бельцах по фото с открытия ёлки 19 декабря 2026: ёлка с шатром гирлянд, шары, «2027», арки-кометы на аллее,
// примэрия в бело-синих огнях, сани, олени и кони. Здесь же ночное освещение фонарей.
import * as T from './lib/three.js';
const glows = []; let seed = 77; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647, TAU = Math.PI * 2;
const COOL = 0xd6e6ff, WARM = 0xffa63d, GOLD = 0xffc247, BLUE = 0x1f4dff, GREEN = 0x19d06a, RED = 0xff2a22, WHITE = 0xf2f6ff;

export function buildXmas(scene, plaza) {
  const { C, hall, alley } = plaza.frames, pos = [], col = [], par = [], c = new T.Color(); // огоньки: место, цвет, [размер, фаза]
  const dot = (p, color, size = 0.09) => { pos.push(p[0], p[1], p[2]); col.push((color >> 16) / 255, (color >> 8 & 255) / 255, (color & 255) / 255); par.push(size, rnd()); };
  const lerp = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k], dist = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
  const string = (path, step, color, size) => { let rest = 0; for (let i = 1; i < path.length; i++) { const l = dist(path[i - 1], path[i]); for (; rest < l; rest += step) dot(lerp(path[i - 1], path[i], rest / l), typeof color === 'function' ? color() : color, size); rest -= l; } };
  const swag = (a, b, sag, step, color, size, drops) => { const n = Math.max(2, Math.ceil(dist(a, b) / step)); for (let i = 0; i <= n; i++) { const k = i / n, p = lerp(a, b, k); p[1] -= sag * 4 * k * (1 - k); dot(p, color, size); if (drops) for (let j = 1, m = 1 + Math.floor(rnd() * drops); j <= m; j++) dot([p[0], p[1] - j * 0.15, p[2]], color, size); } };
  // Трубки: светящиеся контуры и каркасы. Всё сливается в две сетки
  const mesh = { neon: { p: [], n: [], c: [], i: [] }, frame: { p: [], n: [], c: [], i: [] } }, d = new T.Vector3(), s = new T.Vector3(), u3 = new T.Vector3(), q = new T.Vector3();
  const tube = (path, r, color, to = 'neon', sides = 5) => { const g = mesh[to]; c.set(color); for (let k = 1; k < path.length; k++) { const a = path[k - 1], b = path[k]; d.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize(); s.set(d.y > 0.9 || d.y < -0.9 ? 1 : 0, Math.abs(d.y) > 0.9 ? 0 : 1, 0).cross(d).normalize(); u3.copy(d).cross(s);
    const o = g.p.length / 3; for (const e of [a, b]) for (let i = 0; i < sides; i++) { const t = i / sides * TAU; q.copy(s).multiplyScalar(Math.cos(t)).addScaledVector(u3, Math.sin(t)); g.p.push(e[0] + q.x * r, e[1] + q.y * r, e[2] + q.z * r); g.n.push(q.x, q.y, q.z); g.c.push(c.r, c.g, c.b); }
    for (let i = 0; i < sides; i++) { const j = (i + 1) % sides; g.i.push(o + i, o + j, o + sides + i, o + j, o + sides + j, o + sides + i); } } };
  const ring = (f, u, y, w, r, n = 20, plane = 'uy') => Array.from({ length: n + 1 }, (_, i) => { const a = i / n * TAU, x = Math.cos(a) * r, v = Math.sin(a) * r; return plane === 'uy' ? f.at(u + x, y + v, w) : plane === 'uw' ? f.at(u + x, y, w + v) : f.at(u, y + v, w + x); });
  const star = (f, u, y, w, r, inner = 0.42, rays = 8) => Array.from({ length: rays * 2 + 1 }, (_, i) => { const a = i / rays * Math.PI + Math.PI / 2, k = i % 2 ? inner : (rays === 8 && i % 4 ? 0.72 : 1); return f.at(u + Math.cos(a) * r * k, y + Math.sin(a) * r * k, w); });
  const post = (p, r) => plaza.circles.push([p[0], p[2], r]);
  const solid = (add) => { add.castShadow = add.receiveShadow = true; scene.add(add); return add; };

  // ---------- Главная ёлка: 22 метра, ярусы, сине-зелёные полосы, золотые шары, белые трости, звезда ----------
  const TU = 12, TW = 67, H = 20, at = (a, y, r) => C.at(TU + Math.cos(a) * r, y, TW + Math.sin(a) * r), centre = C.at(TU, 0, TW), TIERS = 9;
  const radius = (y) => { const k = Math.min(1, Math.max(0, (y - 0.7) / (H - 0.7))), t = k * TIERS, f = t - Math.floor(t); return Math.max(0.1, 4.6 * (1 - k) * (1 + 0.13 * (0.5 - f)) + 0.1); };
  {
    const N = 40, rows = 90, p = [], uv = [], cl = [], ix = [];
    for (let j = 0; j <= rows; j++) for (let i = 0; i <= N; i++) { const y = 0.7 + (H - 0.7) * j / rows, a = i / N * TAU, r = radius(y) * (0.97 + 0.06 * Math.sin(i * 7.3 + j * 3.1)) - 0.06; p.push(...at(a, y, r)); uv.push(i / N * 14, j / rows * 20); const k = 0.42 + 0.2 * rnd(); cl.push(k * 0.55, k, k * 0.6); }
    for (let j = 0; j < rows; j++) for (let i = 0; i < N; i++) { const o = j * (N + 1) + i; ix.push(o, o + 1, o + N + 1, o + 1, o + N + 2, o + N + 1); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new T.Float32BufferAttribute(cl, 3)); g.setIndex(ix); g.computeVertexNormals();
    const m = plaza.materials.hedge.clone(); m.side = T.DoubleSide; solid(new T.Mesh(g, m));
    const base = new T.Mesh(new T.CylinderGeometry(3.9, 4.2, 0.8, 28), new T.MeshStandardMaterial({ color: 0xe9ebf0, roughness: 0.8 })); base.position.set(centre[0], 0.4, centre[2]); solid(base);
    post(centre, 4.7);
    for (let i = 0; i < 8200; i++) { const k = 1 - Math.sqrt(rnd()), y = 0.9 + (H - 1) * k, a = rnd() * TAU, band = Math.sin(y * 1.05 + a * 2) + Math.sin(y * 0.6 - a) * 0.5; dot(at(a, y, radius(y) + 0.04), band > 0.15 ? BLUE : GREEN, 0.125); }
    const balls = [], ball = new T.InstancedMesh(new T.SphereGeometry(0.34, 14, 10), new T.MeshStandardMaterial({ color: 0xe0952e, emissive: 0xff9a2a, emissiveIntensity: 0.1, roughness: 0.35, metalness: 0.3 }), 74); glows.push(ball.material);
    for (let i = 0; i < 74; i++) { const k = 1 - Math.sqrt(1 - (i + 0.5) / 74), y = 1.6 + 16.5 * k, a = i * 2.4; balls.push(at(a, y, radius(y) + 0.22)); }
    const M4 = new T.Matrix4(); balls.forEach((b, i) => ball.setMatrixAt(i, M4.makeTranslation(...b))); solid(ball);
    for (let i = 0; i < 12; i++) { const y = 6.2 + (i % 3) * 2.6, a = i * 1.37, o = at(a, y, radius(y) + 0.3), tx = -Math.sin(a), tw = Math.cos(a), P = (x, v) => [o[0] + (C.rx * tx + C.nx * tw) * x, y + v, o[2] + (C.rz * tx + C.nz * tw) * x]; // леденцы-трости
      tube([P(0, -0.8), P(0, 0.55), P(0.12, 0.85), P(0.38, 0.95), P(0.62, 0.8), P(0.68, 0.5)], 0.07, WHITE); }
    for (const turn of [0, Math.PI / 2]) { const f = { at: (u, y, w) => C.at(TU + Math.cos(turn) * u, y, TW + Math.sin(turn) * u + w) }; tube(star(f, 0, H + 1.15, 0, 1.25), 0.06, 0xff8a1f); tube(star(f, 0, H + 1.15, 0, 0.6), 0.045, WARM); }
    // шатёр: лучи от верхушки к кольцу на столбах, по кольцу тёплая бахрома
    const R = 13.5, Y = 5.6, P = 12; for (let i = 0; i < 48; i++) { const a = (i + 0.5) / 48 * TAU, y = 15.4; swag(at(a, y, radius(y) + 0.1), at(a, Y, R), 1.5, 0.34, COOL, 0.075); }
    for (let i = 0; i < P; i++) { const a = i / P * TAU, b = (i + 1) / P * TAU, foot = at(a, 0, R); tube([foot, at(a, Y + 0.15, R)], 0.06, 0x2b2f35, 'frame', 7); post(foot, 0.14); swag(at(a, Y, R), at(b, Y, R), 0.35, 0.16, WARM, 0.075, 4); }
  }

  // ---------- Большие шары на площади ----------
  const bauble = (f, u, w, r, stars) => {
    const y0 = r * 0.93, pt = (a, b) => f.at(u + Math.cos(b) * Math.cos(a) * r, y0 + Math.sin(b) * r, w + Math.cos(b) * Math.sin(a) * r), open = (a) => Math.abs(Math.atan2(Math.sin(a + Math.PI / 2), Math.cos(a + Math.PI / 2))) < 0.42;
    for (let i = 0; i < 18; i++) { const a = i / 18 * TAU, path = []; for (let j = 0; j <= 16; j++) { const b = -1.12 + j / 16 * 2.6; if (!open(a) || b > 0.35) path.push(pt(a, b)); } tube(path, 0.022, 0xe8ebef, 'frame'); }
    for (let j = 0; j < 17; j++) { const b = -1.05 + j * 0.152, n = Math.round(TAU * Math.cos(b) * r / 0.13); for (let i = 0; i < n; i++) { const a = (i + rnd() * 0.4) / n * TAU; if (!open(a) || b > 0.38) dot(pt(a, b), COOL, 0.075); } }
    tube(ring(f, u, 0.06, w, r * 0.55, 28, 'uw'), 0.05, 0xdfe3e8, 'frame'); const top = y0 + r;
    if (stars) { // с золотыми звёздами
      for (let k = 0; k < 5; k++) tube(ring(f, u, top - 0.05 + k * 0.1, w, 0.42, 16, 'uw'), 0.05, WARM); tube(ring(f, u, top + 0.95, w, 0.42, 18), 0.04, COOL);
      for (const [a, b] of [[0.25, 0.3], [1.35, -0.1], [2.5, 0.35], [3.5, -0.1], [-0.55, -0.35], [-2.6, 0.45], [1.9, 0.75]]) { const o = pt(a, b), k = 0.62, g = { at: (x, v) => [o[0] + (f.rx * -Math.sin(a) + f.nx * Math.cos(a)) * x, o[1] + v, o[2] + (f.rz * -Math.sin(a) + f.nz * Math.cos(a)) * x] }; tube(star(g, 0, 0, 0, k, 0.42, 5), 0.05, GOLD); tube(star(g, 0, 0, 0, k * 0.55, 0.42, 5), 0.03, WHITE); }
      const arch = []; for (let j = 0; j <= 14; j++) { const t = Math.PI * j / 14; arch.push(f.at(u + Math.cos(t) * r * 0.42, 0.1 + Math.sin(t) * r * 1.2, w - r * 0.93)); } tube(arch, 0.07, GOLD);
    } else { // с красным бантом, звездой и сиденьем
      const red = new T.MeshStandardMaterial({ color: 0xb3151c, roughness: 0.9, emissive: 0xff1a14, emissiveIntensity: 0.05 }); glows.push(red); red.userData.max = 0.35;
      for (const [x, z] of [[-0.62, 0], [0.62, 0], [0, 0.5], [0, -0.5]]) { const m = new T.Mesh(new T.TorusGeometry(0.42, 0.2, 8, 16), red); m.position.set(...f.at(u + x, top + 0.32, w + z)); m.rotation.y = x ? Math.atan2(-f.rz, f.rx) : Math.atan2(-f.rz, f.rx) + Math.PI / 2; solid(m); }
      const seat = new T.Mesh(new T.CylinderGeometry(r * 0.62, r * 0.62, 0.5, 20, 1, false, 0, Math.PI), red); seat.position.set(...f.at(u, 0.3, w + 0.25)); seat.rotation.y = Math.atan2(-f.rz, f.rx) - Math.PI / 2; solid(seat);
      tube(star(f, u, top + 1.75, w, 0.8), 0.045, GOLD); tube(star(f, u, top + 1.75, w, 0.4), 0.04, GOLD);
      for (const a of [0.8, 2.4, 3.9, 5.4]) for (let j = 0; j < 26; j++) dot(pt(a + (rnd() - 0.5) * 0.24, 1.3 - j * 0.05), RED, 0.085);
    }
    for (let i = 0; i < 14; i++) { const a = i / 14 * TAU; if (!open(a)) { const o = f.at(u + Math.cos(a) * r * 0.86, 0, w + Math.sin(a) * r * 0.86); post(o, 0.2); } }
  };
  bauble(C, -12, 77, 2.3, true); bauble(C, 38, 76, 2, false);

  // ---------- «2027» перед примэрией: вместо нуля шар-арка, через него проходят ----------
  {
    const f = hall, W = 35, S = 1; const digit = (u, shape, h) => { // плоская цифра с толщиной
      for (const w of [W, W + 0.7]) { const path = shape.map(([x, y]) => f.at(u + x * S, 0.35 + y * h, w)); tube(path, 0.035, GOLD); string(path, 0.12, COOL, 0.08); }
      for (let i = 0; i < shape.length - 1; i++) { const [x, y] = shape[i]; tube([f.at(u + x, 0.35 + y * h, W), f.at(u + x, 0.35 + y * h, W + 0.7)], 0.03, 0xe8ebef, 'frame'); }
      for (let k = 0; k < 150; k++) { const y = rnd(), hit = []; for (let i = 1; i < shape.length; i++) { const [a, b] = [shape[i - 1], shape[i]]; if ((a[1] > y) !== (b[1] > y)) hit.push(a[0] + (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1])); } hit.sort((a, b) => a - b); if (hit.length < 2) continue; const j = 2 * Math.floor(rnd() * Math.floor(hit.length / 2)); dot(f.at(u + hit[j] + (hit[j + 1] - hit[j]) * rnd(), 0.35 + y * h, W + rnd() * 0.7), COOL, 0.075); }
      for (const x of [0.3, 1, 1.7]) post(f.at(u + x, 0, W + 0.35), 0.4); };
    const two = [[0, 0], [2.1, 0], [2.1, 0.2], [0.95, 0.2], [1.95, 0.55], [2.1, 0.76], [1.85, 0.93], [1.05, 1], [0.3, 0.92], [0, 0.7], [0.62, 0.7], [0.8, 0.8], [1.1, 0.83], [1.4, 0.74], [1.25, 0.56], [0, 0.22], [0, 0]], seven = [[0, 1], [2.5, 1], [2.5, 0.84], [1.2, 0], [0.45, 0], [1.65, 0.8], [0, 0.8], [0, 1]];
    digit(-31, two, 2.9); digit(-22.6, two, 3.3); digit(-19.8, seven, 3.3);
    const u = -25.8, r = 2.45, y = 1.75; for (const [w, k] of [[W - 0.7, 1], [W + 1.3, 1], [W - 0.7, 0.8], [W + 1.3, 0.8]]) { const p = []; for (let i = 0; i <= 30; i++) { const a = -0.72 + i / 30 * (Math.PI + 1.44); p.push(f.at(u + Math.cos(a) * r * k, y + Math.sin(a) * r * k, w)); } tube(p, 0.04, k === 1 ? GOLD : COOL); string(p, 0.1, COOL, 0.08); }
    for (let i = 0; i < 900; i++) { const a = -0.72 + rnd() * (Math.PI + 1.44), k = 0.8 + rnd() * 0.2; dot(f.at(u + Math.cos(a) * r * k, y + Math.sin(a) * r * k, W - 0.7 + rnd() * 2), COOL, 0.07); }
    for (let k = 0; k < 4; k++) tube(ring(f, u + 0.75, y + r + 0.1 + k * 0.12, W + 0.3, 0.42, 14, 'uw'), 0.04, GOLD); tube(ring(f, u + 0.85, y + r + 0.95, W + 0.3, 0.45, 18), 0.03, WARM);
    for (const x of [-2, 2]) post(f.at(u + x, 0, W + 0.3), 0.45);
    // фасад: белые вертикали по краям, синие с белым в середине, синяя линия над первым этажом и белая бахрома под крышей
    for (let i = -10; i <= 10; i++) { const x = i * 3.6, mid = Math.abs(i) <= 3, w = mid ? 1.7 : 0.95; for (const e of [-0.22, 0.22]) string([f.at(x + e, 5, w), f.at(x + e, 15.6, w)], 0.2, mid && e > 0 ? 0x3d6bff : COOL, mid && e > 0 ? 0.26 : 0.17); if (mid) for (const e of [1.5, 2.1]) string([f.at(x + e, 5, w), f.at(x + e, 15.6, w)], 0.16, 0x3d6bff, 0.26); }
    string([f.at(-37, 4.75, 1), f.at(37, 4.75, 1)], 0.12, BLUE, 0.2); swag(f.at(-37.5, 16.7, 1.1), f.at(37.5, 16.7, 1.1), 0, 0.22, COOL, 0.14, 4);
  }

  // ---------- Аллея: кометы с двух сторон и гирлянды с шарами поперёк ----------
  {
    const f = alley, spans = [[8.5, 88], [125.5, 200]]; for (const [a, b] of spans) for (let u = a, k = 0; u < b; u += 14, k++) {
      for (const sd of [-1, 1]) { const W0 = 6.4, tip = [u, 4.3, sd * 2.7]; for (let j = 0; j < 3; j++) { const p = []; for (let i = 0; i <= 16; i++) { const t = i / 16, e = (j - 1) * 0.3 * (1 - t); p.push(f.at(u + e, 4.3 * Math.sin(t * Math.PI / 2) ** 0.9, sd * (W0 - (W0 - 2.7) * (1 - Math.cos(t * Math.PI / 2)) + Math.abs(e) * 0.4))); } tube(p, 0.024, WHITE); }
        const g = { at: (x, y) => f.at(u, y, sd * 2.55 + x) }; tube(star(g, 0, tip[1], 0, 0.42), 0.04, WARM); tube(star({ at: (x, y) => f.at(u + x, y, sd * 2.55) }, 0, tip[1], 0, 0.42), 0.04, WARM); post(f.at(u, 0, sd * W0), 0.3); }
      if (k % 2) continue; const v = u + 5, y = 6.6; // гирлянда на столбах фонарей
      for (const sd of [-1, 1]) tube([f.at(v, 0, sd * 7.6), f.at(v, y + 0.2, sd * 7.6)], 0.05, 0x23272a, 'frame', 7), post(f.at(v, 0, sd * 7.6), 0.14);
      swag(f.at(v, y, -7.6), f.at(v, y, -2.6), 0.2, 0.2, COOL, 0.085, 4); swag(f.at(v, y - 0.05, -2.6), f.at(v, y - 0.05, 2.6), 0.15, 0.17, WARM, 0.085, 5); swag(f.at(v, y, 2.6), f.at(v, y, 7.6), 0.2, 0.2, COOL, 0.085, 4);
      const g = { at: (x, yy) => f.at(v, yy, x) }; [-2.6, -2.05, -1.4, -0.75, 0, 0.75, 1.4, 2.05, 2.6].forEach((x, i) => { const r = [0.24, 0.27, 0.32, 0.37, 0.44, 0.37, 0.32, 0.27, 0.24][i], cl = [WARM, WARM, WHITE, WARM, WHITE, WARM, WHITE, WARM, WARM][i], yy = y + 0.62 + r * 0.6; tube(ring(g, x, yy, 0, r, 16), 0.028, cl); for (const h of [-0.5, 0, 0.5]) { const l = Math.sqrt(1 - h * h) * r; tube([g.at(x - l, yy + h * r), g.at(x + l, yy + (h + 0.25) * r)], 0.02, cl); } });
      tube([f.at(v, y + 0.35, -2.9), f.at(v, y + 0.35, 2.9)], 0.025, 0x2b2f35, 'frame');
    }
  }

  // ---------- Сани у театра ----------
  {
    const f = C, u0 = 31, w0 = 45, P = (x, y, z) => f.at(u0 + x, y, w0 + z), curl = (cx, cy, r, a0, turn) => Array.from({ length: 15 }, (_, i) => { const k = i / 14, a = a0 + turn * k * 5.2; return [cx + Math.cos(a) * r * (1 - k * 0.75), cy + Math.sin(a) * r * (1 - k * 0.75)]; });
    for (const z of [-0.62, 0.62]) for (const line of [[[-1.5, 0.12], [1.2, 0.12], [1.62, 0.3], [1.72, 0.75], [1.45, 1.2], [1.15, 1.45]], [[-1.35, 0.45], [-1.45, 1.2], [-1.62, 2.15]], [[-1.35, 0.45], [0.9, 0.4], [1.35, 0.95]], [[-1.45, 1.25], [-0.7, 1], [-0.2, 0.75], [0.6, 0.7], [1.2, 0.95]], curl(-1.42, 2.1, 0.22, 0, 1), curl(1.05, 1.5, 0.24, 0, 1), curl(-1.45, 0.35, 0.24, 1.6, 1), curl(-0.35, 1.05, 0.28, 0, -1), curl(1.05, 0.5, 0.2, 3, -1)]) { const p = line.map(([x, y]) => P(x, y, z)); tube(p, 0.03, GOLD); }
    for (let i = 0; i < 11; i++) { const z = -0.6 + i * 0.12; string([P(-1.36, 0.5, z), P(-1.6, 2.1, z)], 0.13, GOLD, 0.06); string([P(0.75, 0.5, z), P(1.45, 1.1, z)], 0.13, GOLD, 0.06); } for (const [x, y] of [[-1.62, 2.15], [-1.36, 0.45], [1.2, 0.95]]) tube([P(x, y, -0.62), P(x, y, 0.62)], 0.03, GOLD);
    const red = new T.MeshStandardMaterial({ color: 0xa81a1c, roughness: 0.7, emissive: 0xff2010, emissiveIntensity: 0.03 }); red.userData.max = 0.12; glows.push(red); for (const [x, y, sx, sy] of [[-0.75, 0.55, 0.9, 0.5], [0.55, 0.36, 0.9, 0.22], [-1.25, 1, 0.12, 0.9]]) { const m = new T.Mesh(new T.BoxGeometry(sx, sy, 1.12), red); m.position.set(...P(x, y, 0)); m.rotation.y = Math.atan2(-f.rz, f.rx); solid(m); }
    for (const x of [-0.9, 0, 0.9]) post(P(x, 0, 0), 0.7);
  }

  // ---------- Светящиеся олени и кони у примэрии ----------
  const beast = (f, u, w, dir, size, horse, rear = 0) => {
    const P = (x, y, z) => { const cr = Math.cos(rear), sr = Math.sin(rear), X = x + 0.55, a = X * cr - (y - 0.9) * sr - 0.55, b = X * sr + (y - 0.9) * cr + 0.9; return f.at(u + dir * a * size, b * size, w + z * size); };
    const part = (a, b, ra, rb, n) => { const A = new T.Vector3(...a), D = new T.Vector3(...b).sub(A), L = D.length(); D.normalize(); const S = new T.Vector3(0, 0, 1).cross(D).normalize(), V = new T.Vector3().crossVectors(D, S); for (let i = 0; i < n; i++) { const k = rnd(), t = rnd() * TAU, r = ra + (rb - ra) * k; dot(P(a[0] + D.x * L * k + (S.x * Math.cos(t) + V.x * Math.sin(t)) * r, a[1] + D.y * L * k + (S.y * Math.cos(t) + V.y * Math.sin(t)) * r, a[2] + D.z * L * k + (S.z * Math.cos(t) + V.z * Math.sin(t)) * r), WARM, 0.075); } tube([P(...a), P(...b)], 0.025, 0xb9893f, 'frame', 4); };
    const k = horse ? 1.25 : 1; part([-0.55, 0.98, 0], [0.5, 1.02, 0], 0.25 * k, 0.24 * k, 190); part([0.48, 1.08, 0], [0.86, 1.62, 0], 0.17 * k, 0.1 * k, 90); part([0.84, 1.66, 0], [1.18, 1.52, 0], 0.11 * k, 0.06, 50);
    for (const [x, z] of [[-0.5, 0.14], [-0.5, -0.14], [0.45, 0.14], [0.45, -0.14]]) { const lift = rear && x > 0 ? 0.35 : 0; part([x, 0.85, z], [x + 0.06 + lift, 0.42 + lift * 0.6, z], 0.08 * k, 0.05, 34); part([x + 0.06 + lift, 0.42 + lift * 0.6, z], [x - lift * 0.2, lift * 0.6, z], 0.045, 0.035, 26); }
    if (horse) { part([-0.78, 1.15, 0], [-1.05, 0.55, 0], 0.09, 0.05, 50); part([0.42, 1.38, 0], [0.8, 1.86, 0], 0.07, 0.07, 60); }
    else for (const z of [-1, 1]) { const h = [[0.84, 1.74, 0.05 * z], [0.74, 2.02, 0.2 * z], [0.86, 2.3, 0.3 * z]]; for (const line of [h, [h[1], [0.95, 2.16, 0.2 * z]], [h[1], [0.6, 2.2, 0.26 * z]]]) { const p = line.map((e) => P(...e)); tube(p, 0.02, 0xb9893f, 'frame', 4); string(p, 0.08, WARM, 0.07); } }
    post(P(0, 0, 0), 0.7);
  };
  beast(hall, -26, 16.4, 1, 1.15, false); beast(hall, -32.5, 16.8, -1, 1.05, false); [0, 1, 2].forEach((i) => beast(hall, 25.6 + i * 2.5, 15.6 + (i % 2) * 1.6, 1, 1.15, true, 0.35 + i * 0.12));

  // Деревья вокруг площади в тёплых гирляндах
  for (const [x, z, k] of plaza.spots) { if (Math.hypot(x - centre[0], z - centre[2]) > 75) continue; for (let i = 0; i < 120; i++) { const y = 0.5 + rnd() * 2.4 * k, r = 0.16 * k, a = y * 9; dot([x + Math.cos(a) * r, y, z + Math.sin(a) * r], WARM, 0.07); } for (let i = 0; i < 90; i++) { const a = rnd() * TAU, b = rnd() * 2 - 1, r = 1.5 * k * Math.sqrt(1 - b * b); dot([x + Math.cos(a) * r, 4.1 * k + b * 1.3 * k, z + Math.sin(a) * r], WARM, 0.075); } }

  // ---------- Сборка ----------
  const power = { value: 1 }, time = { value: 0 }, scale = { value: 400 };
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new T.Float32BufferAttribute(col, 3)); g.setAttribute('par', new T.Float32BufferAttribute(par, 2));
  const dots = new T.Points(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { power, time, scale },
    vertexShader: 'attribute vec2 par; attribute vec3 color; varying vec3 v; uniform float power, time, scale; void main(){ vec4 p = modelViewMatrix * vec4(position, 1.); gl_Position = projectionMatrix * p; float s = par.x * 2.6 * scale / max(.3, -p.z); float tw = .72 + .28 * sin(time * (1.2 + par.y * 2.) + par.y * 40.); v = color * power * tw * min(1., s / 1.6 + .25); gl_PointSize = clamp(s, 1.6, 42.); }',
    fragmentShader: 'varying vec3 v; void main(){ float r = length(gl_PointCoord - .5) * 2.; float a = max(0., 1. - r); vec3 c = v * (a * a * .9) + (v * .5 + dot(v, vec3(.33)) * .7) * smoothstep(.42, .1, r); gl_FragColor = vec4(c, 1.); }' }));
  dots.frustumCulled = false; dots.renderOrder = 3; scene.add(dots);
  const build = (m, mat) => { const e = new T.BufferGeometry(); e.setAttribute('position', new T.Float32BufferAttribute(m.p, 3)); e.setAttribute('normal', new T.Float32BufferAttribute(m.n, 3)); e.setAttribute('color', new T.Float32BufferAttribute(m.c, 3)); e.setIndex(m.i); const o = new T.Mesh(e, mat); o.frustumCulled = false; scene.add(o); return o; };
  const neon = new T.MeshBasicMaterial({ vertexColors: true, fog: false }); build(mesh.neon, neon); build(mesh.frame, new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, metalness: 0.2 }));

  // Фонари: светящийся шар, круг света на земле и два настоящих огня у героя
  const L = plaza.lamps, el = document.createElement('canvas'); el.width = el.height = 64; { const x = el.getContext('2d'), gr = x.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, '#fff'); gr.addColorStop(0.35, 'rgba(255,255,255,.42)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = gr; x.fillRect(0, 0, 64, 64); }
  const soft = new T.CanvasTexture(el), poolMat = new T.MeshBasicMaterial({ map: soft, color: 0x000000, blending: T.AdditiveBlending, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -60 });
  const pools = new T.InstancedMesh(new T.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), poolMat, L.length + 1), m4 = new T.Matrix4(), flat = new T.Matrix4(); L.forEach(([x, y, z], i) => { const r = 3.2 + y * 0.75; pools.setMatrixAt(i, m4.makeTranslation(x, 0.03, z).multiply(flat.makeScale(r, 1, r))); pools.setColorAt(i, c.set(0xffb060)); });
  pools.setMatrixAt(L.length, m4.makeTranslation(centre[0], 0.035, centre[2]).multiply(flat.makeScale(17, 1, 17))); pools.setColorAt(L.length, c.set(0x5f86d8)); pools.frustumCulled = false; pools.renderOrder = 1; scene.add(pools);
  const hg = new T.BufferGeometry(); hg.setAttribute('position', new T.Float32BufferAttribute(L.flatMap(([x, y, z]) => [x, y, z]), 3)); const haloMat = new T.PointsMaterial({ map: soft, color: 0, size: 3.4, sizeAttenuation: true, blending: T.AdditiveBlending, transparent: true, depthWrite: false, fog: false }), halo = new T.Points(hg, haloMat); halo.frustumCulled = false; halo.renderOrder = 3; scene.add(halo);
  const real = [0, 1].map(() => { const l = new T.PointLight(0xffb468, 0, 17, 1.7); l.userData.id = -1; scene.add(l); return l; }), tree = new T.PointLight(0x6d9cff, 0, 30, 1.4); tree.position.set(centre[0], 7, centre[2]); scene.add(tree);
  const base = new T.Color(0xffb468); let k = 1, wait = 0;
  return {
    night(v) { k = v; power.value = 1.05 * v; dots.visible = v > 0.01; neon.color.setScalar(0.35 + 0.75 * v); poolMat.color.setScalar(0.34 * v); haloMat.color.copy(base).multiplyScalar(0.75 * v); pools.visible = halo.visible = v > 0.01; for (const m of glows) m.emissiveIntensity = v * (m.userData.max ?? 0.75); },
    update(dt, x, z, height) {
      time.value += dt; scale.value = height * 0.5 * 1.2; tree.intensity = 60 * k; wait -= dt;
      if (wait < 0) { wait = 0.25; const near = L.map((l, i) => [(l[0] - x) ** 2 + (l[2] - z) ** 2, i]).sort((a, b) => a[0] - b[0]).slice(0, 2).map((e) => e[1]); real.forEach((l) => { l.userData.keep = near.includes(l.userData.id); }); for (const i of near) if (!real.some((l) => l.userData.id === i)) { const l = real.find((e) => !e.userData.keep); if (l) l.userData.next = i, l.userData.keep = true; } }
      for (const l of real) { const swap = l.userData.next !== undefined, goal = swap ? 0 : 55 * k; l.intensity += (goal - l.intensity) * Math.min(1, dt * (swap ? 9 : 4)); if (swap && l.intensity < 2) { const [a, b, e] = L[l.userData.next]; l.position.set(a, b - 0.4, e); l.userData.id = l.userData.next; delete l.userData.next; } }
    }
  };
}

