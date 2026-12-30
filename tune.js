// SNTF SERVICE: два автосервиса. Заехал, остановился, настроил машину. Пока бесплатно
import * as T from './lib/three.js';

// место, дорога к нему. БАМ: AvtoRemont, Decebal 126. Вокзал: AutoBalanS, Ștefan cel Mare 1/6
export const SITES = [
  { at: [-112, -677], turn: Math.PI / 2, drive: [[-107, -677], [-90.7, -678]] },
  { at: [827, -679], turn: -Math.PI / 2, drive: [[822, -679], [812.5, -672]] }
];
const ROWS = [['e', 'Двигатель', ['Заводской', '1', '2', '3']], ['b', 'Тормоза', ['Заводские', '1', '2', '3']], ['t', 'Шины', ['Заводские', '1', '2', '3']], ['s', 'Подвеска', ['Обычная', 'Спорт']], ['d', 'Режим', ['Обычный', 'Дрифт']]];
const LEVELS = [0, 1, 2, 3, 4, 5];
const NAMES = ['ВАЗ 2107', 'Logan', 'E-Class', 'Škoda Superb', 'BMW E34', 'Opel Astra'];

export const cleanTune = (v) => Object.fromEntries(ROWS.map(([k, , list]) => [k, Number.isInteger(v?.[k]) && v[k] >= 0 && v[k] < list.length ? v[k] : 0]));

