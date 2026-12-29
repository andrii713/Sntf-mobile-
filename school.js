// Автошколы по настоящим адресам: ForȘaj (str. Conev, 48 — БАМ) и AvtoKris (bd. Ștefan cel Mare, 1/6 — автовокзал).
// Районы в игре сдвинуты ближе к центру, поэтому точки пересчитаны тем же сдвигом, что и сами районы.
import * as T from './lib/three.js';

const SCHOOLS = [
  { name: 'ForȘaj', at: [-153, -1112], color: '#c4262e', addr: 'str. Conev, 48' },
  { name: 'AvtoKris', at: [1011, -829], color: '#1c4fa8', addr: 'Ștefan cel Mare, 1/6' }
];

export function buildSchools(scene, plaza) {
  const roads = plaza.roads.filter((r) => !/foot|path|steps|pedestrian|cycle/.test(r.kind));
  const toRoad = (x, z) => { let best = 1e9; for (const r of roads) for (let i = 1; i < r.line.length; i++) { const [ax, az] = r.line[i - 1], [bx, bz] = r.line[i], dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))); best = Math.min(best, Math.hypot(x - ax - dx * t, z - az - dz * t)); } return best; };
  return SCHOOLS.map((s) => {
    let best = null; // стена ближайшего дома, выходящая к дороге
    for (const b of plaza.solids) {
      if (!b.big || Math.abs((b.box[0] + b.box[1]) / 2 - s.at[0]) > 250 || Math.abs((b.box[2] + b.box[3]) / 2 - s.at[1]) > 250) continue;
      const P = b.poly; let area = 0; P.forEach((p, i) => { const q = P[(i + 1) % P.length]; area += p[0] * q[1] - q[0] * p[1]; });
      P.forEach((p, i) => {
        const q = P[(i + 1) % P.length], dx = q[0] - p[0], dz = q[1] - p[1], l = Math.hypot(dx, dz); if (l < 7) return;
        const k = (area > 0 ? 1 : -1) / l, nx = dz * k, nz = -dx * k, mx = (p[0] + q[0]) / 2, mz = (p[1] + q[1]) / 2, road = toRoad(mx + nx * 3, mz + nz * 3); if (road > 30) return;
        const score = Math.hypot(mx - s.at[0], mz - s.at[1]) + road * 2; if (!best || score < best.score) best = { score, mx, mz, nx, nz, l, road };
      });
    }
    if (!best) return null;
    const cv = document.createElement('canvas'); cv.width = 768; cv.height = 192; const c = cv.getContext('2d');
    c.fillStyle = s.color; c.fillRect(0, 0, 768, 192); c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.font = '900 76px Inter,Roboto,sans-serif'; c.fillText('ȘCOALA AUTO', 384, 54); c.font = 'italic 900 68px Inter,Roboto,sans-serif'; c.fillText(s.name.toUpperCase(), 384, 138);
    const map = new T.CanvasTexture(cv); map.colorSpace = T.SRGBColorSpace;
    const w = Math.min(7, best.l - 0.6), sign = new T.Mesh(new T.PlaneGeometry(w, w / 4), new T.MeshStandardMaterial({ map, roughness: 0.55, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: 0.35 }));
    sign.position.set(best.mx + best.nx * 0.18, 3.3, best.mz + best.nz * 0.18); sign.rotation.y = Math.atan2(best.nx, best.nz); scene.add(sign);
    console.info(s.name, Math.round(best.mx), Math.round(best.mz), 'от адреса', Math.round(Math.hypot(best.mx - s.at[0], best.mz - s.at[1])), 'м, до дороги', Math.round(best.road));
    return [best.mx + best.nx * 2, best.mz + best.nz * 2, s.name, 1, s.color];
  }).filter(Boolean);
}
