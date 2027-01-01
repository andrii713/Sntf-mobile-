// Оружие (пока только по ссылке ?weapons=1): бита и пистолет, колесо выбора.
// Движения рук: Quaternius Universal Animation Library (CC0), перенесены на скелет героя.
// Пистолет: Quaternius Ultimate Gun Pack (CC0). Бита: opengameart.org «Old Wooden Baseball Bat» (CC0).
import * as T from './lib/three.js';

const ICONS = {
  fist: '<g fill="#fff"><rect x="-17" y="-12" width="8" height="16" rx="4"/><rect x="-8" y="-15" width="8" height="19" rx="4"/><rect x="1" y="-14" width="8" height="18" rx="4"/><rect x="10" y="-10" width="7" height="14" rx="3"/><rect x="-17" y="1" width="34" height="14" rx="6"/></g>',
  bat: '<path fill="#fff" d="M-36 15 L-30 11 L18 -14 Q30 -21 34 -14 Q37 -8 27 -5 L-27 16 L-33 20 Z"/>',
  pistol: '<path fill="#fff" d="M-28 -13 H28 V-3 H6 Q6 5 -3 5 L-8 18 H-22 L-15 -3 H-28 Z"/>',
};
const LIST = [['fist', 'Кулаки', 180, 250], ['bat', 'Бита', 80, 110], ['pistol', 'Пистолет', 280, 110]];
const CLIP_SIZE = 12;

