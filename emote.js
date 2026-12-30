// Танцы у ёлки и отдых на лавочке. Движения Microsoft Rocketbox (MIT), позы записаны в мировых осях, 20 кадров в секунду
import * as T from './lib/three.js';
const TREE = [43.9, -52.9], key = (n) => n.replace(/^Bip01[_ ]?/, '') || 'Root';

export function makeEmote({ hero, bones, benches, allowed }) {
  const game = document.querySelector('#taxiinfo').parentElement, cache = {}, saved = [], start = new T.Vector3();
  const button = (id) => { const b = document.createElement('button'); b.id = id; b.hidden = true; game.append(b); return b; };
  const dance = button('dancebtn'), sit = button('sitbtn');
  const style = document.createElement('style'); style.textContent = '#dancebtn,#sitbtn{position:absolute;visibility:hidden;pointer-events:none}#dancebtn[hidden],#sitbtn[hidden]{display:none}'; document.head.append(style);
  let now = null, bench = null; // { clips, i, t, seat, w, out, last }
  const load = (id) => cache[id] ??= fetch(`anim/${id}.json?v=117`).then((r) => r.json()).then((d) => (d.map = new Map(d.bones.map((n, i) => [key(n), i])), d)).catch((e) => { delete cache[id]; throw e; });
  const FADE = 0.35, from = new T.Vector3();
  async function play(ids, seat) {
    const me = now = { clips: [], i: 0, t: 0, seat, w: 0, out: false, up: false, last: performance.now() };
    from.copy(hero.position);
    try {
      const all = await Promise.all(ids.map(load));
      if (now !== me) return;
      if (seat) { // место, откуда садиться: последний кадр «садится» должен попасть на сиденье
        const [down] = all, p = down.p, n = p.length - 3, k = 0.9 / 89.52, dx = (p[0] - p[n]) * k, dz = (p[2] - p[n + 2]) * k;
        start.set(seat.x + seat.nz * dx + seat.nx * (dz + 0.02), from.y, seat.z - seat.nx * dx + seat.nz * (dz + 0.02));
      } else start.copy(from);
      me.clips = all; me.last = performance.now();
    } catch { if (now === me) now = null; }
  }
  const restore = () => { while (saved.length) { const [o, q, p] = saved.pop(); o.quaternion.copy(q); o.position.copy(p); } };
  const stop = () => { restore(); now = null; };
  const leave = () => { // танец гаснет плавно, с лавки сначала встаём
    if (!now || now.out || now.up) return;
    if (now.seat && now.clips.length) { now.up = true; now.i = now.clips.length - 1; now.t = 0; } else if (now.seat) now = null; else now.out = true;
  };
  dance.addEventListener('click', () => { if (now) return leave(); play(['dance1', 'dance2', 'dance3'], null); });
  sit.addEventListener('click', () => {
    if (now) return leave(); if (!bench) return;
    hero.rotation.y = Math.atan2(bench.nx, bench.nz);
    play(['down', 'sit', 'talk', 'up'], bench); // садится, сидит и говорит, встаёт
  });
  const q = new T.Quaternion(), qb = new T.Quaternion(), pq = new T.Quaternion(), face = new T.Quaternion(), v = new T.Vector3(), u = new T.Vector3();
  let tall = 0;
  const at = (d, f, out) => out.set(d.p[f * 3], d.p[f * 3 + 1], d.p[f * 3 + 2]);
  function pose() {
    const t = performance.now(), free = allowed();
    if (now && !free) stop();
    if (now && !now.seat && Math.hypot(hero.position.x - from.x, hero.position.z - from.z) > 0.15) leave(); // пошёл — танец кончается; с лавки встаём кнопкой
    bench = free ? benches.find((b) => Math.hypot(b.x - hero.position.x, b.z - hero.position.z) < 1.8) ?? null : null;
    const r = Math.hypot(hero.position.x - TREE[0], hero.position.z - TREE[1]);
    dance.hidden = !(now ? !now.seat : free && r < 16); sit.hidden = !(now ? now.seat : bench);
    dance.textContent = now ? 'Стоп' : 'Танцевать'; sit.textContent = now ? 'Встать' : 'Сесть';
    if (!now || !now.clips.length || !bones.Pelvis) return;
    const dt = Math.min(0.1, (t - now.last) / 1000); now.last = t; now.t += dt;
    let d = now.clips[now.i], frames = d.p.length / 3;
    if (now.t * d.fps >= frames - 1) {
      if (now.seat && now.up) { now.out = true; now.t = (frames - 1) / d.fps; }
      else { now.i = now.seat ? (now.i === 1 ? 2 : 1) : (now.i + 1) % now.clips.length; now.t = 0; d = now.clips[now.i]; frames = d.p.length / 3; }
    }
    now.w = now.out ? now.w - dt / FADE : Math.min(1, now.w + dt / FADE);
    if (now.w <= 0) return void (now = null);
    const w = now.w * now.w * (3 - 2 * now.w), x = Math.min(now.t * d.fps, frames - 1), f = Math.floor(x), g = Math.min(f + 1, frames - 1), m = x - f; // между кадрами — плавно
    if (now.seat) hero.position.copy(from).lerp(start, now.out ? 1 : w); // подходит к своему месту
    hero.rotation.z = 0; hero.updateMatrixWorld(true);
    tall ||= hero.worldToLocal(bones.Pelvis.getWorldPosition(v)).y; // высота таза стоя
    const k = tall / 89.52; face.copy(hero.quaternion);
    hero.traverse((b) => {
      if (!b.isBone) return; const i = d.map.get(key(b.name)); if (i === undefined) return;
      saved.push([b, b.quaternion.clone(), b.position.clone()]);
      if (b === bones.Pelvis) {
        at(d, f, v).lerp(at(d, g, u), m);
        const s = now.seat;
        if (s) { // смещение считается от кадра, где человек сидит
          const ref = now.up ? 0 : d.p.length / 3 - 1, fixed = now.i === 0 || now.up;
          at(d, fixed ? ref : 0, u); v.x -= u.x; v.z -= u.z; v.multiplyScalar(k).applyQuaternion(face); v.set(v.x + s.x + s.nx * 0.02, v.y + hero.position.y, v.z + s.z + s.nz * 0.02);
        } else v.multiplyScalar(k).applyQuaternion(face).add(hero.position);
        b.parent.updateWorldMatrix(true, false); b.parent.worldToLocal(v); b.position.lerp(v, w);
      }
      b.parent.updateWorldMatrix(true, false); b.parent.getWorldQuaternion(pq);
      q.fromArray(d.q[i], f * 4).slerp(qb.fromArray(d.q[i], g * 4), m).premultiply(face); b.quaternion.slerp(pq.invert().multiply(q), w); b.updateWorldMatrix(false, false);
    });
  }
  return { pose, restore, stop, get on() { return !!now; } };
}
