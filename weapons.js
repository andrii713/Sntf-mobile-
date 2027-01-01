// Оружие (пока только по ссылке ?weapons=1): бита и пистолет, колесо выбора.
// Движения рук: Quaternius Universal Animation Library (CC0), перенесены на скелет героя.
// Пистолет: Poly Haven «Service Pistol» (CC0).
import * as T from './lib/three.js';

const ICONS = {
  fist: '<g fill="#fff"><rect x="-17" y="-12" width="8" height="16" rx="4"/><rect x="-8" y="-15" width="8" height="19" rx="4"/><rect x="1" y="-14" width="8" height="18" rx="4"/><rect x="10" y="-10" width="7" height="14" rx="3"/><rect x="-17" y="1" width="34" height="14" rx="6"/></g>',
  bat: '<path fill="#fff" d="M-36 15 L-30 11 L18 -14 Q30 -21 34 -14 Q37 -8 27 -5 L-27 16 L-33 20 Z"/>',
  pistol: '<path fill="#fff" d="M-28 -13 H28 V-3 H6 Q6 5 -3 5 L-8 18 H-22 L-15 -3 H-28 Z"/>',
};
const LIST = [['fist', 'Кулаки'], ['pistol', 'Пистолет']]; // биту пока убрали из колеса
const ANGLE = { fist: 180, pistol: 0 };
const CLIP_SIZE = 12;
const BIG = 1.35; // пистолет крупнее настоящего, чтобы читался на телефоне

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
  new T.GLTFLoader().load('models/weapons/pistol.glb?v=1', (g) => {
    g.scene.rotation.y = -Math.PI / 2; g.scene.scale.setScalar(BIG); g.scene.position.set(0, 0.012 * BIG, 0.016 * BIG); // ствол вперёд, середина рукояти в ноле
    flash = new T.Mesh(new T.SphereGeometry(0.03, 8, 6), new T.MeshBasicMaterial({ color: 0xffd27a }));
    flash.position.set(0, 0.075 * BIG, 0.195 * BIG); flash.scale.z = 2.2; flash.visible = false; models.pistol.add(g.scene, flash);
  }, undefined, (e) => console.error(e));

  // Крепление в ладони: считается по костям пальцев, поэтому подходит любому персонажу
  function attach() {
    if (hand === bones.R_Hand) return;
    mount?.removeFromParent(); hand = bones.R_Hand; mount = null;
    const f1 = bones.R_Finger1, f2 = bones.R_Finger2, f4 = bones.R_Finger4;
    if (!hand || !f1 || !f2 || !f4) { hand = null; return; }
    const ws = hand.getWorldScale(new T.Vector3()).x; // у некоторых персонажей (SNTF) скелет в сантиметрах
    const { fwd, side, palm } = frame('R');
    mount = new T.Group(); hand.add(mount); mount.scale.setScalar(1 / ws);
    mount.position.copy(fwd).multiplyScalar(f2.position.length() * 0.62).addScaledVector(palm, 0.03 / ws).addScaledVector(side, -0.012 / ws);
    models.bat.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), side);
    models.pistol.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(new T.Vector3().crossVectors(side, fwd), side, fwd));
    models.pistol.position.set(0, 0, 0);
    mount.add(models.bat, models.pistol);
  }

  // Оси кисти в её собственных координатах: вперёд по ладони, к большому пальцу, внутрь ладони
  function frame(s) {
    const at = (n) => bones[`${s}_Finger${n}`].position;
    const fwd = at(2).clone().normalize(), side = at(1).clone().sub(at(4));
    side.addScaledVector(fwd, -side.dot(fwd)).normalize();
    const palm = new T.Vector3().crossVectors(fwd, side);
    if (palm.dot(at(0)) < 0) palm.negate();
    return { fwd, side, palm };
  }

  const v1 = new T.Vector3(), v2 = new T.Vector3(), pq = new T.Quaternion(), turnQ = new T.Quaternion();
  const keep = (b) => saved.push([b, b.quaternion.clone()]);
  function turn(bone, from, to, k) { // повернуть кость так, чтобы направление from стало to (в мировых осях)
    turnQ.setFromUnitVectors(from.normalize(), to.normalize());
    if (k < 1) turnQ.slerp(new T.Quaternion(), 1 - k);
    bone.parent.getWorldQuaternion(pq);
    bone.quaternion.premultiply(pq).premultiply(turnQ).premultiply(pq.invert()); bone.updateMatrixWorld(true);
  }
  const point = (bone, child, dir, k) => { keep(bone); bone.getWorldPosition(v1); child.getWorldPosition(v2); turn(bone, v2.sub(v1), dir.clone(), k); };
  function orient(s, fwdTo, palmTo, k) { // развернуть кисть: куда смотрит ладонь и куда пальцы
    const h = bones[`${s}_Hand`], f = frame(s); keep(h);
    const from = new T.Matrix4().makeBasis(f.fwd, f.palm, new T.Vector3().crossVectors(f.fwd, f.palm));
    const to1 = fwdTo.clone().normalize(), to2 = palmTo.clone().addScaledVector(to1, -palmTo.dot(to1)).normalize();
    const to = new T.Matrix4().makeBasis(to1, to2, new T.Vector3().crossVectors(to1, to2));
    const want = new T.Quaternion().setFromRotationMatrix(to.multiply(from.invert()));
    h.parent.getWorldQuaternion(pq); h.quaternion.slerp(pq.invert().multiply(want), k); h.updateMatrixWorld(true);
  }
  function curl(s, n, angles, lean, k) { // палец: углы трёх фаланг от ладони, lean — увод к большому пальцу
    const h = bones[`${s}_Hand`], f = frame(s), hq = h.getWorldQuaternion(new T.Quaternion());
    const chain = [bones[`${s}_Finger${n}`], bones[`${s}_Finger${n}1`], bones[`${s}_Finger${n}2`]];
    if (!chain.every(Boolean)) return;
    const dir = (deg) => { const a = deg * Math.PI / 180; return f.fwd.clone().multiplyScalar(Math.cos(a)).addScaledVector(f.palm, Math.sin(a)).addScaledVector(f.side, lean).applyQuaternion(hq); };
    point(chain[0], chain[1], dir(angles[0]), k); point(chain[1], chain[2], dir(angles[1]), k);
    const tip = chain[2]; keep(tip); // у последней фаланги нет следующей кости: гнём вдоль её собственной оси
    tip.getWorldQuaternion(pq); turn(tip, new T.Vector3(1, 0, 0).applyQuaternion(pq), dir(angles[2]), k);
  }
  function reach(top, mid, end, target, pole, k) { // две кости руки тянутся кистью в точку
    const a = top.getWorldPosition(new T.Vector3()), m = mid.getWorldPosition(new T.Vector3()), e = end.getWorldPosition(new T.Vector3());
    const l1 = a.distanceTo(m), l2 = m.distanceTo(e), way = target.clone().sub(a), d = Math.min(l1 + l2 - 0.004, Math.max(Math.abs(l1 - l2) + 0.01, way.length()));
    way.normalize();
    const x = (l1 * l1 - l2 * l2 + d * d) / (2 * d), out = pole.clone().addScaledVector(way, -pole.dot(way)).normalize();
    const joint = a.clone().addScaledVector(way, x).addScaledVector(out, Math.sqrt(Math.max(0, l1 * l1 - x * x)));
    point(top, mid, joint.clone().sub(a), k); point(mid, end, a.addScaledVector(way, d).sub(joint), k);
  }

  // Хват: правая держит рукоять с пальцем на спуске, левая поддерживает снизу
  function grip(aiming, k) {
    hero.updateMatrixWorld(true);
    const dir = (x, y, z) => new T.Vector3(x, y, z).applyQuaternion(hero.quaternion); // x — влево от героя
    const ahead = aiming ? dir(0, 0, 1) : dir(0.12, -0.5, 0.86).normalize();
    orient('R', ahead, dir(1, 0, 0), k);
    curl('R', 1, [8, 40, 95], -0.08, k);
    for (const n of [2, 3, 4]) curl('R', n, [70, 150, 200], 0, k);
    curl('R', 0, [35, 15, 5], 0.35, k);
    const need = ['L_UpperArm', 'L_Forearm', 'L_Hand', 'L_Finger0', 'L_Finger1', 'L_Finger2', 'L_Finger4'];
    if (!need.every((n) => bones[n])) return;
    const hold = mount.getWorldPosition(new T.Vector3());
    const wrist = hold.clone().addScaledVector(ahead, -0.045).add(dir(0.04, -0.028, 0));
    reach(bones.L_UpperArm, bones.L_Forearm, bones.L_Hand, wrist, dir(0.7, -1, -0.1), k);
    orient('L', ahead.clone().add(dir(-0.75, 0, 0)), dir(-0.6, 0.55, -0.4), k);
    for (const n of [1, 2, 3, 4]) curl('L', n, [45, 100, 140], 0, k);
    curl('L', 0, [15, 5, 0], 0.3, k);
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
    if (now === 'pistol' && mount) grip(name !== 'GunIdle', w);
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
    const angle = ANGLE[now];
    let s = '<circle cx="180" cy="180" r="160" fill="#10131acc" stroke="#ffffff30" stroke-width="2"/><circle cx="180" cy="180" r="74" fill="#0a0c11d0"/>';
    for (const d of [90, 270]) s += `<path d="M${pt(d, 76)} L${pt(d, 158)}" stroke="#ffffff22" stroke-width="2"/>`;
    s += `<path d="M${pt(angle - 40, 154)} A154 154 0 0 1 ${pt(angle + 40, 154)}" stroke="#ff3650" stroke-width="7" fill="none" stroke-linecap="round"/>`;
    for (const [id, label] of LIST) {
      const [x, y] = pt(ANGLE[id], 116).split(' ').map(Number);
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
