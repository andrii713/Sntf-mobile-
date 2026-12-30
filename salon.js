// Автосалон SNTF AUTO: тёмный зал с красной подсветкой, в который можно зайти пешком. Машины пока стоят для вида.
// Место: пустое поле в районе БАМ (по OpenStreetMap там спортивная площадка, 47.7813, 27.8982)
import * as T from './lib/three.js';

export const SALON = [-89, -1500];
const W = 16, D = 11, H = 5.6, DOOR = 3; // полуширина, полуглубина, высота, полуширина входа
const CARS = [['superb', -10, -5, 0.5, null], ['e34', 0, -5.5, 0.6, '#b3121f'], ['astra', 10, -5, -0.5, null], ['eclass', 10.5, 3.5, -1.9, null]]; // файл, x, z, поворот, цвет

export function buildSalon(scene, plaza) {
  const [cx, cz] = SALON, root = new T.Group(); root.position.set(cx, 0, cz); scene.add(root);
  const flat = (color, extra) => new T.MeshBasicMaterial({ color, toneMapped: false, ...extra });
  const white = flat(0x15161b), shade = flat(0x101116), gold = flat(0xd81f3a), dark = flat(0x262a33), black = flat(0x08090c), red = flat(0xff2a44), lamp = flat(0xffffff), glass = flat(0xbfe0f5, { transparent: true, opacity: 0.22, depthWrite: false, side: T.DoubleSide });
  const box = (to, w, h, d, x, y, z, mat) => { const m = new T.Mesh(new T.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); to.add(m); return m; };
  const solid = (x0, x1, z0, z1) => { plaza.solids.push({ poly: [[cx + x0, cz + z0], [cx + x1, cz + z0], [cx + x1, cz + z1], [cx + x0, cz + z1]], box: [cx + x0, cx + x1, cz + z0, cz + z1] }); };

  // Пол: светлая плитка и площадка перед входом
  const tiles = document.createElement('canvas'); tiles.width = tiles.height = 128; const q = tiles.getContext('2d'); q.fillStyle = '#1b1d24'; q.fillRect(0, 0, 128, 128); q.strokeStyle = '#2b2e38'; q.lineWidth = 2; q.strokeRect(0, 0, 128, 128);
  const map = new T.CanvasTexture(tiles); map.colorSpace = T.SRGBColorSpace; map.wrapS = map.wrapT = T.RepeatWrapping; map.repeat.set(W, D); map.anisotropy = 4;
  box(root, W * 2, 0.06, D * 2, 0, 0.0, 0, flat(0xffffff, { map }));
  box(root, W * 2 + 4, 0.04, 9, 0, -0.005, D + 4.5, flat(0x25262b));

  // Стены. Та, что оказалась между камерой и героем внутри зала, прячется
  const walls = [], wall = (nx, nz) => { const g = new T.Group(); root.add(g); walls.push({ g, nx, nz, at: nx ? W : D }); return g; };
  const back = wall(0, -1), front = wall(0, 1), left = wall(-1, 0), right = wall(1, 0);
  box(back, W * 2, H, 0.3, 0, H / 2, -D, white); box(back, W * 2 - 1, 0.08, 0.04, 0, 4.3, -D + 0.18, gold);
  for (const [g, s] of [[left, -1], [right, 1]]) {
    box(g, 0.3, 0.8, D * 2, s * W, 0.4, 0, shade); box(g, 0.3, 1.4, D * 2, s * W, H - 0.7, 0, white);
    box(g, 0.06, H - 2.2, D * 2, s * W, 0.8 + (H - 2.2) / 2, 0, glass);
    for (let z = -D; z <= D + 0.01; z += D / 3) box(g, 0.32, H, 0.16, s * W, H / 2, z, dark);
  }
  for (const s of [-1, 1]) { const w = W - DOOR; box(front, w, H - 1.4, 0.06, s * (DOOR + w / 2), (H - 1.4) / 2, D, glass); box(front, w, 0.25, 0.24, s * (DOOR + w / 2), 0.12, D, dark); for (let x = DOOR; x <= W + 0.01; x += w / 4) box(front, 0.14, H - 1.4, 0.24, s * x, (H - 1.4) / 2, D, dark); }
  box(front, W * 2, 1.4, 0.4, 0, H - 0.7, D, white); box(front, DOOR * 2 + 0.4, 0.1, 1.6, 0, H - 1.5, D + 0.8, gold);

  // Крыша и вывеска
  const roof = new T.Group(); root.add(roof);
  box(roof, W * 2 + 1, 0.3, D * 2 + 1, 0, H + 0.15, 0, white); box(roof, W * 2 + 1.1, 0.1, D * 2 + 1.1, 0, H + 0.33, 0, gold);
  for (const x of [-10, -3.5, 3.5, 10]) for (const z of [-6, 0, 6]) box(roof, 2.4, 0.05, 0.4, x, H - 0.03, z, lamp);
  for (const z of [-6, 0, 6]) box(roof, 22, 0.05, 0.18, 0, H - 0.15, z, lamp);
  const word = (to, w, h, x, y, z, back) => { const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 160; const k = cv.getContext('2d'); k.fillStyle = back; k.fillRect(0, 0, 1024, 160); k.fillStyle = '#fff'; k.font = '700 100px sans-serif'; k.textAlign = 'center'; k.textBaseline = 'middle'; k.fillText('S N T F   A U T O', 512, 84); const t = new T.CanvasTexture(cv); t.colorSpace = T.SRGBColorSpace; const m = new T.Mesh(new T.PlaneGeometry(w, h), flat(0xffffff, { map: t })); m.position.set(x, y, z); to.add(m); };
  word(front, 11, 1.1, 0, H - 0.7, D + 0.22, '#1c1d20'); word(back, 12, 1.9, 0, 3.2, -D + 0.17, '#15161b');

  // Ночной город на задней стене (ниже вывески) и красные полосы
  const windows = flat(0xffd9a0);
  for (let x = -15.5, i = 0; x < 16; x += 1.15, i++) { const h = 0.55 + (i * 7 % 5) * 0.27; box(back, 1, h, 0.05, x, 0.3 + h / 2, -D + 0.22, black); for (let y = 0.5, n = 0; y < h + 0.15; y += 0.3, n++) box(back, 0.11, 0.11, 0.02, x + ((i * 3 + n * 5) % 7 - 3) * 0.1, y, -D + 0.26, windows); }
  box(back, W * 2 - 1, 0.07, 0.05, 0, 4.3, -D + 0.22, red); box(back, W * 2 - 1, 0.05, 0.05, 0, 0.22, -D + 0.22, red);
  for (const [g, s] of [[left, -1], [right, 1]]) for (const z of [-8, -2, 4]) { box(g, 0.5, H, 0.5, s * (W - 0.55), H / 2, z, black); box(g, 0.06, H - 0.2, 0.06, s * (W - 0.83), H / 2, z, red); }

  // Стойка менеджера, растения и точка, где потом будет выбор машины
  box(root, 3.2, 1.05, 0.9, -10, 0.55, 3, dark); box(root, 3.4, 0.08, 1.05, -10, 1.12, 3, gold);
  for (const [x, z] of [[-14.6, -9.6], [14.6, -9.6], [-14.6, 9.6], [14.6, 9.6]]) { box(root, 0.7, 0.9, 0.7, x, 0.45, z, dark); const leaf = new T.Mesh(new T.IcosahedronGeometry(0.75, 1), flat(0x3f6b3a)); leaf.position.set(x, 1.6, z); leaf.scale.y = 1.4; root.add(leaf); }
  const ring = new T.Mesh(new T.RingGeometry(0.62, 0.82, 40), flat(0xd81f3a, { side: T.DoubleSide })); ring.rotation.x = -Math.PI / 2; ring.position.set(0, 0.05, 1.5); root.add(ring);

  solid(-W - 0.2, W + 0.2, -D - 0.2, -D + 0.2); solid(-W - 0.2, -W + 0.2, -D, D); solid(W - 0.2, W + 0.2, -D, D);
  solid(-W, -DOOR, D - 0.2, D + 0.2); solid(DOOR, W, D - 0.2, D + 0.2); solid(-11.6, -8.4, 2.5, 3.5);

  // Машины на низких подиумах
  for (const [, x, z] of CARS) { const p = new T.Mesh(new T.CylinderGeometry(3.1, 3.2, 0.14, 48), white); p.position.set(x, 0.07, z); root.add(p); const r = new T.Mesh(new T.TorusGeometry(3.2, 0.06, 8, 72), red); r.rotation.x = Math.PI / 2; r.position.set(x, 0.15, z); root.add(r); solid(x - 1.9, x + 1.9, z - 1.9, z + 1.9); }
  let started = false;
  function load() {
    for (const [name, x, z, turn, color] of CARS) new T.GLTFLoader().load(`models/cars/${name}.glb?v=1`, (gltf) => {
      const g = gltf.scene; g.position.set(x, 0.14, z); g.rotation.y = turn;
      g.traverse((o) => { if (!o.isMesh) return; const m = o.material = o.material.clone(); if (color && m.name === 'body_paint') { m.map = null; m.color.set(color); } m.emissive.copy(m.color).multiplyScalar(0.3); m.emissiveMap = m.map; }); // в зале светло и ночью
      root.add(g);
    }, undefined, (e) => console.error(e));
  }

  return {
    update(eye, cam) {
      const far = Math.hypot(eye.x - cx, eye.z - cz);
      root.visible = far < 260; if (!root.visible) return;
      if (!started && far < 180) { started = true; load(); }
      const inside = Math.abs(eye.x - cx) < W && Math.abs(eye.z - cz) < D;
      for (const w of walls) w.g.visible = !(inside && (cam.x - cx) * w.nx + (cam.z - cz) * w.nz > w.at - 0.3);
      roof.visible = !(inside && cam.y > H - 0.2);
    }
  };
}
