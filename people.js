// Прохожие: ходят по сети дорожек (walk-data.js), обходят героя и друг друга, расступаются от драки.
// Живут только рядом с героем: ушедшие далеко появляются в другом месте, где их не видно.
import * as T from './lib/three.js';
import WAY from './walk-data.js';
import S2 from './station-data.js?v=109';
import S3 from './districts-data.js?v=109';
const MORE = [...S2.walks, ...S3.flatMap((t) => t.walks)];

const WHO = ['female04', 'male03', 'female15', 'male07', 'female07', 'male13', 'female09', 'male02', 'female14', 'male11', 'female12', 'male14'];
const COUNT = 20, NEAR = 10, FAR = 64; // сколько людей; ближе NEAR не появляются; дальше FAR уходят
const SPEED = { f: 1.31, m: 1.39 };    // скорость шага, под которую записано движение
export const nodes = [], next = [];
for (let i = 0; i < WAY.points.length; i += 2) { nodes.push([WAY.points[i], WAY.points[i + 1]]); next.push([]); }
for (const w of MORE) for (let i = 0; i < w.length; i += 2) { nodes.push([w[i], w[i + 1]]); next.push([]); } // тротуары у автовокзала
const TREE = [44, -52.9], crosses = (a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1], t = Math.max(0, Math.min(1, ((TREE[0] - a[0]) * dx + (TREE[1] - a[1]) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(a[0] + dx * t - TREE[0], a[1] + dz * t - TREE[1]) < 5.6; }; // дорожки сквозь ёлку закрыты
for (let i = 0; i < WAY.links.length; i += 2) { if (crosses(nodes[WAY.links[i]], nodes[WAY.links[i + 1]])) continue; next[WAY.links[i]].push(WAY.links[i + 1]); next[WAY.links[i + 1]].push(WAY.links[i]); }
{ let n = nodes.length - MORE.reduce((s, w) => s + w.length / 2, 0); for (const w of MORE) for (let i = 0; i < w.length / 2; i++, n++) if (i && Math.hypot(nodes[n][0] - nodes[n - 1][0], nodes[n][1] - nodes[n - 1][1]) < 40) { next[n].push(n - 1); next[n - 1].push(n); } }
const rand = (a, b) => a + Math.random() * (b - a), wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));

export function copy(source) { // копия с общими сеткой и картинкой, но своими костями
  const root = source.clone(), from = [], to = [];
  source.traverse((o) => from.push(o)); root.traverse((o) => to.push(o));
  to.forEach((o, i) => { if (o.isSkinnedMesh) { const s = from[i].skeleton; o.bind(new T.Skeleton(s.bones.map((b) => to[from.indexOf(b)]), s.boneInverses), from[i].bindMatrix); } });
  return root;
}

