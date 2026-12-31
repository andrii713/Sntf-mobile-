// Салон SNTF AUTO: тёмный зал, одна машина, листаешь стрелками, крутишь пальцем, двумя приближаешь
import * as T from './lib/three.js';
import { COLORS, loadShow } from './paint.js?v=132';

export const MODELS = [ // по годам
  { id: 'vaz2107', level: 0, brand: 'ВАЗ', model: '2107', year: '1980–2012', price: 7000, speed: 110, power: 66, body: 'Седан', len: 4.15 },
  { id: 'e34', level: 4, brand: 'BMW', model: 'E34', year: '1988–1996', price: 14000, speed: 200, power: 192, body: 'Седан', len: 4.72 },
  { id: 'eclass', level: 2, brand: 'Mercedes', model: 'E-class', year: '2009–2016', price: 32000, speed: 180, power: 184, body: 'Седан', len: 4.7 },
  { id: 'astra', level: 5, brand: 'Opel', model: 'Astra', year: '2012', price: 20000, speed: 185, power: 170, body: 'Хэтчбек', len: 4.47 },
  { id: 'logan', level: 1, brand: 'Dacia', model: 'Logan', year: '2017', price: 15000, speed: 140, power: 92, body: 'Седан', len: 4.4 },
  { id: 'superb', level: 3, brand: 'Škoda', model: 'Superb', year: '2017', price: 35000, speed: 190, power: 190, body: 'Седан', len: 4.86 }
];
const lei = (n) => n.toLocaleString('ru-RU') + ' лей';

