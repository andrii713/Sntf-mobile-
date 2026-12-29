// Круг взаимодействия: невысокая прозрачная стенка бордовая снизу и чёрная сверху, на земле чёрная и бордовая кайма
import * as T from './lib/three.js';
let shared = null;
function make() {
  const e = document.createElement('canvas'); e.width = 4; e.height = 64; const c = e.getContext('2d'), g = c.createLinearGradient(0, 64, 0, 0);
  g.addColorStop(0, 'rgba(143,17,48,0.85)'); g.addColorStop(0.55, 'rgba(75,5,23,0.55)'); g.addColorStop(1, 'rgba(0,0,0,0.25)'); c.fillStyle = g; c.fillRect(0, 0, 4, 64);
  const map = new T.CanvasTexture(e); map.colorSpace = T.SRGBColorSpace;
  const flat = (color, opacity) => new T.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false, side: T.DoubleSide });
  return { wall: new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false, side: T.DoubleSide }), red: flat(0x8f1130, 0.9), black: flat(0x050305, 0.75), tube: new T.CylinderGeometry(1, 1, 1, 40, 1, true), ring: new T.RingGeometry(0.82, 0.95, 40), edge: new T.RingGeometry(0.95, 1.08, 40) };
}
export function marker(scene, x, z, r = 1.2, h = 1.1) {
  const s = shared ??= make(), g = new T.Group(); g.position.set(x, 0, z);
  const wall = new T.Mesh(s.tube, s.wall); wall.scale.set(r, h, r); wall.position.y = h / 2; g.add(wall);
  for (const [geo, m, y] of [[s.ring, s.red, 0.12], [s.edge, s.black, 0.11]]) { const o = new T.Mesh(geo, m); o.rotation.x = -Math.PI / 2; o.scale.set(r, r, 1); o.position.y = y; g.add(o); }
  scene.add(g); return g;
}
