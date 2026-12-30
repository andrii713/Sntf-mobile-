// Танцы у ёлки и отдых на лавочке. Движения Microsoft Rocketbox (MIT), позы записаны в мировых осях, 20 кадров в секунду
import * as T from './lib/three.js';
const TREE = [43.9, -52.9], key = (n) => n.replace(/^Bip01[_ ]?/, '') || 'Root';

export function makeEmote({ hero, bones, benches, allowed }) {
  const game = document.querySelector('#taxiinfo').parentElement, cache = {}, saved = [], start = new T.Vector3();
  const button = (id) => { const b = document.createElement('button'); b.id = id; b.hidden = true; game.append(b); return b; };
  const dance = button('dancebtn'), sit = button('sitbtn');
  const style = document.createElement('style'); style.textContent = '#dancebtn,#sitbtn{position:absolute;visibility:hidden;pointer-events:none}#dancebtn[hidden],#sitbtn[hidden]{display:none}'; document.head.append(style);
  let now = null, bench = null; // { clips, at, i, t, seat, last }
  const load = (id) => cache[id] ??= fetch(`anim/${id}.json`).then((r) => r.json()).then((d) => (d.map = new Map(d.bones.map((n, i) => [key(n), i])), d)).catch((e) => { delete cache[id]; throw e; });
  async function play(ids, seat) {
    const all = [];
    const me = now = { clips: all, i: 0, t: 0, seat, last: performance.now() }; start.copy(hero.position);
    try { all.push(...await Promise.all(ids.map(load))); } catch { if (now === me) now = null; }
  }
  const restore = () => { while (saved.length) { const [o, q, p] = saved.pop(); o.quaternion.copy(q); o.position.copy(p); } };
  const stop = () => { restore(); now = null; };
  dance.addEventListener('click', () => { if (now) return stop(); play(['dance1', 'dance2', 'dance3'], null); });
  sit.addEventListener('click', () => {
    if (now) return stop(); if (!bench) return;
    hero.position.set(bench.x + bench.nx * 0.65, hero.position.y, bench.z + bench.nz * 0.65); hero.rotation.y = Math.atan2(bench.nx, bench.nz);
    play(['sit', 'talk'], bench);
  });
  const q = new T.Quaternion(), pq = new T.Quaternion(), face = new T.Quaternion(), v = new T.Vector3();
  let tall = 0;
  function pose() {
    const t = performance.now(), free = allowed();
    if (now && (!free || Math.hypot(hero.position.x - start.x, hero.position.z - start.z) > 0.15)) stop(); // пошёл — встал
    const d = now?.clips[now.i];
    bench = free ? benches.find((b) => Math.hypot(b.x - hero.position.x, b.z - hero.position.z) < 1.8) ?? null : null;
    const r = Math.hypot(hero.position.x - TREE[0], hero.position.z - TREE[1]);
    dance.hidden = !(now ? !now.seat : free && r < 16); sit.hidden = !(now ? now.seat : bench);
    dance.textContent = now ? 'Стоп' : 'Танцевать'; sit.textContent = now ? 'Встать' : 'Сесть';
    if (!d || !bones.Pelvis) return;
    now.t += Math.min(0.1, (t - now.last) / 1000); now.last = t;
    const frames = d.p.length / 3;
    if (now.t * d.fps >= frames) { now.i = (now.i + 1) % now.clips.length; now.t = 0; return pose(); }
    const f = Math.floor(now.t * d.fps);
    hero.rotation.z = 0; hero.updateMatrixWorld(true);
    tall ||= hero.worldToLocal(bones.Pelvis.getWorldPosition(v)).y; // высота таза стоя
    const k = tall / 89.52; face.copy(hero.quaternion);
    hero.traverse((b) => {
      if (!b.isBone) return; const i = d.map.get(key(b.name)); if (i === undefined) return;
      saved.push([b, b.quaternion.clone(), b.position.clone()]);
      if (b === bones.Pelvis) {
        v.set(d.p[f * 3] * k, d.p[f * 3 + 1] * k, d.p[f * 3 + 2] * k).applyQuaternion(face);
        const s = now.seat; if (s) v.set(s.x + s.nx * 0.02, v.y + hero.position.y, s.z + s.nz * 0.02); else v.add(hero.position);
        b.parent.updateWorldMatrix(true, false); b.position.copy(b.parent.worldToLocal(v));
      }
      b.parent.updateWorldMatrix(true, false); b.parent.getWorldQuaternion(pq); q.fromArray(d.q[i], f * 4).premultiply(face); b.quaternion.copy(pq.invert().multiply(q)); b.updateWorldMatrix(false, false);
    });
  }
  return { pose, restore, stop, get on() { return !!now; } };
}