export function makeShop({ money, pay, garage, onBuy, onMenu }) {
  const game = document.querySelector('#game') ?? document.body;
  const open = document.createElement('button'); open.id = 'salonbtn'; open.textContent = 'Выбрать машину'; open.hidden = true; game.append(open);
  const style = document.createElement('style'); style.textContent = `
  #salonbtn{display:none}
  #shop{position:absolute;inset:0;z-index:90;background:#0b0a0d;color:#fff;font:13px Inter,Roboto,sans-serif;overflow:hidden;touch-action:none;user-select:none}
  #shop[hidden]{display:none}
  #shop canvas{position:absolute;left:0;top:0;width:100%;height:100%;touch-action:none}
  #shop .u,#shop button{position:absolute;box-sizing:border-box;margin:0;color:#fff;font-family:inherit;background:#0e0c10b8;border:1px solid #ffffff26;border-radius:12px}
  #shop button{padding:0;cursor:pointer}
  #shop .t{left:0;right:0;top:calc(8px + var(--t,0px));text-align:center;letter-spacing:8px;font-size:20px;pointer-events:none}
  #shop .u.t{background:none;border:0}
  #shop .x{left:calc(10px + var(--l,0px));top:calc(8px + var(--t,0px));width:96px;height:32px}
  #shop .m{right:calc(10px + var(--r,0px));top:calc(8px + var(--t,0px));height:32px;padding:0 14px;display:flex;align-items:center;font-weight:600}
  #shop .i{left:calc(10px + var(--l,0px));top:calc(48px + var(--t,0px));padding:8px 12px;pointer-events:none}
  #shop .i b{display:block;font-size:22px;font-style:italic}
  #shop .a{top:50%;width:38px;height:54px;margin-top:-27px;font-size:26px}
  #shop .c{right:calc(10px + var(--r,0px));top:calc(48px + var(--t,0px));display:grid;grid-template-columns:repeat(2,28px);gap:6px;background:none;border:0}
  #shop .c button{position:static;width:28px;height:28px;border-radius:50%}
  #shop .c button.on{border:3px solid #fff}
  #shop .cards{left:calc(10px + var(--l,0px));right:calc(170px + var(--r,0px));bottom:calc(8px + var(--b,0px));height:52px;display:flex;gap:5px;background:none;border:0}
  #shop .cards button{position:static;flex:1;min-width:0;font-size:11px;line-height:1.4;overflow:hidden}
  #shop .cards button.on{border-color:#e0143c;background:#4a1220e0}
  #shop .buy{right:calc(10px + var(--r,0px));bottom:calc(8px + var(--b,0px));width:152px;height:52px;background:#c0142f;border-color:#ff4a63;font-weight:700;font-size:15px;line-height:1.3}
  #shop .buy small{display:block;font-weight:400;font-size:11px}`; document.head.append(style);
  const el = document.createElement('div'); el.id = 'shop'; el.hidden = true;
  el.innerHTML = `<canvas></canvas><div class="u t">SNTF AUTO</div><button class="x">‹ Выйти</button><div class="u m"></div><div class="u i"></div>
  <button class="a p" style="left:calc(10px + var(--l,0px))">‹</button><button class="a n" style="right:calc(10px + var(--r,0px))">›</button>
  <div class="u c"></div><div class="u cards"></div><button class="buy"></button>`;
  game.append(el);
  const $ = (s) => el.querySelector(s), canvas = $('canvas');
  for (const e of ['pointerdown', 'pointerup', 'pointermove', 'wheel']) el.addEventListener(e, (q) => q.stopPropagation());

  let r = null, scene, cam, holder, mirror, chosen = 0, color = null, angle = 0.7, dist = 8, running = false, sure = 0, drawn = 0, seen = ''; // кадр рисуем, только когда что-то меняется
  const cars = {}, fingers = new Map();
  const cards = MODELS.map((m, i) => { const b = document.createElement('button'); b.innerHTML = `<b>${m.brand}</b><br>${m.model}<br><span style="opacity:.7">${lei(m.price)}</span>`; b.onclick = () => pick(i); $('.cards').append(b); return b; });
  const swatches = COLORS.map((c) => { const b = document.createElement('button'); b.style.background = c; b.onclick = () => { if (mine()) return; color = c; sure = 0; show(); }; $('.c').append(b); return b; });
  const mine = () => garage.cars[MODELS[chosen].id] !== undefined;

  function init() {
    if (r) return;
    r = new T.WebGLRenderer({ canvas, antialias: true }); r.toneMapping = T.ACESFilmicToneMapping; r.setPixelRatio(Math.min(devicePixelRatio, 2.75));
    scene = new T.Scene(); scene.background = new T.Color(0x0b0a0d); scene.fog = new T.Fog(0x0b0a0d, 18, 36);
    const env = new T.Scene(); env.background = new T.Color(0x17141a);
    const panel = (w, h, x, y, z, k) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(k, k, k), side: T.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); env.add(m); };
    for (const x of [-6, 0, 6]) panel(3, 10, x, 7, 0, 6); panel(12, 3, 0, 3, 10, 1.6); panel(3, 4, -10, 2, 2, 3); panel(3, 4, 10, 2, -2, 3);
    scene.environment = new T.PMREMGenerator(r).fromScene(env, 0.02).texture;
    const flat = (c) => new T.MeshBasicMaterial({ color: c }), neon = flat(0xff2840), cube = new T.BoxGeometry(1, 1, 1);
    const box = (w, h, d, m, x, y, z) => { const o = new T.Mesh(cube, m); o.scale.set(w, h, d); o.position.set(x, y, z); scene.add(o); };
    const wall = new T.MeshStandardMaterial({ color: 0x151218, roughness: 0.6 });
    for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2, x = Math.sin(a) * 12, z = Math.cos(a) * 12, g = new T.Group(); g.position.set(x, 0, z); g.rotation.y = a; scene.add(g); // круглый зал: с любой стороны стена
      const w = new T.Mesh(cube, wall); w.scale.set(4.9, 9, 0.2); w.position.y = 4.5; const s = new T.Mesh(cube, neon); s.scale.set(0.07, 4.6, 0.05); s.position.set(0, 2.7, -0.13); const f = new T.Mesh(cube, neon); f.scale.set(4.8, 0.05, 0.05); f.position.set(0, 0.3, -0.13); g.add(w, s, f); }
    for (const x of [-4, 0, 4]) for (const z of [-3, 1]) box(2.4, 0.07, 0.45, flat(0xffffff), x, 5.6, z);
    const floor = new T.Mesh(new T.CircleGeometry(13, 64), new T.MeshStandardMaterial({ color: 0x0d0c10, roughness: 0.22, metalness: 0.5, transparent: true, opacity: 0.8 })); floor.rotation.x = -Math.PI / 2; scene.add(floor);
    const ring = new T.Mesh(new T.RingGeometry(3, 3.07, 96), flat(0xe0143c)); ring.rotation.x = -Math.PI / 2; ring.position.y = 0.01; scene.add(ring);
    scene.add(new T.HemisphereLight(0xffffff, 0x302830, 0.6));
    const sun = new T.DirectionalLight(0xffffff, 1.8); sun.position.set(3, 8, 5); const rim = new T.DirectionalLight(0xff3048, 1.8); rim.position.set(-6, 3, -5); scene.add(sun, rim);
    cam = new T.PerspectiveCamera(34, 2, 0.1, 100);
    holder = new T.Group(); mirror = new T.Group(); mirror.scale.y = -1; scene.add(holder, mirror);
    const turned = () => matchMedia('(orientation:portrait) and (pointer:coarse)').matches; // игра повёрнута на 90°
    const span = () => { const [a, b] = [...fingers.values()]; return Math.hypot(a.x - b.x, a.y - b.y); };
    canvas.addEventListener('pointerdown', (e) => { fingers.set(e.pointerId, { x: e.clientX, y: e.clientY }); canvas.setPointerCapture(e.pointerId); });
    canvas.addEventListener('pointermove', (e) => {
      const f = fingers.get(e.pointerId); if (!f) return;
      const before = fingers.size > 1 ? span() : 0, dx = turned() ? e.clientY - f.y : e.clientX - f.x; f.x = e.clientX; f.y = e.clientY;
      if (fingers.size > 1) dist = T.MathUtils.clamp(dist * before / Math.max(1, span()), 4.2, 10); else angle += dx * 0.012;
    });
    for (const e of ['pointerup', 'pointercancel', 'lostpointercapture']) canvas.addEventListener(e, (q) => fingers.delete(q.pointerId));
    canvas.addEventListener('wheel', (e) => { e.preventDefault(); dist = T.MathUtils.clamp(dist * Math.exp(e.deltaY * 0.001), 4.2, 10); }, { passive: false });
  }

  function place(m) { // поставить выбранную машину в круг
    holder.clear(); mirror.clear();
    const car = cars[m.id];
    if (!car) {
      if (car === undefined) { cars[m.id] = null; loadShow(m.id, m.level, (c) => {
        const size = new T.Box3().setFromObject(c.group).getSize(new T.Vector3()); c.group.scale.multiplyScalar(m.len / Math.max(size.x, size.z));
        const b = new T.Box3().setFromObject(c.group), mid = b.getCenter(new T.Vector3()); c.group.position.set(-mid.x, -b.min.y, -mid.z);
        cars[m.id] = c; if (MODELS[chosen] === m) { place(m); show(); }
      }); }
      return;
    }
    holder.add(car.group); mirror.add(car.group.clone());
  }
  function show() {
    const m = MODELS[chosen], car = cars[m.id], own = mine(), here = own && garage.cur === m.id;
    $('.m').textContent = lei(money());
    $('.i').innerHTML = `${m.brand} · ${m.year}<b>${m.model}</b>${m.speed} км/ч · ${m.power} л.с. · ${m.body.toLowerCase()}${own ? '<br>Перекрасить: в SNTF SERVICE' : ''}`;
    cards.forEach((b, i) => b.classList.toggle('on', i === chosen));
    $('.c').style.visibility = own ? 'hidden' : '';
    swatches.forEach((b, i) => b.classList.toggle('on', COLORS[i] === color));
    const short = m.price - money();
    $('.buy').innerHTML = here ? 'Твоя машина ✓<small>ждёт на парковке</small>' : own ? 'Выбрать<small>уже куплена</small>' : short > 0 ? `${lei(m.price)}<small>не хватает ${lei(short)}</small>` : `${sure ? 'Точно купить?' : 'Купить'}<small>${lei(m.price)}</small>`;
    car?.paint(color);
  }
  function pick(i) { chosen = (i + MODELS.length) % MODELS.length; const m = MODELS[chosen]; color = garage.paint?.[m.level] ?? garage.cars[m.id] ?? null; sure = 0; place(m); show(); }
  const frame = (now) => {
    if (!running) return; requestAnimationFrame(frame);
    if (now - drawn < 30) return;
    const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return;
    if (canvas.width !== Math.floor(w * r.getPixelRatio()) || canvas.height !== Math.floor(h * r.getPixelRatio())) { r.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); }
    const next = [angle, dist, chosen, color, w, h, holder.children.length].join(); if (next === seen) return; seen = next; drawn = now;
    const k = dist / 8; holder.rotation.y = mirror.rotation.y = angle; cam.position.set(0, 0.6 + 1.5 * k, dist); cam.lookAt(0, 0.55, 0); r.render(scene, cam);
  };
  const close = () => { el.hidden = true; running = false; fingers.clear(); onMenu(false); };
  $('.x').onclick = close;
  $('.p').onclick = () => pick(chosen - 1); $('.n').onclick = () => pick(chosen + 1);
  $('.buy').onclick = () => {
    const m = MODELS[chosen];
    if (!mine()) {
      if (money() < m.price) return;
      if (!sure) { sure = 1; show(); return; }
      pay(-m.price); garage.cars[m.id] = color; (garage.paint ??= {})[m.level] = color;
    }
    garage.cur = m.id; sure = 0; show(); onBuy();
  };
  open.addEventListener('click', () => { init(); seen = ''; el.hidden = false; onMenu(true); pick(Math.max(0, MODELS.findIndex((m) => m.id === garage.cur))); if (!running) { running = true; requestAnimationFrame(frame); } });
  return { button: open };
}
