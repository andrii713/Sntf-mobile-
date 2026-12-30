// Бабушки на лавочках у площади: сидят, ворчат на прохожих по-русски и по-молдавски. Поза сидя та же, что у героя
import * as T from './lib/three.js';
const key = (n) => n.replace(/^Bip01[_ ]?/, '') || 'Root';
const LINES = [
  ['А этот опять без шапки! Уши отморозишь, паразит!', 'Наркоман, наверное. Всё ходит и ходит…', 'Куда ты летишь, окаянный?! Чуть бабку не сбил!', 'А цены на рынке видела? Ёлки-палки, один укроп как золото!', 'Жениться тебе надо, а не по лавкам шляться.', 'Măi băiete, unde ți-e căciula?', 'Du-te încolo, nu mai sta aici!', 'Vai de capul meu, ce tineret!'],
  ['Это чей же такой? Не Марии внук?', 'Опять в телефоне своём сидит, тьфу!', 'Машину купил, а здороваться не научился!', 'Работать иди, танцор! У ёлки он пляшет.', 'Пенсию принесли, а уже нету. Вот такие дела, чёрт побери.', 'Al cui ești tu, măi?', 'Ptiu, drace, ce m-ai speriat!', 'Pe vremea mea nu era așa ceva!']];
const FAST = [[0, 2], [1, 6]]; // что кричать, если мимо несутся