export function makeTuning(scene, plaza, { car, garage, onSave, onMenu }) {
  const flat = (color) => new T.MeshBasicMaterial({ color, toneMapped: false });
  const wall = flat(0x1a1c22), red = flat(0xd81f3a), dark = flat(0x090a0d), lamp = flat(0xffffff), floor = flat(0x3a3d44);
  const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 160; const q = cv.getContext('2d'); q.fillStyle = '#c4132c'; q.fillRect(0, 0, 1024, 160); q.fillStyle = '#fff'; q.font = '900 96px sans-serif'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillText('SNTF SERVICE', 512, 86);
  const map = new T.CanvasTexture(cv); map.colorSpace = T.SRGBColorSpace; const sign = new T.MeshBasicMaterial({ map, toneMapped: false });
  const bright = flat(0xc9d2de);
  const sites = SITES.map(({ at: [x, z], turn }) => {
    const root = new T.Group(); root.position.set(x, 0, z); root.rotation.y = turn; scene.add(root);
    const cos = Math.round(Math.cos(turn)), sin = Math.round(Math.sin(turn)), world = (lx, lz) => [x + lx * cos + lz * sin, z - lx * sin + lz * cos];
    const box = (w, h, d, px, py, pz, m, to = root) => { const o = new T.Mesh(new T.BoxGeometry(w, h, d), m); o.position.set(px, py, pz); to.add(o); return o; };
    const solid = (x0, x1, z0, z1) => { const poly = [world(x0, z0), world(x1, z0), world(x1, z1), world(x0, z1)], X = poly.map((p) => p[0]), Z = poly.map((p) => p[1]); plaza.solids.push({ poly, box: [Math.min(...X), Math.max(...X), Math.min(...Z), Math.max(...Z)] }); };
    box(15, 0.05, 11, 0, 0.01, 0, floor);
    box(15, 4.4, 0.3, 0, 2.2, -5.5, wall); box(14.6, 0.08, 0.04, 0, 3.4, -5.32, red);
    for (const s of [-1, 1]) { box(0.3, 4.4, 11, s * 7.5, 2.2, 0, wall); box(0.5, 4.4, 0.5, s * 7.4, 2.2, 5.4, dark); box(0.08, 4.2, 0.08, s * 7.1, 2.2, 5.4, red); solid(s * 7.5 - 0.3, s * 7.5 + 0.3, -5.5, 5.6);
      box(0.25, 2.4, 0.25, s * 2.1, 1.2, -1, red); box(1.1, 0.12, 0.25, s * 1.6, 0.3, -1, dark); } // стойки подъёмника
    solid(-7.6, 7.6, -5.7, -5.3);
    for (const sx of [-6, -4.6, 5.4]) box(1.1, 1.0, 0.7, sx, 0.5, -4.8, red);
    for (let i = 0; i < 3; i++) { const t = new T.Mesh(new T.TorusGeometry(0.34, 0.14, 8, 24), dark); t.position.set(6.6, 0.15 + i * 0.27, 3.6); t.rotation.x = Math.PI / 2; root.add(t); }
    const roof = new T.Group(); root.add(roof);
    box(15.6, 0.3, 11.6, 0, 4.55, 0, wall, roof); for (const lx of [-4, 4]) box(3, 0.05, 0.35, lx, 4.37, 0, lamp, roof);
    const face = new T.Mesh(new T.PlaneGeometry(9, 1.4), sign); face.position.set(0, 4.9, 5.85); root.add(face);
    const inner = new T.Mesh(new T.PlaneGeometry(7, 1.1), sign); inner.position.set(0, 2.4, -5.33); root.add(inner);
    // светлая стена мастерской, разметка заезда, свет по краю крыши и вывески со всех сторон
    box(9, 2.6, 0.05, 0, 1.5, -5.34, bright); inner.position.set(0, 3.0, -5.29);
    for (const s of [-1, 1]) { box(0.12, 0.02, 10, s * 3, 0.05, 0.5, lamp); box(0.1, 0.12, 11.4, s * 7.7, 4.4, 0, red, roof); box(1, 0.16, 3.6, s * 1.25, 0.1, -1, red);
      const side = new T.Mesh(new T.PlaneGeometry(7, 1.2), sign); side.position.set(s * 7.68, 2.9, 0); side.rotation.y = s * Math.PI / 2; root.add(side); }
    box(15.4, 0.12, 0.1, 0, 4.38, 5.82, lamp, roof);
    const rear = new T.Mesh(new T.PlaneGeometry(9, 1.4), sign); rear.position.set(0, 2.9, -5.68); rear.rotation.y = Math.PI; root.add(rear);
    return { x, z, root, roof, cos, sin };
  });

  const game = document.querySelector('#game') ?? document.body;
  const open = document.createElement('button'); open.id = 'tunebtn'; open.textContent = 'Настроить машину'; open.hidden = true; game.append(open);
  const style = document.createElement('style'); style.textContent = `#tunebtn{display:none}
  #tune{position:fixed;right:0;top:0;bottom:0;z-index:90;width:min(360px,70vw);overflow:auto;box-sizing:border-box;padding:12px 14px;background:#0d0c10ee;color:#f2f2f4;font:13px Inter,Roboto,sans-serif}
  #tune[hidden]{display:none}#tune h3{margin:0 0 2px;font-size:16px;letter-spacing:3px}#tune p{margin:8px 0 4px;opacity:.7}
  #tune div.row{display:flex;gap:6px}#tune button{flex:1;padding:8px 4px;border-radius:10px;border:1px solid #fff2;background:#17161b;color:inherit;font:inherit}
  #tune button.on{border-color:#d81f3a;background:#4a121c}#tune .done{width:100%;margin-top:12px;background:#d81f3a;font-weight:700}`; document.head.append(style);
  const panel = document.createElement('div'); panel.id = 'tune'; panel.hidden = true; document.body.append(panel);
  const apply = () => { for (const n of LEVELS) car.mod(n, garage.tune[n]); };
  function show() {
    const n = car.level, now = garage.tune[n] ?? cleanTune();
    panel.innerHTML = `<h3>SNTF SERVICE</h3><div>${NAMES[n] ?? ''} · пока бесплатно</div>`;
    for (const [k, title, list] of ROWS) {
      const p = document.createElement('p'); p.textContent = title; const row = document.createElement('div'); row.className = 'row';
      list.forEach((name, i) => { const b = document.createElement('button'); b.textContent = name; b.className = now[k] === i ? 'on' : ''; b.onclick = () => { garage.tune[n] = { ...now, [k]: i }; apply(); onSave(); show(); }; row.append(b); });
      panel.append(p, row);
    }
    const done = document.createElement('button'); done.className = 'done'; done.textContent = 'Готово'; done.onclick = () => { panel.hidden = true; onMenu(false); }; panel.append(done);
  }
  open.addEventListener('click', () => { show(); panel.hidden = false; onMenu(true); });
  return {
    button: open,
    update(eye, driving, free) {
      apply();
      let here = false;
      for (const s of sites) {
        const far = Math.hypot(eye.x - s.x, eye.z - s.z); s.root.visible = far < 260;
        const local = (q) => { const dx = q.x - s.x, dz = q.z - s.z; return [dx * s.cos - dz * s.sin, dx * s.sin + dz * s.cos]; };
        const [cx, cz] = local(car.position), [ex, ez] = local(eye), inside = Math.abs(cx) < 7 && Math.abs(cz) < 6.5;
        s.roof.visible = !(inside || (Math.abs(ex) < 7.5 && Math.abs(ez) < 5.5));
        if (inside && driving && free && Math.abs(car.speed) < 0.8) here = true;
      }
      open.hidden = !here;
    }
  };
}
