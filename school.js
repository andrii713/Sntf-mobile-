// Автошколы по настоящим адресам: ForȘaj (str. Conev, 48 — БАМ) и AvtoKris (bd. Ștefan cel Mare, 1/6 — автовокзал).
// Районы в игре сдвинуты ближе к центру, поэтому точки пересчитаны тем же сдвигом, что и сами районы.
import * as T from './lib/three.js';

const SCHOOLS = [
  { name: 'ForȘaj', at: [-153, -1112], color: '#c4262e', addr: 'str. Conev, 48' },
  { name: 'AvtoKris', at: [1011, -829], color: '#1c4fa8', addr: 'Ștefan cel Mare, 1/6' }
];

export function buildSchools(scene, plaza) {
  const roads = plaza.roads.filter((r) => !/foot|path|steps|pedestrian|cycle/.test(r.kind));
  const toRoad = (x, z) => { let best = 1e9; for (const r of roads) for (let i = 1; i < r.line.length; i++) { const [ax, az] = r.line[i - 1], [bx, bz] = r.line[i], dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))); best = Math.min(best, Math.hypot(x - ax - dx * t, z - az - dz * t)); } return best; };
  return SCHOOLS.map((s) => {
    let best = null; // стена ближайшего дома, выходящая к дороге
    for (const b of plaza.solids) {
      if (!b.big || Math.abs((b.box[0] + b.box[1]) / 2 - s.at[0]) > 250 || Math.abs((b.box[2] + b.box[3]) / 2 - s.at[1]) > 250) continue;
      const P = b.poly; let area = 0; P.forEach((p, i) => { const q = P[(i + 1) % P.length]; area += p[0] * q[1] - q[0] * p[1]; });
      P.forEach((p, i) => {
        const q = P[(i + 1) % P.length], dx = q[0] - p[0], dz = q[1] - p[1], l = Math.hypot(dx, dz); if (l < 7) return;
        const k = (area > 0 ? 1 : -1) / l, nx = dz * k, nz = -dx * k, mx = (p[0] + q[0]) / 2, mz = (p[1] + q[1]) / 2, road = toRoad(mx + nx * 3, mz + nz * 3); if (road > 30) return;
        const score = Math.hypot(mx - s.at[0], mz - s.at[1]) + road * 2; if (!best || score < best.score) best = { score, mx, mz, nx, nz, l, road };
      });
    }
    if (!best) return null;
    const cv = document.createElement('canvas'); cv.width = 768; cv.height = 192; const c = cv.getContext('2d');
    c.fillStyle = s.color; c.fillRect(0, 0, 768, 192); c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.font = '900 76px Inter,Roboto,sans-serif'; c.fillText('ȘCOALA AUTO', 384, 54); c.font = 'italic 900 68px Inter,Roboto,sans-serif'; c.fillText(s.name.toUpperCase(), 384, 138);
    const map = new T.CanvasTexture(cv); map.colorSpace = T.SRGBColorSpace;
    const w = Math.min(7, best.l - 0.6), sign = new T.Mesh(new T.PlaneGeometry(w, w / 4), new T.MeshStandardMaterial({ map, roughness: 0.55, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: 0.35 }));
    sign.position.set(best.mx + best.nx * 0.18, 3.3, best.mz + best.nz * 0.18); sign.rotation.y = Math.atan2(best.nx, best.nz); scene.add(sign);
    console.info(s.name, Math.round(best.mx), Math.round(best.mz), 'от адреса', Math.round(Math.hypot(best.mx - s.at[0], best.mz - s.at[1])), 'м, до дороги', Math.round(best.road));
    return [best.mx + best.nx * 2, best.mz + best.nz * 2, s.name, 1, s.color];
  }).filter(Boolean);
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

