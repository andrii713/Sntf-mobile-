// Машины на стоянке таксопарка: Škoda, BMW, Opel. Подойди пешком, и машина станет твоей. Загружаются, только когда игрок рядом
import * as T from './lib/three.js';

const CARS = [['superb', 4.86, 2.02, -6], ['e34', 4.72, 1.9, -0.2], ['astra', 4.47, 2.02, 5.6]]; // файл, длина, ширина, место вдоль стоянки

export function buildParked(scene, plaza, parks, car) {
  const [x, z, rx, rz, , W] = parks[1] ?? parks[0], nx = -rz, nz = rx, w = -W + 3.6;
  const heading = Math.atan2(nx, nz);
  const list = CARS.map(([name, len, wide, u], i) => {
    const at = [x + rx * u + nx * w, z + rz * u + nz * w];
    const poly = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => [at[0] + rx * a * wide / 2 + nx * b * len / 2, at[1] + rz * a * wide / 2 + nz * b * len / 2]);
    const X = poly.map((p) => p[0]), Z = poly.map((p) => p[1]);
    const solid = { poly, box: [Math.min(...X), Math.max(...X), Math.min(...Z), Math.max(...Z)] };
    plaza.solids.push(solid);
    return { name, at, solid, level: 3 + i, group: null, taken: false };
  });
  let started = false;
  return {
    update(eye, hero, onFoot, free) { // free — сейчас не такси и не автошкола
      const far = Math.hypot(eye.x - list[1].at[0], eye.z - list[1].at[1]);
      if (!started && far < 160) {
        started = true;
        for (const c of list) new T.GLTFLoader().load(`models/cars/${c.name}.glb?v=1`, (gltf) => {
          c.group = gltf.scene; c.group.position.set(c.at[0], 0, c.at[1]); c.group.rotation.y = heading;
          c.group.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; o.material.envMapIntensity = 1.4; } });
          scene.add(c.group); car.preload(c.level);
        }, undefined, (e) => console.error(e));
      }
      for (const c of list) {
        if (!c.group) continue;
        // взятая машина уехала — на место встаёт такая же
        if (c.taken && (car.level !== c.level || Math.hypot(car.position.x - c.at[0], car.position.z - c.at[1]) > 6)) { c.taken = false; plaza.solids.push(c.solid); }
        if (!c.taken && free && onFoot && Math.hypot(hero.x - c.at[0], hero.z - c.at[1]) < 3.2) {
          c.taken = true; const k = plaza.solids.indexOf(c.solid); if (k >= 0) plaza.solids.splice(k, 1);
          car.use(c.level); car.restore(...c.at, heading);
        }
        c.group.visible = !c.taken && far < 220;
      }
    }
  };
}
