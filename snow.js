// Уборка снега: будка у ёлки выдаёт снегоуборщик, по площади 10 сугробов: въехал в сугроб — снег летит в сторону. 15 лей за сугроб, 50 за все, снова через 5 минут
import * as T from './lib/three.js';
import { marker } from './marker.js?v=88';
const PAY = 15, BONUS = 50, WAIT = 300e3, CLEAN = 1.6; // секунд на один сугроб
// места в координатах площади (как у подарков): ёлка стоит на (12, 67)
const BOOTH = [21, 58], DRIFTS = [[4, 76], [16, 79], [26, 72], [30, 63], [25, 50], [13, 52], [2, 53], [-8, 66], [-5, 80], [36, 72]];

export function makeSnow({ scene, plaza, hero, sound, pay, bones, onChange }) {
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

  // Снегоуборщик: стоит на земле, нос по +z, ручки назад на высоте пояса
  const yellow = mat(0xf2b01e, { roughness: 0.5 });
  const blower = () => { const g = new T.Group(); box(g, 0.56, 0.34, 0.5, steel, 0, 0.36, 0); box(g, 0.36, 0.2, 0.3, dark, 0, 0.62, -0.06);
    box(g, 0.86, 0.06, 0.34, dark, 0, 0.42, 0.4); box(g, 0.86, 0.06, 0.34, dark, 0, 0.08, 0.4); box(g, 0.86, 0.4, 0.06, steel, 0, 0.25, 0.25);
    for (const x of [-0.42, 0.42]) box(g, 0.05, 0.4, 0.34, steel, x, 0.25, 0.4);
    const auger = new T.Mesh(new T.CylinderGeometry(0.13, 0.13, 0.76, 7), yellow); auger.rotation.z = Math.PI / 2; auger.position.set(0, 0.25, 0.42); g.add(auger); box(auger, 0.34, 0.1, 0.03, dark, 0, 0, 0); g.userData.auger = auger;
    box(g, 0.14, 0.36, 0.14, steel, 0.05, 0.86, 0.1); box(g, 0.2, 0.12, 0.26, steel, 0.12, 1.07, 0.14);
    for (const x of [-0.33, 0.33]) { const wheel = new T.Mesh(new T.CylinderGeometry(0.19, 0.19, 0.13, 14), dark); wheel.rotation.z = Math.PI / 2; wheel.position.set(x, 0.19, -0.08); wheel.castShadow = true; g.add(wheel); }
    for (const x of [-0.24, 0.24]) { box(g, 0.035, 0.035, 0.82, dark, x, 0.7, -0.52).rotation.x = 0.62; box(g, 0.12, 0.05, 0.05, dark, x, 0.95, -0.88); }
    return g; };
  const parked = blower(); parked.position.set(1.75, 0, 0.35); booth.add(parked);
  const machine = blower(); machine.visible = false; scene.add(machine);

  // Струя снега: пул летящих комочков
  const N = 220, flakes = new Float32Array(N * 3).fill(-50), speed = new Float32Array(N * 3), geo = new T.BufferGeometry(); geo.setAttribute('position', new T.BufferAttribute(flakes, 3));
  const spray = new T.Points(geo, new T.PointsMaterial({ color: 0xffffff, size: 0.09 })); spray.frustumCulled = false; scene.add(spray); let head = 0;
  function throwSnow(count) { // из раструба вверх и вбок
    const a = machine.rotation.y, sin = Math.sin(a), cos = Math.cos(a), x = machine.position.x + cos * 0.15 + sin * 0.2, z = machine.position.z - sin * 0.15 + cos * 0.2;
    for (let n = 0; n < count; n++) { const i = head = (head + 1) % N, side = 1.6 + Math.random() * 1.2, ahead = Math.random() * 0.7;
      flakes.set([x, 1.12, z], i * 3); speed.set([cos * side + sin * ahead, 1.8 + Math.random() * 1.4, -sin * side + cos * ahead], i * 3); }
  }
  function fly(dt) {
    for (let i = 0; i < N; i++) { const j = i * 3; if (flakes[j + 1] < 0) continue; speed[j + 1] -= 7 * dt; for (let k = 0; k < 3; k++) flakes[j + k] += speed[j + k] * dt; }
    geo.attributes.position.needsUpdate = true;
  }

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

  let s = { on: false, done: 0, next: 0 }, near = false, left = [], was = null, said = '', until = 0;
  const count = () => DRIFTS.filter((_, i) => s.done & 1 << i).length;
  const say = (t) => { said = t; until = performance.now() + 4000; };
  const show = () => drifts.forEach((m, i) => { m.visible = s.on && !(s.done & 1 << i); m.scale.set(0.95, 0.6, 0.95); left[i] = 1; });
  btn.addEventListener('click', () => {
    if (!near) return;
    const wait = s.next - Date.now(); if (wait > 0) return say(`Снег ещё не выпал. Приходи через ${Math.ceil(wait / 60000)} мин.`);
    s = { on: true, done: 0, next: 0 }; show(); sound.play('good', 0.8); say('Снегоуборщик у тебя. Проезжай по сугробам.'); onChange();
  });

  // Руки героя дотягиваются до ручек снегоуборщика, ноги идут обычной походкой. Оси: x влево, y вверх, z вперёд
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
  function pose() {
    const B = bones; if (!machine.visible || !['L_UpperArm', 'R_UpperArm', 'L_Forearm', 'R_Forearm', 'L_Hand', 'R_Hand'].every((n) => B[n])) return;
    hero.updateMatrixWorld(true);
    const dir = (x, y, z) => new T.Vector3(x, y, z).applyQuaternion(hero.quaternion);
    for (const [side, x] of [['L', 1], ['R', -1]]) reach(B[side + '_UpperArm'], B[side + '_Forearm'], B[side + '_Hand'], hero.localToWorld(new T.Vector3(x * 0.24, 0.96, 0.34)), dir(x * 0.7, -1, -0.5));
  }

  return {
    restore, pose,
    door: () => ({ x: at.x + Math.sin(yaw) * 3, z: at.z + Math.cos(yaw) * 3, heading: yaw + Math.PI }), // перед окошком, лицом к нему
    get: () => ({ ...s }),
    set(v) { if (v && typeof v === 'object') { s = { on: v.on === true, done: v.done & 1023, next: Number(v.next) || 0 }; show(); } },
    marks: () => [{ x: at.x, z: at.z, color: '#7fd4ff', name: 'Уборка снега' }, ...drifts.filter((m) => m.visible).map((m) => ({ x: m.position.x, z: m.position.z, color: '#ffffff' }))],
    update(dt, hidden) {
      start.visible = !s.on; rings.forEach((r, i) => { r.visible = drifts[i].visible; });
      const p = hero.position, a = hero.rotation.y;
      machine.visible = s.on && !hidden;
      let working = false;
      if (machine.visible) {
        machine.position.set(p.x + Math.sin(a) * 1.22, 0, p.z + Math.cos(a) * 1.22); machine.rotation.y = a;
        const moved = was ? Math.hypot(p.x - was.x, p.z - was.z) : 0; machine.userData.auger.rotation.x += moved * 9;
        const nx = machine.position.x + Math.sin(a) * 0.4, nz = machine.position.z + Math.cos(a) * 0.4;
        const i = drifts.findIndex((m) => m.visible && Math.hypot(nx - m.position.x, nz - m.position.z) < 1.2);
        if (i >= 0) { // пока нос в сугробе, он тает
          working = true; machine.userData.auger.rotation.x += dt * 22; machine.position.y = Math.random() * 0.015; throwSnow(5);
          const m = drifts[i], before = left[i]; left[i] -= dt / CLEAN; const k = 0.25 + 0.75 * Math.max(0, left[i]); m.scale.set(0.95 * k, 0.6 * k, 0.95 * k);
          if (Math.ceil(before * 4) !== Math.ceil(left[i] * 4)) sound.play('step', 1, 0.6);
          if (left[i] <= 0) {
            s.done |= 1 << i; m.visible = false; pay(PAY);
            if (count() === DRIFTS.length) { s.on = false; s.next = Date.now() + WAIT; pay(BONUS); say(`Всё убрано! Премия ${BONUS} лей.`); sound.play('good', 1); }
            onChange();
          }
        }
      }
      was = { x: p.x, z: p.z }; fly(dt); spray.visible = working || flakes.some((v, j) => j % 3 === 1 && v > 0);
      near = !hidden && !s.on && Math.hypot(p.x - at.x, p.z - at.z) < 3.6;
      btn.hidden = !near; if (near) btn.textContent = 'Взять снегоуборщик';
      const text = performance.now() < until ? said : s.on && !hidden ? `Сугробы: ${count()} из ${DRIFTS.length}` : '';
      info.hidden = !text; if (info.textContent !== text) info.textContent = text;
    }
  };
}
