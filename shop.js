// Экран покупки машины в SNTF AUTO: крутишь пальцем, меняешь цвет, забираешь. Цен пока нет
import * as T from './lib/three.js';

export const MODELS = [
  { id: 'astra', level: 5, brand: 'Opel', model: 'Astra', paint: 'bodypaint', speed: 185, power: 170, body: 'Хэтчбек' },
  { id: 'e34', level: 4, brand: 'BMW', model: 'E34', paint: 'body_paint', speed: 200, power: 192, body: 'Седан' },
  { id: 'superb', level: 3, brand: 'Škoda', model: 'Superb', paint: 'primary', speed: 190, power: 190, body: 'Седан' }
];
const COLORS = ['#a80f1d', '#101116', '#e8eaee', '#1c4ea0', '#9aa0a8', '#115a55', '#c9961f', '#5b2a86'];

export function makeShop({ money, garage, onBuy, onMenu }) {
  const game = document.querySelector('#game') ?? document.body;
  const open = document.createElement('button'); open.id = 'salonbtn'; open.textContent = 'Выбрать машину'; open.hidden = true; game.append(open);
  let sky = '';
  for (let x = 0, i = 0; x < 2160; x += 62, i++) { const h = 70 + (i * 53 % 11) * 17; sky += `<rect x="${x}" y="${600 - h}" width="54" height="${h}" fill="#0a0709"/>`; for (let k = 0; k < 6; k++) sky += `<rect x="${x + 8 + (i * 7 + k * 13) % 36}" y="${600 - h + 14 + (i * 11 + k * 29) % (h - 24)}" width="5" height="6" fill="#d9a878" opacity=".55"/>`; }
  for (let x = 110; x < 2160; x += 190) sky += `<rect x="${x}" y="130" width="7" height="470" fill="#050506"/>`;
  const style = document.createElement('style'); style.textContent = `
  #salonbtn{display:none}
  #shop{position:fixed;inset:0;z-index:90;background:#08070a;touch-action:none;color:#f2f2f4;font-family:Inter,Roboto,sans-serif;overflow:hidden}
  #shop[hidden]{display:none}
  #stage{position:absolute;left:50%;top:50%;width:2160px;height:1216px;background:linear-gradient(#0b090c 0,#2a0d13 46%,#121014 50%,#050506 100%)}
  #stage>svg{position:absolute;left:0;top:0}
  #stage canvas{position:absolute;left:330px;top:150px;width:1500px;height:800px;touch-action:none}
  #stage .box,#stage button{position:absolute;box-sizing:border-box;margin:0;border:2px solid #ffffff1a;background:#141317d9;color:inherit;font:inherit;border-radius:30px}
  #stage button{cursor:pointer;padding:0}
  #stage .stat{left:48px;width:486px;height:96px;display:flex;justify-content:space-between;align-items:center;padding:0 24px;font-size:34px}
  #stage .stat b{font-style:italic;font-size:38px}
  #stage .card{top:948px;width:296px;height:222px;font-size:34px;font-weight:600}
  #stage .card img{display:block;width:250px;height:133px;margin:6px auto 0;object-fit:contain}
  #stage .card.on,#stage .buy{border-color:#c02638;background:#3a1219e6}
  #stage .sw{width:70px;height:70px;border-radius:14px;border:3px solid #fff5;font-size:40px}
  #stage .sw.on{border-color:#fff;outline:4px solid #c02638}`; document.head.append(style);
  const el = document.createElement('div'); el.id = 'shop'; el.hidden = true;
  el.innerHTML = `<div id="stage"><svg width="2160" height="660">${sky}</svg>
  <button id="sx" style="left:50px;top:26px;width:378px;height:72px;font-size:32px">‹&nbsp;&nbsp;Выйти из салона</button>
  <div style="position:absolute;left:0;right:0;top:20px;text-align:center;font-size:74px;letter-spacing:22px;pointer-events:none">SNTF AUTO</div>
  <div class="box" style="left:1732px;top:26px;width:380px;height:72px;font-size:36px;display:flex;align-items:center;justify-content:center" id="smoney"></div>
  <div style="position:absolute;left:90px;top:220px;font-style:italic;font-weight:800"><div id="sbrand" style="font-size:44px;margin-left:80px"></div><div id="smodel" style="font-size:104px"></div></div>
  <div class="box stat" style="top:422px"><span>Скорость</span><b id="s1"></b></div><div class="box stat" style="top:531px"><span>Мощность</span><b id="s2"></b></div><div class="box stat" style="top:640px"><span>Кузов</span><b id="s3"></b></div>
  <div class="box" style="left:1724px;top:298px;width:394px;height:298px"><div style="position:absolute;left:34px;top:18px;font-size:38px">Цвет кузова</div></div>
  <button class="buy" style="left:1556px;top:962px;width:536px;height:160px"><div id="sbuy" style="font-size:46px;font-weight:700"></div><div id="sprice" style="font-size:30px;opacity:.75"></div></button></div>`;
  document.body.append(el);
  const $ = (s) => el.querySelector(s), stage = $('#stage');
  const fit = () => { stage.style.transform = `translate(-50%,-50%) scale(${Math.min(innerWidth / 2160, innerHeight / 1216)})`; }; addEventListener('resize', fit);

  let r = null, scene, cam, pivot, chosen = 1, color = null, angle = 0.75, drag = null, running = false, sure = 0;
  const cars = {};
  const paint = (car, hex) => { for (const [m, c, map] of car.mats) { m.color.set(hex ?? c); m.map = hex ? null : map; m.needsUpdate = true; } };
  const cards = MODELS.map((m, i) => { const b = document.createElement('button'); b.className = 'card'; b.style.left = 436 + i * 314 + 'px'; b.innerHTML = `<img alt=""><div>${m.brand} ${m.model}</div>`; b.onclick = () => pick(i); stage.append(b); return b; });
  const swatches = COLORS.map((c, i) => { const b = document.createElement('button'); b.className = 'sw'; b.style.cssText = `left:${1758 + (i % 4) * 88}px;top:${394 + Math.floor(i / 4) * 90}px;background:${c}`; b.onclick = () => { color = c; sure = 0; show(); }; stage.append(b); return b; });

  function init() {
    if (r) return;
    const canvas = document.createElement('canvas'); stage.insertBefore(canvas, stage.children[1]);
    r = new T.WebGLRenderer({ canvas, antialias: true, alpha: true }); r.setSize(1500, 800, false); r.toneMapping = T.ACESFilmicToneMapping;
    scene = new T.Scene(); scene.add(new T.HemisphereLight(0xffffff, 0x302028, 2.2));
    for (const [c, i, x, y, z] of [[0xffffff, 2.4, 4, 6, 5], [0xff3040, 2, -6, 3, -4], [0xffffff, 1.2, -4, 4, 5]]) { const l = new T.DirectionalLight(c, i); l.position.set(x, y, z); scene.add(l); }
    cam = new T.PerspectiveCamera(30, 1500 / 800, 0.1, 100); cam.position.set(0, 2.5, 10.4); cam.lookAt(0, 0.55, 0);
    const disc = new T.Mesh(new T.CylinderGeometry(3.1, 3.2, 0.16, 72), new T.MeshStandardMaterial({ color: 0x17151a, roughness: 0.3, metalness: 0.5 })); disc.position.y = -0.09; scene.add(disc);
    const ring = new T.Mesh(new T.TorusGeometry(3.18, 0.022, 8, 120), new T.MeshBasicMaterial({ color: 0xc02638 })); ring.rotation.x = Math.PI / 2; ring.position.y = -0.1; scene.add(ring);
    pivot = new T.Group(); scene.add(pivot);
    canvas.addEventListener('pointerdown', (e) => { drag = e.clientX; canvas.setPointerCapture(e.pointerId); });
    canvas.addEventListener('pointermove', (e) => { if (drag === null) return; angle += (e.clientX - drag) * 0.012; drag = e.clientX; });
    canvas.addEventListener('pointerup', () => { drag = null; }); canvas.addEventListener('pointercancel', () => { drag = null; });
    MODELS.forEach((m, i) => new T.GLTFLoader().load(`models/cars/${m.id}.glb?v=1`, (gltf) => {
      const g = gltf.scene, mats = []; g.traverse((o) => { if (o.isMesh && o.material.name === m.paint) mats.push([o.material, '#' + o.material.color.getHexString(), o.material.map]); });
      cars[m.id] = { g, mats };
      // картинка для карточки
      pivot.clear(); pivot.add(g); pivot.rotation.y = 0.75; disc.visible = ring.visible = false; r.render(scene, cam); const full = canvas, cut = document.createElement('canvas'); cut.width = 500; cut.height = 266; cut.getContext('2d').drawImage(full, 300, 190, 900, 480, 0, 0, 500, 266); cards[i].querySelector('img').src = cut.toDataURL(); disc.visible = ring.visible = true;
      show();
    }, undefined, (e) => console.error(e)));
  }
  function show() {
    const m = MODELS[chosen], car = cars[m.id], mine = garage.cars[m.id] !== undefined, here = mine && garage.cur === m.id && garage.cars[m.id] === color;
    $('#sbrand').textContent = m.brand; $('#smodel').textContent = m.model; $('#s1').textContent = m.speed + ' км/ч'; $('#s2').textContent = m.power + ' л.с.'; $('#s3').textContent = m.body;
    $('#smoney').textContent = money().toLocaleString('ru-RU') + ' лей';
    cards.forEach((b, i) => b.classList.toggle('on', i === chosen));
    swatches.forEach((b, i) => { b.classList.toggle('on', COLORS[i] === color); b.textContent = COLORS[i] === color ? '✓' : ''; });
    $('#sbuy').textContent = here ? 'Твоя машина ✓' : sure ? 'Точно забрать?' : mine ? 'Сохранить' : 'Забрать';
    $('#sprice').textContent = here ? 'ждёт на парковке' : 'цена скоро';
    if (car) { pivot.clear(); pivot.add(car.g); paint(car, color); }
  }
  function pick(i) { chosen = (i + MODELS.length) % MODELS.length; color = garage.cars[MODELS[chosen].id] ?? null; sure = 0; show(); }
  const frame = () => { if (!running) return; requestAnimationFrame(frame); pivot.rotation.y = angle; r.render(scene, cam); };
  const close = () => { el.hidden = true; running = false; onMenu(false); };
  $('#sx').onclick = close;
  $('.buy').onclick = () => {
    const m = MODELS[chosen];
    if (garage.cars[m.id] === undefined && !sure) { sure = 1; show(); return; }
    garage.cars[m.id] = color; garage.cur = m.id; sure = 0; show(); onBuy();
  };
  open.addEventListener('click', () => { init(); fit(); el.hidden = false; onMenu(true); pick(Math.max(0, MODELS.findIndex((m) => m.id === garage.cur))); if (!running) { running = true; frame(); } });
  return { button: open };
}
