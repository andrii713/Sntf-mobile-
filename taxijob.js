// Работа таксиста. Цикл «заказ — подача — посадка — поездка — оплата» и маршрут по улицам
// по образцу Driving in Soest 3D (MIT, © 2026 leonardran), переписано под нашу игру, см. CREDITS.md
import * as T from './lib/three.js';
import { marker } from './marker.js?v=117';
import { copy } from './people.js?v=117';

const START = 20, PER5 = 1.5, NEXT = [20, 60]; // лей за посадку, лей за каждые 5 метров, после скольких поездок новая машина
const WHO = [
  { name: 'Бабушка Мария', model: 'female12', hi: ['Buna ziua, puiule! Только не гони.', 'Ой, сынок, довези старушку.'], ride: ['А раньше тут одни подводы ездили…', 'Ты поел сегодня?'], bye: 'Mulțumesc, сынок! Держи.' },
  { name: 'Студент Ион', model: 'male07', hi: ['Salut! На пару опаздываю.', 'Привет, шеф, только быстро!'], ride: ['Сессия скоро, а я ничего не учил.', 'Можно музыку погромче?'], bye: 'Mersi, frate! Успел.' },
  { name: 'Турист', model: 'male03', hi: ['Здравствуйте! Я первый раз в Бельцах.', 'Hello! Покажете город?'], ride: ['Красиво у вас на праздники.', 'Где тут вкусно поесть?'], bye: 'Отличная поездка, спасибо!' },
  { name: 'Дамиана', model: 'female04', hi: ['Добрый день, мне срочно.', 'Buna! Поехали.'], ride: ['Ещё подарки не купила.', 'Пробки перед Новым годом, да?'], bye: 'Спасибо, всего доброго!' },
  { name: 'Дед Василий', model: 'male11', hi: ['Здорово, командир.', 'Довези, будь другом.'], ride: ['Я сорок лет за баранкой был.', 'Зима в этом году хорошая.'], bye: 'Молодец, аккуратно водишь.' }
];
const pick = (a) => a[Math.floor(Math.random() * a.length)];

// Граф машинных дорог: узлы в точках, где дороги сходятся
export function graph(roads) {
  const nodes = [], cell = new Map(), key = (x, z) => `${Math.round(x / 4)},${Math.round(z / 4)}`;
  const node = (x, z) => {
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const n of cell.get(key(x + i * 4, z + j * 4)) ?? []) if (Math.hypot(n.x - x, n.z - z) < 3) return n;
    const n = { x, z, to: new Set(), w: 0, stop: false }, k = key(x, z); nodes.push(n); if (!cell.has(k)) cell.set(k, []); cell.get(k).push(n); return n;
  };
  for (const r of roads) {
    if (/foot|path|steps|pedestrian|cycle/.test(r.kind)) continue;
    let last = null;
    for (let i = 0; i < r.line.length; i++) {
      const [x, z] = r.line[i], p = i ? r.line[i - 1] : r.line[i], cuts = Math.max(1, Math.ceil(Math.hypot(x - p[0], z - p[1]) / 12));
      for (let k = i ? 1 : cuts; k <= cuts; k++) {
        const n = node(p[0] + (x - p[0]) * k / cuts, p[1] + (z - p[1]) * k / cuts); n.w = Math.max(n.w, r.w); if (!/service|living/.test(r.kind)) n.stop = true;
        if (last && last !== n) { last.to.add(n); n.to.add(last); } last = n;
      }
    }
  }
  // только самая большая связная часть, иначе заказ может оказаться на отрезанной улице
  const seen = new Set(); let best = [];
  for (const s of nodes) { if (seen.has(s)) continue; const part = [s]; seen.add(s); for (let i = 0; i < part.length; i++) for (const n of part[i].to) if (!seen.has(n)) { seen.add(n); part.push(n); } if (part.length > best.length) best = part; }
  return best;
}
const nearest = (list, x, z) => { let best = null, d = 1e18; for (const n of list) { const q = (n.x - x) ** 2 + (n.z - z) ** 2; if (q < d) { d = q; best = n; } } return best; };
export function route(list, ax, az, bx, bz) { // A*
  const start = nearest(list, ax, az), goal = nearest(list, bx, bz); if (!start) return null;
  const g = new Map([[start, 0]]), from = new Map(), open = [[0, start]], done = new Set(), h = (n) => Math.hypot(n.x - goal.x, n.z - goal.z);
  const push = (v) => { let i = open.push(v) - 1; while (i) { const p = (i - 1) >> 1; if (open[p][0] <= v[0]) break; open[i] = open[p]; i = p; } open[i] = v; };
  const pop = () => { const top = open[0], v = open.pop(); if (open.length) { let i = 0; for (;;) { let c = 2 * i + 1; if (c >= open.length) break; if (c + 1 < open.length && open[c + 1][0] < open[c][0]) c++; if (open[c][0] >= v[0]) break; open[i] = open[c]; i = c; } open[i] = v; } return top; };
  while (open.length) {
    const [, n] = pop(); if (n === goal) break; if (done.has(n)) continue; done.add(n);
    for (const m of n.to) { const c = g.get(n) + Math.hypot(m.x - n.x, m.z - n.z); if (c < (g.get(m) ?? 1e18)) { g.set(m, c); from.set(m, n); push([c + h(m), m]); } }
  }
  const points = [[bx, bz]]; for (let n = goal; n; n = from.get(n)) points.push([n.x, n.z]); points.push([ax, az]); points.reverse();
  let length = 0; for (let i = 1; i < points.length; i++) length += Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]);
  return { points, length };
}