export function makePeople(scene, plaza) {
  const people = [], loader = new T.GLTFLoader();
  const add = (gltf, name) => {
    const root = new T.Group(), body = copy(gltf.scene), size = rand(0.96, 1.03), meshes = [];
    body.scale.multiplyScalar(size); root.add(body); root.visible = false; scene.add(root);
    body.traverse((o) => { if (o.isMesh) { o.receiveShadow = true; meshes.push(o); } });
    const mixer = new T.AnimationMixer(body), clip = (n) => mixer.clipAction(gltf.animations.find((c) => c.name === n)).play();
    const walk = clip('Walk'), idle = clip('Idle'); walk.time = rand(0, 1); idle.time = rand(0, 9); walk.setEffectiveWeight(0);
    people.push({ root, meshes, mixer, walk, idle, base: SPEED[name[0]] * size, pace: rand(0.86, 1.08), speed: 0, from: 0, to: 0, side: rand(-0.35, 0.35), wait: 0, scared: 0, stuck: 0, skip: 0, on: false });
  };
  WHO.forEach((name, i) => loader.load(`models/people/${name}.glb?v=1`, (g) => { add(g, name); if (i < COUNT - WHO.length) add(g, name); }, undefined, (e) => console.error(e)));
  const seen = new T.Vector3(), step = new T.Vector3();
  const visible = (camera, x, z) => { seen.set(x, 1, z).project(camera); return seen.z < 1 && Math.abs(seen.x) < 1.1 && Math.abs(seen.y) < 1.2; };
  let close = [], cx = 1e9, cz = 0; // дорожки рядом с героем: искать людям место по всему городу слишком долго
  const place = (p, camera, hero, first) => {
    if (Math.hypot(hero.x - cx, hero.z - cz) > 6) { cx = hero.x; cz = hero.z; close = []; nodes.forEach(([x, z], i) => { if (next[i].length && Math.abs(x - cx) < FAR && Math.abs(z - cz) < FAR) close.push(i); }); } if (!close.length) return;
    for (let k = 0; k < 60; k++) {
      const i = close[Math.floor(Math.random() * close.length)], [x, z] = nodes[i], d = Math.hypot(x - hero.x, z - hero.z);
      if (d < NEAR || d > FAR - 8 || !first && d < 48 && visible(camera, x, z) || !next[i].length) continue;
      if (people.some((q) => q.on && Math.hypot(q.root.position.x - x, q.root.position.z - z) < 3)) continue;
      p.from = i; p.to = next[i][Math.floor(Math.random() * next[i].length)]; p.root.position.set(x, 0, z);
      p.root.rotation.y = Math.atan2(nodes[p.to][0] - x, nodes[p.to][1] - z); p.on = p.root.visible = true; p.wait = p.scared = p.stuck = 0; return;
    }
  };
  const choose = (p, hero) => { // куда дальше: чаще прямо, реже назад; испуганный — прочь от драки
    const at = p.to, [x, z] = nodes[at], f = p.root.rotation.y; let best = -1e9, pick = p.from;
    for (const n of next[at]) {
      const dx = nodes[n][0] - x, dz = nodes[n][1] - z, l = Math.hypot(dx, dz) || 1;
      const s = p.scared > 0 ? (dx * (x - hero.x) + dz * (z - hero.z)) / l : (dx * Math.sin(f) + dz * Math.cos(f)) / l + rand(0, 1.3) - (n === p.from ? 2 : 0);
      if (s > best) { best = s; pick = n; }
    }
    p.from = at; p.to = pick;
    if (p.scared <= 0 && Math.random() < 0.05) p.wait = rand(4, 12); // остановился
  };
  let frame = 0, ready = 0;
  return {
    people,
    scare(x, z, r) { for (const p of people) if (p.on) { const q = p.root.position, d = Math.hypot(q.x - x, q.z - z); if (d < r) { if (p.scared <= 0) { const a = nodes[p.from], b = nodes[p.to]; if (Math.hypot(a[0] - x, a[1] - z) > Math.hypot(b[0] - x, b[1] - z)) [p.from, p.to] = [p.to, p.from]; } p.scared = rand(5, 8); p.wait = 0; } } },
    update(dt, camera, hero, still, car) { // still — где стоит боксёр: его тоже обходят
      frame++; ready += dt;
      for (const [n, p] of people.entries()) {
        const q = p.root.position, dh = Math.hypot(q.x - hero.x, q.z - hero.z);
        if (!p.on || dh > FAR) { if ((frame + n) % 10 === 0) place(p, camera, hero, ready < 6); if (!p.on) continue; if (dh > FAR) { p.root.visible = false; continue; } }
        p.root.visible = true; p.wait -= dt; p.scared -= dt;
        const [tx, tz] = nodes[p.to], [fx, fz] = nodes[p.from], L = Math.hypot(tx - fx, tz - fz) || 1;
        let gx = tx - (tz - fz) / L * p.side - q.x, gz = tz + (tx - fx) / L * p.side - q.z, d = Math.hypot(gx, gz) || 1;
        if (d < 0.7) { choose(p, hero); continue; }
        gx /= d; gz /= d;
        let want = p.wait > 0 ? 0 : p.base * p.pace * (p.scared > 0 ? 1.75 : 1);
        const avoid = (x, z, r) => { // встречный: обойти справа, вплотную — остановиться
          const ax = x - q.x, az = z - q.z, l = Math.hypot(ax, az); if (l > r || l < 1e-3) return;
          const ahead = (ax * gx + az * gz) / l; if (l < 0.62) { q.x -= ax / l * (0.62 - l) * 0.5; q.z -= az / l * (0.62 - l) * 0.5; }
          if (ahead < 0.35) return; const k = (1 - l / r) * 1.5; gx += -az / l * k; gz += ax / l * k; if (l < 0.75) want *= 0.3;
        };
        if (!car?.driven) avoid(hero.x, hero.z, 2.4); avoid(still.x, still.z, 3);
        if (car) { // едущей машине уступают дорогу: шаг в сторону от её пути, стоящую обходят
          const cx = q.x - car.position.x, cz = q.z - car.position.z, sn = Math.sin(car.heading), cs = Math.cos(car.heading), go = Math.sign(car.speed) || 1, ahead = (cx * sn + cz * cs) * go, off = cx * cs - cz * sn, v = Math.abs(car.speed);
          if (v > 1 && ahead > -2.5 && ahead < 5 + v * 1.6 && Math.abs(off) < 2.1) { const s = off < 0 ? -1 : 1; gx = cs * s; gz = -sn * s; want = p.base * (v > 5 ? 2.6 : 1.9); p.wait = 0; p.dodge = 0.5; }
          else if (v <= 1) avoid(car.position.x, car.position.z, 3.6);
          if (car.push(q)) p.wait = 0;
        }
        p.dodge = (p.dodge ?? 0) - dt;
        for (const o of people) if (o !== p && o.on) avoid(o.root.position.x, o.root.position.z, 1.7);
        p.speed += (want - p.speed) * (1 - Math.exp(-(p.dodge > 0 ? 14 : 6) * dt));
        const turn = wrap(Math.atan2(gx, gz) - p.root.rotation.y); if (p.wait <= 0) p.root.rotation.y += turn * (1 - Math.exp(-(p.dodge > 0 ? 14 : 5) * dt));
        const v = p.speed * dt * Math.max(0.15, Math.cos(turn)), a = p.root.rotation.y; step.copy(q); q.x += Math.sin(a) * v; q.z += Math.cos(a) * v;
        if (dh < 40) plaza.resolve(q);
        p.stuck = v > 1e-3 && Math.hypot(q.x - step.x, q.z - step.z) < v * 0.3 ? p.stuck + dt : 0; if (p.stuck > 1.5) { [p.from, p.to] = [p.to, p.from]; p.stuck = 0; }
        // вдали движение считается реже
        const w = Math.min(1, p.speed / p.base / 0.8); p.walk.setEffectiveWeight(w); p.idle.setEffectiveWeight(1 - w); p.walk.setEffectiveTimeScale(Math.max(0.5, p.speed / p.base));
        p.skip += dt; if (dh < 22 || (frame + n) % (dh < 45 ? 2 : 4) === 0) { p.mixer.update(p.skip); p.skip = 0; }
        for (const m of p.meshes) m.castShadow = dh < 24;
      }
    }
  };
}
