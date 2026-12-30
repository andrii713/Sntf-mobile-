// Купленная машина ждёт на парковке перед салоном. Подойди пешком, и она твоя
import * as T from './lib/three.js';
import { MODELS } from './shop.js?v=121';

const AT = [-99, -1481], HEADING = Math.PI / 2;

export function buildParked(scene, plaza, car, garage) {
  const solid = { poly: [[-101.4, -1482.1], [-96.6, -1482.1], [-96.6, -1479.9], [-101.4, -1479.9]], box: [-101.4, -96.6, -1482.1, -1479.9] };
  const groups = {};
  let taken = false, was = '';
  const block = (on) => { const k = plaza.solids.indexOf(solid); if (on && k < 0) plaza.solids.push(solid); if (!on && k >= 0) plaza.solids.splice(k, 1); };
  return {
    update(eye, hero, onFoot, free) { // free — сейчас не такси и не автошкола
      for (const m of MODELS) car.paint(m.level, garage.cars[m.id] ?? null);
      const m = MODELS.find((x) => x.id === garage.cur), now = m ? m.id + garage.cars[m.id] : '';
      if (now !== was) { was = now; taken = false; for (const g of Object.values(groups)) if (g) g.visible = false; }
      if (!m) { block(false); return; }
      const far = Math.hypot(eye.x - AT[0], eye.z - AT[1]);
      if (groups[m.id] === undefined && far < 160) {
        groups[m.id] = null;
        new T.GLTFLoader().load(`models/cars/${m.id}.glb?v=1`, (gltf) => {
          const g = gltf.scene; g.position.set(AT[0], 0, AT[1]); g.rotation.y = HEADING;
          g.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; o.material.envMapIntensity = 1.4; } });
          g.visible = false; groups[m.id] = g; scene.add(g); car.preload(m.level);
        }, undefined, (e) => console.error(e));
      }
      const g = groups[m.id];
      // взятая машина уехала — на парковке она появится снова
      if (taken && (car.level !== m.level || Math.hypot(car.position.x - AT[0], car.position.z - AT[1]) > 8)) taken = false;
      if (!taken && g && free && onFoot && Math.hypot(hero.x - AT[0], hero.z - AT[1]) < 3.2) { taken = true; block(false); car.use(m.level); car.restore(...AT, HEADING); }
      block(!taken && Boolean(g));
      if (g) {
        g.visible = !taken && far < 220;
        const hex = garage.cars[m.id];
        if (g.userData.hex !== hex) { g.userData.hex = hex; g.traverse((o) => { if (o.isMesh && o.material.name === m.paint) { o.userData.own ??= [o.material.color.clone(), o.material.map]; o.material.color.set(hex ?? o.userData.own[0]); o.material.map = hex ? null : o.userData.own[1]; o.material.needsUpdate = true; } }); }
      }
    }
  };
}
