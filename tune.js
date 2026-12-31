// SNTF SERVICE: заехал в круг, поставил машину на подъёмник, выбрал тюнинг, оплатил, мастер поставил
import * as T from './lib/three.js';
import { COLORS } from './paint.js?v=132';

// место, дорога к нему. БАМ: AvtoRemont, Decebal 126. Вокзал: AutoBalanS, Ștefan cel Mare 1/6
export const SITES = [
  { at: [-112, -677], turn: Math.PI / 2, drive: [[-107, -677], [-90.7, -678]] },
  { at: [827, -679], turn: -Math.PI / 2, drive: [[822, -679], [812.5, -672]] }
];
// ключ, название, варианты, цены за каждый вариант (0 — заводской, бесплатно)
const ROWS = [['e', 'Двигатель', ['Заводской', '1', '2', '3'], [0, 1725, 3450, 6900]], ['b', 'Тормоза', ['Заводские', '1', '2', '3'], [0, 920, 1840, 3450]], ['t', 'Шины', ['Заводские', '1', '2', '3'], [0, 690, 1380, 2760]], ['s', 'Подвеска', ['Обычная', 'Спорт'], [0, 2300]], ['d', 'Режим', ['Обычный', 'Дрифт'], [0, 1150]]];
const LEVELS = [0, 1, 2, 3, 4, 5];
const NAMES = ['ВАЗ 2107', 'Logan', 'E-Class', 'Škoda Superb', 'BMW E34', 'Opel Astra'];
const RING = 0.5, LIFT = 1.0; // круг внутри (по глубине) и высота подъёма

export const cleanTune = (v) => Object.fromEntries(ROWS.map(([k, , list]) => [k, Number.isInteger(v?.[k]) && v[k] >= 0 && v[k] < list.length ? v[k] : 0]));
// сколько стоит поставить want: платим только за то, чего ещё не покупали
const cost = (own, want) => ROWS.reduce((sum, [k, , , price]) => sum + (want[k] > own[k] ? price[want[k]] - price[own[k]] : 0), 0);
const lei = (n) => n.toLocaleString('ru-RU') + ' лей';