export function makeGrandmas({ scene, plaza, sound }) {
  const near = [...plaza.benches].sort((a, b) => Math.hypot(a.x - 24.6, a.z + 30.5) - Math.hypot(b.x - 24.6, b.z + 30.5));
  const mine = [near[0], near.find((b) => Math.hypot(b.x - near[0].x, b.z - near[0].z) > 6)];
  for (const b of mine) plaza.benches.splice(plaza.benches.indexOf(b), 1); // занято: герой туда не садится
  const anim = {}, list = [], loader = new T.GLTFLoader();
  for (const id of ['sit', 'talk']) fetch(`anim/${id}.json?v=123`).then((r) => r.json()).then((d) => { d.map = new Map(d.bones.map((n, i) => [key(n), i])); anim[id] = d; });
  const scarf = [0x8c1f28, 0x2b4a7a];
  // две бабушки на первой лавке и одна пара — по одной: по две на лавку
  mine.forEach((bench, n) => [-0.45, 0.45].forEach((off, who) => loader.load(`models/people/${['female12', 'female09', 'female07', 'female14'][n * 2 + who]}.glb?v=1`, (g) => {
    const root = new T.Group(), body = g.scene; root.add(body); scene.add(root);
    root.position.set(bench.x + bench.nx * 0.02 - bench.nz * off, 0, bench.z + bench.nz * 0.02 + bench.nx * off); root.rotation.y = Math.atan2(bench.nx, bench.nz);
    const bones = []; let pelvis, head; body.traverse((o) => { if (o.isBone) { bones.push(o); if (key(o.name) === 'Pelvis') pelvis = o; if (key(o.name) === 'Head') head = o; } if (o.isMesh) { o.receiveShadow = o.castShadow = true; o.frustumCulled = false; } });
    root.updateMatrixWorld(true);
    const tall = root.worldToLocal(pelvis.getWorldPosition(new T.Vector3())).y;
    // платок: купол на макушке и уголок под подбородком
    const cloth = new T.MeshStandardMaterial({ color: scarf[who], roughness: 0.9, side: T.DoubleSide }), hat = new T.Group();
    const dome = new T.Mesh(new T.SphereGeometry(0.125, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.55), cloth); dome.scale.set(1, 1.05, 1.12); dome.rotation.x = -0.4;
    const back = new T.Mesh(new T.SphereGeometry(0.122, 14, 8, Math.PI, Math.PI, Math.PI * 0.45, Math.PI * 0.35), cloth);
    hat.add(dome, back);
    const hp = head.getWorldPosition(new T.Vector3()); hat.position.set(hp.x, hp.y + 0.075, hp.z); hat.quaternion.copy(root.quaternion); scene.add(hat); head.attach(hat);
    list.push({ root, bones, pelvis, k: tall / 89.52, t: who * 3 + n, voice: who, talk: 0 });
  })));
  const box = document.createElement('div'); box.id = 'babatext'; box.hidden = true; document.querySelector('#taxiinfo').parentElement.append(box);
  const style = document.createElement('style'); style.textContent = '#babatext{position:absolute;left:calc(22px + var(--l));top:calc(196px + var(--t));width:max-content;max-width:180px;padding:5px 9px;border-radius:10px;background:#14121699;color:#fff;font-size:12px;line-height:1.3;pointer-events:none}#babatext[hidden]{display:none}.menu-open #babatext,.flying #babatext{visibility:hidden}'; document.head.append(style);
  const cache = {}, load = (v, i) => cache[`${v}_${i}`] ??= fetch(`sounds/baba${v}_${i}.mp3?v=1`).then((r) => r.arrayBuffer()).then((b) => sound.ctx.decodeAudioData(b));
  const bags = [[], []], draw = (v) => { if (!bags[v].length) bags[v] = LINES[v].map((_, i) => i).sort(() => Math.random() - 0.5); return bags[v].pop(); };
  let busy = false, rest = 0, turn = 0;
  async function speak(g, i, dist) {
    busy = true;
    try {
      const buf = await load(g.voice, i), s = sound.ctx.createBufferSource(), gain = sound.ctx.createGain();
      s.buffer = buf; gain.gain.value = 1.4 * Math.max(0.35, 1 - dist / 14); s.connect(gain).connect(sound.fx); s.start();
      g.talk = buf.duration; box.textContent = '👵 ' + LINES[g.voice][i]; box.hidden = false;
      s.onended = () => { busy = false; rest = 3.5; box.hidden = true; };
    } catch { busy = false; delete cache[`${g.voice}_${i}`]; }
  }
  const q = new T.Quaternion(), pq = new T.Quaternion(), qb = new T.Quaternion(), v = new T.Vector3();
  function pose(g, d) {
    const n = d.p.length / 3, x = (g.t * d.fps) % (n - 1), f = Math.floor(x), m = x - f;
    v.fromArray(d.p, f * 3); v.x = 0; v.z = 0; v.multiplyScalar(g.k); v.applyMatrix4(g.root.matrixWorld);
    g.pelvis.parent.updateWorldMatrix(true, false); g.pelvis.position.copy(g.pelvis.parent.worldToLocal(v));
    for (const b of g.bones) {
      const i = d.map.get(key(b.name)); if (i === undefined) continue;
      b.parent.updateWorldMatrix(true, false); b.parent.getWorldQuaternion(pq);
      q.fromArray(d.q[i], f * 4).slerp(qb.fromArray(d.q[i], (f + 1) * 4), m).premultiply(g.root.quaternion); b.quaternion.copy(pq.invert().multiply(q)); b.updateWorldMatrix(false, false);
    }
  }
  return {
    update(dt, p, fast, quiet) { // p — где герой или машина, fast — несётся, quiet — сейчас не до них
      rest -= dt; let best = null, bd = 1e9;
      for (const g of list) {
        const d = Math.hypot(p.x - g.root.position.x, p.z - g.root.position.z); g.root.visible = d < 90; if (d > 40 || !anim.sit || !anim.talk) continue;
        g.t += dt; g.talk -= dt; pose(g, g.talk > 0 ? anim.talk : anim.sit);
        if (d < bd) { bd = d; best = g; }
      }
      if (!best || quiet || busy || rest > 0 || bd > 8 || sound.ctx?.state !== 'running') return;
      const pair = list.filter((g) => Math.hypot(g.root.position.x - best.root.position.x, g.root.position.z - best.root.position.z) < 2);
      const g = pair[turn++ % pair.length];
      if (fast) { const [who, i] = FAST[turn % 2]; speak(pair.find((o) => o.voice === who) ?? g, i, bd); } else speak(g, draw(g.voice), bd);
    }
  };
}
