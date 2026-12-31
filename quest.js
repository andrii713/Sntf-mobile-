// Задания. Первая миссия: Дед Мороз у ёлки растерял подарки, даёт мешок на спину. Состояние хранится в сохранении, миссия одна на игрока
import * as T from './lib/three.js';
import { marker } from './marker.js?v=127';
const REWARD = 200, GIFTS = [['C', -42, 72], ['C', 0, 57.5], ['C', 30, 59], ['C', 36, 80], ['C', 66, 66], ['C', 98, 71], ['alley', 30, 4.6], ['alley', 73, -4.6]];
const left = (n) => `${n} ${n % 10 === 1 && n % 100 !== 11 ? 'подарок' : n % 10 > 1 && n % 10 < 5 && (n % 100 < 10 || n % 100 > 20) ? 'подарка' : 'подарков'}`;

export function makeQuests({ scene, plaza, hero, sound, pay, playerName, onTalk, onChange, spine }) {
  const { C } = plaza.frames, [sx, sz] = C.xz(3.5, 62), root = new T.Group(); root.position.set(sx, 0, sz); scene.add(root); plaza.circles.push([sx, sz, 0.45]);
  const ring = marker(scene, sx, sz, 1.3);
  const home = Math.atan2(-C.rx, -C.rz); root.rotation.y = home; let s = { state: 'new', got: [] }, intro = 0, introEnd = 0, said = 0, mixer = null, acts = {}, now = '', talking = false, clock = 0;
  const red = new T.MeshStandardMaterial({ color: 0xa5161c, roughness: 0.85, side: T.DoubleSide }), fur = new T.MeshStandardMaterial({ color: 0xf1f2f5, roughness: 1 }), gold = new T.MeshStandardMaterial({ color: 0xe2ad3c, roughness: 0.4, metalness: 0.5, emissive: 0x3a2500 });
  const part = (g, m, x, y, z, to = root) => { const o = new T.Mesh(g, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; to.add(o); return o; };
  new T.GLTFLoader().load('models/santa.glb?v=2', (gltf) => {
    const g = gltf.scene; g.traverse((o) => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; o.frustumCulled = false; } });
    root.add(g); mixer = new T.AnimationMixer(g); for (const c of gltf.animations) acts[c.name] = mixer.clipAction(c); act('idle'); mixer.update(0.01);
    // посох со звездой
    part(new T.CylinderGeometry(0.018, 0.022, 1.95, 10), fur, -0.72, 0.975, 0.16); for (let i = 0; i < 9; i++) { const t = part(new T.TorusGeometry(0.021, 0.008, 5, 12), red, -0.72, 0.2 + i * 0.2, 0.16); t.rotation.x = Math.PI / 2 + 0.5; }
    const shape = new T.Shape(); for (let i = 0; i < 16; i++) { const a = i / 8 * Math.PI, r = i % 2 ? 0.055 : 0.14; shape[i ? 'lineTo' : 'moveTo'](Math.sin(a) * r, Math.cos(a) * r); } part(new T.ExtrudeGeometry(shape, { depth: 0.03, bevelEnabled: false }), gold, -0.72, 2.03, 0.145);
  }, undefined, console.warn);
  function act(name) { if (now === name || !acts[name]) return; const a = acts[name].reset().fadeIn(0.35).play(); if (acts[now]) acts[now].fadeOut(0.35); now = name; return a; }

  // Мешок: сначала стоит у Деда Мороза, потом висит у игрока на спине и наполняется
  const cloth = new T.MeshStandardMaterial({ color: 0x8f1a1f, roughness: 0.95, side: T.DoubleSide });
  const makeSack = (to) => { const g = new T.Group(); to.add(g); const m = part(new T.LatheGeometry([[0.01, 0], [0.2, 0.01], [0.29, 0.1], [0.32, 0.26], [0.27, 0.43], [0.15, 0.56], [0.1, 0.6], [0.17, 0.7]].map(([x, y]) => new T.Vector2(x, y)), 20), cloth, 0, 0, 0, g); { const q = m.geometry.attributes.position; for (let i = 0; i < q.count; i++) { const a = Math.atan2(q.getZ(i), q.getX(i)), k = 1 + 0.05 * Math.sin(a * 5 + q.getY(i) * 6); q.setX(i, q.getX(i) * k); q.setZ(i, q.getZ(i) * k); } m.geometry.computeVertexNormals(); } const t = part(new T.TorusGeometry(0.105, 0.02, 7, 16), gold, 0, 0.59, 0, g); t.rotation.x = Math.PI / 2; g.userData.body = [m, t]; return g; };
  const ownSack = makeSack(root); ownSack.position.set(0.85, 0, 0.1); ownSack.scale.setScalar(1.15);
  const pack = new T.Group(); pack.visible = false; scene.add(pack); const sack = makeSack(pack), peek = [[0xc0202c, 0xf3d27a, -0.07, 0.03], [0x1f5fc4, 0xf2f2f2, 0.06, -0.04], [0x1d8a4a, 0xe8323c, 0.02, 0.08]].map(([a, b, x, z], i) => { const g = new T.Group(); g.position.set(x, 0.69 + i * 0.03, z); g.rotation.set(0.3 * i, i, 0.25); sack.add(g); part(new T.BoxGeometry(0.13, 0.12, 0.13), new T.MeshStandardMaterial({ color: a, roughness: 0.5 }), 0, 0, 0, g); part(new T.BoxGeometry(0.135, 0.125, 0.03), new T.MeshStandardMaterial({ color: b, roughness: 0.5 }), 0, 0, 0, g); return g; });
  for (const x of [-0.12, 0.12]) { const o = part(new T.TorusGeometry(0.165, 0.014, 6, 24), new T.MeshStandardMaterial({ color: 0x5d3a20, roughness: 0.9 }), x, 0.36, 0.2, pack); o.rotation.y = Math.PI / 2; o.scale.y = 1.25; }
  const at = new T.Vector3(); let fill = 0;
  function carry(dt, hidden) {
    const bone = spine(), on = s.state === 'on'; pack.visible = on && !hidden && Boolean(bone); ownSack.visible = s.state === 'new'; if (!pack.visible) return;
    fill += (count() / GIFTS.length - fill) * Math.min(1, dt * 5); const k = 0.6 + 0.24 * fill; sack.scale.set(k, 0.7 + 0.16 * fill, k * 0.86); peek.forEach((g, i) => { g.visible = count() > [0, 3, 6][i]; });
    bone.getWorldPosition(at); const a = hero.rotation.y; pack.position.set(at.x - Math.sin(a) * 0.2, at.y - 0.42, at.z - Math.cos(a) * 0.2); sack.position.set(0, 0, -0.05 - 0.09 * fill); pack.rotation.set(0, a, 0);
  }

  // Знак над головой и подарки
  const mark = (() => { const e = document.createElement('canvas'); e.width = 64; e.height = 128; const c = e.getContext('2d'); c.font = '900 118px Inter,Roboto,sans-serif'; c.textAlign = 'center'; c.lineWidth = 12; c.lineJoin = 'round'; c.strokeStyle = '#5a081e'; c.fillStyle = '#ffd34d'; c.strokeText('!', 32, 106); c.fillText('!', 32, 106); const m = new T.Sprite(new T.SpriteMaterial({ map: new T.CanvasTexture(e), depthWrite: false, fog: false })); m.material.map.colorSpace = T.SRGBColorSpace; m.scale.set(0.36, 0.72, 1); root.add(m); return m; })();
  const colors = [[0xc0202c, 0xf3d27a], [0x1f5fc4, 0xf2f2f2], [0x1d8a4a, 0xe8323c], [0xe0a024, 0xa01624]], glowMap = (() => { const e = document.createElement('canvas'); e.width = e.height = 64; const c = e.getContext('2d'), g = c.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,214,120,.9)'); g.addColorStop(1, 'rgba(255,190,80,0)'); c.fillStyle = g; c.fillRect(0, 0, 64, 64); return new T.CanvasTexture(e); })();
  const gifts = GIFTS.map(([frame, u, w], i) => {
    const p = new T.Vector3(...plaza.frames[frame].at(u, 0, w)); plaza.resolve(p); const g = new T.Group(); g.position.set(p.x, 0, p.z); const [a, b] = colors[i % 4], box = new T.Group(), A = new T.MeshStandardMaterial({ color: a, roughness: 0.45, emissive: a, emissiveIntensity: 0.25 }), R = new T.MeshStandardMaterial({ color: b, roughness: 0.4, emissive: b, emissiveIntensity: 0.25 }); g.add(box); g.userData.box = box;
    part(new T.BoxGeometry(0.46, 0.38, 0.46), A, 0, 0, 0, box); part(new T.BoxGeometry(0.48, 0.4, 0.09), R, 0, 0, 0, box); part(new T.BoxGeometry(0.09, 0.4, 0.48), R, 0, 0, 0, box); for (const x of [-1, 1]) { const t = part(new T.TorusGeometry(0.08, 0.028, 7, 14), R, x * 0.08, 0.25, 0, box); t.rotation.z = x * 0.5; }
    const halo = new T.Sprite(new T.SpriteMaterial({ map: glowMap, blending: T.AdditiveBlending, depthWrite: false, transparent: true })); halo.scale.setScalar(1.7); g.add(halo); halo.position.y = 0.65; g.visible = false; scene.add(g); return g;
  });

  // Окно разговора и цель
  const talkBtn = document.querySelector('#talk'), box = document.querySelector('#speech'), text = document.querySelector('#speechtext'), yes = document.querySelector('#speechyes'), no = document.querySelector('#speechno'), goal = document.querySelector('#goal');
  const count = () => s.got.length, done = () => count() === GIFTS.length;
  function show() { gifts.forEach((g, i) => { g.visible = s.state === 'on' && !s.got.includes(i); }); mark.visible = s.state === 'new' || s.state === 'on' && done(); goal.hidden = s.state === 'done'; goal.textContent = s.state === 'new' ? 'Подойди к Деду Морозу у ёлки' : done() ? 'Отнеси мешок Деду Морозу' : `Подарки в мешке: ${count()} из ${GIFTS.length}`; goal.classList.toggle('off', goal.textContent === closed); }
  // подсказку можно закрыть крестиком: вернётся, только когда задание изменится
  let closed = ''; try { closed = localStorage.getItem('sntf-goal-off') || ''; } catch { /* память закрыта */ }
  goal.addEventListener('click', () => { closed = goal.textContent; goal.classList.add('off'); try { localStorage.setItem('sntf-goal-off', closed); } catch { /* память закрыта */ } });
  function talk() {
    show(); talking = true; onTalk(true); box.hidden = false; const name = playerName(); let a, b = '', then = null, line;
    if (s.state === 'new') { text.textContent = `Хо-хо-хо! Здравствуй, ${name || 'дружок'}! Выручай дедушку: растерял я 8 подарков на площади и в парке. Возьми мой мешок на спину, собери их и принеси мне. А я в долгу не останусь, дам ${REWARD} лей!`; line = 'ded_start'; a = 'Взять мешок'; b = 'Потом'; then = () => { s = { state: 'on', got: [] }; sound.play('good', 0.6); onChange(); }; act('talk'); }
    else if (s.state === 'on' && done()) { text.textContent = `Вот это да, полный мешок! Спасибо тебе, теперь дети не останутся без подарков. Держи ${REWARD} лей!`; line = 'ded_finish'; a = 'Отдать мешок'; then = () => { s = { state: 'done', got: [] }; pay(REWARD); sound.play('good', 0.8); onChange(); }; act('wave'); }
    else if (s.state === 'on') { text.textContent = `Ещё не все нашёл? Осталось ${left(GIFTS.length - count())}. Загляни на карту, там видно, где они лежат.`; line = 'ded_search'; a = 'Иду искать'; act('talk'); }
    else { text.textContent = 'Спасибо, что помог дедушке! С наступающим Новым годом!'; line = 'ded_after'; a = 'С наступающим!'; act('wave'); }
    const my = ++said; sound.say(line).then((sec) => { if (sec) setTimeout(() => { if (talking && my === said) act('idle'); }, sec * 1000); });
    yes.textContent = a; no.hidden = !b; no.textContent = b; yes.onclick = () => { then?.(); close(); }; no.onclick = close;
  }
  function close() { talking = false; sound.hush(); box.hidden = true; onTalk(false); act('idle'); show(); }
  talkBtn.addEventListener('click', talk); addEventListener('keydown', (e) => { if (e.code === 'KeyT' && !talkBtn.hidden && !e.target.matches?.('input')) talk(); }); show();
  return {
    get() { return { gifts: { ...s, got: [...s.got] } }; },
    set(q) { const g = q?.gifts; s = g && ['new', 'on', 'done'].includes(g.state) ? { state: g.state, got: Array.isArray(g.got) ? [...new Set(g.got.filter((i) => Number.isInteger(i) && i >= 0 && i < GIFTS.length))] : [] } : { state: 'new', got: [] }; fill = s.got.length / GIFTS.length; show(); },
    marks() { return [...(mark.visible ? [{ x: sx, z: sz, color: '#ffd34d', name: 'Дед Мороз' }] : []), ...gifts.filter((g) => g.visible).map((g) => ({ x: g.position.x, z: g.position.z, color: '#ff5c86' }))]; },
    start() { if (s.state === 'new') { intro = 4.6; introEnd = performance.now() + 4600; onTalk(true); act('wave'); } }, // новому игроку сначала показываем Деда Мороза
    look(camera) {
      if (intro > 0) { const k = 1 - intro / 4.6, e = k * k * (3 - 2 * k), a = home + 0.55 - e * 0.35, d = 6.2 - e * 3; camera.position.set(sx + Math.sin(a) * d, 1.75 + (1 - e) * 0.9, sz + Math.cos(a) * d); camera.lookAt(sx, 1.35 + (1 - e) * 0.9, sz); return; } // во время разговора камера сбоку от героя, на лицо собеседника
      if (!talking) return; const dx = hero.position.x - sx, dz = hero.position.z - sz, a = Math.atan2(dx, dz) + 0.62; camera.position.set(sx + Math.sin(a) * 2.2, 1.6, sz + Math.cos(a) * 2.2); camera.lookAt(sx, 1.16, sz);
    },
    update(dt, busy, hidden) {
      clock += dt; carry(dt, hidden); if (intro > 0 && (intro = (introEnd - performance.now()) / 1000) <= 0) { intro = 0; onTalk(false); act('idle'); } const d = Math.hypot(hero.position.x - sx, hero.position.z - sz); if (d < 70) mixer?.update(dt); const far = s.state === 'new' && d > 8 ? 'none' : ''; if (goal.style.display !== far) goal.style.display = far; if (d < 22 && sound.ctx) sound.ready(s.state === 'new' ? 'ded_start' : s.state === 'done' ? 'ded_after' : done() ? 'ded_finish' : 'ded_search'); root.visible = d < 170; ring.visible = s.state === 'new' && d < 170;
      const want = d < 7 ? Math.atan2(hero.position.x - sx, hero.position.z - sz) : home, turn = Math.atan2(Math.sin(want - root.rotation.y), Math.cos(want - root.rotation.y)); root.rotation.y += turn * Math.min(1, dt * 3);
      mark.position.y = 2.75 + Math.sin(clock * 3) * 0.07; const hide = busy || talking || intro > 0 || d > 3; if (talkBtn.hidden !== hide) talkBtn.hidden = hide;
      if (s.state === 'on') gifts.forEach((g, i) => { if (!g.visible) return; g.userData.box.position.y = 0.65 + Math.sin(clock * 2.2 + i) * 0.08; g.userData.box.rotation.y = clock * 1.1 + i; if (Math.hypot(hero.position.x - g.position.x, hero.position.z - g.position.z) < 1.35) { s.got.push(i); sound.play('pick', 0.8); if (done()) sound.play('good', 0.6); show(); onChange(); } });
    }
  };
}
