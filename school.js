// Автошколы по настоящим адресам: ForȘaj (str. Conev, 48 — БАМ) и AvtoKris (bd. Ștefan cel Mare, 1/6 — автовокзал).
// Районы в игре сдвинуты ближе к центру, поэтому точки пересчитаны тем же сдвигом, что и сами районы.
import * as T from './lib/three.js';

const SCHOOLS = [
  { name: 'ForȘaj', color: '#c4262e', wall: [-181.9, -1121.45], n: [0.53, 0.848], poly: [-134, -1240, Math.PI / 8], way: [[-256, -1839], [288, -1497], [28, -1102], [-388, -1054], [-489, -1440]] },
  { name: 'AvtoKris', color: '#1c4fa8', wall: [946.1, -849.95], n: [0.707, -0.707], poly: [1122, -686, Math.PI / 2], way: [[1034, -975], [761, -520], [763, -554], [816, -800]] }
];
const mat = (color, extra) => new T.MeshStandardMaterial({ color, roughness: 0.8, ...extra });
const flatMat = (color, extra) => new T.MeshBasicMaterial({ color, side: T.DoubleSide, ...extra });
function board(w, h, bg, fg, lines, size = 0.6) {
  const cv = document.createElement('canvas'); cv.width = 1024; cv.height = Math.round(1024 * h / w); const q = cv.getContext('2d');
  q.fillStyle = bg; q.fillRect(0, 0, cv.width, cv.height); q.fillStyle = fg; q.textAlign = 'center'; q.textBaseline = 'middle';
  lines.forEach((t, i) => { q.font = `900 italic ${Math.round(cv.height / lines.length * size)}px Inter,Roboto,sans-serif`; q.fillText(t, 512, cv.height * (i + 0.5) / lines.length, 980); });
  const tex = new T.CanvasTexture(cv); tex.colorSpace = T.SRGBColorSpace;
  return new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map: tex }));
}

// Здания: x вдоль фасада, z от фасада назад (отрицательное), фасад смотрит на дорогу
function house(scene, plaza, S) {
  const g = new T.Group(), [nx, nz] = S.n; g.position.set(S.wall[0], 0, S.wall[1]); g.rotation.y = Math.atan2(nx, nz); scene.add(g);
  const mats = {}, M = (c, e) => mats[c + (e ? 'e' : '')] ??= mat(c, e ? { emissive: e } : undefined);
  const box = (w, h, d, x, y, z, c, e) => { const m = new T.Mesh(new T.BoxGeometry(w, h, d), M(c, e)); m.position.set(x, y, z); g.add(m); return m; };
  const sign = (m, x, y, z) => { m.position.set(x, y, z); g.add(m); };
  const at = (x, z) => [S.wall[0] + x * nz + z * nx, S.wall[1] - x * nx + z * nz];
  const solid = (x0, x1, z0, z1) => { const poly = [at(x0, z0), at(x1, z0), at(x1, z1), at(x0, z1)], X = poly.map((p) => p[0]), Z = poly.map((p) => p[1]); plaza.solids.push({ poly, big: true, box: [Math.min(...X), Math.max(...X), Math.min(...Z), Math.max(...Z)] }); };
  if (S.name === 'ForȘaj') { // красный низ, жёлтый верх, вывески, железная лестница к тёмной двери
    box(18, 3.4, 9, 0, 1.7, -6.5, 0xa9342c); box(18, 3.4, 9, 0, 5.1, -6.5, 0xe8c24a); box(18.4, 0.3, 9.4, 0, 6.95, -6.5, 0x7a2a22); box(18.2, 0.18, 9.2, 0, 3.4, -6.5, 0xf3efe6);
    for (let x = -7.2; x <= 7.3; x += 2.4) { box(1.7, 1.7, 0.12, x, 1.7, -1.98, 0x243746, 0x0c1822); box(1.7, 1.3, 0.12, x, 4.5, -1.98, 0x243746, 0x3a3010); }
    sign(board(9, 1.3, '#c4151c', '#ffffff', ['FOR Ș AJ'], 0.85), 0, 6.1, -1.9); sign(board(15, 0.6, '#e8c24a', '#8d1a14', ['AUTO SERVICE   ·   ȘCOALA AUTO   ·   AUTO MARKET'], 0.8), 0, 3.75, -1.9);
    box(0.15, 2.3, 1.2, 9.05, 4.75, -4, 0x2a2524); const s = board(1.5, 0.45, '#c4151c', '#fff', ['FORȘAJ'], 0.8); s.rotation.y = Math.PI / 2; sign(s, 9.2, 6.2, -4);
    box(1.8, 0.12, 2, 9.9, 3.55, -4, 0x8a8f93); for (let i = 0; i < 14; i++) box(1.5, 0.1, 0.36, 9.9, 3.4 - i * 0.24, -2.85 + i * 0.3, 0x8a8f93);
    for (let i = 0; i < 6; i++) box(0.08, 1, 0.08, 10.75, 4.05 - Math.max(0, i - 1) * 0.8, -4.8 + i * 1.1, 0xb9bec2);
    solid(-9.1, 10.8, -11.1, -1.9);
  } else { // большая стеклянная школа: три этажа стекла, навес, флаги
    box(17, 8.4, 9, 0, 4.2, -7.5, 0x2f6f9e, 0x10283c); for (let x = -8.5; x <= 8.6; x += 1.7) box(0.12, 8.4, 0.12, x, 4.2, -2.96, 0xe9eef2); for (let y = 0; y <= 8.5; y += 2.8) box(17.3, 0.22, 9.3, 0, y + 0.05, -7.5, 0xe9eef2);
    box(17.8, 0.9, 9.8, 0, 9, -7.5, 0x1c4fa8); sign(board(14, 1.9, '#1c4fa8', '#ffffff', ['AVTO KRIS', 'ȘCOALA AUTO · CATEGORIA B'], 0.8), 0, 10.4, -2.55);
    box(7, 0.25, 2.6, 0, 3.1, -1.8, 0xe2342b); for (const x of [-3.3, 3.3]) box(0.16, 3, 0.16, x, 1.5, -0.7, 0xd7dce0); box(2.4, 2.7, 0.2, 0, 1.35, -2.9, 0x0e1c28, 0x221c0a);
    for (const x of [-9.6, 9.6]) { box(0.14, 7, 0.14, x, 3.5, -1, 0xd7dce0); box(1.5, 0.9, 0.05, x + 0.8, 6.4, -1, x < 0 ? 0x1c4fa8 : 0xe2342b); }
    solid(-8.6, 8.6, -12.1, -2.9);
  }
}

