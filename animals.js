// Голуби и собаки на площади. Голуби ходят и клюют стаями, а если подбежать или подъехать, взлетают и садятся в другом месте.
import * as T from './lib/three.js';
import { nodes, next } from './people.js?v=111';

const FLOCKS = [['C', -10, 70], ['C', -31, 60], ['C', 24, 56], ['C', 37, 74], ['C', 62, 62], ['C', 92, 68], ['alley', 46, 0]];
const SPARE = [['C', -22, 72], ['C', 8, 56], ['C', 48, 66], ['C', 78, 66], ['alley', 60, 0], ['alley', 24, 0]]; // куда ещё можно сесть
const SIZE = 12, FAR = 62;
const rand = (a, b) => a + Math.random() * (b - a), wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a)), clamp = (x, a, b) => Math.max(a, Math.min(b, x));

export function makeAnimals(scene, plaza, people, sound) {
  const ear = { x: 0, z: 0, rx: 1, rz: 0 }, hear = (name, x, z, reach, power, rate) => { // слышно только рядом: чем дальше, тем тише
    const dx = x - ear.x, dz = z - ear.z, d = Math.hypot(dx, dz); if (d < reach) sound.play(name, power * (1 - d / reach) ** 1.5, rate, d > 1 ? clamp((dx * ear.rx + dz * ear.rz) / d * 0.7, -0.7, 0.7) : 0);
  };
  const loader = new T.GLTFLoader(), F = plaza.frames, at = ([f, u, w]) => F[f].xz(u, w), spots = [...FLOCKS, ...SPARE].map(at);
  const free = (x, z) => { const p = { x, z }; plaza.resolve(p); return Math.hypot(p.x - x, p.z - z) < 0.02; };
  const near = (c) => { for (let k = 0; k < 12; k++) { const a = rand(0, 6.28), r = Math.sqrt(Math.random()) * 3.4, x = c[0] + Math.cos(a) * r, z = c[1] + Math.sin(a) * r; if (free(x, z)) return [x, z]; } return c; };
  const N = FLOCKS.length * SIZE, sets = {}, tint = new T.Color();
  const flocks = FLOCKS.map((_, i) => ({ spot: i, birds: Array.from({ length: SIZE }, () => { const [x, z] = near(spots[i]); return { x, z, y: 0, a: rand(0, 6.28), to: null, t: rand(0, 3), peck: 0, air: null, size: rand(0.86, 1), beat: rand(0, 6) }; }) }));

  loader.load('models/animals/pigeon.glb?v=1', (g) => {
    const mat = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.75, side: T.DoubleSide });
    for (const n of ['ground', 'legs', 'air', 'left', 'right']) {
      const m = new T.InstancedMesh(g.scene.getObjectByName(n).geometry, mat, N); m.count = 0; m.frustumCulled = false; m.receiveShadow = true;
      m.instanceMatrix.setUsage(T.DynamicDrawUsage); tint.set('#fff'); for (let i = 0; i < N; i++) m.setColorAt(i, tint); scene.add(m); sets[n] = m;
    }
    const c = document.createElement('canvas'); c.width = c.height = 32; const x = c.getContext('2d'), q = x.createRadialGradient(16, 16, 2, 16, 16, 16); q.addColorStop(0, 'rgba(0,0,0,.6)'); q.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = q; x.fillRect(0, 0, 32, 32);
    const dark = new T.InstancedMesh(new T.PlaneGeometry(0.2, 0.36).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ map: new T.CanvasTexture(c), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), N); dark.count = 0; dark.frustumCulled = false; scene.add(dark); sets.dark = dark;
  });
  const COLORS = ['#ffffff', '#e9edf5', '#ffffff', '#8d8f96', '#f4f0ea', '#b9a79c']; // сизые, тёмные и рыжеватые
  flocks.forEach((f) => f.birds.forEach((b) => { b.color = new T.Color(COLORS[Math.floor(Math.random() * COLORS.length)]); }));

  function rise(f, x, z) { hear('wings', spots[f.spot][0], spots[f.spot][1], 18, 0.9, 1); // вся стая улетает подальше от того, кто спугнул
    const taken = new Set(flocks.map((q) => q.spot)), here = spots[f.spot];
    const list = spots.map((s, i) => i).filter((i) => !taken.has(i) && Math.hypot(spots[i][0] - x, spots[i][1] - z) > 11).sort((i, j) => Math.hypot(spots[i][0] - here[0], spots[i][1] - here[1]) - Math.hypot(spots[j][0] - here[0], spots[j][1] - here[1]));
    if (list.length) f.spot = list[Math.floor(Math.random() * Math.min(3, list.length))]; const c = spots[f.spot], bow = rand(-9, 9), high = rand(4.5, 7.5);
    for (const b of f.birds) { const [tx, tz] = near(c), L = Math.hypot(tx - b.x, tz - b.z); b.air = { x: b.x, z: b.z, y: b.y, tx, tz, t: -rand(0, 0.45) - Math.hypot(b.x - x, b.z - z) * 0.05, time: Math.max(3, L / rand(6.5, 8)), bow: bow + rand(-2, 2), high: high + rand(-1, 1) }; }
  }

  // Собаки
  const dogs = [], home = F.C.xz(20, 64), ok = nodes.map(([x, z], i) => next[i].length && Math.hypot(x - home[0], z - home[1]) < 62), start = nodes.map((p, i) => i).filter((i) => ok[i] && Math.hypot(nodes[i][0] - home[0], nodes[i][1] - home[1]) < 38);
  ['dog1', 'dog2'].forEach((name, k) => loader.load(`models/animals/${name}.glb?v=1`, (g) => {
    const root = new T.Group(), size = k ? 0.235 : 0.265; g.scene.scale.multiplyScalar(size); root.add(g.scene); scene.add(root); const meshes = [];
    g.scene.traverse((o) => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; meshes.push(o); } });
    const mixer = new T.AnimationMixer(g.scene), acts = {}; for (const c of g.animations) acts[c.name] = mixer.clipAction(c);
    const i = start[Math.floor(Math.random() * start.length)]; root.position.set(nodes[i][0], 0, nodes[i][1]);
    dogs.push({ root, mixer, acts, now: '', size, from: i, to: next[i][0], wait: k ? 0 : rand(2, 6), speed: 0, run: 0, bark: rand(3, 8), left: 0, voice: k ? 1.12 : 0.86, chase: null, rest: 'Idle', stuck: 0, meshes });
  }, undefined, (e) => console.error(e)));
  const play = (d, n) => { if (d.now === n) return; const a = d.acts[n].reset().fadeIn(0.25).play(); d.acts[d.now]?.fadeOut(0.25); d.now = n; return a; };
  const STEP = { Walk: 2.9, Gallop: 7.5 }; // метров в секунду при размере 1, чтобы лапы не скользили

  function dog(d, dt, hero, foe, car) {
    const q = d.root.position; d.wait -= dt; d.run -= dt; let tx, tz;
    if ((d.bark -= dt) < 0) { if (d.left <= 0) d.left = Math.floor(rand(2, 5)); hear('bark', q.x, q.z, 15, 0.8, d.voice); d.bark = --d.left > 0 ? rand(0.35, 0.6) : rand(9, 22); }
    if (car.driven && Math.abs(car.speed) > 1.5 && Math.hypot(q.x - car.position.x, q.z - car.position.z) < 5 + Math.abs(car.speed) * 0.8) { // от машины убегает в сторону
      const sn = Math.sin(car.heading), cs = Math.cos(car.heading), off = (q.x - car.position.x) * cs - (q.z - car.position.z) * sn, s = off < 0 ? -1 : 1; tx = q.x + cs * s * 5; tz = q.z - sn * s * 5; if (d.run <= 0) d.bark = 0.1; d.run = 1; d.wait = 0; d.chase = null;
    } else if (d.chase) { [tx, tz] = spots[d.chase.spot]; if (Math.hypot(tx - q.x, tz - q.z) < 1 || d.chase.birds[0].air || (d.time -= dt) < 0) { d.chase = null; d.wait = rand(3, 7); d.rest = 'Idle'; d.run = 0; } else d.run = 0.5; }
    else {
      [tx, tz] = nodes[d.to];
      if (Math.hypot(tx - q.x, tz - q.z) < 0.6) {
        const f = d.root.rotation.y; let best = -1e9, pick = d.from;
        for (const n of next[d.to]) { const dx = nodes[n][0] - tx, dz = nodes[n][1] - tz, l = Math.hypot(dx, dz) || 1, s = (dx * Math.sin(f) + dz * Math.cos(f)) / l + rand(0, 1.6) - (n === d.from ? 2 : 0) - (ok[n] ? 0 : 6); if (s > best) { best = s; pick = n; } }
        d.from = d.to; d.to = pick; [tx, tz] = nodes[pick];
        if (Math.random() < 0.3) { d.wait = rand(3, 9); d.rest = ['Idle', 'Idle_2', 'Idle_2_HeadLow', 'Eating'][Math.floor(Math.random() * 4)]; }
        else if (Math.random() < 0.18) { const f2 = flocks.find((f3) => { const s = spots[f3.spot], l = Math.hypot(s[0] - q.x, s[1] - q.z); return !f3.birds[0].air && l > 4 && l < 16; }); if (f2) { d.chase = f2; d.time = 6; d.bark = 0.2; } } // погоняться за голубями
      }
    }
    let gx = tx - q.x, gz = tz - q.z; const l = Math.hypot(gx, gz) || 1; gx /= l; gz /= l; let want = d.wait > 0 ? 0 : d.run > 0 ? 3.9 : 0.95;
    const avoid = (x, z, r, stop) => { const ax = x - q.x, az = z - q.z, m = Math.hypot(ax, az); if (m > r || m < 1e-3) return; if (m < stop) { q.x -= ax / m * (stop - m) * 0.4; q.z -= az / m * (stop - m) * 0.4; } if ((ax * gx + az * gz) / m < 0.3) return; const k = (1 - m / r) * 1.6; gx += -az / m * k; gz += ax / m * k; };
    if (!car.driven) avoid(hero.x, hero.z, 2.2, 0.7); avoid(foe.x, foe.z, 2.6, 0.8); if (Math.abs(car.speed) < 1.5) avoid(car.position.x, car.position.z, 3.8, 0);
    for (const p of people.people) if (p.on) avoid(p.root.position.x, p.root.position.z, 1.7, 0.6); for (const o of dogs) if (o !== d) avoid(o.root.position.x, o.root.position.z, 1.8, 0.9);
    d.speed += (want - d.speed) * (1 - Math.exp(-5 * dt)); const turn = wrap(Math.atan2(gx, gz) - d.root.rotation.y); if (d.wait <= 0) d.root.rotation.y += turn * (1 - Math.exp(-(d.run > 0 ? 8 : 4) * dt));
    const v = d.speed * dt * Math.max(0.2, Math.cos(turn)), a = d.root.rotation.y, ox = q.x, oz = q.z; q.x += Math.sin(a) * v; q.z += Math.cos(a) * v; plaza.resolve(q); car.push(q);
    d.stuck = v > 1e-3 && Math.hypot(q.x - ox, q.z - oz) < v * 0.3 ? d.stuck + dt : 0; if (d.stuck > 1.2) { [d.from, d.to] = [d.to, d.from]; d.chase = null; d.stuck = 0; }
    if (d.speed < 0.25) play(d, d.wait > 0 ? d.rest : 'Idle'); else { const n = d.speed > 2.4 ? 'Gallop' : 'Walk'; play(d, n); d.acts[n].setEffectiveTimeScale(clamp(d.speed / (STEP[n] * d.size), 0.5, 2.1)); }
  }

  const o = new T.Object3D(), body = new T.Matrix4(), part = new T.Matrix4(), turnM = new T.Matrix4(), view = new T.Vector3(); let hx = 0, hz = 0, pace = 0, frame = 0;
  o.rotation.order = 'YXZ';
  return {
    flocks, dogs,
    update(dt, camera, hero, foe, car) {
      frame++; ear.x = hero.x; ear.z = hero.z; ear.rx = camera.matrixWorld.elements[0]; ear.rz = camera.matrixWorld.elements[2]; if (Math.hypot(hero.x - hx, hero.z - hz) > 3) { hx = hero.x; hz = hero.z; } if (dt > 0) { pace += (Math.min(12, Math.hypot(hero.x - hx, hero.z - hz) / dt) - pace) * Math.min(1, dt * 8); hx = hero.x; hz = hero.z; }
      for (const d of dogs) { const l = Math.hypot(d.root.position.x - hero.x, d.root.position.z - hero.z); d.root.visible = l < 90; if (l > 110) continue; dog(d, dt, hero, foe, car); if (l < 90) d.mixer.update(dt); for (const m of d.meshes) m.castShadow = l < 24; }
      if (!sets.dark) return; const n = { ground: 0, legs: 0, air: 0, left: 0, right: 0, dark: 0 };
      const put = (k, m, b) => { const s = sets[k], i = n[k]++; s.setMatrixAt(i, m); if (b) s.setColorAt(i, b.color); };
      for (const f of flocks) {
        const c = spots[f.spot], flying = f.birds.some((b) => b.air); if (!flying && Math.hypot(c[0] - hero.x, c[1] - hero.z) > FAR) continue;
        const threats = car.driven ? [[car.position.x, car.position.z, Math.abs(car.speed) > 1 ? 4 + Math.abs(car.speed) * 0.35 : 2]] : hero.soar ? [] : [[hero.x, hero.z, pace > 3 ? 3.4 : 1.1]];
        for (const d of dogs) threats.push([d.root.position.x, d.root.position.z, d.speed > 2 ? 2.6 : 0.8]);
        if (!flying) out: for (const b of f.birds) for (const [x, z, r] of threats) if (Math.hypot(b.x - x, b.z - z) < r) { rise(f, x, z); break out; }
        for (const b of f.birds) {
          let pitch = 0, roll = 0, flap = null;
          if (b.air) {
            const s = b.air; s.t += dt; const k = clamp(s.t / s.time, 0, 1);
            if (s.t > 0) {
              const e = k * k * (3 - 2 * k) * 0.55 + k * 0.45, dx = s.tx - s.x, dz = s.tz - s.z, L = Math.hypot(dx, dz) || 1, w = Math.sin(Math.PI * k) * s.bow, ox = b.x, oz = b.z, oy = b.y;
              b.x = s.x + dx * e - dz / L * w; b.z = s.z + dz * e + dx / L * w; b.y = Math.sin(Math.PI * Math.pow(k, 0.72)) ** 0.8 * s.high; const v = Math.hypot(b.x - ox, b.z - oz);
              if (v > 1e-4) { const to = Math.atan2(b.x - ox, b.z - oz), t = wrap(to - b.a); b.a += t * Math.min(1, dt * 9); roll = clamp(-t * 0.8, -0.6, 0.6); pitch = clamp(-Math.atan2(b.y - oy, v) * 0.6, -0.8, 0.35); }
              if (k > 0.86) pitch = -0.5; b.beat += dt * (k > 0.45 && k < 0.8 ? 26 : 46); flap = Math.sin(b.beat) * (k > 0.45 && k < 0.8 ? 0.4 : 0.95) + 0.12;
              if (k >= 1) { b.air = null; b.y = 0; b.t = rand(0.5, 2); b.to = null; flap = null; pitch = 0; }
            }
          } else { // на земле: пройтись, поклевать, постоять
            b.t -= dt; if (b.t < 0) { const r = Math.random(); b.to = null; b.peck = 0; if (r < 0.5) { b.to = near(c); b.t = rand(1.5, 5); } else if (r < 0.88) { b.peck = 1; b.t = rand(1.2, 4); } else b.t = rand(0.8, 2.5); }
            const [x, z, r] = threats[0], d = Math.hypot(b.x - x, b.z - z), shy = d < r + 1.1; if (shy) { b.to = [b.x + (b.x - x) / d * 2, b.z + (b.z - z) / d * 2]; b.t = 0.6; b.peck = 0; }
            if (b.to) { const dx = b.to[0] - b.x, dz = b.to[1] - b.z, l = Math.hypot(dx, dz); if (l < 0.08) { b.to = null; b.t = 0; } else { const t = wrap(Math.atan2(dx, dz) - b.a); b.a += t * Math.min(1, dt * 7); const v = (shy ? 0.75 : 0.3) * dt * Math.max(0, Math.cos(t)), nx = b.x + Math.sin(b.a) * v, nz = b.z + Math.cos(b.a) * v; if (free(nx, nz)) { b.x = nx; b.z = nz; } else b.to = null; b.beat += dt * 14; pitch = Math.sin(b.beat) * 0.07; } }
            if (b.peck) { b.beat += dt * 7; pitch = 0.25 + Math.max(0, Math.sin(b.beat)) * 0.5; }
          }
          view.set(b.x, b.y + 0.1, b.z).project(camera); if (view.z > 1 || Math.abs(view.x) > 1.15 || Math.abs(view.y) > 1.25) continue;
          o.scale.setScalar(b.size);
          if (flap === null) {
            o.position.set(b.x, 0, b.z); o.rotation.set(0, b.a, 0); o.updateMatrix(); put('legs', o.matrix); o.position.y = 0.006; o.updateMatrix(); put('dark', o.matrix); o.position.y = 0;
            o.updateMatrix(); body.copy(o.matrix); turnM.makeTranslation(0, 0.06, 0); body.multiply(turnM); turnM.makeRotationX(pitch); body.multiply(turnM); turnM.makeTranslation(0, -0.06, 0); body.multiply(turnM); put('ground', body, b);
          } else {
            o.position.set(b.x, b.y, b.z); o.rotation.set(pitch, b.a, roll); o.updateMatrix(); put('air', o.matrix, b);
            for (const [k, s] of [['left', 1], ['right', -1]]) { part.copy(o.matrix); turnM.makeTranslation(s * 0.038, 0.15, 0); part.multiply(turnM); turnM.makeRotationZ(s * flap); part.multiply(turnM); turnM.makeTranslation(-s * 0.038, -0.15, 0); part.multiply(turnM); put(k, part, b); }
          }
        }
      }
      for (const k in n) { const s = sets[k]; s.count = n[k]; s.visible = n[k] > 0; if (n[k]) { s.instanceMatrix.needsUpdate = true; if (s.instanceColor) s.instanceColor.needsUpdate = true; } }
    }
  };
}
