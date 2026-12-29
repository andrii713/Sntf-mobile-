// Вывески кафе и магазинов, дорожные знаки, пешеходные переходы и светофоры
import * as T from './lib/three.js';
import DATA from './signs-data.js?v=37';

const NAMES = [['ZEN COFFEE', '#43202a', '#e8d7a0'], ["Andy's Pizza", '#b3202a', '#ffffff'], ['Carul cu Bere', '#3b2a1d', '#f0c24a'], ['LIBRARIUS', '#1f2a44', '#ffffff'], ['SLAVENA', '#2f8f3a', '#ffffff'], ['FARMACIE', '#1f8f4a', '#ffffff'], ['FAMILY MARKET', '#c3202b', '#ffffff'], ['SALAT', '#5f9f35', '#ffffff'],
  ['ASEVIA', '#27508f', '#ffffff'], ['RĂDOP', '#d98a2a', '#1b1c20'], ['Wine House', '#5b1f3a', '#f1dfc0'], ['LidoLux', '#15161a', '#ff6a13'], ['FLORI', '#d8578f', '#ffffff'], ['DENTAURUM', '#f4f6f7', '#1c7fa8'], ['Fourchette', '', '#ff6a5a'], ['JUCĂRENIA', '', '#f0523f'],
  ['enter', '', '#ffffff'], ['sinsay', '', '#ffffff'], ['Crafti', '', '#f5ad2c'], ['Elody', '', '#ff7ab8'], ['otp bank', '#52ae30', '#ffffff'], ['EQUIVALENZA', '', '#e6e8ea'], ['express', '#c3202b', '#ffffff'], ['linella', '#f4f4f2', '#d3202c'],
  ['DeFacto', '', '#ffffff'], ['NEXT', '', '#ffffff'], ['OVICO', '', '#ffffff'], ['SPORT SPIRIT', '', '#ffffff'], ['VOIS', '', '#ffffff'], ['citron', '', '#ffffff'], ['TAGAER', '', '#ffffff'], ['PARADIS', '', '#e9e2d2']];

export function signSetup(kit) { // краски и кисть для вывесок: 32 названия на одной картинке
  const { M, layer, texture } = kit;
  M.logo = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, transparent: true, alphaTest: 0.35, side: T.DoubleSide, map: texture(layer(1024, 2048, '#fff', (c) => NAMES.forEach(([t, b, k], i) => { const x = i % 2 * 512, y = Math.floor(i / 2) * 128; c.clearRect(x, y, 512, 128); if (b) { c.fillStyle = b; c.fillRect(x, y, 512, 128); } c.fillStyle = k; c.font = (i === 2 || i === 10 ? 'italic bold 74px Georgia, serif' : 'bold 72px Arial, sans-serif'); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(t, x + 256, y + 68, 480); })), true, true) });
  M.logo.emissive.set(0xffffff); M.logo.emissiveMap = M.logo.map; M.logo.emissiveIntensity = 0.2;
  kit.logo = (B, f, i, u0, u1, y0, y1, w) => { const e = 0.004, a = i % 2 / 2 + e, b = i % 2 / 2 + 0.5 - e, t = 1 - Math.floor(i / 2) / 16 - e, d = t - 1 / 16 + 2 * e; B.quad('logo', [f.at(u0, y0, w), f.at(u1, y0, w), f.at(u1, y1, w), f.at(u0, y1, w)], [[a, d], [b, d], [b, t], [a, t]], 0xffffff); };
}

