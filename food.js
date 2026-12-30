// Где курьер берёт заказы: McDonald's и Kaufland у дороги на БАМ (Дечебал, 130 и 133), Andy's у автовокзала (Штефан чел Маре, 8/4), Oliva в центре
import * as T from './lib/three.js';

export function buildFood(scene, { Builder, Frame, M, layer, texture, post, solid, shine, roads, ribbons }) {
  const B = new Builder(M, (x, z) => 'food' + Math.floor(x / 120) + '_' + Math.floor(z / 120));
  const NAMES = [["McDonald's", '#c41f26', '#ffc72c'], ['Kaufland', '#e10915', '#ffffff'], ["Andy's Pizza", '#b3202a', '#ffffff'], ['LIVRARE · ДОСТАВКА', '#23262a', '#ffd34d'], ['McDrive →', '#2b2826', '#ffc72c'], ['M', '', '#ffc72c'], ['P', '#1c55b0', '#ffffff'], ['Oliva', '#3f4a2a', '#f1e6c0'], ['Glovo', '#ffc244', '#00806a'], ['КУРЬЕРЫ · CURIERI', '#00a082', '#ffffff']];
  M.food = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, transparent: true, alphaTest: 0.35, side: T.DoubleSide, map: texture(layer(512, 1280, '#fff', (c) => NAMES.forEach(([t, b, k], i) => { c.clearRect(0, i * 128, 512, 128); if (b) { c.fillStyle = b; c.fillRect(0, i * 128, 512, 128); } c.fillStyle = k; c.font = i === 5 ? '900 140px Arial, sans-serif' : i === 8 ? '900 122px Arial, sans-serif' : i === 9 ? 'bold 52px Arial, sans-serif' : 'bold 76px Arial, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(t, 256, i * 128 + 68, 480); })), true, true) });
  M.food.emissive.set(0xffffff); M.food.emissiveMap = M.food.map; M.food.emissiveIntensity = 0.3;
  const sign = (f, i, u0, u1, y0, y1, w) => B.quad('food', [f.at(u0, y0, w), f.at(u1, y0, w), f.at(u1, y1, w), f.at(u0, y1, w)], [[0, 1 - (i + 0.99) / 10], [1, 1 - (i + 0.99) / 10], [1, 1 - (i + 0.01) / 10], [0, 1 - (i + 0.01) / 10]], 0xffffff);
  const block = (f, u0, u1, w0, w1) => solid([f.xz(u0, w1), f.xz(u1, w1), f.xz(u1, w0), f.xz(u0, w0)], true);
  const glass = (f, u0, u1, y0, y1, w, n) => { f.box(u0, u1, y0, y1, w, w + 0.04, 0x3f5866, 'metal'); for (let k = 0; k <= n; k++) { const u = u0 + (u1 - u0) * k / n; f.box(u - 0.05, u + 0.05, y0, y1, w, w + 0.12, 0x1d1f22); } f.box(u0, u1, y1, y1 + 0.1, w, w + 0.12, 0x1d1f22); };
  const table = (f, u, w, umb) => { f.round(u, w, 0, 0.72, 0.05, 0.05, 0x2f3236, 6); f.round(u, w, 0.72, 0.77, 0.5, 0.5, 0xa5714a, 12); f.round(u, w, 0.77, 2.3, 0.03, 0.03, 0xc9cdd0, 6, 'metal'); f.round(u, w, 2.2, 2.75, 1.4, 0.06, umb, 8); for (const a of [-0.9, 0.9]) { f.box(u + a - 0.22, u + a + 0.22, 0.42, 0.48, w - 0.22, w + 0.22, 0x8a5a3c); f.box(u + a * 1.22 - 0.03, u + a * 1.22 + 0.03, 0.48, 0.95, w - 0.22, w + 0.22, 0x8a5a3c); } post(...f.xz(u, w), 0.55); };
  const lamp = (f, u, w) => { f.round(u, w, 0, 5.5, 0.09, 0.06, 0x6f767b, 8, 'metal'); f.box(u - 0.35, u + 0.35, 5.45, 5.6, w - 0.15, w + 0.15, 0xf4efdc); post(...f.xz(u, w), 0.15); shine(f.at(u, 5.4, w)); };

  // ---------- McDonald's и Kaufland ----------  u — вдоль дороги на БАМ, o — от середины дороги вглубь
  const F = new Frame(B, -232, -837, 0.6702, 0.7422), P = (u, o) => F.xz(u, -o);
  const flat = (mat, u0, u1, o0, o1, y, c, k = 0.2) => B.flat(mat, [P(u0, o0), P(u1, o0), P(u1, o1), P(u0, o1)], y, c, k);
  // как на карте: McDonald's у дороги рядом с кофейней, за ним общая парковка, Kaufland в глубине боком к дороге, входом к парковке. Заезд один
  flat('tar', 42, 84, 9, 92, 0.01, 0xe0dcd4); flat('tar', 84, 114, 38, 92, 0.01, 0xe0dcd4); flat('paver', 86, 114, 6, 38, 0.004, 0xd6cec2, 0.35); flat('paver', 40, 45, 28, 88, 0.014, 0xd9d2c8, 0.35);
  const drive = [{ kind: 'service', w: 6, line: [P(76, 0), P(76, 58), P(59, 58), P(59, 24), P(76, 24)] }]; ribbons(B, drive); roads.push(...drive);
  // разметка парковки: два ряда мест вдоль входа в Kaufland
  for (const [a, b] of [[47, 52.5], [64.5, 70]]) { for (let o = 30; o <= 84; o += 2.7) flat('paint', a, b, o, o + 0.12, 0.02, 0xffffff); flat('paint', a, a + 0.12, 30, 84, 0.02, 0xffffff); }
  for (let o = 42; o <= 86; o += 2.7) flat('paint', 90, 95.5, o, o + 0.12, 0.02, 0xffffff);
  for (const [u, o] of [[56, 88], [80, 88], [85, 44]]) lamp(F, u, -o);
  // McDonald's: тёмный корпус, деревянные рейки, красный пояс и жёлтая M
  const Mc = new Frame(B, ...P(48, -9), 0.6702, 0.7422); // окна к дороге
  Mc.box(40, 64, 0, 4.2, -37, -23, 0x3a3836); Mc.box(39.6, 64.4, 4.2, 4.6, -37.4, -22.6, 0x26252a); Mc.box(40, 64, 3.1, 4, -23, -22.8, 0xc41f26);
  for (let u = 40.3; u < 46; u += 0.45) Mc.box(u, u + 0.18, 0.1, 3.05, -23, -22.88, 0xa8683a);
  glass(Mc, 46.5, 62.8, 0.35, 2.9, -23, 8); Mc.box(53.4, 55.4, 0.05, 2.5, -22.9, -22.82, 0x8fa8b2, 'metal');
  sign(Mc, 0, 47, 59, 3.15, 3.98, -22.75); Mc.box(41, 45, 4.6, 7.2, -30, -29.6, 0xc41f26); sign(Mc, 5, 40.6, 45.4, 4.7, 7.1, -29.55);
  Mc.box(39.7, 40, 1, 2.3, -34, -31.6, 0xe8a25e); Mc.box(38.6, 40, 2.6, 2.75, -34.4, -31.2, 0x26252a); sign(Mc, 4, 41, 45.5, 2.2, 2.95, -22.7); // окно McDrive сбоку
  block(Mc, 40, 64, -37, -23); shine(Mc.at(50, 3, -21.8)); shine(Mc.at(60, 3, -21.8));
  for (const [u, o] of [[92, 33], [99, 34], [106, 33]]) table(F, u, -o, 0xc41f26);
  F.round(83, -8, 0, 6.4, 0.16, 0.14, 0x6f767b, 8, 'metal'); F.box(81.4, 84.6, 6.4, 9, -8.15, -7.85, 0xc41f26); sign(F, 5, 81.4, 84.6, 6.5, 8.9, -7.83); post(...P(83, 8), 0.25); shine(F.at(83, 6.4, -7.3));
  // Kaufland: длинный белый корпус с красным поясом и стеклянным входом
  const K = new Frame(B, ...P(40, 0), 0.7422, -0.6702); // u — от дороги вглубь, w — к парковке
  K.box(32, 84, 0, 6.6, -20, 0, 0xe6e4de); K.box(31.6, 84.4, 6.6, 7, -20.4, 0.4, 0x8f9294); K.box(32, 84, 4.7, 6.4, 0, 0.2, 0xe10915);
  sign(K, 1, 49, 67, 4.8, 6.35, 0.28); K.box(50, 66, 0, 4.2, 0, 1.8, 0xd5d3cd); glass(K, 51, 65, 0.1, 3.6, 1.8, 8); K.box(49.6, 66.4, 4.2, 4.6, 0, 2.6, 0xe10915);
  K.box(55.6, 60.4, 0.05, 2.9, 1.92, 2, 0x8fa8b2, 'metal'); for (const u of [34, 40, 74, 80]) glass(K, u - 2, u + 2, 0.9, 3.4, 0, 3);
  block(K, 32, 84, -20, 0); block(K, 50, 66, 0, 1.8); for (const u of [52, 58, 64]) shine(K.at(u, 3.8, 3.2)); for (const u of [38, 78]) shine(K.at(u, 4.5, 1.2));
  // навес для тележек
  for (const u of [70, 76]) for (const w of [1, 3]) K.box(u - 0.06, u + 0.06, 0, 2.3, w - 0.06, w + 0.06, 0x6f767b, 'metal'); K.box(69.8, 76.2, 2.3, 2.45, 0.8, 3.2, 0xe10915);
  for (let u = 70.6; u < 75.8; u += 0.7) { K.box(u, u + 0.5, 0.45, 0.95, 1.5, 2.5, 0xb9bec2, 'metal'); K.box(u + 0.1, u + 0.16, 0, 0.45, 1.6, 2.4, 0x2f3236); }
  block(K, 69.8, 76.2, 0.8, 3.2);
  for (const u of [70.5, 81.5]) { F.round(u, -7, 0, 3, 0.07, 0.07, 0x6f767b, 8, 'metal'); sign(F, 6, u - 0.6, u + 0.6, 2.4, 3.6, -6.9); post(...P(u, 7), 0.12); }

  // ---------- Andy's у автовокзала: стена дома, что смотрит на дорогу ----------
  const A = Frame.edge(B, [760.3, -826], [754.7, -835]);
  A.box(-5.3, 5.3, 0, 4.1, 0.02, 0.14, 0x5a4030); glass(A, -4.9, -0.9, 0.4, 2.8, 0.14, 4); glass(A, 1, 4.9, 0.4, 2.8, 0.14, 4);
  A.box(-0.7, 0.8, 0.05, 2.6, 0.14, 0.2, 0x8fa8b2, 'metal'); A.box(-5.4, 5.4, 3, 4.15, 0.14, 0.34, 0xb3202a); sign(A, 2, -3.6, 3.6, 3.05, 4.1, 0.36);
  for (let k = 0; k < 14; k++) A.box(-5.3 + k * 0.757, -5.3 + (k + 1) * 0.757, 2.82, 2.94, 0.14, 1.25, k % 2 ? 0xf4f1ea : 0xb3202a);
  sign(A, 3, -4.6, -1.4, 0.55, 1.35, 0.3); for (const u of [-5, 5]) { A.round(u, 0.6, 0, 0.55, 0.28, 0.34, 0x3a3532, 8); A.round(u, 0.6, 0.55, 1.2, 0.34, 0.1, 0xffffff, 8, 'hedge'); }
  for (const u of [-3, 0, 3]) shine(A.at(u, 2.75, 0.9));

  // ---------- Oliva: выдача заказов и ещё столики во дворе ----------
  const O = new Frame(B, 180, -221.2, -0.7134, 0.7007);
  for (const u of [-9.5, -6.2]) table(O, u, 3.6, 0x5c6b3a);
  for (const u of [-3.7, -2.3]) O.box(u - 0.04, u + 0.04, 0, 1.9, 2.96, 3.04, 0x26282a, 'metal'); O.box(-3.9, -2.1, 1.05, 2.05, 2.94, 3.06, 0x3f4a2a); sign(O, 7, -3.8, -2.2, 1.55, 2, 3.08); sign(O, 3, -3.85, -2.15, 1.1, 1.53, 3.08); post(...O.xz(-3, 3), 0.8);
  for (let k = 0; k <= 16; k++) { const u = -11 + k * 0.62, y = 2.9 - Math.sin(k / 16 * Math.PI) * 0.3; O.box(u - 0.05, u + 0.05, y - 0.05, y + 0.05, 5.2, 5.3, 0xffdf9a); }
  for (const u of [-11, -1.1]) { O.box(u - 0.06, u + 0.06, 0, 2.95, 5.19, 5.31, 0x2f3236); post(...O.xz(u, 5.25), 0.12); } shine(O.at(-6, 2.7, 5.2));
  // ---------- Glovo: угловой дом в центре, отсюда начинается работа курьером ----------
  {
    const G = new Frame(B, 4, -65, 0.547, -0.837), yel = 0xffc244, green = 0x00a082, dark = 0x26282b;
    B.flat('paver', [G.xz(-9, 8.5), G.xz(9, 8.5), G.xz(9, -6), G.xz(-9, -6)], 0.012, 0xd9d2c8, 0.35);
    G.box(-7, 7, 0, 7.2, -5, 4, yel); G.box(-7.2, 7.2, 7.2, 7.55, -5.2, 4.2, green); G.box(-7.05, 7.05, 0, 0.5, -5.05, 4.05, dark);
    G.box(-7.1, 7.1, 3.3, 3.55, -5.1, 4.1, green); glass(G, -6.4, -1.4, 0.5, 2.9, 4, 4); glass(G, 1.4, 6.4, 0.5, 2.9, 4, 4);
    G.box(-1, 1, 0.05, 2.8, 4, 4.08, 0x8fa8b2, 'metal'); G.box(-0.05, 0.05, 0.05, 2.8, 4.08, 4.12, dark); G.box(-1.8, 1.8, 2.95, 3.12, 4, 5.4, green);
    for (let u = -5.6; u < 5; u += 3.2) glass(G, u, u + 2.2, 4.2, 6.1, 4, 2);
    sign(G, 8, -3.4, 3.4, 5.3, 7.0, 4.16); sign(G, 9, -6.4, 6.4, 3.6, 4.15, 4.16);
    // боковые стены (дом угловой): окна и вывеска
    for (const s of [-1, 1]) { const S = new Frame(B, ...G.xz(s * 7, -0.5), G.rx * 0 - G.nx * s, -G.nz * s); glass(S, -3.6, 3.6, 0.5, 2.9, 0, 5); for (const u of [-3, 0.8]) glass(S, u, u + 2.2, 4.2, 6.1, 0, 2); }
    // куб с названием на крыше
    G.box(-2.2, 2.2, 7.55, 9.35, 1, 3.4, yel); sign(G, 8, -2.1, 2.1, 7.7, 9.2, 3.43);
    // жёлтые сумки курьеров и два скутера у входа
    for (const u of [2.4, 3.3]) { G.box(u - 0.35, u + 0.35, 0, 0.8, 4.3, 4.9, yel); G.box(u - 0.36, u + 0.36, 0.8, 0.9, 4.29, 4.91, green); }
    for (const u of [-6, -3.8]) { for (const w of [5.3, 6.6]) G.prism(Array.from({ length: 12 }, (_, i) => [u + Math.cos(i / 6 * Math.PI) * 0.3, 0.3 + Math.sin(i / 6 * Math.PI) * 0.3]), w - 0.07, w + 0.07, 0x141517);
      G.box(u - 0.2, u + 0.2, 0.35, 0.55, 5.3, 6.6, dark); G.box(u - 0.22, u + 0.22, 0.55, 0.85, 5.4, 6, green); G.box(u - 0.05, u + 0.05, 0.45, 1.2, 6.45, 6.55, 0xc9cdd0, 'metal'); G.box(u - 0.35, u + 0.35, 1.18, 1.25, 6.45, 6.55, dark); G.box(u - 0.3, u + 0.3, 0.85, 1.45, 5, 5.55, yel); post(...G.xz(u, 5.9), 0.75); }
    block(G, -7, 7, -5, 4); for (const u of [-4, 0, 4]) shine(G.at(u, 3.1, 5));
  }
  B.build(scene);
}