export function makeWeapons({ hero, bones, sound, gameEl, canUse, aim, batHit, shot }) {
  let now = 'fist', w = 0, mode = 'idle', time = 0, cool = 0, hold = 0, landed = true, ammo = CLIP_SIZE, spare = 48, reload = 0;
  let clips = null, hand = null, mount = null, flash = null, flashFor = 0;
  const saved = [], cur = {}, q = new T.Quaternion(), q2 = new T.Quaternion(), models = { bat: new T.Group(), pistol: new T.Group() };

  fetch('models/weapons/moves.json?v=1').then((r) => r.json()).then((d) => {
    const c = d.BatHit; let best = 0, at = 0; // миг удара: самый быстрый кадр правой руки
    for (let i = 1; i < c.frames; i++) {
      let s = 0;
      for (const n of ['R_UpperArm', 'R_Forearm']) s += q.fromArray(c.bones[n], i * 4).angleTo(q2.fromArray(c.bones[n], i * 4 - 4));
      if (s > best) { best = s; at = i; }
    }
    c.hit = at / (c.frames - 1) * c.duration; clips = d;
  }).catch((e) => console.error(e));
  fetch('models/weapons/pistol.json?v=1').then((r) => r.json()).then((parts) => {
    for (const p of parts) {
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p.p, 3)); g.computeVertexNormals();
      const c = new T.Color(...p.color).multiplyScalar(2.2);
      models.pistol.add(new T.Mesh(g, new T.MeshStandardMaterial({ color: c, roughness: 0.45, metalness: 0.5, side: T.DoubleSide })));
    }
    flash = new T.Mesh(new T.SphereGeometry(0.035, 8, 6), new T.MeshBasicMaterial({ color: 0xffd27a }));
    flash.position.set(0, 0.04, 0.19); flash.scale.z = 2.2; flash.visible = false; models.pistol.add(flash);
  }).catch((e) => console.error(e));
  new T.GLTFLoader().load('models/weapons/bat.glb?v=1', (g) => models.bat.add(g.scene), undefined, (e) => console.error(e));

  // Крепление в ладони: считается по костям пальцев, поэтому подходит любому персонажу
  function attach() {
    if (hand === bones.R_Hand) return;
    mount?.removeFromParent(); hand = bones.R_Hand; mount = null;
    const f1 = bones.R_Finger1, f2 = bones.R_Finger2, f4 = bones.R_Finger4;
    if (!hand || !f1 || !f2 || !f4) { hand = null; return; }
    const fwd = f2.position.clone().normalize(), side = f1.position.clone().sub(f4.position);
    side.addScaledVector(fwd, -side.dot(fwd)).normalize();
    mount = new T.Group(); mount.position.copy(f2.position).multiplyScalar(0.75); hand.add(mount);
    // у некоторых персонажей (SNTF) скелет в сантиметрах: возвращаем оружию размер в метрах
    mount.scale.setScalar(1 / hand.getWorldScale(new T.Vector3()).x);
    models.bat.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), side);
    models.pistol.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(new T.Vector3().crossVectors(side, fwd), side, fwd));
    models.pistol.position.copy(side).multiplyScalar(-0.035);
    mount.add(models.bat, models.pistol);
  }

  function bang() {
    try {
      const a = sound.ctx; if (!a || a.state !== 'running') return;
      const len = Math.floor(a.sampleRate * 0.18), buf = a.createBuffer(1, len, a.sampleRate), d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len) ** 4;
      const n = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain();
      f.type = 'lowpass'; f.frequency.value = 3200; g.gain.value = 0.8; n.buffer = buf; n.connect(f); f.connect(g); g.connect(sound.fx); n.start();
    } catch { /* без звука игра тоже работает */ }
  }

  function attack() {
    if (!canUse() || !clips || cool > 0 || reload > 0) return;
    if (now === 'bat') { aim(2.4); mode = 'hit'; time = 0; landed = false; cool = clips.BatHit.duration / 1.4; sound.play('swish', 0.5, 0.8); }
    else {
      if (!ammo) return startReload();
      aim(18); ammo--; mode = 'shoot'; time = 0; hold = 2.5; cool = 0.35; flashFor = 0.06; bang(); shot(); draw();
      if (!ammo) startReload();
    }
  }
  function startReload() { if (!spare || reload > 0) return; reload = 1.4; draw(); }

  function restore() { while (saved.length) { const [o, was] = saved.pop(); o.quaternion.copy(was); } }

  // Вызывать после mixer.update: руки и грудь берутся из движения с оружием
  function pose(dt) {
    attach();
    const on = now !== 'fist' && canUse();
    if (mount) { mount.visible = on; models.bat.visible = now === 'bat'; models.pistol.visible = now === 'pistol'; }
    gameEl.classList.toggle('armed', on);
    cool = Math.max(0, cool - dt); hold = Math.max(0, hold - dt); flashFor = Math.max(0, flashFor - dt); time += dt;
    if (flash) flash.visible = flashFor > 0;
    if (reload > 0 && (reload -= dt) <= 0) { const n = Math.min(CLIP_SIZE - ammo, spare); ammo += n; spare -= n; reload = 0; draw(); }
    w = T.MathUtils.damp(w, on ? 1 : 0, 14, dt);
    if (!clips || w < 0.01 || now === 'fist') return;
    let name, t = time, loop = false;
    if (now === 'bat') {
      if (mode === 'hit') {
        name = 'BatHit'; t = time * 1.4;
        if (!landed && t >= clips.BatHit.hit) { landed = true; batHit(); }
        if (t >= clips.BatHit.duration) mode = 'idle';
      }
      if (mode !== 'hit') { name = 'BatIdle'; loop = true; }
    } else if (mode === 'shoot' && time < clips.GunShoot.duration) name = 'GunShoot';
    else if (hold > 0) { name = 'GunAim'; loop = true; }
    else { name = 'GunIdle'; loop = true; mode = 'idle'; }
    const c = clips[name]; t = loop ? t % c.duration : Math.min(t, c.duration);
    const x = t / c.duration * (c.frames - 1), i = Math.floor(x), j = Math.min(i + 1, c.frames - 1), k = 1 - Math.exp(-20 * dt);
    for (const n in c.bones) {
      const bone = bones[n]; if (!bone) continue;
      q.fromArray(c.bones[n], i * 4).slerp(q2.fromArray(c.bones[n], j * 4), x - i);
      (cur[n] ??= bone.quaternion.clone()).slerp(q, k);
      saved.push([bone, bone.quaternion.clone()]); bone.quaternion.slerp(cur[n], w);
    }
  }

  // Кнопка и колесо
  const style = document.createElement('style');
  style.textContent = `#weapon { right:calc(58px + var(--r)); bottom:calc(126px + var(--b)); width:46px; height:46px; background:#16181d60; border:1px solid #ffffff50; padding:0; }
    .driving #weapon { display:none; } #weapon svg { width:34px; height:24px; }
    #ammo { position:absolute; right:calc(110px + var(--r)); bottom:calc(140px + var(--b)); color:#fff; font:700 13px system-ui; text-shadow:0 1px 4px #000c; pointer-events:none; display:none; }
    .armed.gun #ammo { display:block; }
    #wheel { position:absolute; inset:0; z-index:6; display:grid; place-items:center; background:#05070ca8; backdrop-filter:blur(5px); -webkit-backdrop-filter:blur(5px); }
    #wheel[hidden] { display:none; } #wheel svg { width:min(250px,70vh); height:min(250px,70vh); font-family:system-ui; }
    #wheel [data-w] { cursor:pointer; }`;
  document.head.append(style);
  const button = document.createElement('button'); button.className = 'hud round'; button.id = 'weapon'; button.setAttribute('aria-label', 'Оружие');
  const ammoEl = document.createElement('div'); ammoEl.id = 'ammo';
  const wheel = document.createElement('div'); wheel.id = 'wheel'; wheel.hidden = true;
  gameEl.append(button, ammoEl, wheel);
  const icon = (id) => ICONS[id];
  function draw() {
    const at = LIST.findIndex((l) => l[0] === now), name = LIST[at][1];
    button.innerHTML = `<svg viewBox="-40 -24 80 48">${icon(now)}</svg>`;
    ammoEl.textContent = reload > 0 ? '…' : `${ammo} / ${spare}`;
    gameEl.classList.toggle('gun', now === 'pistol');
    if (wheel.hidden) return;
    const pt = (deg, r) => `${(180 + r * Math.sin(deg * Math.PI / 180)).toFixed(1)} ${(180 - r * Math.cos(deg * Math.PI / 180)).toFixed(1)}`;
    const angle = { fist: 180, bat: 300, pistol: 60 }[now];
    let s = '<circle cx="180" cy="180" r="160" fill="#10131acc" stroke="#ffffff30" stroke-width="2"/><circle cx="180" cy="180" r="74" fill="#0a0c11d0"/>';
    for (const d of [0, 120, 240]) s += `<path d="M${pt(d, 76)} L${pt(d, 158)}" stroke="#ffffff22" stroke-width="2"/>`;
    s += `<path d="M${pt(angle - 40, 154)} A154 154 0 0 1 ${pt(angle + 40, 154)}" stroke="#ff3650" stroke-width="7" fill="none" stroke-linecap="round"/>`;
    for (const [id, label] of LIST) {
      const [x, y] = pt({ fist: 180, bat: 300, pistol: 60 }[id], 116).split(' ').map(Number);
      s += `<g data-w="${id}" transform="translate(${x},${y})" opacity="${id === now ? 1 : 0.65}"><circle r="44" fill="#0000"/><g transform="scale(${id === now ? 1.25 : 1.05})">${icon(id)}</g>${id === 'pistol' ? `<text y="-28" fill="#fff" font-size="15" font-weight="700" text-anchor="middle">${ammo} / ${spare}</text>` : ''}</g>`;
    }
    s += `<text x="180" y="168" fill="#b9c0ca" font-size="13" text-anchor="middle">${at + 1} / ${LIST.length}</text><text x="180" y="192" fill="#fff" font-size="19" font-weight="700" text-anchor="middle">${name}</text>`;
    for (const [step, d] of [[-1, 'M124 178 l-9 9 l9 9'], [1, 'M236 178 l9 9 l-9 9']]) s += `<g data-step="${step}"><rect x="${step < 0 ? 104 : 228}" y="172" width="28" height="30" fill="#0000"/><path d="${d}" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round"/></g>`;
    wheel.innerHTML = `<svg viewBox="0 0 360 360">${s}</svg>`;
  }
  function pick(id) { if (id !== now) { now = id; mode = 'idle'; hold = 0; for (const k in cur) delete cur[k]; } draw(); }
  button.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); wheel.hidden = false; draw(); });
  wheel.addEventListener('pointerdown', (e) => {
    e.preventDefault(); e.stopPropagation();
    const item = e.target.closest('[data-w]'), step = e.target.closest('[data-step]');
    if (step) return pick(LIST[(LIST.findIndex((l) => l[0] === now) + Number(step.dataset.step) + LIST.length) % LIST.length][0]);
    if (item) pick(item.dataset.w);
    wheel.hidden = true; draw();
  });
  draw();
  return { attack, pose, restore, get armed() { return now !== 'fist'; } };
}