export function buildSchools(scene, plaza) {
  return SCHOOLS.map((S) => { house(scene, plaza, S); return [S.wall[0] + S.n[0] * 4.5, S.wall[1] + S.n[1] * 4.5, S.name, 1, S.color]; });
}

// ——— Учёба: тест из 10 вопросов и площадка с конусами ———
const PRICE = { t: [200, 170], p: [300, 255] }; // первый раз и пересдача (на 15% дешевле)
const QUESTIONS = [ // первый ответ верный, на экране они перемешиваются
  ['Что значит знак STOP?', 'Полностью остановиться', 'Только притормозить', 'Стоянка запрещена'],
  ['По какой стороне едут в Молдове?', 'По правой', 'По левой', 'По любой'],
  ['Можно ли держать телефон в руке за рулём?', 'Нет', 'Да', 'Только на малой скорости'],
  ['Человек на пешеходном переходе. Что делать?', 'Пропустить', 'Посигналить', 'Объехать'],
  ['Когда нужен ремень безопасности?', 'Всегда', 'Только за городом', 'Только ночью'],
  ['Подъезжает скорая с сиреной и мигалкой. Что делать?', 'Уступить дорогу', 'Ускориться', 'Ехать как ехал'],
  ['Что значит зелёный свет?', 'Можно ехать', 'Стоять', 'Только поворачивать'],
  ['Кто главнее: светофор или регулировщик?', 'Регулировщик', 'Светофор', 'Знак'],
  ['Когда ночью переключать дальний свет на ближний?', 'Когда едет встречная машина', 'Никогда', 'Только на заправке'],
  ['Можно ли за руль после алкоголя?', 'Нет', 'Да, после одной рюмки', 'Да, если ехать медленно']
];
const mix = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

