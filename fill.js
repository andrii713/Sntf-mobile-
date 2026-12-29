// Таксопарки, частные дома, гаражи, стоянки и клумбы во дворах, столбы и трава на пустых местах. Места рассчитаны в filldata.py
import * as T from './lib/three.js';
import DATA from './fill-data.js?v=39';

export function buildFill(scene, { Builder, Frame, M, solid, post, shine }) {
  const group = new T.Group(); scene.add(group);
  const land = new Builder(M, (x, z) => 'f' + Math.floor(x / 500) + '_' + Math.floor(z / 500)), B = new Builder(M, (x, z) => 't' + Math.floor(x / 160) + '_' + Math.floor(z / 160));
  for (let i = 0; i < DATA.grass.length; i += 4) { const [a, b, c, d] = DATA.grass.slice(i, i + 4); land.flat('grass', [[a, b], [c, b], [c, d], [a, d]], 0, 0xffffff, 0.35); }
  land.build(scene);
  const box4 = (f, a, b, c, d) => [f.xz(a, d), f.xz(b, d), f.xz(b, c), f.xz(a, c)];
  const word = (f, i, u0, u1, y0, y1, w) => { const k = Math.min(0.5, (u1 - u0) / (y1 - y0) / 16), a = 1 - (i + 0.98) / 8, b = 1 - (i + 0.02) / 8; B.quad('evname', [f.at(u0, y0, w), f.at(u1, y0, w), f.at(u1, y1, w), f.at(u0, y1, w)], [[0.5 - k, a], [0.5 + k, a], [0.5 + k, b], [0.5 - k, b]], 0xffffff); };
  const car = (x, z, rx, rz, col, taxi) => { const f = new Frame(B, x, z, rx, rz);
    f.prism([[-2.1, 0.3], [2.1, 0.3], [2.1, 0.75], [1.1, 0.92], [-2, 0.95]], -0.86, 0.86, col, 'metal'); f.prism([[-1.75, 0.94], [1.0, 0.92], [0.35, 1.42], [-1.2, 1.44]], -0.76, 0.76, 0x222b32, 'metal'); f.box(-1.15, 0.3, 1.41, 1.47, -0.74, 0.74, col, 'metal');
    for (const u of [-1.35, 1.35]) for (const s of [-1, 1]) f.prism([0, 1, 2, 3, 4, 5, 6, 7].map((k) => [u + Math.cos(k * 0.7854) * 0.32, 0.32 + Math.sin(k * 0.7854) * 0.32]), s * 0.8 - 0.1, s * 0.8 + 0.1, 0x17181a);
    for (const s of [-0.62, 0.62]) { f.box(2.08, 2.13, 0.55, 0.72, s - 0.18, s + 0.18, 0xf4f1e4); f.box(-2.1, -2.03, 0.62, 0.8, s - 0.18, s + 0.18, 0xa8201f); }
    if (taxi) { for (let k = 0; k < 12; k++) for (const s of [-1, 1]) f.box(-1.8 + k * 0.3, -1.65 + k * 0.3, k % 2 ? 0.62 : 0.72, k % 2 ? 0.72 : 0.82, s * 0.875 - 0.01, s * 0.875 + 0.01, 0x15161a); f.box(-0.62, -0.38, 1.47, 1.68, -0.36, 0.36, 0xffcf1f);
      for (const s of [-1, 1]) word(new Frame(B, ...f.xz(-0.5, 0), -f.nx * s, -f.nz * s), 6, -0.34, 0.34, 1.48, 1.67, 0.13); }
    solid(box4(f, -2.1, 2.1, -0.86, 0.86)); };
  const lamp = (f, u, w) => { f.round(u, w, 0, 6.4, 0.11, 0.07, 0x9aa1a5, 6, 'metal'); f.box(u - 0.4, u + 0.4, 6.4, 6.52, w - 0.16, w + 0.16, 0xe6e8e4); post(...f.xz(u, w), 0.15); shine(f.at(u, 6.3, w)); };

  // ---------- Таксопарки ----------
  for (const [x, z, rx, rz, L, W] of DATA.taxi) { const f = new Frame(B, x, z, rx, rz), yellow = 0xf6c21a, G = 4.5;
    B.flat('tar', box4(f, -L, L, -W, W), 0.004, 0xe8e6e0, 0.2); B.flat('tar', box4(f, -G + 0.5, G - 0.5, W, W + 6), 0.004, 0xe8e6e0, 0.2);
    const fence = (g, a, b, w) => { g.box(a, b, 0, 0.35, w - 0.12, w + 0.12, 0xb3b0a8); for (const y of [0.5, 1.15, 1.8]) g.box(a, b, y, y + 0.06, w - 0.03, w + 0.03, yellow, 'metal'); const n = Math.ceil((b - a) / 2.6); for (let k = 0; k <= n; k++) { const u = a + (b - a) * k / n; g.box(u - 0.05, u + 0.05, 0.3, 2.05, w - 0.05, w + 0.05, 0x2b2e33, 'metal'); } const m = Math.floor((b - a) / 0.44); for (let k = 1; k < m; k++) { const u = a + (b - a) * k / m; g.box(u - 0.015, u + 0.015, 0.5, 1.86, w - 0.015, w + 0.015, 0x4a4e54, 'metal'); } solid(box4(g, a, b, w - 0.15, w + 0.15)); };
    fence(f, -L, -G, W); fence(f, G, L, W); fence(f, -L, L, -W); const side = new Frame(B, x, z, f.nx, f.nz); fence(side, -W, W, -L); fence(side, -W, W, L);
    // ворота: столбы, жёлтая балка с вывеской, поднятый шлагбаум
    for (const u of [-G, G]) { f.box(u - 0.25, u + 0.25, 0, 5, W - 0.25, W + 0.25, 0x2b2e33); solid(box4(f, u - 0.25, u + 0.25, W - 0.25, W + 0.25)); }
    f.box(-G - 0.4, G + 0.4, 5, 6.3, W - 0.3, W + 0.3, yellow); for (let k = 0, u = -G - 0.4; u < G + 0.3; u += 0.35, k++) for (const r of [0, 1]) if ((k + r) % 2) f.box(u, Math.min(G + 0.4, u + 0.35), 4.65 + r * 0.17, 4.82 + r * 0.17, W - 0.3, W + 0.3, 0x15161a);
    const back = new Frame(B, x, z, -rx, -rz); word(f, 6, -3, 3, 5.05, 6.25, W + 0.33); word(back, 6, -3, 3, 5.05, 6.25, -W + 0.33);
    for (let k = 0; k < 9; k++) f.box(G - 0.62, G - 0.5, 1 + k * 0.42, 1.42 + k * 0.42, W - 0.5, W - 0.4, k % 2 ? 0xffffff : 0xc4262e);
    // диспетчерская у ворот
    { const a = G + 2, b = G + 9, w0 = W - 6.5, w1 = W - 2; f.box(a, b, 0, 3.1, w0, w1, 0xe9e5d8); f.box(a - 0.3, b + 0.3, 3.1, 3.4, w0 - 0.3, w1 + 0.3, 0x2b2e33); f.box(a - 0.01, b + 0.01, 0, 0.5, w0 - 0.02, w1 + 0.02, yellow); const q = new Frame(B, ...f.xz(a, (w0 + w1) / 2), f.nx, f.nz); // стена к проезду
      q.box(-1.9, 0.3, 1, 2.3, 0, 0.05, 0x4b6470, 'metal'); for (const u of [-1.95, -0.8, 0.3]) q.box(u - 0.04, u + 0.04, 0.95, 2.35, 0.05, 0.1, 0xf4f4f0); q.box(0.8, 1.8, 0.1, 2.3, 0, 0.06, 0x6b4a34); f.box(a + 0.8, b - 0.8, 1, 2.3, w1, w1 + 0.05, 0x4b6470, 'metal'); f.box(a + 0.8, b - 0.8, 1, 2.3, w0 - 0.05, w0, 0x4b6470, 'metal');
      f.box(a + 1, b - 1, 3.4, 4.5, w1 - 0.5, w1 - 0.3, yellow); word(f, 6, a + 1.1, b - 1.1, 3.45, 4.45, w1 - 0.27); solid(box4(f, a, b, w0, w1), true); shine(f.at(a - 0.4, 3, (w0 + w1) / 2)); }
    // места и машины вдоль задней стороны и слева от ворот
    const slots = []; for (let u = -L + 2.2; u <= L - 2; u += 3) slots.push([u, -W + 3.4, 1]); for (let u = -L + 2.2; u <= -G - 4; u += 3) slots.push([u, W - 3.4, -1]);
    slots.forEach(([u, w, s], i) => { B.flat('paint', box4(f, u - 1.56, u - 1.44, w - 2.6, w + 2.6), 0.012, 0xffffff); if ([1, 2, 4, 5, 8, 11, 12, 14, 17, 19, 20, 23].includes(i % 25)) car(...f.xz(u, w), f.nx * s, f.nz * s, i % 5 === 4 ? 0xf0f0ec : yellow, true); });
    for (const u of [-L + 1, 0, L - 1]) lamp(f, u, -W + 0.6); lamp(f, -L + 1, W - 0.7); lamp(f, L - 1, W - 0.7);
  }

  // ---------- Частные дома ----------
  for (const [x, z, rx, rz, n] of DATA.houses) { const f = new Frame(B, x, z, rx, rz), wall = [0xe4dcc9, 0xd9ccb4, 0xc9d3cf, 0xe6d3b0, 0xd8c3bd][n % 5], roof = [0x8d4a38, 0x7b5a48, 0x6d7478, 0x9a5a3c][n % 4], trim = [0x3f6f9e, 0x5b7f4a, 0xf0efe8, 0x7a4a2c][(n >> 3) % 4], S = 4.3, w0 = -6, w1 = 2;
    f.box(-S, S, 0, 3.1, w0, w1, wall); f.box(-S - 0.05, S + 0.05, 0, 0.5, w0 - 0.05, w1 + 0.05, 0x8b867d); f.prism([[-S - 0.5, 2.95], [S + 0.5, 2.95], [0, 5.5]], w0 - 0.5, w1 + 0.4, roof); f.prism([[-S, 3.1], [S, 3.1], [0, 5.25]], w1 + 0.4, w1 + 0.43, wall); f.box(1.6, 2.2, 3.6, 5.9, -3.4, -2.8, 0x9a5a48);
    for (const u of [-2.4, 2.4]) { f.box(u - 0.75, u + 0.75, 1, 2.35, w1, w1 + 0.06, trim); f.box(u - 0.6, u + 0.6, 1.12, 2.23, w1 + 0.06, w1 + 0.08, 0x44555f, 'metal'); f.box(u - 0.03, u + 0.03, 1.12, 2.23, w1 + 0.08, w1 + 0.1, trim); } f.box(-0.5, 0.5, 0.1, 2.2, w1, w1 + 0.06, 0x5b3f30); f.box(-0.9, 0.9, 0, 0.14, w1, w1 + 0.9, 0xa7a49c); solid(box4(f, -S, S, w0, w1), true);
    const E = 8.2; for (const [a, b] of [[-E, -0.7], [0.7, 3.6], [6.8, E]]) { f.box(a, b, 0, 1.45, E - 0.06, E + 0.06, trim); solid(box4(f, a, b, E - 0.1, E + 0.1)); } for (const u of [-E, -0.7, 0.7, 3.6, 6.8, E]) f.box(u - 0.14, u + 0.14, 0, 1.7, E - 0.14, E + 0.14, 0xb9b1a2);
    for (const u of [-E, E]) { f.box(u - 0.04, u + 0.04, 0, 1.3, -E, E, 0x9a8a70); solid(box4(f, u - 0.1, u + 0.1, -E, E)); } f.box(-0.6, 0.6, 0, 0.02, w1 + 0.9, E, 0xb5afa3); f.box(-7.2, -5, 0, 0.55, -5, 5, 0xffffff, 'hedge'); solid(box4(f, -7.2, -5, -5, 5));
  }

  // ---------- Дворы ----------
  for (const [kind, x, z, rx, rz, n] of DATA.yard) { const f = new Frame(B, x, z, rx, rz);
    if (kind === 0) { B.flat('tar', box4(f, -13, 13, -5, 5), 0.004, 0xd9d5cc, 0.2); f.box(-12.8, 12.8, 0, 2.5, -4.6, 0.6, 0xa9a59b); f.box(-13, 13, 2.5, 2.68, -4.8, 0.8, 0x55585a); for (let k = 0; k < 8; k++) { const u = -11.2 + k * 3.2, c = [0x6b4a38, 0x4a5f52, 0x55606a, 0x7d4038, 0x3f5670][(n + k * 3) % 5]; f.box(u - 1.25, u + 1.25, 0.05, 2.2, 0.6, 0.67, c, 'metal'); f.box(u - 0.02, u + 0.02, 0.05, 2.2, 0.67, 0.7, 0x1d1f22); f.box(u + 0.1, u + 0.35, 1, 1.12, 0.67, 0.73, 0xb9bcbd); } solid(box4(f, -12.8, 12.8, -4.6, 0.6), true); }
    else if (kind === 1) { B.flat('tar', box4(f, -13, 13, -6.5, 6.5), 0.004, 0xe4e1da, 0.2); for (let k = 0; k < 10; k++) { const u = -12.5 + k * 2.7; B.flat('paint', box4(f, u - 0.06, u + 0.06, -6, -1), 0.012, 0xffffff); if (k < 9 && (n >> k) % 2) car(...f.xz(u + 1.35, -3.5), f.nx, f.nz, [0xd9dcdd, 0x22252a, 0x8d9296, 0x9b2327, 0x27467c, 0xf0f0ec, 0x5b6166][(n + k * 5) % 7]); } lamp(f, 12.6, 5.9); }
    else { B.flat('paver', box4(f, -6, 6, -6, 6), 0.012, 0xddd6ca, 0.35); f.round(0, 0, 0, 0.5, 2.7, 2.7, 0xb9ab8f, 14); f.round(0, 0, 0.5, 0.62, 2.45, 2.3, 0x5a4030, 14); for (let k = 0; k < 22; k++) { const a = k * 2.4, r = 0.35 + (k % 7) * 0.27; f.round(Math.cos(a) * r, Math.sin(a) * r, 0.6, 0.95, 0.12, 0.2, [0xd8434f, 0xf2c53d, 0xffffff, 0xb65bb0][k % 4], 5); } post(x, z, 2.75);
      for (const s of [-1, 1]) { const g = new Frame(B, ...f.xz(0, s * 4.6), -rx * s, -rz * s); g.box(-1, 1, 0.42, 0.5, -0.22, 0.24, 0x8a5a3c); g.box(-1, 1, 0.6, 0.95, -0.28, -0.22, 0x8a5a3c); for (const u of [-0.8, 0.8]) g.box(u - 0.04, u + 0.04, 0, 0.95, -0.26, 0.2, 0x2f3336); solid(box4(g, -1, 1, -0.28, 0.25)); } lamp(f, 5.4, 5.4); }
  }

  // ---------- Столбы с проводами ----------
  for (const row of DATA.poles) { let p = null; for (let i = 0; i < row.length; i += 2) { const q = [row[i], row[i + 1]], j = i + 2 < row.length ? i : i - 2, e = Frame.edge(B, [row[j], row[j + 1]], [row[j + 2], row[j + 3]]), f = new Frame(B, ...q, e.rx, e.rz); f.round(0, 0, 0, 8.6, 0.17, 0.11, 0xb1ada4, 6); f.box(-0.06, 0.06, 8, 8.14, -1.1, 1.1, 0x8a8780); post(...q, 0.2);
    if (p) { const g = Frame.edge(B, p, q); if (g.len < 60) for (const w of [-1, 0, 1]) g.box(-g.len / 2, g.len / 2, 8.16, 8.19, w - 0.015, w + 0.015, 0x24262a); } p = q; } }

  B.build(group);
  return group.children.map((m) => { m.geometry.computeBoundingSphere(); const q = m.geometry.boundingSphere; return { m, x: q.center.x, z: q.center.z, r: q.radius }; });
}
export const greens = DATA.trees, parks = DATA.taxi;
