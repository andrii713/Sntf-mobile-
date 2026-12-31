// Краска машин и загрузка модели для салона и парковки
import * as T from './lib/three.js';

export const COLORS = ['#a80f1d', '#101116', '#e8eaee', '#1c4ea0', '#9aa0a8', '#115a55', '#c9961f', '#5b2a86'];
const SILVER = '#d3d7dc'; // Logan без такси: «родной» цвет вместо жёлтого
const NAMED = { 2: 'paint', 3: 'primary', 4: 'body_paint', 5: 'bodypaint' };
export const isPaint = (level, o) => Boolean(o.isMesh) && (level === 0 ? o.name === 'CarBody' : level === 1 ? o.material.name === 'body' : o.material.name === NAMED[level]);

const origin = new WeakMap(), made = new Map();
const note = (m) => { if (!origin.has(m)) origin.set(m, { color: m.color.clone(), map: m.map }); return origin.get(m); };
export const copyPaint = (m) => { const rec = note(m), c = m.clone(); origin.set(c, rec); return c; };

// Перекраска картинки: у семёрки меняем красное, у Logan жёлтое и закрашиваем шашечки
const STRIPS = [[[133, 61], [253, 65], [253, 74], [133, 70]], [[257, 69], [377, 64], [377, 73], [257, 78]], [[2, 274], [108, 261], [109, 272], [3, 285]], [[151, 303], [162, 303], [150, 411], [139, 410]]];
function recolor(src, hex, level) {
  const key = src.uuid + hex; if (made.has(key)) return made.get(key);
  const im = src.image, cv = document.createElement('canvas'); cv.width = im.width; cv.height = im.height;
  const q = cv.getContext('2d'); q.drawImage(im, 0, 0);
  const d = q.getImageData(0, 0, cv.width, cv.height), a = d.data, n = parseInt(hex.slice(1), 16), to = [n >> 16, (n >> 8) & 255, n & 255];
  for (let i = 0; i < a.length; i += 4) {
    const r = a[i], g = a[i + 1], b = a[i + 2];
    if (level ? !(r > 120 && g > 95 && b < g * 0.62) : !(r > g * 1.35 && r > b * 1.25)) continue;
    const k = Math.min(1.2, r / (level ? 215 : 150));
    for (let j = 0; j < 3; j++) a[i + j] = to[j] * k;
  }
  q.putImageData(d, 0, 0);
  if (level) { const s = im.width / 512; q.fillStyle = hex; for (const p of STRIPS) { q.beginPath(); p.forEach(([x, y], i) => q[i ? 'lineTo' : 'moveTo'](x * s, y * s)); q.fill(); } }
  const t = new T.CanvasTexture(cv); t.flipY = src.flipY; t.colorSpace = src.colorSpace; t.wrapS = src.wrapS; t.wrapT = src.wrapT; t.channel = src.channel; t.anisotropy = src.anisotropy;
  made.set(key, t); return t;
}

// hex: цвет, null — родной, 'taxi' — вернуть как в модели
export function paintMat(level, m, hex) {
  const rec = note(m);
  if (hex === 'taxi') { m.color.copy(rec.color); m.map = rec.map; }
  else if (level < 2) { const c = hex ?? (level ? SILVER : null); m.map = c && rec.map?.image ? recolor(rec.map, c, level) : rec.map; m.color.copy(rec.color); }
  else { m.color.set(hex ?? rec.color); m.map = hex ? null : rec.map; }
  m.needsUpdate = true;
}

// модель для показа (без такси): { group, paint(hex) }
export function loadShow(id, level, done) {
  new T.GLTFLoader().load(`models/cars/${id}.glb?v=1`, (gltf) => {
    let group = gltf.scene;
    if (level === 0) { // у семёрки в файле одно колесо: ставим четыре
      const wheel = group.getObjectByName('Wheel'); wheel.removeFromParent();
      for (const s of [1, -1]) for (const f of [1, -1]) { const w = wheel.clone(); w.position.set(s * 0.715, 0.311, f * 1.205); if (s < 0) w.rotation.y = Math.PI; group.add(w); }
      const glass = group.getObjectByName('Windows'); if (glass) glass.material = new T.MeshStandardMaterial({ color: 0x2a3438, roughness: 0.06, transparent: true, opacity: 0.34, side: T.DoubleSide, depthWrite: false });
      const body = group.getObjectByName('CarBody').material; body.side = T.DoubleSide; body.roughness = 0.5; body.metalness = 0.25;
    }
    const coat = [];
    group.traverse((o) => { if (!o.isMesh) return; if (/^taxiSign/.test(o.material.name)) o.visible = false; o.castShadow = o.receiveShadow = true; o.material.envMapIntensity = 1.4; if (isPaint(level, o)) coat.push(o.material); });
    const paint = (hex) => { for (const m of coat) paintMat(level, m, hex); };
    paint(null); done({ group, paint });
  }, undefined, (e) => console.error(e));
}