// ——— Полигон: 44×64 м, u — влево, w — вперёд ———
// Каждый полигон свой: задания (текст, стрелки, что проверять), конусы и разметка
const row = (u, list) => list.map((w) => [u, w]);
const COURSES = {
  'ForȘaj': {
    steps: [
      { text: 'Включи фары и тронься по стрелкам.', kind: 'lights', line: [[-14, 5], [-14, 10]] },
      { text: 'Змейка: первый конус слева, дальше по очереди.', kind: 'slalom', line: [[-14, 10], [-11, 14], [-17, 21], [-11, 28], [-17, 35], [-11, 42], [-14, 49]] },
      { text: 'Поверни налево в коридор из конусов.', kind: 'way', way: [[2, 55]], line: [[-14, 49], [-12, 54], [-6, 55], [3, 55]] },
      { text: 'Парковка: встань внутри жёлтой рамки и остановись.', kind: 'park', box: [18.1, 38.2, 1.6, 2.6], line: [[3, 55], [12, 54], [18, 49], [18, 38]] },
      { text: 'Гараж: заедь в зелёную рамку задним ходом.', kind: 'back', box: [-2.9, 22, 2.1, 1.8], line: [[18, 38], [17, 30], [11, 27], [8, 22], [-3, 22]] },
      { text: 'Подъедь к белой стоп-линии и остановись перед ней.', kind: 'stop', at: [12, 6], line: [[-3, 22], [8, 22], [12, 17], [12, 6]] }
    ],
    slalom: [14, 21, 28, 35, 42],
    cones: [...row(-14, [14, 21, 28, 35, 42]), ...[-8, -5, -2, 1].flatMap((u) => [[u, 50.6], [u, 59.6]]), ...[15.6, 20.6].flatMap((u) => [[u, 33], [u, 43.4]]), ...[-6, -3, 0].flatMap((u) => [[u, 19.4], [u, 24.6]]), [-7, 22]],
    frames: [[18.1, 38.2, 3.6, 7, 0xffd21e], [-3, 22, 6, 4, 0x35e06a]], stop: [12, 6]
  },
  AvtoKris: {
    steps: [
      { text: 'Включи фары и тронься по стрелкам.', kind: 'lights', line: [[-14, 5], [-14, 12]] },
      { text: 'Восьмёрка: объедь два конуса по стрелкам.', kind: 'way', way: [[-10, 18], [-10, 26], [-4, 31], [3, 36], [2, 44], [-4, 47], [-10, 44], [-10, 36], [-4, 31], [3, 26], [2, 18], [-4, 15]], line: [[-14, 12], [-10, 18], [-10, 26], [-4, 31], [3, 36], [2, 44], [-4, 47], [-10, 44], [-10, 36], [-4, 31], [3, 26], [2, 18], [-4, 15]] },
      { text: 'Выезжай наверх, в начало узкого коридора.', kind: 'way', way: [[12, 52]], line: [[-4, 15], [4, 14], [5, 40], [12, 52]] },
      { text: 'Сдай задним ходом по коридору до жёлтой рамки.', kind: 'back', box: [12, 31, 2, 2.5], line: [[12, 52], [12, 31]] },
      { text: 'Бокс: встань в зелёную рамку и остановись.', kind: 'park', box: [17, 18, 1.8, 2.6], line: [[12, 31], [13, 27], [17, 23], [17, 18]] },
      { text: 'Подъедь к белой стоп-линии и остановись перед ней.', kind: 'stop', at: [17, 5], line: [[17, 18], [17, 5]] }
    ],
    cones: [[-4, 22], [-4, 40], ...[35, 39, 43, 47].flatMap((w) => [[9.6, w], [14.4, w]]), [14.6, 15], [19.4, 15], [14.6, 21], [19.4, 21]],
    frames: [[12, 31, 4, 5, 0xffd21e], [17, 18, 3.6, 6, 0x35e06a]], stop: [17, 5]
  }
};
function preview(course) { // схема «как пройти»: старт слева
  const cv = document.createElement('canvas'); cv.width = 660; cv.height = 460; cv.style.cssText = 'width:100%;max-height:44vh;object-fit:contain';
  const q = cv.getContext('2d'), P = ([u, w]) => [10 + w * 10, 230 - u * 10];
  q.fillStyle = '#45484f'; q.fillRect(0, 0, 660, 460);
  q.strokeStyle = '#35e06a'; q.lineWidth = 4;
  for (const s of course.steps) { q.beginPath(); s.line.forEach((p, i) => i ? q.lineTo(...P(p)) : q.moveTo(...P(p))); q.stroke();
    for (let i = 1; i < s.line.length; i++) { const [ax, ay] = P(s.line[i - 1]), [bx, by] = P(s.line[i]), a = Math.atan2(by - ay, bx - ax); if (Math.hypot(bx - ax, by - ay) < 45) continue; q.save(); q.translate((ax + bx) / 2, (ay + by) / 2); q.rotate(a); q.fillStyle = '#35e06a'; q.beginPath(); q.moveTo(9, 0); q.lineTo(-7, -8); q.lineTo(-7, 8); q.fill(); q.restore(); } }
  q.fillStyle = '#ff6a13'; for (const c of course.cones) { q.beginPath(); q.arc(...P(c), 7, 0, 7); q.fill(); }
  q.font = '900 22px sans-serif'; q.textAlign = 'center'; q.textBaseline = 'middle';
  course.steps.forEach((s, i) => { const [x, y] = P(s.line[Math.floor(s.line.length / 2)]); q.fillStyle = '#c4262e'; q.beginPath(); q.arc(x, y - 18, 15, 0, 7); q.fill(); q.fillStyle = '#fff'; q.fillText(i + 1, x, y - 17); });
  return cv;
}
const chevron = () => { const g = new T.BufferGeometry(), v = [-0.8, 0, -0.5, 0, 0, 0.7, 0, 0, 0.1, 0, 0, 0.7, 0.8, 0, -0.5, 0, 0, 0.1].map((n) => n * 0.5); g.setAttribute('position', new T.Float32BufferAttribute(v, 3)); return g; };
function arrows(points, step, color) { // стрелки вдоль линии
  const list = []; let next = step / 2, done = 0;
  for (let i = 1; i < points.length; i++) { const [ax, az] = points[i - 1], [bx, bz] = points[i], l = Math.hypot(bx - ax, bz - az); while (l && next < done + l) { const k = (next - done) / l; list.push([ax + (bx - ax) * k, az + (bz - az) * k, Math.atan2(bx - ax, bz - az)]); next += step; } done += l; }
  const mesh = new T.InstancedMesh(chevron(), flatMat(color, { fog: false }), Math.max(1, list.length)), o = new T.Object3D();
  list.forEach(([x, z, a], i) => { o.position.set(x, 0.09, z); o.rotation.y = a; o.updateMatrix(); mesh.setMatrixAt(i, o.matrix); }); mesh.count = list.length; mesh.frustumCulled = false;
  return mesh;
}
const smooth = (p) => { for (let k = 0; k < 3; k++) { const q = [p[0]]; for (let i = 1; i < p.length; i++) { const [ax, az] = p[i - 1], [bx, bz] = p[i]; q.push([ax * 0.75 + bx * 0.25, az * 0.75 + bz * 0.25], [ax * 0.25 + bx * 0.75, az * 0.25 + bz * 0.75]); } q.push(p[p.length - 1]); p = q; } return p; };
const beacon = (color, r = 1.2) => { const g = new T.Group(), ring = new T.Mesh(new T.RingGeometry(r * 0.75, r, 32), flatMat(color, { fog: false })); ring.rotation.x = -Math.PI / 2; ring.position.y = 0.1; g.add(ring); return g; };