// Свободный прямоугольник рядом со школой: u от −10 до 13 (влево), w от −4 до 50 (вперёд)
function findGround(plaza, x, z, keepInside) {
  const inside = (P, px, pz) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if (P[i][1] > pz !== P[j][1] > pz && px < (P[j][0] - P[i][0]) * (pz - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0]) c = !c; return c; };
  const probe = new T.Vector3();
  for (let R = 20; R < 320; R += 12) for (let a = 0; a < 6.28; a += Math.max(0.2, 14 / R)) for (let turn = 0; turn < 8; turn++) {
    const cx = x + Math.cos(a) * R, cz = z + Math.sin(a) * R, h = turn * Math.PI / 4, s = Math.sin(h), c = Math.cos(h);
    const at = (u, w) => [cx + u * c + (w - 23) * s, cz - u * s + (w - 23) * c];
    const near = plaza.solids.filter((q) => cx > q.box[0] - 35 && cx < q.box[1] + 35 && cz > q.box[2] - 35 && cz < q.box[3] + 35), posts = plaza.circles.filter((q) => Math.hypot(q[0] - cx, q[1] - cz) < 35);
    let free = true;
    for (let u = -10; free && u <= 13; u += 2.3) for (let w = -4; free && w <= 50; w += 2.7) {
      const [px, pz] = at(u, w); probe.set(px, 0, pz); keepInside(probe);
      free = probe.x === px && probe.z === pz && !near.some((q) => px >= q.box[0] - 1 && px <= q.box[1] + 1 && pz >= q.box[2] - 1 && pz <= q.box[3] + 1 && (inside(q.poly, px, pz) || q.box[1] - q.box[0] < 6)) && !posts.some((q) => Math.hypot(q[0] - px, q[1] - pz) < q[2] + 1.4);
    }
    if (free) return { at, heading: h };
  }
  return null;
}