export function makeTaxi({ scene, plaza, parks, hero, car, sound, earn, keepInside, onChange, allowed }) {
  const $ = (s) => document.querySelector(s), btn = $('#taxibtn'), quit = $('#taxiquit'), info = $('#taxiinfo');
  const tierNow = () => save.trips >= NEXT[1] ? 2 : save.trips >= NEXT[0] ? 1 : 0; // какая по счёту машина
  const booths = parks.map(([x, z, rx, rz, , W]) => { const at = (u, w) => [x + rx * u - rz * w, z + rz * u + rx * w]; return { door: at(5.4, W - 5), spawn: at(-1, W - 10), heading: Math.atan2(-rz, rx) }; });
  let nodes = null, on = false, job = null, home = null, save = { trips: 0, stars: 0 }, wait = 0, way = null, again = 0, said = '', saidUntil = 0, leaving = null;
  const loader = new T.GLTFLoader(), cache = new Map();

  const beacon = new T.Group(), shine = new T.MeshBasicMaterial({ color: 0xffd34d, transparent: true, opacity: 0.3, side: T.DoubleSide, depthWrite: false, blending: T.AdditiveBlending });
  { const beam = new T.Mesh(new T.CylinderGeometry(1, 1.3, 16, 14, 1, true), shine); beam.position.y = 8; const ring = new T.Mesh(new T.RingGeometry(1.5, 2.2, 28), shine); ring.rotation.x = -Math.PI / 2; ring.position.y = 0.14; beacon.add(beam, ring); beacon.visible = false; scene.add(beacon); }

  function person(model) {
    if (!cache.has(model)) cache.set(model, new Promise((ok, no) => loader.load(`models/people/${model}.glb?v=1`, ok, undefined, no)));
    return cache.get(model).then((gltf) => {
      const root = new T.Group(), body = copy(gltf.scene); root.add(body); body.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.frustumCulled = false; } });
      const mixer = new T.AnimationMixer(body), act = (n) => mixer.clipAction(gltf.animations.find((c) => c.name === n)), walk = act('Walk'), idle = act('Idle'); idle.play(); scene.add(root);
      return { root, mixer, walking: false, go(w) { if (w === this.walking) return; this.walking = w; (w ? idle : walk).fadeOut(0.2); (w ? walk : idle).reset().fadeIn(0.2).play(); } };
    });
  }
  const step = (p, x, z, dt) => { const dx = x - p.root.position.x, dz = z - p.root.position.z, d = Math.hypot(dx, dz), far = d > 0.35; p.go(far); if (far) { const s = Math.min(d, 1.9 * dt); p.root.position.x += dx / d * s; p.root.position.z += dz / d * s; p.root.rotation.y = Math.atan2(dx, dz); } return !far; };
  const drop = () => { if (job?.man) scene.remove(job.man.root); job = null; way = null; beacon.visible = false; };
  const say = (text, sec = 4) => { said = text; saidUntil = performance.now() + sec * 1000; };

  // место у обочины: точка для машины на дороге и точка для пассажира рядом с ней
  function stop(fromX, fromZ, min, max) {
    const p = new T.Vector3();
    for (let i = 0; i < 80; i++) {
      const n = pick(nodes); if (!n.stop) continue; const d = Math.hypot(n.x - fromX, n.z - fromZ); if (d < min || d > max && i < 60) continue;
      const m = n.to.values().next().value; if (!m) continue; let dx = m.x - n.x, dz = m.z - n.z; const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l;
      const side = Math.random() < 0.5 ? 1 : -1, off = n.w / 2 + 1.3; p.set(n.x - dz * off * side, 0, n.z + dx * off * side); plaza.resolve(p); keepInside(p);
      if (Math.hypot(p.x - n.x, p.z - n.z) > off + 3) continue;
      return { x: n.x, z: n.z, sx: p.x, sz: p.z };
    }
    return null;
  }
  function order() {
    const from = stop(car.position.x, car.position.z, 60, 350); if (!from) return;
    const to = stop(from.x, from.z, 120, 900); if (!to) return;
    const who = pick(WHO), j = job = { who, from, to, state: 'pickup', man: null, meters: 0, hits: 0, hurt: 0, at: 0, line: false };
    person(who.model).then((man) => { if (job !== j) { scene.remove(man.root); return; } j.man = man; man.root.position.set(from.sx, 0, from.sz); }).catch(console.warn);
    way = route(nodes, car.position.x, car.position.z, from.x, from.z); beacon.position.set(from.sx, 0, from.sz); beacon.visible = true; say(`${who.name} · ${way ? Math.round(way.length) : 0} м`, 5); sound.play('pick', 0.8);
  }

  function begin(booth) {
    nodes ??= graph(plaza.roads);
    on = true; home = { x: car.position.x, z: car.position.z, heading: car.heading, health: car.health };
    car.restore(...booth.spawn, booth.heading); car.health = 1; car.taxi(tierNow()); wait = 3; sat = false; away = 0; quit.hidden = true; say('Ты принят! Твоё такси стоит во дворе. Садись в машину.', 7); sound.play('good', 0.6);
  }
  function end() {
    drop(); if (leaving) { scene.remove(leaving.man.root); leaving = null; }
    on = false; car.taxi(null); car.restore(home.x, home.z, home.heading); car.health = home.health; home = null; quit.hidden = true; info.hidden = true; say('');
  }
  let booth = null; const rings = booths.map((b) => marker(scene, b.door[0], b.door[1], 1.6));
  btn.addEventListener('click', () => { if (!on && booth && allowed && !allowed()) { say('Нужны права: сдай экзамен в автошколе ForȘaj или AvtoKris.', 6); info.hidden = false; info.textContent = said; return; } if (!on && booth) { begin(booth); btn.hidden = true; } });
  quit.addEventListener('click', () => { if (on && !car.driven) end(); else if (on) say('Сначала выйди из машины.'); });

  function finish() {
    const j = job, km = Math.min(j.meters, j.limit), tier = tierNow();
    const fare = Math.round((START + Math.floor(km / 5) * PER5) * 0.85 * 1.15 ** tier); // минус 15%, с каждой новой машиной плюс 15%
    const stars = Math.max(1, 5 - j.hits), tip = j.hits > 1 ? 0 : Math.round(fare * ((j.hits ? 0.05 : 0.15) + 0.07 * tier)); // с новой машиной чаевые на 7% больше
    earn(fare + tip); save.trips++; save.stars += stars; sound.play('good', 0.8); sound.play('doorclose', 0.9);
    say(`${j.who.name}: «${j.who.bye}»  +${fare} лей${tip ? `, чаевые ${tip}` : ''}  ${'★'.repeat(stars)}${'☆'.repeat(5 - stars)}${save.trips === NEXT[0] ? '  Открыт Logan! Выйди из машины.' : save.trips === NEXT[1] ? '  Открыт E-class! Выйди из машины.' : ''}`, 7);
    if (j.man) { j.man.root.visible = true; const [x, z] = car.place(-1.3, 0); j.man.root.position.set(x, 0, z); leaving = { man: j.man, x: j.to.sx, z: j.to.sz, t: 0 }; }
    job = null; way = null; beacon.visible = false; wait = 6; onChange();
  }

  let text = '', sat = false, away = 0;
  function update(dt, busy) {
    const driving = car.driven, p = hero.position;
    booth = driving || busy || on ? null : booths.find((b) => Math.hypot(p.x - b.door[0], p.z - b.door[1]) < 4) ?? null;
    for (const r of rings) r.visible = !on;
    if (btn.hidden !== !booth) btn.hidden = !booth;
    if (!on) { if (performance.now() < saidUntil) { info.hidden = false; info.textContent = said; } else if (info.textContent === said && said) info.hidden = true; return; }
    if (leaving) { leaving.man.mixer.update(dt); leaving.t += dt; if (step(leaving.man, leaving.x, leaving.z, dt) && leaving.t > 3 || leaving.t > 12) { scene.remove(leaving.man.root); leaving = null; } }
    // вышел из машины — есть кнопка и 20 секунд, чтобы вернуться (до первой посадки — 60)
    if (driving) { sat = true; away = 0; } else if (!busy) away += dt;
    quit.hidden = driving || !sat;
    if (away > (sat ? 20 : 60)) { end(); say('Смена закончена: ты ушёл из машины.', 5); return; }
    const slow = Math.abs(car.speed) < 1.2;
    if (!job && !driving && car.level !== tierNow()) car.taxi(tierNow()); // новая машина появляется, когда выйдешь из старой
    if (!job) { if (driving && (wait -= dt) <= 0) { wait = 3; order(); } }
    else {
      const j = job, goal = j.state === 'pickup' || j.state === 'board' ? j.from : j.to; j.man?.mixer.update(dt);
      if (j.state === 'pickup') {
        if (j.man) j.man.root.rotation.y = Math.atan2(car.position.x - j.from.sx, car.position.z - j.from.sz);
        if (driving && j.man && slow && Math.hypot(car.position.x - goal.x, car.position.z - goal.z) < 12) { j.state = 'board'; j.at = 0; say(`${j.who.name}: «${pick(j.who.hi)}»`); sound.play('dooropen', 0.8); }
      } else if (j.state === 'board') {
        const [x, z] = car.place(-1.2, 0); j.at += dt;
        if (step(j.man, x, z, dt) || j.at > 9) { j.man.root.visible = false; j.state = 'ride'; sound.play('doorclose', 0.9); way = route(nodes, car.position.x, car.position.z, j.to.x, j.to.z); j.limit = way.length * 1.3 + 30; beacon.position.set(j.to.sx, 0, j.to.sz); say(`${j.who.name}: «Мне вот туда, смотри на карту. Примерно ${Math.round(way.length / 10) * 10} м»`, 5); }
      } else {
        j.meters += Math.abs(car.speed) * dt; j.hurt -= dt;
        if (car.crash > 2.6 && j.hurt <= 0) { j.hits++; j.hurt = 2; say(`${j.who.name}: «Ай! Осторожнее!»`, 3); }
        if (!j.line && j.meters > 70) { j.line = true; if (performance.now() > saidUntil) say(`${j.who.name}: «${pick(j.who.ride)}»`); }
        if (driving && slow && Math.hypot(car.position.x - j.to.x, car.position.z - j.to.z) < 12) { sound.play('dooropen', 0.8); finish(); }
      }
      // маршрут пересчитывается, если съехал с линии
      if (job && way && (again -= dt) <= 0) { again = 2; const goal2 = job.state === 'ride' ? job.to : job.from; way = route(nodes, car.position.x, car.position.z, goal2.x, goal2.z); }
    }
    shine.opacity = 0.24 + Math.sin(performance.now() * 0.004) * 0.08;
    // текст виден, только пока что-то говорится; куда ехать показывает карта
    const next = performance.now() < saidUntil ? said : '';
    info.hidden = busy || !next; if (next !== text) info.textContent = text = next;
    if (sat && !driving) { info.hidden = busy; info.textContent = `Вернись в машину: ${Math.ceil(20 - away)} сек.`; text = ''; }
  }

  return {
    update,
    show(n) { const [x, z, rx, rz] = parks[1] ?? parks[0], at = (u, w) => [x + rx * u - rz * w, z + rz * u + rx * w]; return { spot: at(-7 + n * 4, 2), hero: at(-3, 8), heading: Math.atan2(-rz, rx) }; }, // три машины в ряд для проверки
    door() { const [x, z, rx, rz, , W] = parks[1] ?? parks[0], p = booths[1] ?? booths[0]; return { x: p.door[0], z: p.door[1], heading: Math.atan2(rx, rz) }; },
    get on() { return on; }, get home() { return home; },
    get route() { return on && way ? way.points : null; },
    marks() { return on && job && job.state !== 'board' ? [{ x: beacon.position.x, z: beacon.position.z, color: '#ffd34d', name: job.state === 'ride' ? 'Высадить здесь' : job.who.name }] : []; },
    get() { return { ...save }; },
    set(s) { if (Number.isInteger(s?.trips) && s.trips >= 0 && Number.isFinite(s.stars)) save = { trips: s.trips, stars: s.stars }; }
  };
}