export function makeSchool({ scene, plaza, places, hero, car, sound, money, pay, isDriver, onMenu, onChange, roadRoute }) {
  const el = (tag, id, parent, text = '') => { const e = document.createElement(tag); if (id) e.id = id; e.textContent = text; parent.append(e); return e; };
  const game = document.querySelector('#taxiinfo').parentElement;
  const style = el('style', '', document.head, `#schoolbtn{position:absolute;left:50%;bottom:calc(112px + var(--b));transform:translateX(-50%);z-index:46;height:46px;padding:0 24px;border-radius:23px;font-size:16px;pointer-events:auto;background:linear-gradient(#8f1130,#4b0517);white-space:nowrap}
    #schoolinfo{position:absolute;left:calc(22px + var(--l));top:calc(120px + var(--t));width:max-content;max-width:190px;padding:5px 9px;border-radius:10px;background:#141216a8;color:#fff;font-size:12px;line-height:1.3;pointer-events:none}
    #schoolquit{position:absolute;right:calc(12px + env(safe-area-inset-right));top:45%;height:36px;padding:0 14px;border-radius:18px;font-size:13px;pointer-events:auto}
    #schooltest{position:absolute;inset:0;z-index:55;display:grid;place-items:center;background:#000a;pointer-events:auto;color:#fff}
    #schooltest>div{width:min(520px,90%);max-height:92%;overflow:auto;padding:14px 18px;border-radius:16px;background:#14161c;border:1px solid #ffffff24;display:grid;gap:8px;font:600 15px/1.3 Inter,Roboto,sans-serif}
    #schooltest button{min-height:38px;padding:6px 12px;border-radius:12px;border:1px solid #ffffff38;background:#262a33;color:#fff;font:500 14px Inter,Roboto,sans-serif}
    #schoolbtn[hidden],#schoolinfo[hidden],#schoolquit[hidden],#schooltest[hidden]{display:none}.menu-open #schoolbtn,.flying #schoolbtn{visibility:hidden}`);
  const btn = el('button', 'schoolbtn', game), info = el('div', 'schoolinfo', game), quit = el('button', 'schoolquit', game, 'Выйти из экзамена'), box = el('div', 'schooltest', game);
  btn.className = 'pill hud'; quit.className = 'pill hud'; info.className = 'hud'; btn.hidden = info.hidden = quit.hidden = box.hidden = true;

  let save = { theory: false, ground: false, license: false, t: 0, p: 0 }, door = null, chosen = null, exam = null, said = '', until = 0, text = '', pending = null;
  const again = new URLSearchParams(location.search).has('school'); // по ссылке школа открыта и с правами
  const say = (t, sec = 5) => { said = t; until = performance.now() + sec * 1000; };
  const licensed = () => save.license || isDriver();
  const price = (k) => PRICE[k][save[k === 't' ? 'theory' : 'ground'] ? 1 : 0];
  const close = () => { box.hidden = true; box.replaceChildren(); onMenu(false); };
  const sheet = (title, buttons) => { box.replaceChildren(); const card = el('div', '', box); el('div', '', card, title); for (const [label, run] of buttons) el('button', '', card, label).addEventListener('click', run); box.hidden = false; onMenu(true); };
  const charge = (k) => { const cost = price(k); if (money() < cost) { close(); say(`Нужно ${cost} лей, а у тебя ${money()}.`); return false; } pay(-cost); save[k]++; onChange(); return true; };
  const zones = places.map((p) => { const z = beacon(0x35e06a); z.position.set(p[0], 0, p[1]); scene.add(z); return z; }); // зелёный круг: сюда идти

  function test() {
    if (!charge('t')) return;
    const list = mix([...QUESTIONS]); let i = 0, wrong = 0;
    const next = () => {
      if (wrong > 2) return sheet(`Не сдал: ошибок ${wrong}, можно не больше 2.`, [['Закрыть', close]]);
      if (i === list.length) { save.theory = true; onChange(); sound.play('good', 0.8); return sheet(`Теория сдана! Ошибок: ${wrong}. Теперь вождение: полигон и город.`, [[`Вождение — ${price('p')} лей`, explain], ['Потом', close]]); }
      const [ask, right, ...rest] = list[i];
      sheet(`${i + 1} из 10. ${ask}`, mix([right, ...rest]).map((a) => [a, () => { if (a !== right) wrong++; i++; next(); }]));
    };
    next();
  }

  const stuff = { cone: new T.ConeGeometry(0.22, 0.65, 10), orange: mat(0xff6a13, { emissive: 0x501e00 }) };
  function ground(S) {
    const [cx, cz, h] = S.poly, s = Math.sin(h), c = Math.cos(h), at = (u, w) => [cx + u * c + (w - 32) * s, cz - u * s + (w - 32) * c];
    const group = new T.Group(), cones = []; scene.add(group);
    const flat = (u, w, sx, sz, m, y = 0.06) => { const p = new T.Mesh(new T.PlaneGeometry(sx, sz), m), [x, z] = at(u, w); p.rotation.set(-Math.PI / 2, 0, h); p.position.set(x, y, z); group.add(p); };
    const white = flatMat(0xffffff), red = mat(0xd5222a);
    flat(0, 32, 44, 64, mat(0x45484f, { polygonOffset: true, polygonOffsetFactor: -3 }), 0.035);
    for (const u of [-21.6, 21.6]) flat(u, 32, 0.3, 63.4, white); for (const w of [0.4, 63.6]) flat(0, w, 43.4, 0.3, white);
    const block = (u, w, m) => { const b = new T.Mesh(new T.BoxGeometry(1.1, 0.45, 1.1), m), [x, z] = at(u, w); b.position.set(x, 0.22, z); b.rotation.y = h; group.add(b); };
    const pale = mat(0xf2f2f2); for (let w = 1, k = 0; w <= 63; w += 3.1, k++) for (const u of [-22.6, 22.6]) block(u, w, k % 2 ? red : pale); for (let u = -21, k = 0; u <= 21; u += 3, k++) block(u, 64.6, k % 2 ? red : pale);
    const title = board(16, 2.4, S.color, '#fff', [`AUTODROM ${S.name.toUpperCase()}`]), [tx, tz] = at(0, 66); title.position.set(tx, 4.2, tz); title.rotation.y = h + Math.PI; group.add(title);
    for (const u of [-7, 7]) { const post = new T.Mesh(new T.BoxGeometry(0.2, 3.2, 0.2), pale), [x, z] = at(u, 66.1); post.position.set(x, 1.6, z); group.add(post); }
    const cone = (u, w) => { const m = new T.Mesh(stuff.cone, stuff.orange), [x, z] = at(u, w); m.position.set(x, 0.36, z); group.add(m); cones.push({ m, x, z, hit: false }); };
    const course = COURSES[S.name];
    for (const [u, w] of course.cones) cone(u, w);
    for (const [u, w, a, b, color] of course.frames) { const m = flatMat(color); flat(u - a / 2, w, 0.2, b, m); flat(u + a / 2, w, 0.2, b, m); flat(u, w - b / 2, a, 0.2, m); flat(u, w + b / 2, a, 0.2, m); }
    flat(course.stop[0], course.stop[1], 7, 0.45, white);
    return { S, at, h, group, cones, course, arrows: null };
  }

  function guide() { // стрелки и маяк для текущего задания
    const e = exam; if (e.arrows) { e.group.remove(e.arrows); e.arrows.dispose(); }
    const line = e.course.steps[e.step].line.map(([u, w]) => e.at(u, w)); e.arrows = arrows(line, 2.2, 0x35e06a); e.group.add(e.arrows);
    const [x, z] = line[line.length - 1]; e.mark.position.set(x, 0, z); e.wp = 0; say(`${e.step + 1}/${e.course.steps.length} ${e.course.steps[e.step].text}`, 9);
  }

  function explain() { // перед полигоном показываем, как его пройти
    const school = chosen; if (!school) return; if (save.ground) return drive();
    const course = COURSES[school.name];
    sheet(`Как пройти полигон ${school.name}`, [[`Поехали — ${price('p')} лей`, drive], ['Потом', close]]);
    const card = box.children[0]; card.children[0].after(preview(course)); const list = el('div', '', card, course.steps.map((s, i) => `${i + 1}. ${s.text}`).join('\n')); list.style.cssText = 'white-space:pre-line;font-size:13px;font-weight:500'; card.children[1].after(list);
  }

  function drive() {
    close();
    const school = chosen; if (!school) return;
    const S = SCHOOLS.find((q) => q.name === school.name), city = save.ground;
    if (!charge('p')) return;
    const home = { x: car.position.x, z: car.position.z, heading: car.heading, health: car.health };
    exam = { ...ground(S), home, step: 0, mistakes: 0, gate: 0, back: 0, stage: 'ground', mark: beacon(0x35e06a) }; scene.add(exam.mark);
    car.restore(...exam.at(-14, 4), exam.h); car.health = 1; car.learner(true); car.fuel = 30;
    const [x, z] = exam.at(-11.6, 4); hero.position.set(x, 0, z); quit.hidden = false;
    if (city) { guide(); startCity(); } else guide();
  }

  // ——— Город: маршрут со стрелками и светофорами ———
  function startCity() {
    const e = exam, S = e.S; e.stage = 'city'; e.mistakes = 0; e.i = 0; e.over = 0; e.cool = 0; e.mark.scale.set(1.6, 1, 1.6);
    e.group.remove(e.arrows);
    const pts = [e.at(12, 6), ...S.way, e.at(0, -3)]; let path = [];
    for (let i = 1; i < pts.length; i++) path.push(...roadRoute(pts[i - 1], pts[i]).slice(i > 1 ? 2 : 1, -1));
    e.path = smooth([e.at(12, 6), ...path, e.at(0, -3)]);
    e.city = new T.Group(); scene.add(e.city); e.city.add(arrows(e.path, 7, 0x35e06a));
    const len = [0]; for (let i = 1; i < e.path.length; i++) len.push(len[i - 1] + Math.hypot(e.path[i][0] - e.path[i - 1][0], e.path[i][1] - e.path[i - 1][1]));
    e.len = len; e.lights = [];
    const total = len[len.length - 1], count = Math.max(4, Math.floor(total / 450));
    for (let k = 1; k <= count; k++) {
      let i = len.findIndex((v) => v >= total * k / (count + 1)); const [x, z] = e.path[i], [bx, bz] = e.path[Math.min(e.path.length - 1, i + 3)], [ax, az] = e.path[Math.max(0, i - 3)], l = Math.hypot(bx - ax, bz - az) || 1, dx = (bx - ax) / l, dz = (bz - az) / l;
      const g = new T.Group(); g.position.set(x, 0, z); g.rotation.y = Math.atan2(dx, dz); e.city.add(g);
      const metal = mat(0x2b2f33), pole = new T.Mesh(new T.CylinderGeometry(0.11, 0.13, 4, 8), metal); pole.position.set(-4.6, 2, 0); g.add(pole);
      const head = new T.Mesh(new T.BoxGeometry(0.62, 1.75, 0.45), metal); head.position.set(-4.6, 4.7, 0); g.add(head);
      const lamps = [0xff2a2a, 0xffc21a, 0x2aff5a].map((color, n) => { const m = new T.Mesh(new T.CircleGeometry(0.22, 18), flatMat(color, { fog: false })); m.position.set(-4.6, 5.22 - n * 0.52, -0.24); g.add(m); return m; });
      const stop = new T.Mesh(new T.PlaneGeometry(7, 0.45), flatMat(0xffffff)); stop.rotation.x = -Math.PI / 2; stop.position.set(-0.8, 0.08, 0); g.add(stop);
      e.lights.push({ x, z, dx, dz, lamps, shift: k * 6.3, last: null, phase: 2 });
    }
    say(`Город: ${(total / 1000).toFixed(1)} км по зелёным стрелкам. Стой на красный, не быстрее 50 км/ч, не бей машину. Можно 3 ошибки.`, 10);
  }

  function clear() { scene.remove(exam.group); scene.remove(exam.mark); if (exam.city) scene.remove(exam.city); }
  function finish(ok, why) {
    clear(); car.learner(false); quit.hidden = true;
    pending = exam.home; exam = null;
    if (ok) { save.license = true; sound.play('good', 1); sheet('🎉 Экзамен сдан! Ты получил права. Теперь можно устроиться в такси.', [['Отлично', close]]); }
    else sheet(`Не сдал. ${why} Пересдача вождения — ${price('p')} лей.`, [['Закрыть', close]]);
    onChange();
  }
  const mistake = (why) => { const max = exam.stage === 'city' ? 3 : 2; exam.mistakes++; sound.play('hit0', 0.8); if (exam.mistakes > max) finish(false, `${why} Слишком много ошибок.`); else say(`${why} Ошибок: ${exam.mistakes} из ${max}.`, 3.5); };
  quit.addEventListener('click', () => { if (exam) finish(false, 'Ты вышел из экзамена.'); });
  btn.addEventListener('click', () => {
    if (!door || exam) return;
    chosen = door; // пока открыто окно, door пустой
    if (!save.theory) sheet(`Автошкола ${chosen.name}. Теория: 10 вопросов, можно 2 ошибки.`, [[`Начать тест — ${price('t')} лей`, test], ['Потом', close]]);
    else sheet(`Автошкола ${chosen.name}. Вождение: ${save.ground ? 'полигон сдан, остался город.' : 'полигон и город.'}`, [[`${save.ground ? 'Город' : 'Вождение'} — ${price('p')} лей`, explain], ['Потом', close]]);
  });

  function runGround() {
    const e = exam, [ox, oz] = e.at(0, 0), s = Math.sin(e.h), c = Math.cos(e.h), dx = car.position.x - ox, dz = car.position.z - oz, u = dx * c - dz * s, w = dx * s + dz * c, v = car.speed, still = Math.abs(v) < 0.3;
    for (const q of e.cones) {
      if (q.hit) continue; const rx = q.x - car.position.x, rz = q.z - car.position.z, hs = Math.sin(car.heading), hc = Math.cos(car.heading), side = rx * hc - rz * hs, along = rx * hs + rz * hc;
      if (Math.abs(side) < 0.98 && along > -2.4 && along < 1.9) { q.hit = true; q.m.rotation.z = Math.PI / 2; q.m.position.y = 0.18; mistake('Сбил конус!'); if (!exam) return; }
    }
    const next = () => { e.step++; e.back = 0; sound.play('pick', 0.8); guide(); }, t = e.course.steps[e.step];
    if (!t) return;
    const inside = () => Math.abs(u - t.box[0]) < t.box[2] && Math.abs(w - t.box[1]) < t.box[3];
    if (t.kind === 'lights') { if (car.lights && w > 9) next(); }
    else if (t.kind === 'slalom') { const list = e.course.slalom; if (e.gate < list.length && w > list[e.gate]) { if ((e.gate % 2 ? -(u + 14) : u + 14) < 0.4) { mistake('Не с той стороны конуса.'); if (!exam) return; } e.gate++; } if (e.gate === list.length && w > 45) next(); }
    else if (t.kind === 'way') { const [pu, pw] = t.way[e.wp]; if (Math.hypot(u - pu, w - pw) < 4.5 && ++e.wp === t.way.length) next(); }
    else if (t.kind === 'park') { if (still && inside()) next(); }
    else if (t.kind === 'back') { if (v < -0.4) e.back = 1; if (e.back && still && inside()) next(); }
    else {
      const [su, sw] = t.at, nose = w + Math.cos(car.heading - e.h) * 1.9;
      if (nose < sw - 0.4 && !e.crossed && Math.abs(u - su) < 5) { e.crossed = true; mistake('Переехал линию, сдай назад.'); }
      else if (nose > sw + 0.6) e.crossed = false;
      if (exam && still && nose >= sw - 0.4 && nose < sw + 3 && Math.abs(u - su) < 3) { save.ground = true; onChange(); sound.play('good', 1); e.stage = 'wait'; sheet('Полигон сдан! Теперь город: езжай по зелёным стрелкам.', [['Поехали', () => { close(); if (exam) startCity(); }]]); }
    }
  }

  function runCity(dt) {
    const e = exam, x = car.position.x, z = car.position.z, v = car.speed;
    let best = e.i, d = 1e9; for (let i = e.i; i < e.path.length && e.len[i] - e.len[e.i] < 60; i++) { const q = Math.hypot(e.path[i][0] - x, e.path[i][1] - z); if (q < d) { d = q; best = i; } }
    if (d < 20) e.i = best;
    const t = performance.now() / 1000;
    let hint = '';
    for (const l of e.lights) {
      const p = (t + l.shift) % 18; l.phase = p < 9 ? 2 : p < 11 ? 1 : p < 17 ? 0 : 1; // 0 красный, 1 жёлтый, 2 зелёный
      l.lamps.forEach((m, n) => m.material.color.setHex(n === l.phase ? [0xff2a2a, 0xffc21a, 0x2aff5a][n] : 0x1a1d20));
      const along = (x - l.x) * l.dx + (z - l.z) * l.dz, side = Math.abs((x - l.x) * l.dz - (z - l.z) * l.dx), nose = along + 1.9;
      if (side < 9 && l.last !== null && l.last < 0 && nose >= 0 && nose < 6 && l.phase === 0) { l.last = nose; mistake('Проехал на красный!'); if (!exam) return; continue; }
      l.last = nose;
      if (side < 9 && nose < 0 && nose > -40) hint = l.phase === 0 ? '🔴 Красный — остановись перед линией.' : l.phase === 1 ? '🟡 Жёлтый — притормози.' : '🟢 Зелёный — проезжай.';
    }
    e.over = Math.abs(v) * 3.6 > 55 ? e.over + dt : 0; if (e.over > 2) { e.over = -4; mistake('Превысил скорость!'); if (!exam) return; }
    e.cool -= dt; if (car.crash > 2.5 && e.cool <= 0) { e.cool = 3; mistake('Удар!'); if (!exam) return; }
    const end = e.path[e.path.length - 1], total = e.len[e.len.length - 1], left = total - e.len[e.i];
    const aim = e.len.findIndex((n) => n >= e.len[e.i] + 70), p = e.path[aim < 0 ? e.path.length - 1 : aim]; e.mark.position.set(p[0], 0, p[1]);
    if (left < 40 && Math.hypot(x - end[0], z - end[1]) < 8 && Math.abs(v) < 0.4) return finish(true);
    if (performance.now() >= until) { said = d > 20 ? 'Вернись на маршрут: зелёные стрелки.' : hint || (left < 60 ? 'Остановись в зелёном круге.' : `Осталось ${(left / 1000).toFixed(1)} км · ${Math.round(Math.abs(v) * 3.6)} км/ч`); until = performance.now() + 300; }
  }

  let last = performance.now();
  return {
    update(busy) {
      const now = performance.now(), dt = Math.min(0.1, (now - last) / 1000); last = now;
      door = null;
      if (!car.driven && !busy && !exam) door = places.find((p) => Math.hypot(hero.position.x - p[0], hero.position.z - p[1]) < 6) ?? null;
      if (door) { door.name = door[2]; }
      const open = !licensed() || again;
      zones.forEach((z) => { z.visible = open && !exam; });
      const show = Boolean(door) && open && box.hidden; if (btn.hidden === show) btn.hidden = !show; if (show) btn.textContent = `▶ Начать автошколу ${door.name}`;
      if (pending && !car.driven) { car.restore(pending.x, pending.z, pending.heading); car.health = pending.health; pending = null; }
      if (exam && car.driven && !busy) { if (exam.stage === 'ground') runGround(); else if (exam.stage === 'city') runCity(dt); }
      const next = performance.now() < until ? said : '';
      info.hidden = busy || !next; if (next !== text) info.textContent = text = next;
    },
    licensed, say,
    get on() { return Boolean(exam); }, get home() { return exam?.home ?? pending; },
    get route() { if (exam?.stage !== 'city') return null; return { points: exam.path.slice(exam.i), length: exam.len[exam.len.length - 1] - exam.len[exam.i] }; },
    get() { return { ...save }; },
    set(s) { if (s && typeof s === 'object') save = { theory: Boolean(s.theory), ground: Boolean(s.ground), license: Boolean(s.license), t: Number.isInteger(s.t) && s.t >= 0 ? s.t : 0, p: Number.isInteger(s.p) && s.p >= 0 ? s.p : 0 }; }
  };
}