export function makeSchool({ scene, plaza, places, hero, car, sound, money, pay, keepInside, isDriver, onMenu, onChange }) {
  const el = (tag, id, parent, text = '') => { const e = document.createElement(tag); if (id) e.id = id; e.textContent = text; parent.append(e); return e; };
  const game = document.querySelector('#taxiinfo').parentElement;
  const style = el('style', '', document.head, `#schoolbtn{position:absolute;left:50%;bottom:calc(112px + var(--b));transform:translateX(-50%);z-index:45;height:46px;padding:0 24px;border-radius:23px;font-size:16px;pointer-events:auto;background:linear-gradient(#8f1130,#4b0517);white-space:nowrap}
    #schoolinfo{position:absolute;left:calc(22px + var(--l));top:calc(120px + var(--t));width:max-content;max-width:190px;padding:5px 9px;border-radius:10px;background:#141216a8;color:#fff;font-size:12px;line-height:1.3;pointer-events:none}
    #schoolquit{position:absolute;right:calc(12px + env(safe-area-inset-right));top:45%;height:36px;padding:0 14px;border-radius:18px;font-size:13px;pointer-events:auto}
    #schooltest{position:absolute;inset:0;z-index:55;display:grid;place-items:center;background:#000a;pointer-events:auto;color:#fff}
    #schooltest>div{width:min(520px,90%);max-height:92%;overflow:auto;padding:14px 18px;border-radius:16px;background:#14161c;border:1px solid #ffffff24;display:grid;gap:8px;font:600 15px/1.3 Inter,Roboto,sans-serif}
    #schooltest button{min-height:38px;padding:6px 12px;border-radius:12px;border:1px solid #ffffff38;background:#262a33;color:#fff;font:500 14px Inter,Roboto,sans-serif}
    #schoolbtn[hidden],#schoolinfo[hidden],#schoolquit[hidden],#schooltest[hidden]{display:none}.menu-open #schoolbtn,.flying #schoolbtn{visibility:hidden}`);
  const btn = el('button', 'schoolbtn', game), info = el('div', 'schoolinfo', game), quit = el('button', 'schoolquit', game, 'Выйти из экзамена'), box = el('div', 'schooltest', game);
  btn.className = 'pill hud'; quit.className = 'pill hud'; info.className = 'hud'; btn.hidden = info.hidden = quit.hidden = box.hidden = true;

  const again = new URLSearchParams(location.search).has('school'); // по ссылке школа открыта и с правами
  let save = { theory: false, license: false, t: 0, p: 0 }, door = null, chosen = null, exam = null, said = '', until = 0, text = '';
  const say = (t, sec = 5) => { said = t; until = performance.now() + sec * 1000; };
  const licensed = () => save.license || isDriver();
  const price = (k) => PRICE[k][save[k] ? 1 : 0];
  const close = () => { box.hidden = true; box.replaceChildren(); onMenu(false); };
  const sheet = (title, buttons) => { box.replaceChildren(); const card = el('div', '', box); el('div', '', card, title); for (const [label, run] of buttons) el('button', '', card, label).addEventListener('click', run); box.hidden = false; onMenu(true); };
  const charge = (k) => { const cost = price(k); if (money() < cost) { close(); say(`Нужно ${cost} лей, а у тебя ${money()}.`); return false; } pay(-cost); save[k]++; onChange(); return true; };

  function test() {
    if (!charge('t')) return;
    const list = mix([...QUESTIONS]); let i = 0, wrong = 0;
    const next = () => {
      if (wrong > 2) return sheet(`Не сдал: ошибок ${wrong}, можно не больше 2.`, [['Закрыть', close]]);
      if (i === list.length) { save.theory = true; onChange(); sound.play('good', 0.8); return sheet(`Теория сдана! Ошибок: ${wrong}. Теперь вождение.`, [[`Вождение — ${price('p')} лей`, drive], ['Потом', close]]); }
      const [q, right, ...rest] = list[i];
      sheet(`${i + 1} из 10. ${q}`, mix([right, ...rest]).map((a) => [a, () => { if (a !== right) wrong++; i++; next(); }]));
    };
    next();
  }

  // площадка: конусы, стрелки и задания по порядку
  const orange = new T.MeshStandardMaterial({ color: 0xff6a13, roughness: 0.6, emissive: 0x401800 }), white = new T.MeshBasicMaterial({ color: 0xffffff }), yellow = new T.MeshBasicMaterial({ color: 0xffd34d });
  const coneGeo = new T.ConeGeometry(0.2, 0.62, 10);
  function build(g) {
    const group = new T.Group(), cones = []; scene.add(group);
    const cone = (u, w) => { const m = new T.Mesh(coneGeo, orange), [x, z] = g.at(u, w); m.position.set(x, 0.31, z); group.add(m); cones.push({ m, x, z, hit: false }); };
    for (let i = 0; i < 5; i++) cone(0, 8 + i * 6.5); // змейка
    for (const u of [-3, 1, 5, 9, 12]) cone(u, 48.5); for (const u of [4, 7, 10]) cone(u, 39); // поворот
    for (const u of [-8, -5, -2]) { cone(u, 41.2); cone(u, 45.8); } cone(-8.6, 43.5); // гараж
    const flat = (u, w, sx, sz, mat, turn = 0) => { const m = new T.Mesh(new T.PlaneGeometry(sx, sz), mat), [x, z] = g.at(u, w); m.rotation.set(-Math.PI / 2, 0, g.heading + turn, 'XYZ'); m.position.set(x, 0.05, z); group.add(m); return m; };
    for (const [u, w] of [[0, 3], [2.6, 11], [-2.6, 17.5], [2.6, 24], [-2.6, 30.5], [2, 37]]) flat(u, w, 0.25, 1.4, white);
    flat(10, 43.5, 0.35, 6, yellow); // стоп-линия
    return { group, cones };
  }
  const STEPS = ['1/5 Включи фары и тронься вперёд.', '2/5 Змейка: первый конус объезжай слева, дальше по очереди.', '3/5 Поверни налево в коридор из конусов.', '4/5 Заедь в гараж задним ходом и остановись.', '5/5 Подъедь к жёлтой линии и остановись перед ней.'];

  function drive() {
    close();
    const school = chosen; if (!school) return;
    const g = school.ground ??= findGround(plaza, school.x, school.z, keepInside);
    if (!g) return say('Рядом нет свободного места для площадки.');
    if (!charge('p')) return;
    const home = { x: car.position.x, z: car.position.z, heading: car.heading, health: car.health };
    exam = { g, home, step: 0, mistakes: 0, gate: 0, back: 0, ...build(g) };
    car.restore(...g.at(0, 0), g.heading); car.health = 1; car.learner(true);
    const [x, z] = g.at(2.4, 0); hero.position.set(x, 0, z); quit.hidden = false; say(`Садись в учебную машину. ${STEPS[0]}`, 8);
  }
  function finish(ok, why) {
    scene.remove(exam.group); car.learner(false); quit.hidden = true;
    const e = exam; exam = null;
    if (ok) { save.license = true; sound.play('good', 1); sheet('🎉 Экзамен сдан! Ты получил права. Теперь можно устроиться в такси.', [['Отлично', close]]); }
    else sheet(`Не сдал. ${why} Пересдача вождения — ${price('p')} лей.`, [['Закрыть', close]]);
    pending = e.home; onChange();
  }
  let pending = null; // свою машину вернуть, когда игрок выйдет из учебной
  const mistake = (why) => { exam.mistakes++; sound.play('hit0', 0.8); if (exam.mistakes > 2) finish(false, 'Три ошибки.'); else say(`${why} Ошибок: ${exam.mistakes} из 2.`, 3); };
  quit.addEventListener('click', () => { if (exam) finish(false, 'Ты вышел из экзамена.'); });
  btn.addEventListener('click', () => {
    if (!door || exam) return;
    chosen = door; // пока открыто окно, door пустой
    if (!save.theory) sheet(`Автошкола ${door.name}. Теория: 10 вопросов, можно 2 ошибки.`, [[`Начать тест — ${price('t')} лей`, test], ['Потом', close]]);
    else sheet(`Автошкола ${door.name}. Теория сдана, осталось вождение.`, [[`Вождение — ${price('p')} лей`, drive], ['Потом', close]]);
  });

  function run() {
    const e = exam; if (!car.driven) return;
    const dx = car.position.x, dz = car.position.z, [ox, oz] = e.g.at(0, 0), s = Math.sin(e.g.heading), c = Math.cos(e.g.heading), u = (dx - ox) * c - (dz - oz) * s, w = (dx - ox) * s + (dz - oz) * c, v = car.speed;
    for (const q of e.cones) { // конус внутри прямоугольника машины
      if (q.hit) continue; const rx = q.x - car.position.x, rz = q.z - car.position.z, hs = Math.sin(car.heading), hc = Math.cos(car.heading), side = rx * hc - rz * hs, along = rx * hs + rz * hc;
      if (Math.abs(side) < 0.98 && along > -2.4 && along < 1.9) { q.hit = true; q.m.rotation.z = Math.PI / 2; q.m.position.y = 0.16; mistake('Сбил конус!'); if (!exam) return; }
    }
    if (e.step === 0 && car.lights && w > 3) { e.step = 1; say(STEPS[1], 7); }
    else if (e.step === 1) {
      const wc = 8 + e.gate * 6.5; if (w > wc) { if ((e.gate % 2 ? -u : u) < 0.4) { mistake('Не с той стороны конуса.'); if (!exam) return; } if (++e.gate === 5) { e.step = 2; say(STEPS[2], 7); } }
    } else if (e.step === 2 && u > 6 && w > 39 && w < 49) { e.step = 3; say(STEPS[3], 8); }
    else if (e.step === 3) { if (v < -0.4) e.back = 1; if (e.back && u < -2.5 && u > -7 && Math.abs(w - 43.5) < 1.5 && Math.abs(v) < 0.3) { e.step = 4; sound.play('pick', 0.8); say(STEPS[4], 7); } }
    else if (e.step === 4) {
      const front = u + Math.sin(car.heading - e.g.heading) * 1.9; // нос машины
      if (front > 10.3) { mistake('Переехал линию, сдай назад.'); if (exam) e.step = 5; }
      else if (front > 8.6 && Math.abs(w - 43.5) < 3 && Math.abs(v) < 0.2) finish(true);
    } else if (e.step === 5) { const front = u + Math.sin(car.heading - e.g.heading) * 1.9; if (front < 9) e.step = 4; }
  }

  return {
    update(busy) {
      door = null;
      if (!car.driven && !busy && !exam) door = places.find((p) => Math.hypot(hero.position.x - p[0], hero.position.z - p[1]) < 5) ?? null;
      if (door) { door.x = door[0]; door.z = door[1]; door.name = door[2]; }
      const show = Boolean(door) && (!licensed() || again) && box.hidden; if (btn.hidden === show) btn.hidden = !show; if (show) btn.textContent = `Учиться в ${door.name}`;
      if (pending && !car.driven) { car.restore(pending.x, pending.z, pending.heading); car.health = pending.health; pending = null; }
      if (exam) run();
      const next = performance.now() < until ? said : '';
      info.hidden = busy || !next; if (next !== text) info.textContent = text = next;
    },
    licensed, say,
    get on() { return Boolean(exam); }, get home() { return exam?.home ?? pending; },
    get() { return { ...save }; },
    set(s) { if (s && typeof s === 'object') save = { theory: Boolean(s.theory), license: Boolean(s.license), t: Number.isInteger(s.t) && s.t >= 0 ? s.t : 0, p: Number.isInteger(s.p) && s.p >= 0 ? s.p : 0 }; }
  };
}
