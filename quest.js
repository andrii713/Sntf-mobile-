// Задания. Первое: Дед Мороз у ёлки растерял подарки. Состояние хранится в сохранении, повторить можно на следующий день
import * as T from './lib/three.js';
const REWARD = 300, GIFTS = [['C', -42, 72], ['C', 0, 57.5], ['C', 30, 59], ['C', 36, 80], ['C', 66, 66], ['C', 98, 71], ['alley', 30, 4.6], ['alley', 73, -4.6]];
const today = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Chisinau' }).format(new Date());
const left = (n) => `${n} ${n % 10 === 1 && n % 100 !== 11 ? 'подарок' : n % 10 > 1 && n % 10 < 5 && (n % 100 < 10 || n % 100 > 20) ? 'подарка' : 'подарков'}`;

export function makeQuests({ scene, plaza, hero, sound, pay, playerName, onTalk, onChange }) {
  const { C } = plaza.frames, [sx, sz] = C.xz(3.5, 62), root = new T.Group(); root.position.set(sx, 0, sz); scene.add(root); plaza.circles.push([sx, sz, 0.45]);
  const home = Math.atan2(-C.rx, -C.rz); root.rotation.y = home; let s = { state: 'new', got: [], day: '' }, mixer = null, acts = {}, now = '', talking = false, clock = 0;
  const red = new T.MeshStandardMaterial({ color: 0xa5161c, roughness: 0.85, side: T.DoubleSide }), fur = new T.MeshStandardMaterial({ color: 0xf1f2f5, roughness: 1 }), gold = new T.MeshStandardMaterial({ color: 0xe2ad3c, roughness: 0.4, metalness: 0.5, emissive: 0x3a2500 });
  const part = (g, m, x, y, z, to = root) => { const o = new T.Mesh(g, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; to.add(o); return o; };
  new T.GLTFLoader().load('models/santa.glb?v=1', (gltf) => {
    const g = gltf.scene, bones = {}; g.traverse((o) => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; o.frustumCulled = false; if (/opacity/.test(o.material.name)) o.visible = false; } if (o.isBone) bones[o.name.replace(/^Bip01[_ ]/, '')] = o; });
    root.add(g); mixer = new T.AnimationMixer(g); for (const c of gltf.animations) acts[c.name] = mixer.clipAction(c); act('idle'); mixer.update(0.01); root.updateMatrixWorld(true);
    // шуба до пола, меховая оторочка, шапка, борода
    const coat = part(new T.LatheGeometry([[0.2, 1.1], [0.23, 0.97], [0.275, 0.72], [0.335, 0.36]].map(([x, y]) => new T.Vector2(x, y)), 26), red, 0, 0, 0); coat.scale.z = 0.86;
    const hem = part(new T.TorusGeometry(0.335, 0.05, 8, 28), fur, 0, 0.36, 0); hem.rotation.x = Math.PI / 2; hem.scale.y = 0.86; const belt = part(new T.TorusGeometry(0.205, 0.035, 8, 26), gold, 0, 1.08, 0); belt.rotation.x = Math.PI / 2; belt.scale.y = 0.88;
    const strip = part(new T.BoxGeometry(0.085, 0.74, 0.045), fur, 0, 0.72, 0.245); strip.rotation.x = -0.13;
    const head = bones.Head, h = head.getWorldPosition(new T.Vector3()); root.worldToLocal(h); const hat = new T.Group(); hat.position.set(h.x, h.y, h.z); root.add(hat); const top = new T.Group(); top.position.y = 0.03; hat.add(top);
    part(new T.LatheGeometry([[0.112, 0.13], [0.118, 0.17], [0.1, 0.225], [0.055, 0.262], [0.001, 0.272]].map(([x, y]) => new T.Vector2(x, y)), 22), red, 0, 0, 0.02, top).scale.z = 1.14;
    const band = part(new T.TorusGeometry(0.108, 0.034, 9, 24), fur, 0, 0.135, 0.02, top); band.rotation.x = Math.PI / 2 - 0.1; band.scale.y = 1.16; part(new T.SphereGeometry(0.036, 10, 8), fur, 0, 0.29, 0.02, top);
    const hairEl = document.createElement('canvas'); hairEl.width = 128; hairEl.height = 64; { const c = hairEl.getContext('2d'); c.fillStyle = '#f4f4f4'; c.fillRect(0, 0, 128, 64); for (let i = 0; i < 420; i++) { const v = 176 + Math.random() * 79, x = Math.random() * 128; c.strokeStyle = `rgb(${v},${v},${v + 3})`; c.lineWidth = 0.7 + Math.random(); c.beginPath(); c.moveTo(x, Math.random() * 40 - 10); c.lineTo(x + Math.random() * 6 - 3, 30 + Math.random() * 40); c.stroke(); } }
    const hair = new T.MeshStandardMaterial({ map: new T.CanvasTexture(hairEl), roughness: 1 }); hair.map.colorSpace = T.SRGBColorSpace; hair.map.wrapS = T.RepeatWrapping; hair.map.repeat.set(2, 1); hair.bumpMap = hair.map; hair.bumpScale = 2;
    const beard = part(new T.SphereGeometry(1, 18, 16), hair, 0, -0.123, 0.075, hat); beard.scale.set(0.082, 0.165, 0.062); beard.rotation.x = 0.1; { const p = beard.geometry.attributes.position; for (let i = 0; i < p.count; i++) { const k = 1 + 0.09 * Math.sin(p.getX(i) * 19 + p.getY(i) * 5); p.setXYZ(i, p.getX(i) * k * (p.getY(i) < 0 ? 1 + p.getY(i) * 0.45 : 1), p.getY(i), p.getZ(i) * k); } beard.geometry.computeVertexNormals(); }
    for (const x of [-1, 1]) { const m = part(new T.SphereGeometry(1, 10, 8), hair, x * 0.029, 0.022, 0.116, hat); m.scale.set(0.034, 0.012, 0.014); m.rotation.z = x * -0.35; }
    head.attach(hat);
    // посох со звездой и мешок
    part(new T.CylinderGeometry(0.018, 0.022, 1.95, 10), fur, -0.52, 0.975, 0.12); for (let i = 0; i < 9; i++) { const t = part(new T.TorusGeometry(0.021, 0.008, 5, 12), red, -0.52, 0.2 + i * 0.2, 0.12); t.rotation.x = Math.PI / 2 + 0.5; }
    const shape = new T.Shape(); for (let i = 0; i < 16; i++) { const a = i / 8 * Math.PI, r = i % 2 ? 0.055 : 0.14; shape[i ? 'lineTo' : 'moveTo'](Math.sin(a) * r, Math.cos(a) * r); } part(new T.ExtrudeGeometry(shape, { depth: 0.03, bevelEnabled: false }), gold, -0.52, 2.03, 0.105);
    const sack = part(new T.LatheGeometry([[0.01, 0], [0.3, 0.02], [0.38, 0.2], [0.34, 0.45], [0.17, 0.66], [0.09, 0.72], [0.17, 0.84]].map(([x, y]) => new T.Vector2(x, y)), 18), red, 0.72, 0, -0.1); sack.rotation.z = -0.06; const tie = part(new T.TorusGeometry(0.095, 0.022, 7, 16), gold, 0.75, 0.72, -0.1); tie.rotation.x = Math.PI / 2;
  }, undefined, console.warn);
  function act(name) { if (now === name || !acts[name]) return; const a = acts[name].reset().fadeIn(0.35).play(); if (acts[now]) acts[now].fadeOut(0.35); now = name; return a; }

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
  const count = () => s.got.length, done = () => count() === GIFTS.length, fresh = () => s.state === 'done' && s.day !== today();
  function show() { if (fresh()) s = { state: 'new', got: [], day: '' }; gifts.forEach((g, i) => { g.visible = s.state === 'on' && !s.got.includes(i); }); mark.visible = s.state === 'new' || s.state === 'on' && done(); goal.hidden = s.state !== 'on'; goal.textContent = done() ? 'Отнеси подарки Деду Морозу' : `Подарки: ${count()} из ${GIFTS.length}`; }
  function talk() {
    show(); talking = true; onTalk(true); box.hidden = false; sound.play('talk', 0.5); const name = playerName(), hi = name ? `Привет, ${name}! ` : 'Привет! '; let a, b = '', then = null;
    if (s.state === 'new') { text.textContent = `${hi}Выручай: мешок порвался, и 8 подарков рассыпались по площади и парку. Соберёшь все, дам ${REWARD} лей.`; a = 'Помогу'; b = 'Потом'; then = () => { s = { state: 'on', got: [], day: '' }; sound.play('good', 0.6); onChange(); }; act('talk'); }
    else if (s.state === 'on' && done()) { text.textContent = `Вот это да, все восемь! Спасибо, теперь дети не останутся без подарков. Держи ${REWARD} лей.`; a = 'Спасибо'; then = () => { s = { state: 'done', got: [], day: today() }; pay(REWARD); sound.play('good', 0.8); onChange(); }; act('wave'); }
    else if (s.state === 'on') { text.textContent = `Осталось найти ${left(GIFTS.length - count())}. Открой карту, там видно, где они лежат.`; a = 'Иду искать'; act('talk'); }
    else { text.textContent = 'Спасибо за помощь! Приходи завтра: мешок старый, опять порвётся.'; a = 'До завтра'; act('wave'); }
    yes.textContent = a; no.hidden = !b; no.textContent = b; yes.onclick = () => { then?.(); close(); }; no.onclick = close;
  }
  function close() { talking = false; box.hidden = true; onTalk(false); act('idle'); show(); }
  talkBtn.addEventListener('click', talk); addEventListener('keydown', (e) => { if (e.code === 'KeyT' && !talkBtn.hidden && !e.target.matches?.('input')) talk(); }); show();
  return {
    get() { return { gifts: { ...s, got: [...s.got] } }; },
    set(q) { const g = q?.gifts; s = g && ['new', 'on', 'done'].includes(g.state) ? { state: g.state, got: Array.isArray(g.got) ? [...new Set(g.got.filter((i) => Number.isInteger(i) && i >= 0 && i < GIFTS.length))] : [], day: String(g.day || '') } : { state: 'new', got: [], day: '' }; show(); },
    marks() { return [...(mark.visible ? [{ x: sx, z: sz, color: '#ffd34d', name: 'Дед Мороз' }] : []), ...gifts.filter((g) => g.visible).map((g) => ({ x: g.position.x, z: g.position.z, color: '#ff5c86' }))]; },
    look(camera) { // во время разговора камера сбоку от героя, на лицо собеседника
      if (!talking) return; const dx = hero.position.x - sx, dz = hero.position.z - sz, a = Math.atan2(dx, dz) + 0.62; camera.position.set(sx + Math.sin(a) * 1.95, 1.62, sz + Math.cos(a) * 1.95); camera.lookAt(sx, 1.28, sz);
    },
    update(dt, busy) {
      clock += dt; const d = Math.hypot(hero.position.x - sx, hero.position.z - sz); if (d < 70) mixer?.update(dt); root.visible = d < 170;
      const want = d < 7 ? Math.atan2(hero.position.x - sx, hero.position.z - sz) : home, turn = Math.atan2(Math.sin(want - root.rotation.y), Math.cos(want - root.rotation.y)); root.rotation.y += turn * Math.min(1, dt * 3);
      mark.position.y = 2.75 + Math.sin(clock * 3) * 0.07; const hide = busy || talking || d > 3; if (talkBtn.hidden !== hide) talkBtn.hidden = hide;
      if (s.state === 'on') gifts.forEach((g, i) => { if (!g.visible) return; g.userData.box.position.y = 0.65 + Math.sin(clock * 2.2 + i) * 0.08; g.userData.box.rotation.y = clock * 1.1 + i; if (Math.hypot(hero.position.x - g.position.x, hero.position.z - g.position.z) < 1.35) { s.got.push(i); sound.play('pick', 0.8); if (done()) sound.play('good', 0.6); show(); onChange(); } });
    }
  };
}