export function buildSigns(scene, { Builder, Frame, M, layer, texture, post }) {
  const B = new Builder(M, (x, z) => 'z' + Math.floor(x / 200) + '_' + Math.floor(z / 200)), S = 256;
  const walker = (c, x, y, k, col) => { c.strokeStyle = c.fillStyle = col; c.lineWidth = 11 * k; c.lineCap = 'round'; c.beginPath(); c.arc(x + 4 * k, y - 46 * k, 11 * k, 0, 7); c.fill(); const l = (...p) => { c.beginPath(); p.forEach(([a, b], i) => c[i ? 'lineTo' : 'moveTo'](x + a * k, y + b * k)); c.stroke(); }; l([2, -30], [-2, 6]); l([-2, 6], [18, 26], [24, 50]); l([-2, 6], [-14, 28], [-30, 48]); l([2, -26], [22, -8], [34, -10]); l([0, -26], [-20, -12], [-26, 4]); };
  const round = (c, edge, fill) => { c.fillStyle = edge; c.beginPath(); c.arc(128, 128, 120, 0, 7); c.fill(); c.fillStyle = fill; c.beginPath(); c.arc(128, 128, 94, 0, 7); c.fill(); }, tri = (c, flip) => { const P = (r) => { c.beginPath(); for (let i = 0; i < 3; i++) { const a = -Math.PI / 2 + i * 2.0944 + (flip ? Math.PI : 0); c.lineTo(128 + Math.cos(a) * r, (flip ? 104 : 150) + Math.sin(a) * r); } c.closePath(); }; c.fillStyle = '#c8202a'; c.lineJoin = 'round'; P(132); c.fill(); c.fillStyle = '#fff'; P(92); c.fill(); }, blue = (c) => { c.fillStyle = '#fff'; c.fillRect(8, 8, 240, 240); c.fillStyle = '#1c55b0'; c.fillRect(16, 16, 224, 224); }, word = (c, t, col, size, y = 134) => { c.fillStyle = col; c.font = `bold ${size}px Arial, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(t, 128, y); };
  const DRAW = [
    (c) => { blue(c); c.fillStyle = '#fff'; c.beginPath(); c.moveTo(128, 34); c.lineTo(226, 214); c.lineTo(30, 214); c.fill(); walker(c, 126, 150, 1.05, '#15161a'); c.fillStyle = '#15161a'; for (let i = 0; i < 5; i++) c.fillRect(62 + i * 28, 202, 15, 8); }, // переход
    (c) => { const oct = (r) => { c.beginPath(); for (let i = 0; i < 8; i++) c.lineTo(128 + Math.cos(i * 0.7854 + 0.3927) * r, 128 + Math.sin(i * 0.7854 + 0.3927) * r); c.fill(); }; c.fillStyle = '#fff'; oct(126); c.fillStyle = '#c8202a'; oct(116); word(c, 'STOP', '#fff', 82); },
    (c) => tri(c, true), // уступи дорогу
    (c) => { const d = (r) => { c.beginPath(); c.moveTo(128, 128 - r); c.lineTo(128 + r, 128); c.lineTo(128, 128 + r); c.lineTo(128 - r, 128); c.fill(); }; c.fillStyle = '#fff'; d(126); c.fillStyle = '#15161a'; d(112); c.fillStyle = '#fff'; d(106); c.fillStyle = '#f4c21b'; d(80); }, // главная
    (c) => { round(c, '#c8202a', '#fff'); word(c, '50', '#15161a', 116); },
    (c) => { blue(c); word(c, 'P', '#fff', 200); },
    (c) => { round(c, '#c8202a', '#c8202a'); c.fillStyle = '#fff'; c.fillRect(46, 106, 164, 44); },
    (c) => { blue(c); word(c, 'BUS', '#fff', 96); },
    (c) => { round(c, '#fff', '#1c55b0'); c.fillStyle = '#1c55b0'; c.beginPath(); c.arc(128, 128, 114, 0, 7); c.fill(); c.strokeStyle = c.fillStyle = '#fff'; c.lineWidth = 22; for (let i = 0; i < 3; i++) { const a = i * 2.0944; c.beginPath(); c.arc(128, 128, 62, a, a + 1.35); c.stroke(); const e = a + 1.5, x = 128 + Math.cos(e) * 62, y = 128 + Math.sin(e) * 62; c.beginPath(); c.moveTo(x + Math.cos(e + 1.57) * 26, y + Math.sin(e + 1.57) * 26); c.lineTo(x + Math.cos(e) * 28, y + Math.sin(e) * 28); c.lineTo(x - Math.cos(e) * 28, y - Math.sin(e) * 28); c.fill(); } }, // кольцо
    (c) => { tri(c); walker(c, 104, 168, 0.72, '#15161a'); walker(c, 152, 172, 0.62, '#15161a'); }, // дети
    (c) => { round(c, '#c8202a', '#1c55b0'); c.strokeStyle = '#c8202a'; c.lineWidth = 24; c.beginPath(); c.moveTo(60, 60); c.lineTo(196, 196); c.stroke(); },
    (c) => { round(c, '#c8202a', '#fff'); word(c, '30', '#15161a', 116); }];
  M.road = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.4, transparent: true, alphaTest: 0.4, map: texture(layer(1024, 1024, '#fff', (c) => { c.clearRect(0, 0, 1024, 1024); DRAW.forEach((d, i) => { c.save(); c.translate(i % 4 * S, Math.floor(i / 4) * S); d(c); c.restore(); }); }), true, true) });
  M.road.emissive.set(0xffffff); M.road.emissiveMap = M.road.map; M.road.emissiveIntensity = 0.12;
  const plate = (f, i, y, r = 0.36) => { const a = i % 4 / 4, t = 1 - Math.floor(i / 4) / 4; B.quad('road', [f.at(-r, y - r, 0.07), f.at(r, y - r, 0.07), f.at(r, y + r, 0.07), f.at(-r, y + r, 0.07)], [[a, t - 0.25], [a + 0.25, t - 0.25], [a + 0.25, t], [a, t]], 0xffffff); f.box(-0.14, 0.14, y - 0.2, y + 0.2, 0.035, 0.06, 0x8a9094, 'metal'); };
  for (const [i, x, z, nx, nz] of DATA.signs) { const f = new Frame(B, x, z, nz, -nx); f.round(0, 0, 0, 2.9, 0.035, 0.035, 0x9aa1a5, 6, 'metal'); plate(f, i, 2.5); post(x, z, 0.1); }
  for (const [x, z, rx, rz, w] of DATA.zebra) { const f = new Frame(B, x, z, rx, rz); for (let q = -w / 2 + 0.35; q < w / 2 - 0.4; q += 1.05) B.flat('paint', [f.xz(-1.8, q), f.xz(1.8, q), f.xz(1.8, q + 0.5), f.xz(-1.8, q + 0.5)], 0.01, 0xffffff); for (const s of [-1, 1]) B.flat('paint', [f.xz(s * 3, s > 0 ? -w / 2 + 0.2 : 0.2), f.xz(s * 3.3, s > 0 ? -w / 2 + 0.2 : 0.2), f.xz(s * 3.3, s > 0 ? -0.2 : w / 2 - 0.2), f.xz(s * 3, s > 0 ? -0.2 : w / 2 - 0.2)], 0.01, 0xffffff); }
  // светофоры работают вместе с тем, что у остановки «Центр»: go — вдоль главной улицы, no — поперёк
  for (const [x, z, nx, nz, set, arm] of DATA.lights) { const f = new Frame(B, x, z, nz, -nx), g = set ? 'no' : 'go'; f.round(0, 0, 0, 5.7, 0.1, 0.07, 0x6f767b, 8, 'metal'); f.box(-arm, 0, 5.45, 5.57, -0.05, 0.05, 0x6f767b, 'metal'); post(x, z, 0.15);
    for (const [u, y] of [[0, 2.6], [-arm, 4.8]]) { f.box(u - 0.19, u + 0.19, y - 0.05, y + 1.05, 0.08, 0.32, 0x15171a); ['G', 'Y', 'R'].forEach((k, i) => { f.box(u - 0.12, u + 0.12, y + 0.05 + i * 0.33, y + 0.29 + i * 0.33, 0.32, 0.34, 0xffffff, g + k); f.box(u - 0.17, u + 0.17, y + 0.3 + i * 0.33, y + 0.33 + i * 0.33, 0.32, 0.46, 0x15171a); }); } plate(f, 0, 2.1, 0.28); }
  B.build(scene);
}
