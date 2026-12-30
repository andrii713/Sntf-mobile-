// Несколько ям на дорогах рядом с центром: машину подбрасывает
import * as T from './lib/three.js';

export function makeHoles(scene, plaza) {
  const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d');
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const blob = (r, color) => { x.fillStyle = color; x.beginPath(); for (let i = 0; i <= 18; i++) { const a = i / 18 * 6.283, k = r * (0.75 + 0.3 * rnd()); x[i ? 'lineTo' : 'moveTo'](64 + Math.cos(a) * k, 64 + Math.sin(a) * k); } x.fill(); };
  blob(58, 'rgba(70,68,66,.95)'); blob(48, '#2a2621'); blob(34, '#171411'); blob(16, '#221d18');
  for (let i = 0; i < 90; i++) { const a = rnd() * 6.283, r = 40 + rnd() * 24; x.fillStyle = `rgba(${90 + rnd() * 50},${85 + rnd() * 45},${80 + rnd() * 40},.8)`; x.fillRect(64 + Math.cos(a) * r, 64 + Math.sin(a) * r, 2, 2); }
  const map = new T.CanvasTexture(c); map.colorSpace = T.SRGBColorSpace;
  const mat = new T.MeshStandardMaterial({ map, transparent: true, depthWrite: false, roughness: 1, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }), geo = new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
  const holes = [];
  for (const r of plaza.roads) {
    if (!/primary|secondary|tertiary|residential|unclassified/.test(r.kind)) continue;
    for (let i = 1; i < r.line.length && holes.length < 7; i++) {
      const [ax, az] = r.line[i - 1], [bx, bz] = r.line[i], l = Math.hypot(bx - ax, bz - az); if (l < 14) continue;
      const side = rnd() < 0.5 ? -1 : 1, px = (ax + bx) / 2 - (bz - az) / l * r.w / 4 * side, pz = (az + bz) / 2 + (bx - ax) / l * r.w / 4 * side;
      if (Math.hypot(px - 24.6, pz + 30.5) > 380 || holes.some((h) => Math.hypot(h.x - px, h.z - pz) < 80)) continue;
      const m = new T.Mesh(geo, mat), s = 1.4 + rnd() * 0.7; m.position.set(px, 0.025, pz); m.scale.set(s, 1, s * (0.7 + rnd() * 0.4)); m.rotation.y = rnd() * 6.28; scene.add(m);
      holes.push({ x: px, z: pz, r: s / 2 });
    }
  }
  let inside = null, t = 9, power = 0;
  return {
    holes,
    update(dt, car, driven, hit) {
      t += dt;
      const h = driven ? holes.find((o) => Math.hypot(o.x - car.position.x, o.z - car.position.z) < o.r + 0.9) ?? null : null;
      if (h && h !== inside && Math.abs(car.speed) > 2) { t = 0; power = Math.min(1, Math.abs(car.speed) / 12); hit(power); }
      inside = h;
      if (t < 0.5) { const k = Math.sin(t * 22) * Math.exp(-t * 7) * power; car.root.position.y -= k * 0.14; car.root.rotateZ(k * 0.04); }
    }
  };
}
