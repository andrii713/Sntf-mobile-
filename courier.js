// Курьер Glovo: смена у жёлтого дома, заказ в ресторане, доставка к дому на скутере или пешком.
// Модель скутера — грузовой мопед из Low Poly Drive (MIT, © 2026 Low Poly Drive contributors), перекрашен, см. CREDITS.md
import * as T from './lib/three.js';
import { marker } from './marker.js?v=97';
import { graph, route } from './taxijob.js?v=97';

const FAST = 11, DOOR = [7.4, -62.8], START = [9.6, -61.4], PARK = [11, -64.4];
const PLACES = [['McDonald’s', -154.8, -768.7], ['Andy’s Pizza', 759.6, -831.8], ['Oliva', 179, -226.5], ['Star Kebab', -22.5, -2.7]];
const CLIENTS = ['Мария', 'Ион', 'Анна', 'Виктор', 'Дамиана', 'Сергей', 'Кристина', 'Дед Василий'];
const pick = (a) => a[Math.floor(Math.random() * a.length)];

function canvasMap(w, h, draw) { const e = document.createElement('canvas'); e.width = w; e.height = h; draw(e.getContext('2d')); const m = new T.CanvasTexture(e); m.colorSpace = T.SRGBColorSpace; return m; }
const logo = (bg, fg) => canvasMap(256, 160, (c) => { c.fillStyle = bg; c.fillRect(0, 0, 256, 160); c.fillStyle = fg; c.font = 'italic 900 78px Inter,Roboto,sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('Glovo', 128, 84); });

// Скутер: нос по +x, как в исходной модели; наружу отдаётся повёрнутым носом по +z
function scooter() {
  const m = (color, more) => new T.MeshStandardMaterial({ color, roughness: 0.55, flatShading: true, ...more });
  const black = m(0x17181b), yellow = m(0xffc244), tyre = m(0x0d0e10, { roughness: 0.95 }), rim = m(0xc9ced6, { metalness: 0.7, roughness: 0.3 }), light = m(0xfff3cf, { emissive: 0xffe9a8, emissiveIntensity: 0.9 }), red = m(0xff3b30, { emissive: 0x801810 });
  const g = new T.Group(), add = (geo, mat, x, y, z = 0) => { const o = new T.Mesh(geo, mat); o.position.set(x, y, z); o.castShadow = true; g.add(o); return o; };
  const box = (w, h, d) => new T.BoxGeometry(w, h, d), cyl = (r, h, n = 12, open) => new T.CylinderGeometry(r, r, h, n, 1, open);
  const shape = new T.Shape(); [[-0.5, 0.34], [-0.52, 0.68], [0.5, 0.62], [0.76, 0.44]].forEach(([x, y], i) => (i ? shape.lineTo(x, y) : shape.moveTo(x, y)));
  add(new T.ExtrudeGeometry(shape, { depth: 0.44, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.02, bevelSegments: 1 }), black, 0, 0, -0.22);
  add(box(1.1, 0.07, 0.48), yellow, 0.08, 0.36); add(box(0.9, 0.11, 0.16), black, 0.02, 0.44);
  add(box(0.46, 0.14, 0.28), black, -0.16, 0.7); add(box(0.48, 0.04, 0.3), yellow, -0.16, 0.63);
  add(box(0.09, 0.66, 0.09), rim, 0.62, 0.62).rotation.z = 0.28; add(box(0.14, 0.34, 0.3), yellow, 0.6, 0.72).rotation.z = 0.28;
  add(cyl(0.035, 0.6, 8), black, 0.5, 1.0).rotation.x = Math.PI / 2;
  add(cyl(0.11, 0.1, 10), light, 0.74, 0.9).rotation.z = Math.PI / 2; add(box(0.05, 0.09, 0.2), red, -0.56, 0.52);
  const wheels = [0.7, -0.64].map((x) => { const w = new T.Group(); w.position.set(x, 0.26, 0); g.add(w);
    for (const [r, d, mat] of [[0.26, 0.16, tyre], [0.14, 0.17, rim]]) { const o = new T.Mesh(cyl(r, d), mat); o.rotation.x = Math.PI / 2; o.castShadow = true; w.add(o); }
    for (const a of [0, Math.PI / 2]) { const s = new T.Mesh(box(0.25, 0.03, 0.175), black); s.rotation.z = a; w.add(s); }
    add(new T.CylinderGeometry(0.31, 0.31, 0.24, 12, 1, true, Math.PI / 2, Math.PI), m(0xffc244, { side: T.DoubleSide }), x, 0.26).rotation.x = Math.PI / 2; return w; });
  add(box(0.62, 0.56, 0.56), yellow, -0.64, 0.9); add(box(0.64, 0.07, 0.58), black, -0.64, 1.2);
  const side = new T.MeshBasicMaterial({ map: logo('#ffc244', '#00815f') }), back = new T.PlaneGeometry(0.52, 0.34);
  for (const s of [-1, 1]) add(back, side, -0.64, 0.9, s * 0.282).rotation.y = s < 0 ? Math.PI : 0;
  add(back, side, -0.952, 0.9).rotation.y = -Math.PI / 2;
  const small = new T.MeshBasicMaterial({ map: logo('#17181b', '#ffc244') });
  for (const s of [-1, 1]) add(new T.PlaneGeometry(0.34, 0.21), small, 0.2, 0.52, s * 0.245).rotation.y = s < 0 ? Math.PI : 0;
  const root = new T.Group(); g.rotation.y = -Math.PI / 2; root.add(g); root.userData.wheels = wheels; return root;
}

export function makeCourier({ scene, plaza, hero, bones, bone, sound, earn, keepInside, allowed }) {
  const bike = scooter(); bike.visible = false; scene.add(bike);
  const put = ([x, z]) => { const p = new T.Vector3(x, 0, z); plaza.resolve(p); keepInside(p); return p.setY(0); };
  const startRing = marker(scene, ...START, 1.2), goalRing = marker(scene, 0, 0, 1.8); goalRing.visible = false;
  const bag = new T.Group(); bag.visible = false; scene.add(bag);
  { const y = new T.Mesh(new T.BoxGeometry(0.42, 0.44, 0.24), new T.MeshStandardMaterial({ color: 0xffc244, roughness: 0.7 })); y.position.set(0, 1.22, -0.23); y.castShadow = true;
    const s = new T.Mesh(new T.PlaneGeometry(0.36, 0.23), new T.MeshBasicMaterial({ map: logo('#ffc244', '#00815f') })); s.position.set(0, 1.22, -0.352); s.rotation.y = Math.PI; bag.add(y, s); }

  const game = document.querySelector('#taxiinfo').parentElement, el = (tag, id) => { const e = document.createElement(tag); e.id = id; e.hidden = true; game.append(e); return e; };
  const style = document.createElement('style'); style.textContent = `#courierbtn{position:absolute;visibility:hidden;pointer-events:none}
    #courierquit{position:absolute;left:calc(22px + var(--l));top:calc(204px + var(--t));z-index:46;height:32px;padding:0 14px;border-radius:16px;font-size:12px;pointer-events:auto;background:#141216b3;color:#fff;border:1px solid #ffffff40}
    #courierinfo{position:absolute;left:50%;transform:translateX(-50%);top:calc(120px + var(--t));z-index:46;max-width:74vw;width:max-content;padding:8px 12px;border-radius:12px;background:#141216d9;color:#fff;font-size:13px;text-align:center;pointer-events:none}
    #couriercard{position:absolute;left:50%;transform:translateX(-50%);top:30%;z-index:48;width:min(280px,78vw);padding:14px;border-radius:16px;background:#141216f0;border:2px solid #ffc244;color:#fff;font-size:14px;text-align:center;pointer-events:auto}
    #couriercard button{margin:10px 5px 0;height:38px;padding:0 18px;border-radius:19px;border:0;font-size:14px;font-weight:700;background:#ffc244;color:#17181b}#couriercard button+button{background:#3a373f;color:#fff}
    #courierbtn[hidden],#courierquit[hidden],#courierinfo[hidden],#couriercard[hidden],.menu-open #couriercard,.menu-open #courierinfo,.menu-open #courierquit,.flying #couriercard,.flying #courierinfo,.flying #courierquit{display:none}`; document.head.append(style);
  const btn = el('button', 'courierbtn'), quit = el('button', 'courierquit'), info = el('div', 'courierinfo'), card = el('div', 'couriercard'); quit.textContent = 'Закончить смену';
  const text = document.createElement('div'), yes = document.createElement('button'), skip = document.createElement('button'); yes.textContent = 'Принять'; skip.textContent = 'Пропустить'; card.append(text, yes, skip);

  let on = false, riding = false, job = null, offer = null, wait = 0, nodes = null, way = null, again = 0, said = '', until = 0, act = null, earned = 0, done = 0, fast = 0;
  const say = (t, sec = 4) => { said = t; until = performance.now() + sec * 1000; };
  const me = () => hero.position;

  function house(fromX, fromZ, min, max) { // подъезд клиента: точка у обочины
    for (let i = 0; i < 150; i++) {
      const n = pick(nodes); if (!n.stop) continue; const d = Math.hypot(n.x - fromX, n.z - fromZ); if (d < min || d > max) continue;
      const m = n.to.values().next().value; if (!m) continue; const l = Math.hypot(m.x - n.x, m.z - n.z) || 1, off = n.w / 2 + 1.3, s = Math.random() < 0.5 ? 1 : -1;
      const p = put([n.x - (m.z - n.z) / l * off * s, n.z + (m.x - n.x) / l * off * s]); if (Math.hypot(p.x - n.x, p.z - n.z) > off + 3) continue;
      return p;
    }
    return null;
  }
  function make() {
    const near = [...PLACES].sort((a, b) => Math.hypot(a[1] - me().x, a[2] - me().z) - Math.hypot(b[1] - me().x, b[2] - me().z));
    const [name, x, z] = riding ? pick(near.slice(0, 3)) : near[0], from = put([x, z]), to = house(x, z, 80, riding ? 650 : 250); if (!to) { wait = 1; return; }
    const len = route(nodes, from.x, from.z, to.x, to.z).length, pay = Math.min(80, Math.max(25, Math.round(25 + len / 14)));
    offer = { name, from, to, len, pay, who: pick(CLIENTS) };
    text.textContent = `${name} → ${offer.who} · ${Math.round(len / 10) * 10} м · ${pay} лей`; card.hidden = false; sound.play('pick', 0.8);
  }
  const goalOf = () => (job.state === 'pickup' ? job.from : job.to);
  function aim() { const g = goalOf(); goalRing.position.set(g.x, 0, g.z); goalRing.visible = true; way = route(nodes, me().x, me().z, g.x, g.z); }
  yes.addEventListener('click', () => { if (!offer) return; job = { ...offer, state: 'pickup', t: 0, left: 0, hit: false }; offer = null; card.hidden = true; aim(); say(`Забери заказ: ${job.name}`); });
  skip.addEventListener('click', () => { offer = null; card.hidden = true; wait = 2; });
  quit.addEventListener('click', () => { on = riding = false; job = offer = way = null; bike.visible = bag.visible = goalRing.visible = false; card.hidden = quit.hidden = info.hidden = true; say(''); info.textContent = `Смена окончена: ${done} доставок, ${earned} лей`; info.hidden = false; setTimeout(() => { if (!on) info.hidden = true; }, 4000); });
  btn.addEventListener('click', () => {
    if (act === 'start') { nodes ??= graph(plaza.roads); on = true; earned = done = 0; wait = 1.5; bike.visible = true; const p = put(PARK); bike.position.copy(p); bike.rotation.y = 0.6; quit.hidden = false; say('Смена началась. Скутер стоит рядом.', 5); sound.play('good', 0.7); }
    else if (act === 'ride') { riding = true; me().set(bike.position.x, 0, bike.position.z); hero.rotation.y = bike.rotation.y; sound.play('doorclose', 0.5, 1.4); }
    else if (act === 'off') { riding = false; const a = hero.rotation.y, p = put([me().x + Math.cos(a) * 0.9, me().z - Math.sin(a) * 0.9]); me().copy(p); }
  });

  // посадка: ноги и руки как за рулём, таз чуть ниже и назад
  const saved = [], keep = (o) => saved.push([o, o.quaternion.clone(), o.position.clone()]), X = [1, 0, 0], Y = [0, 1, 0];
  const SIT = [['Spine', X, 0.12], ['L_Thigh', X, -1.3], ['R_Thigh', X, -1.3], ['L_Calf', X, 1.15], ['R_Calf', X, 1.15], ['L_UpperArm', X, -0.85], ['R_UpperArm', X, -0.85], ['L_Forearm', X, -0.4], ['R_Forearm', X, -0.4], ['L_UpperArm', Y, -0.1], ['R_UpperArm', Y, 0.1], ['Neck', X, -0.08]];
  function restore() { while (saved.length) { const [o, q, p] = saved.pop(); o.quaternion.copy(q); o.position.copy(p); } }
  function pose() {
    if (!riding || !bones.Pelvis) return;
    const body = hero.children.find((o) => o.getObjectByName(bones.Pelvis.name)); if (!body) return;
    keep(body); body.position.y -= 0.12; body.position.z -= 0.12; hero.updateMatrixWorld(true);
    for (const [n, axis, angle] of SIT) { const b = bones[n]; if (b) { keep(b); bone(n, axis, angle); } }
  }

  return {
    restore, pose,
    door: () => ({ x: START[0] + 2.2, z: START[1] + 1.4, heading: Math.atan2(-0.84, -0.55) }),
    get on() { return on; }, get riding() { return riding; }, FAST,
    get route() { return on && job && way ? way.points : null; },
    crash() { if (job?.state === 'ride' && !job.hit) { job.hit = true; say('Ай! Заказ помялся', 3); } },
    marks: () => [{ x: DOOR[0], z: DOOR[1], color: '#ffc244', name: 'Glovo' }, ...(job ? [{ x: goalRing.position.x, z: goalRing.position.z, color: '#00a082', name: job.state === 'ride' ? job.who : job.name }] : []), ...(on && !riding ? [{ x: bike.position.x, z: bike.position.z, color: '#ffc244' }] : [])],
    update(dt, busy, blocked) {
      const p = me();
      startRing.visible = !on; act = null;
      if (busy || blocked) { btn.hidden = true; bag.visible = false; if (blocked) card.hidden = true; return; }
      if (!on) { if (Math.hypot(p.x - START[0], p.z - START[1]) < 3.5 && allowed()) act = 'start'; }
      else {
        if (riding) {
          const moved = Math.hypot(p.x - bike.position.x, p.z - bike.position.z); fast = moved / Math.max(dt, 1e-3);
          for (const w of bike.userData.wheels) w.rotation.z -= moved / 0.26;
          bike.position.set(p.x, 0, p.z); bike.rotation.y = hero.rotation.y; if (fast < 2) act = 'off';
        } else if (Math.hypot(p.x - bike.position.x, p.z - bike.position.z) < 2.6) act = 'ride';
        bag.visible = !riding; if (bag.visible) { bag.position.set(p.x, p.y, p.z); bag.rotation.y = hero.rotation.y; }
        if (!job && !offer && (wait -= dt) <= 0) make();
        if (job) {
          const g = goalOf(), d = Math.hypot(p.x - g.x, p.z - g.z);
          if (job.state === 'pickup') {
            if (d < 6 && (!riding || fast < 2)) { if ((job.t += dt) > 3) { job.state = 'ride'; job.left = job.len / (riding ? 6 : 2.5) + 25; aim(); sound.play('good', 0.7); say(`Заказ у тебя. Вези: ${job.who}`); } } else job.t = 0;
          } else {
            job.left -= dt;
            if (d < 5 && (!riding || fast < 2)) {
              const tip = job.left > 0 && !job.hit ? Math.round(job.pay * 0.15) : 0, sum = Math.round(job.pay * (job.hit ? 0.8 : 1)) + tip;
              earn(sum); earned += sum; done++; sound.play('good', 0.9); say(`${job.who}: «Mulțumesc!» +${sum} лей${tip ? ` (чаевые ${tip})` : ''}`, 5); job = way = null; goalRing.visible = false; wait = 5;
            }
          }
          if (job && (again -= dt) <= 0) { again = 2; way = route(nodes, p.x, p.z, goalOf().x, goalOf().z); }
        }
      }
      btn.textContent = act === 'start' ? 'Начать смену Glovo' : act === 'ride' ? 'Сесть на скутер' : 'Слезть со скутера'; btn.hidden = !act;
      const now = performance.now() < until ? said : job ? (job.state === 'pickup' ? (job.t ? `Получаем заказ… ${Math.ceil(3 - job.t)}` : `Забрать: ${job.name}`) : `${job.who} · ${job.left > 0 ? `${Math.ceil(job.left)} сек` : 'опоздание'}`) : '';
      if (on) { info.hidden = !now; if (info.textContent !== now) info.textContent = now; }
    }
  };
}