const PAINT = 1500; // перекраска
export function makeTuning(scene, plaza, { car, garage, money, pay, onSave, onMenu }) {
  const flat = (color) => new T.MeshBasicMaterial({ color, toneMapped: false });
  const wall = flat(0x14151b), red = flat(0xd81f3a), neon = flat(0xff2448), dark = flat(0x07080b), lamp = flat(0xffffff), floor = flat(0x1b1e27), black = flat(0x0c0d10), chrome = flat(0xbfc6d0), steel = flat(0x6d737d), shade = flat(0x991426), yellow = flat(0xc79a24);
  const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 160; const q = cv.getContext('2d'); q.fillStyle = '#c4132c'; q.fillRect(0, 0, 1024, 160); q.fillStyle = '#fff'; q.font = '900 96px sans-serif'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillText('SNTF SERVICE', 512, 86);
  const map = new T.CanvasTexture(cv); map.colorSpace = T.SRGBColorSpace; const sign = new T.MeshBasicMaterial({ map, toneMapped: false });
  const cube = new T.BoxGeometry(1, 1, 1), tyre = new T.TorusGeometry(0.34, 0.11, 8, 20), hoop = new T.TorusGeometry(0.22, 0.025, 6, 20);
  const sites = SITES.map(({ at: [x, z], turn }) => {
    const root = new T.Group(); root.position.set(x, 0, z); root.rotation.y = turn; scene.add(root);
    const cos = Math.round(Math.cos(turn)), sin = Math.round(Math.sin(turn)), world = (lx, lz) => [x + lx * cos + lz * sin, z - lx * sin + lz * cos];
    const box = (w, h, d, px, py, pz, m, to = root) => { const o = new T.Mesh(cube, m); o.scale.set(w, h, d); o.position.set(px, py, pz); to.add(o); return o; };
    const solid = (x0, x1, z0, z1) => { const poly = [world(x0, z0), world(x1, z0), world(x1, z1), world(x0, z1)], X = poly.map((p) => p[0]), Z = poly.map((p) => p[1]); plaza.solids.push({ poly, box: [Math.min(...X), Math.max(...X), Math.min(...Z), Math.max(...Z)] }); };
    const sheet = (w, h, m, px, py, pz, ry, to = root) => { const o = new T.Mesh(new T.PlaneGeometry(w, h), m); o.position.set(px, py, pz); o.rotation.y = ry; to.add(o); return o; };
    const ringShape = (geo, m, px, py, pz, to, rx = 0) => { const o = new T.Mesh(geo, m); o.position.set(px, py, pz); o.rotation.x = rx; to.add(o); return o; };
    box(15, 0.05, 11, 0, 0.01, 0, floor);
    box(15, 4.4, 0.3, 0, 2.2, -5.5, wall);
    for (const s of [-1, 1]) { box(0.3, 4.4, 11, s * 7.5, 2.2, 0, wall); box(0.5, 4.4, 0.5, s * 7.4, 2.2, 5.4, dark); box(0.08, 4.2, 0.08, s * 7.1, 2.2, 5.4, red); solid(s * 7.5 - 0.3, s * 7.5 + 0.3, -5.5, 5.6);
      box(0.3, 2.8, 0.3, s * 1.55, 1.4, RING, red); box(0.6, 0.06, 0.7, s * 1.55, 0.05, RING, dark); } // стойки подъёмника
    solid(-7.6, 7.6, -5.7, -5.3);
    const arms = new T.Group(); arms.position.y = 0.2; root.add(arms);
    for (const sx of [-1, 1]) for (const sz of [-1.2, 1.2]) box(0.9, 0.1, 0.16, sx, 0, RING + sz / 2, steel, arms).rotation.y = sx * sz > 0 ? -0.6 : 0.6;
    const spot = new T.Group(); root.add(spot);
    for (const r of [2.9, 2.65]) ringShape(new T.TorusGeometry(r, 0.035, 6, 72), neon, 0, 0.07, RING, spot, Math.PI / 2);

    // убранство: видно только вблизи
    const inside = new T.Group(); root.add(inside);
    const cab = (px, pz, w) => { box(w, 1.05, 0.7, px, 0.55, pz, black, inside); box(w + 0.06, 0.07, 0.76, px, 1.11, pz, steel, inside); for (let i = 0; i < Math.round(w / 0.8); i++) for (const y of [0.3, 0.55, 0.8]) box(0.4, 0.035, 0.03, px - w / 2 + 0.4 + i * 0.8, y, pz + 0.37, chrome, inside); };
    const rim = (px, py, pz) => { ringShape(tyre, black, px, py, pz, inside); ringShape(hoop, chrome, px, py, pz + 0.05, inside); for (let i = 0; i < 5; i++) box(0.05, 0.42, 0.04, px, py, pz + 0.05, chrome, inside).rotation.z = i * Math.PI / 5; };
    for (const sx of [-4.6, 4.6]) { box(3, 2.4, 0.1, sx, 2.2, -5.3, black, inside); for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) rim(sx - 0.95 + i * 0.95, 1.65 + j * 1.05, -5.17); for (const y of [1.1, 2.2, 3.4]) box(3, 0.035, 0.04, sx, y, -5.16, lamp, inside); cab(sx, -4.75, 3); }
    for (const y of [0.06, 3.7]) { box(14.6, 0.05, 0.04, 0, y, -5.33, neon, inside); for (const s of [-1, 1]) box(0.04, 0.05, 11, s * 7.32, y, 0, neon, inside); }
    for (const s of [-1, 1]) { for (let i = 0; i < 3; i++) box(0.04, 1.3, 0.09, s * 7.32, 1.9, -3 + i * 2, neon, inside); box(0.07, 0.01, 9, s * 3.2, 0.045, 0.3, neon, inside); }
    for (let i = -7; i <= 7; i += 1.5) box(0.015, 0.002, 11, i, 0.037, 0, steel, inside);
    // двигатель на стойке, красная тележка, стопка шин
    for (const dx of [-0.4, 0.4]) { box(0.08, 0.7, 0.08, -5 + dx, 0.35, -1.2, yellow, inside); box(0.12, 0.08, 0.8, -5 + dx, 0.05, -1.2, yellow, inside); }
    box(0.9, 0.45, 0.55, -5, 0.95, -1.2, steel, inside); box(0.7, 0.18, 0.4, -5, 1.26, -1.2, red, inside); for (let i = 0; i < 4; i++) box(0.09, 0.3, 0.09, -5.27 + i * 0.18, 1.18, -0.9, chrome, inside).rotation.x = 1;
    box(1.6, 0.9, 0.6, 5.4, 0.55, -1.6, red, inside); box(1.66, 0.06, 0.66, 5.4, 1.03, -1.6, black, inside); for (const y of [0.35, 0.6, 0.85]) box(1.2, 0.03, 0.02, 5.4, y, -1.29, chrome, inside);
    for (let i = 0; i < 4; i++) ringShape(tyre, black, 6.6, 0.14 + i * 0.23, 3.4, inside, Math.PI / 2);
    // соты света под потолком
    for (let i = -2; i <= 2; i++) for (const row of [-3, -1.7]) { const hx = i * 1.14, hz = row + (Math.abs(i) % 2) * 0.66; for (let n = 0; n < 6; n++) { const a = (n + 0.5) * Math.PI / 3, o = box(0.75, 0.04, 0.06, hx + Math.cos(a) * 0.65, 4.3, hz + Math.sin(a) * 0.65, lamp, inside); o.rotation.y = -a - Math.PI / 2; } }

    const roof = new T.Group(); root.add(roof);
    box(15.6, 0.3, 11.6, 0, 4.55, 0, wall, roof);
    for (const s of [-1, 1]) box(0.1, 0.12, 11.4, s * 7.7, 4.4, 0, red, roof);
    box(15.4, 0.12, 0.1, 0, 4.38, 5.82, lamp, roof);
    const front = sheet(9, 1.4, sign, 0, 4.9, 5.85, 0); sheet(7, 1.1, sign, 0, 3.0, -5.25, 0); sheet(9, 1.4, sign, 0, 2.9, -5.68, Math.PI);
    for (const s of [-1, 1]) sheet(7, 1.2, sign, s * 7.68, 2.9, 0, s * Math.PI / 2);
    return { x, z, turn, root, roof, front, arms, spot, inside, world, cos, sin };
  });

  const game = document.querySelector('#game') ?? document.body;
  const open = document.createElement('button'); open.id = 'tunebtn'; open.textContent = 'Поставить машину'; open.hidden = true; game.append(open);
  const style = document.createElement('style'); style.textContent = `#tunebtn{display:none}
  #tune{position:absolute;right:calc(8px + var(--r,0px));top:calc(8px + var(--t,0px));bottom:calc(8px + var(--b,0px));z-index:90;width:min(320px,48%);overflow:auto;box-sizing:border-box;padding:10px 12px;border-radius:20px;color:#f4f4f6;font:13px Inter,Roboto,sans-serif;background:linear-gradient(160deg,rgba(8,6,10,.62),rgba(60,8,20,.45) 60%,rgba(150,14,40,.38));border:1px solid rgba(255,60,90,.38);box-shadow:0 0 28px rgba(216,31,58,.28);touch-action:pan-y;pointer-events:auto}
  #tune[hidden],#tunework[hidden]{display:none}#tune h3{margin:0;font-size:16px;letter-spacing:4px}#tune h3 u{text-decoration:none;color:#ff3b5c}#tune .sub{display:flex;justify-content:space-between;opacity:.75;margin:2px 0 4px}
  #tune .st{display:flex;align-items:center;gap:8px;font-size:11px}#tune .st em{font-style:normal;width:74px;opacity:.75}#tune .st s{flex:1;height:5px;border-radius:3px;background:#fff2;display:flex;overflow:hidden;text-decoration:none}#tune .st b{background:#fff}#tune .st i{background:#ff3b5c}
  #tune .l{display:flex;align-items:center;justify-content:space-between;gap:6px;padding:5px 0;border-top:1px solid #ffffff18;margin-top:2px}
  #tune button{font:inherit;color:inherit;border:0;cursor:pointer}#tune .g{display:flex;gap:4px}#tune .g button{width:36px;height:26px;border-radius:6px;background:#ffffff1f;font-size:11px}#tune .g button.on{background:linear-gradient(90deg,#d81f3a,#ff4d6d);box-shadow:0 0 8px #ff2a4a}
  #tune .tg{display:flex;background:#0007;border-radius:18px;padding:2px}#tune .tg button{padding:5px 9px;border-radius:15px;background:none;font-size:12px}#tune .tg button.on{background:#d81f3a}
  #tune .go{display:block;width:100%;margin-top:8px;padding:10px;border-radius:13px;background:linear-gradient(90deg,#a80f2a,#ff2f52);font-weight:700;letter-spacing:1px;position:sticky;bottom:0}#tune .go:disabled{background:#3a2a30;opacity:.9}#tune .no{display:block;width:100%;margin-top:4px;padding:6px;background:none;opacity:.7}
  #tunework{position:absolute;left:50%;transform:translateX(-50%);bottom:calc(14px + var(--b,0px));z-index:90;width:min(320px,70%);padding:10px 14px;border-radius:14px;background:#0d0810cc;border:1px solid #ff3c5a55;color:#fff;font:700 14px Inter,Roboto,sans-serif;text-align:center}#tunework i{display:block;height:8px;margin-top:8px;border-radius:4px;background:#fff2;overflow:hidden}#tunework b{display:block;height:100%;background:#d81f3a}`; document.head.append(style);
  const panel = document.createElement('div'); panel.id = 'tune'; panel.hidden = true; game.append(panel);
  const work = document.createElement('div'); work.id = 'tunework'; work.hidden = true; work.innerHTML = '<span></span><i><b></b></i>'; game.append(work);
  const apply = () => { for (const n of LEVELS) car.mod(n, garage.tune[n]); };
  const owned = (n) => (garage.own ??= {})[n] ??= cleanTune(garage.tune[n]);

  // то, что нужно только внутри режима: мастер, искры, свет на машину
  const light = new T.PointLight(0xfff2e6, 40, 16); light.visible = false; scene.add(light);
  const sparks = new T.Group(); sparks.visible = false; scene.add(sparks);
  { const hot = [flat(0xffd36b), flat(0xff8a30)]; for (let i = 0; i < 30; i++) { const o = new T.Mesh(cube, hot[i % 2]); o.scale.set(0.015, 0.015, 0.12); sparks.add(o); } }
  let mech = null, mixer = null;
  const hire = async () => {
    if (mech) return;
    try {
      const loader = new T.GLTFLoader(), load = (n) => new Promise((ok, no) => loader.load(`models/persons/${n}.glb?v=1`, ok, undefined, no));
      const [moves, body] = await Promise.all([load('moves'), load('m2')]);
      mech = body.scene; mech.traverse((o) => { if (o.isMesh) o.frustumCulled = false; }); mech.visible = false; scene.add(mech);
      mixer = new T.AnimationMixer(mech); mixer.clipAction(moves.animations.find((c) => c.name === 'CrouchIdle')).play();
    } catch (e) { console.warn(e); mech = null; }
  };

  let job = null, near = null, last = 0; // job — пока машина стоит в сервисе
  const start = () => {
    const s = near; if (!s) return; const n = car.level, clone = car.parked(n); if (!clone) return;
    clone.position.x = s.world(0, RING)[0]; clone.position.z = s.world(0, RING)[1]; clone.rotation.y = s.turn; clone.visible = true; if (!clone.parent) scene.add(clone);
    job = { s, n, clone, base: clone.position.y, lift: 0, up: true, t: -1, want: { ...cleanTune(garage.tune[n]) }, had: garage.paint?.[n] ?? null, color: garage.paint?.[n] ?? null };
    car.root.visible = false; light.position.set(...s.world(0, 3.5).flatMap((v, i) => (i ? [3.6, v] : [v]))); light.visible = true;
    hire(); onMenu(true); panel.hidden = false; open.hidden = true; show();
  };
  const leave = () => { car.paint(job.n, job.had); panel.hidden = true; work.hidden = true; job.up = false; job.t = -1; sparks.visible = false; if (mech) mech.visible = false; };
  const finish = () => {
    const { s, clone } = job; scene.remove(clone); job = null; light.visible = false; car.root.visible = true;
    const [px, pz] = s.world(0, RING); car.restore(px, pz, s.turn); s.spot.visible = true; s.arms.position.y = 0.2; onMenu(false); onSave();
  };
  function show() {
    const { n, want } = job, own = owned(n), painted = job.color !== job.had, price = cost(own, want) + (painted ? PAINT : 0), now = cleanTune(garage.tune[n]), changed = painted || ROWS.some(([k]) => now[k] !== want[k]);
    const bar = (title, base, plus) => `<div class="st"><em>${title}</em><s><b style="width:${base}%"></b><i style="width:${plus}%"></i></s></div>`;
    panel.innerHTML = `<h3>SNTF <u>SERVICE</u></h3><div class="sub"><span>${NAMES[n] ?? ''}</span><span>${lei(money())}</span></div>`
      + bar('Скорость', 45 + n * 5, want.e * 8) + bar('Торможение', 45 + n * 3, want.b * 8) + bar('Сцепление', 45 + n * 3, want.t * 8);
    for (const [k, title, list, prices] of ROWS) {
      const line = document.createElement('div'); line.className = 'l'; line.innerHTML = `<span>${title}</span>`;
      const set = document.createElement('div'); set.className = list.length > 2 ? 'g' : 'tg';
      list.forEach((name, i) => {
        if (list.length > 2 && !i) name = '0';
        const b = document.createElement('button'); b.textContent = name; b.className = (list.length > 2 ? i && i <= want[k] : i === want[k]) ? 'on' : '';
        if (i > own[k]) b.title = lei(prices[i] - prices[own[k]]);
        b.onclick = () => { want[k] = i; show(); }; set.append(b);
      });
      if (want[k] > own[k]) line.firstElementChild.insertAdjacentHTML('beforeend', ` <small style="color:#ff8a9c">${lei(prices[want[k]] - prices[own[k]])}</small>`);
      line.append(set); panel.append(line);
    }
    const tint = document.createElement('div'); tint.className = 'l'; tint.innerHTML = `<span>Цвет <small style="color:#ff8a9c">${lei(PAINT)}</small></span>`;
    const dots = document.createElement('div'); dots.className = 'g'; dots.style.cssText = 'flex-wrap:wrap;max-width:150px;justify-content:flex-end';
    for (const c of COLORS) { const b = document.createElement('button'); b.style.cssText = `width:24px;height:24px;border-radius:50%;background:${c};border:${c === job.color ? '3px solid #fff' : '1px solid #fff6'}`; b.onclick = () => { job.color = job.color === c ? job.had : c; car.paint(n, job.color); show(); }; dots.append(b); }
    tint.append(dots); panel.append(tint);
    const go = document.createElement('button'); go.className = 'go';
    go.textContent = !changed ? 'ВЫБЕРИ, ЧТО ПОСТАВИТЬ' : price > money() ? `НЕ ХВАТАЕТ ${lei(price - money()).toUpperCase()}` : price ? `УСТАНОВИТЬ · ${lei(price).toUpperCase()}` : 'УСТАНОВИТЬ';
    go.disabled = !changed || price > money();
    go.onclick = () => {
      if (job.t >= 0 || price > money()) return;
      if (price) pay(-price);
      for (const [k] of ROWS) own[k] = Math.max(own[k], want[k]);
      if (painted) { (garage.paint ??= {})[n] = job.color; job.had = job.color; car.paint(n, job.color); }
      garage.tune[n] = { ...want }; apply(); onSave();
      const part = ROWS.find(([k]) => now[k] !== want[k]) ?? [0, 'Покраска'];
      work.firstElementChild.textContent = `Мастер работает: ${part[1].toLowerCase()}…`; panel.hidden = true; work.hidden = false; job.t = 0;
    };
    const no = document.createElement('button'); no.className = 'no'; no.textContent = 'Выехать'; no.onclick = leave;
    panel.append(go, no);
  }
  open.addEventListener('click', start);
  return {
    button: open,
    update(eye, driving, free) {
      apply();
      near = null;
      for (const s of sites) {
        const far = Math.hypot(eye.x - s.x, eye.z - s.z); s.root.visible = far < 135; s.inside.visible = far < 45;
        const local = (p) => { const dx = p.x - s.x, dz = p.z - s.z; return [dx * s.cos - dz * s.sin, dx * s.sin + dz * s.cos]; };
        const [cx, cz] = local(car.position), [ex, ez] = local(eye), here = Math.abs(cx) < 7 && Math.abs(cz) < 6.5;
        s.roof.visible = s.front.visible = !(job?.s === s || here || (Math.abs(ex) < 7.5 && Math.abs(ez) < 5.5));
        if (!job && driving && free && Math.abs(car.speed) < 0.8 && Math.hypot(cx, cz - RING) < 3.2) near = s;
      }
      open.hidden = !near;
    },
    // каждый кадр перед рисованием: подъём, работа мастера и камера внутри сервиса
    view(camera) {
      const time = performance.now() / 1000, dt = Math.min(0.05, time - last); last = time;
      const fov = job ? 52 : null;
      if (!job) { if (camera.userData.fov) { camera.fov = camera.userData.fov; camera.userData.fov = 0; camera.updateProjectionMatrix(); } return; }
      const { s, clone } = job;
      job.lift = Math.max(0, Math.min(1, job.lift + (job.up ? dt : -dt) * 0.9));
      clone.position.y = job.base + LIFT * job.lift; s.arms.position.y = 0.2 + LIFT * job.lift; s.spot.visible = false; car.root.visible = false; if (car.beam) car.beam.visible = false;
      if (job.t >= 0) {
        job.t += dt; const k = Math.min(1, job.t / 5); work.querySelector('b').style.width = k * 100 + '%';
        const [sx, sz] = s.world(1.0, RING + 1.5);
        sparks.visible = true; sparks.position.set(sx, 0.35 + LIFT, sz);
        sparks.children.forEach((o, i) => { const a = i * 2.4, p = (time * 2.3 + i * 0.137) % 1; o.position.set(Math.cos(a) * p * 0.45, Math.sin(a) * p * 0.35 - p * p * 0.3, Math.sin(i) * 0.15); o.lookAt(sx, 0.35 + LIFT, sz); });
        if (mech) { const [mx, mz] = s.world(1.55, RING + 2.35); mech.visible = true; mech.position.set(mx, 0, mz); mech.rotation.y = Math.atan2(sx - mx, sz - mz); mixer.update(dt); }
        if (k >= 1) leave();
      }
      if (!job.up && job.lift <= 0) { finish(); return; }
      if (!camera.userData.fov) camera.userData.fov = camera.fov;
      const tall = job.t < 0, [px, pz] = s.world(tall ? 4.6 : 4.2, tall ? 8.2 : 6.6), [lx, lz] = s.world(tall ? 1.3 : 0.4, -0.3);
      camera.position.set(px, tall ? 2.7 : 2.2, pz); camera.lookAt(lx, 1.2, lz);
      if (camera.fov !== fov) { camera.fov = fov; camera.updateProjectionMatrix(); }
    }
  };
}
