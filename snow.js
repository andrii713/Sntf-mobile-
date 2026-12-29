// Уборка снега: будка у ёлки выдаёт лопату, по площади 10 сугробов. 15 лей за сугроб, 50 за все, снова через 5 минут
import * as T from './lib/three.js';
import { marker } from './marker.js?v=87';
const PAY = 15, BONUS = 50, WAIT = 300e3, SWINGS = 3, LOOP = 1.5; // секунд на один взмах
// места в координатах площади (как у подарков): ёлка стоит на (12, 67)
const BOOTH = [21, 58], DRIFTS = [[4, 76], [16, 79], [26, 72], [30, 63], [25, 50], [13, 52], [2, 53], [-8, 66], [-5, 80], [36, 72]];

export function makeSnow({ scene, plaza, hero, sound, pay, bones, face, busy, onChange }) {
  const spot = ([u, w]) => { const p = new T.Vector3(...plaza.frames.C.at(u, 0, w)); plaza.resolve(p); return p.setY(0); };
  const mat = (color, more) => new T.MeshStandardMaterial({ color, roughness: 0.85, ...more });
  const box = (to, w, h, d, m, x, y, z) => { const o = new T.Mesh(new T.BoxGeometry(w, h, d), m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; to.add(o); return o; };
  const red = mat(0x8f1130), white = mat(0xf1f2f5), wood = mat(0x8a5a30), steel = mat(0xc9302c, { metalness: 0.3 }), dark = mat(0x23262d);

  const at = spot(BOOTH), [tx, , tz] = plaza.frames.C.at(12, 0, 67), yaw = Math.atan2(tx - at.x, tz - at.z), booth = new T.Group(); booth.position.copy(at); booth.rotation.y = yaw; scene.add(booth);
  box(booth, 2.4, 1.05, 1.8, red, 0, 0.52, 0); box(booth, 2.4, 1.35, 0.12, red, 0, 1.72, -0.84);
  for (const x of [-1.14, 1.14]) box(booth, 0.12, 1.35, 1.8, red, x, 1.72, 0);
  box(booth, 2.4, 0.3, 1.8, red, 0, 2.54, 0); box(booth, 2.8, 0.18, 2.3, white, 0, 2.78, 0); box(booth, 2.3, 0.08, 0.45, wood, 0, 1.09, 1.0); box(booth, 2.2, 1.3, 0.04, dark, 0, 1.72, -0.76);
  { const e = document.createElement('canvas'); e.width = 512; e.height = 96; const c = e.getContext('2d'); c.fillStyle = '#f4f4f6'; c.fillRect(0, 0, 512, 96); c.fillStyle = '#8f1130'; c.font = '900 46px Inter,Roboto,sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('УБОРКА СНЕГА', 256, 50);
    const map = new T.CanvasTexture(e); map.colorSpace = T.SRGBColorSpace; const s = new T.Mesh(new T.PlaneGeometry(2.3, 0.43), new T.MeshBasicMaterial({ map })); s.position.set(0, 2.54, 0.91); booth.add(s); }
  for (const x of [-0.8, 0, 0.8]) { const p = new T.Vector3(x, 0, 0).applyAxisAngle(new T.Vector3(0, 1, 0), yaw).add(at); plaza.circles.push([p.x, p.z, 0.85]); }

  // Лопата: начало в кисти, черенок по -Y
  const shovel = () => { const g = new T.Group(); box(g, 0.035, 1.05, 0.035, wood, 0, -0.38, 0); box(g, 0.17, 0.035, 0.035, wood, 0, 0.16, 0); box(g, 0.42, 0.32, 0.025, steel, 0, -1.05, 0.02).rotation.x = -0.25; return g; };
  for (const x of [1.35, 1.6]) { const s = shovel(); s.position.set(x, 1.2, 0.5); s.rotation.set(-0.18, 0, 0); booth.add(s); }
  const held = shovel(); held.visible = false; scene.add(held);

  const heap = new T.IcosahedronGeometry(1, 2); { const q = heap.attributes.position; for (let i = 0; i < q.count; i++) { const x = q.getX(i), y = q.getY(i), z = q.getZ(i), k = 1 + 0.16 * Math.sin(x * 7 + z * 5) * Math.cos(y * 6 + x * 3); q.setXYZ(i, x * k, Math.max(0, y * k), z * k); } heap.computeVertexNormals(); }
  const snowMat = mat(0xf7faff, { roughness: 1, emissive: 0x20262e });
  const drifts = DRIFTS.map((d) => { const p = spot(d), m = new T.Mesh(heap, snowMat); m.position.copy(p); m.castShadow = m.receiveShadow = true; m.visible = false; scene.add(m); return m; });

  const start = marker(scene, at.x + Math.sin(yaw) * 2.6, at.z + Math.cos(yaw) * 2.6, 1.1);
  const rings = drifts.map((d) => marker(scene, d.position.x, d.position.z, 1.45, 0.8));

  const game = document.querySelector('#taxiinfo').parentElement, el = (tag, id) => { const e = document.createElement(tag); e.id = id; e.hidden = true; game.append(e); return e; };
  const style = document.createElement('style'); style.textContent = `#snowbtn{position:absolute;left:50%;bottom:calc(164px + var(--b));transform:translateX(-50%);z-index:46;height:46px;padding:0 24px;border-radius:23px;font-size:16px;pointer-events:auto;background:linear-gradient(#8f1130,#4b0517);white-space:nowrap}
    #snowinfo{position:absolute;left:calc(22px + var(--l));top:calc(166px + var(--t));padding:5px 9px;border-radius:10px;background:#141216a8;color:#fff;font-size:12px;pointer-events:none}
    #snowbtn[hidden],#snowinfo[hidden]{display:none}.menu-open #snowbtn,.flying #snowbtn{visibility:hidden}`; document.head.append(style);
  const btn = el('button', 'snowbtn'), info = el('div', 'snowinfo'); btn.className = 'pill hud'; info.className = 'hud';

  let s = { on: false, done: 0, next: 0 }, near = -1, work = null, said = '', until = 0;
  const count = () => DRIFTS.filter((_, i) => s.done & 1 << i).length;
  const say = (t) => { said = t; until = performance.now() + 4000; };
  const show = () => drifts.forEach((m, i) => { m.visible = s.on && !(s.done & 1 << i); m.scale.set(0.95, 0.6, 0.95); });
  btn.addEventListener('click', () => {
    if (work) return;
    if (near === 'booth') {
      const left = s.next - Date.now(); if (left > 0) return say(`Снег ещё не выпал. Приходи через ${Math.ceil(left / 60000)} мин.`);
      s = { on: true, done: 0, next: 0 }; show(); sound.play('good', 0.8); say('Лопата у тебя. Убери 10 сугробов.'); onChange();
    } else if (near >= 0) { const m = drifts[near]; face(Math.atan2(m.position.x - hero.position.x, m.position.z - hero.position.z)); work = { i: near, t: 0, n: 0 }; busy(true); }
  });

  // Копание собрано вручную: для каждого положения заданы наклон, присед, поворот и где лежит лопата, а руки и ноги дотягиваются сами.
  // Числа в осях героя: x влево, y вверх, z вперёд
  const KEYS = [ // время, наклон, присед, поворот, правая кисть на конце черенка, куда смотрит черенок
    [0, 0.3, 0.08, 0, [-0.2, 1.08, 0.15], [0.25, -0.65, 0.7]], // взял
    [0.35, 0.68, 0.2, -0.1, [-0.2, 0.86, 0.3], [0.2, -0.68, 0.7]], // воткнул в снег
    [0.75, 0.35, 0.1, 0.05, [-0.22, 0.98, 0.12], [0.25, -0.2, 0.95]], // поднял
    [1.1, 0.15, 0.05, 0.75, [-0.1, 1.12, 0.2], [0.4, 0.12, 0.9]], // бросил в сторону
    [LOOP, 0.3, 0.08, 0, [-0.2, 1.08, 0.15], [0.25, -0.65, 0.7]]];
  const saved = [], a = new T.Vector3(), b = new T.Vector3(), q = new T.Quaternion(), pq = new T.Quaternion(), UP = new T.Vector3(0, 1, 0);
  const keep = (bone) => saved.push([bone, bone.quaternion.clone(), bone.position.clone()]);
  function restore() { while (saved.length) { const [bone, was, pos] = saved.pop(); bone.quaternion.copy(was); bone.position.copy(pos); } }
  const turn = (bone, from, to) => { // повернуть кость в мире так, чтобы from смотрел как to
    q.setFromUnitVectors(from.normalize(), to.clone().normalize()); bone.parent.getWorldQuaternion(pq); bone.quaternion.premultiply(pq).premultiply(q).premultiply(pq.invert()); bone.updateMatrixWorld(true);
  };
  const aim = (bone, child, dir) => { keep(bone); bone.getWorldPosition(a); child.getWorldPosition(b); turn(bone, b.sub(a), dir); };
  function reach(top, mid, end, target, pole) { // рука или нога из двух костей тянется концом в точку, сустав уходит в сторону pole
    const s = top.getWorldPosition(new T.Vector3()), m = mid.getWorldPosition(new T.Vector3()), e = end.getWorldPosition(new T.Vector3()), l1 = s.distanceTo(m), l2 = m.distanceTo(e);
    const way = target.clone().sub(s), d = Math.min(l1 + l2 - 0.01, Math.max(Math.abs(l1 - l2) + 0.01, way.length())); way.normalize();
    const x = (l1 * l1 - l2 * l2 + d * d) / (2 * d), out = pole.clone().addScaledVector(way, -pole.dot(way)).normalize();
    const joint = s.clone().addScaledVector(way, x).addScaledVector(out, Math.sqrt(Math.max(0, l1 * l1 - x * x)));
    aim(top, mid, joint.clone().sub(s)); aim(mid, end, s.addScaledVector(way, d).sub(joint));
  }
  function frame(t) {
    let i = 1; while (i < KEYS.length - 1 && t > KEYS[i][0]) i++;
    const A = KEYS[i - 1], B = KEYS[i]; let k = (t - A[0]) / (B[0] - A[0]); k = k * k * (3 - 2 * k);
    const mix = (x, y) => x + (y - x) * k, vec = (n) => new T.Vector3(...A[n].map((v, j) => mix(v, B[n][j])));
    return { lean: mix(A[1], B[1]), drop: mix(A[2], B[2]), twist: mix(A[3], B[3]), grip: vec(4), shaft: vec(5).normalize() };
  }
  function pose() {
    held.visible = Boolean(work); if (!work) return;
    const B = bones, f = frame(work.t % LOOP);
    if (!['Pelvis', 'Spine', 'Neck', 'L_UpperArm', 'R_UpperArm', 'L_Forearm', 'R_Forearm', 'L_Hand', 'R_Hand', 'L_Thigh', 'R_Thigh', 'L_Calf', 'R_Calf', 'L_Foot', 'R_Foot'].every((n) => B[n])) return;
    hero.updateMatrixWorld(true);
    const dir = (x, y, z) => new T.Vector3(x, y, z).applyQuaternion(hero.quaternion), point = (v) => hero.localToWorld(v.clone());
    const feet = ['L', 'R'].map((side) => { const foot = B[side + '_Foot'], x = side === 'L' ? 1 : -1; return { side, x, foot, at: foot.getWorldPosition(new T.Vector3()).add(dir(x * 0.07, 0, x * 0.16)), turn: foot.getWorldQuaternion(new T.Quaternion()) }; });
    keep(B.Pelvis); B.Pelvis.position.copy(B.Pelvis.parent.worldToLocal(B.Pelvis.getWorldPosition(new T.Vector3()).add(new T.Vector3(0, -f.drop, 0)))); B.Pelvis.updateMatrixWorld(true);
    for (const { side, x, foot, at: goal, turn: was } of feet) { // ступни остаются на земле, колени сгибаются вперёд
      reach(B[side + '_Thigh'], B[side + '_Calf'], foot, goal, dir(x * 0.15, 0, 1));
      keep(foot); foot.quaternion.copy(foot.parent.getWorldQuaternion(pq).invert().multiply(was)); foot.updateMatrixWorld(true);
    }
    aim(B.Spine, B.Neck, dir(0, Math.cos(f.lean), Math.sin(f.lean)).applyAxisAngle(UP, f.twist));
    { B.L_UpperArm.getWorldPosition(a); B.R_UpperArm.getWorldPosition(b); const line = a.sub(b).setY(0).clone(), want = dir(1, 0, 0).applyAxisAngle(UP, f.twist); keep(B.Spine); turn(B.Spine, line, want); }
    const local = (v) => v.applyAxisAngle(UP, f.twist), right = local(f.grip.clone()), shaft = local(f.shaft.clone()), left = right.clone().addScaledVector(shaft, 0.45);
    reach(B.R_UpperArm, B.R_Forearm, B.R_Hand, point(right), dir(-0.8, -1, -0.4).applyAxisAngle(UP, f.twist));
    reach(B.L_UpperArm, B.L_Forearm, B.L_Hand, point(left), dir(0.8, -1, -0.4).applyAxisAngle(UP, f.twist));
    B.R_Hand.getWorldPosition(a); B.L_Hand.getWorldPosition(b); held.position.copy(a); held.quaternion.setFromUnitVectors(new T.Vector3(0, -1, 0), b.sub(a).normalize()); // черенок ровно через обе кисти
  }

  return {
    restore, pose,
    door: () => ({ x: at.x + Math.sin(yaw) * 3, z: at.z + Math.cos(yaw) * 3, heading: yaw + Math.PI }), // перед окошком, лицом к нему
    get: () => ({ ...s }),
    set(v) { if (v && typeof v === 'object') { s = { on: v.on === true, done: v.done & 1023, next: Number(v.next) || 0 }; show(); } },
    marks: () => [{ x: at.x, z: at.z, color: '#7fd4ff', name: 'Уборка снега' }, ...drifts.filter((m) => m.visible).map((m) => ({ x: m.position.x, z: m.position.z, color: '#ffffff' }))],
    update(dt, hidden) {
      if (work) {
        work.t += dt; const n = Math.min(SWINGS, Math.floor(work.t / LOOP)), m = drifts[work.i];
        if (n > work.n) { work.n = n; sound.play('step', 1, 0.6); const k = 1 - 0.28 * n; m.scale.set(0.95 * k, 0.6 * k, 0.95 * k); }
        if (n === SWINGS) {
          s.done |= 1 << work.i; m.visible = false; work = null; busy(false); pay(PAY);
          if (count() === DRIFTS.length) { s.on = false; s.next = Date.now() + WAIT; pay(BONUS); say(`Всё убрано! Премия ${BONUS} лей.`); sound.play('good', 1); }
          onChange();
        }
      }
      start.visible = !s.on; rings.forEach((r, i) => { r.visible = drifts[i].visible; });
      near = -1;
      if (!hidden && !work) {
        const p = hero.position;
        if (s.on) near = drifts.findIndex((m) => m.visible && Math.hypot(p.x - m.position.x, p.z - m.position.z) < 1.9);
        else if (Math.hypot(p.x - at.x, p.z - at.z) < 3.6) near = 'booth';
      }
      btn.hidden = near === -1; if (!btn.hidden) btn.textContent = near === 'booth' ? 'Взять лопату' : 'Убрать снег';
      const text = performance.now() < until ? said : s.on && !hidden ? `Сугробы: ${count()} из ${DRIFTS.length}` : '';
      info.hidden = !text; if (info.textContent !== text) info.textContent = text;
    }
  };
}
