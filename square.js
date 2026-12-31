import { bend } from './bend.js?v=127';
// Площадь Василе Александри в Бельцах. Контуры домов и улиц — из OpenStreetMap (square-data.js), внешний вид — по фото.
import * as T from './lib/three.js';
import D from './square-data.js?v=127';
import { decorate } from './decor.js?v=127';
import { buildStation } from './station.js?v=127';
import S2 from './station-data.js?v=127';
import { buildDistricts } from './districts.js?v=127';
import S3 from './districts-data.js?v=127';
import { buildFill, greens, parks, gas } from './fill.js?v=127';
import { signSetup, buildSigns } from './signs.js?v=127';
import { buildFood } from './food.js?v=127';

// Снимки поверхностей: Poly Haven (CC0), перекрашены в цвета, измеренные по фотографиям Бельц (см. README)
const picture = (name) => new Promise((ok) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => { console.warn('нет текстуры ' + name); ok(null); }; fileUrl(`textures/${name}.webp?v=1`).then((u) => { i.src = u; }, i.onerror); });
const NAMES = ['paver', 'paver_n', 'walk', 'tar', 'grass', 'd_stone', 'd_blocks', 'd_concrete', 'd_plaster', 'd_roof'];
const photo = Object.fromEntries(await Promise.all(NAMES.map(async (n) => [n, await picture(n)])));

let seed = 197;
const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
const between = (a, b) => a + rnd() * (b - a);
const pairs = (f) => { const p = []; for (let i = 0; i < f.length; i += 2) p.push([f[i], f[i + 1]]); return p; };
const inside = (p, x, z) => {
  let c = false;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
    const [ax, az] = p[i], [bx, bz] = p[j];
    if ((az > z) !== (bz > z) && x < (bx - ax) * (z - az) / (bz - az) + ax) c = !c;
  }
  return c;
};
const nearest = (ax, az, bx, bz, x, z) => { // ближайшая точка отрезка
  const dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)));
  return [ax + dx * t, az + dz * t];
};
const edgeDistance = (p, x, z, open) => {
  let best = 1e9;
  for (let i = open ? 1 : 0; i < p.length; i++) {
    const a = p[(i || p.length) - 1], q = nearest(a[0], a[1], p[i][0], p[i][1], x, z);
    best = Math.min(best, Math.hypot(q[0] - x, q[1] - z));
  }
  return best;
};

// Новый вид (?old=1 — как было) и зима: с декабря по февраль снег на земле, крышах и деревьях
export const CINE = !new URLSearchParams(location.search).has('old');
export const WINTER = CINE && [11, 0, 1].includes(new Date().getMonth());
function frost(m, snow, grit = 0) {
  if (!CINE || (!WINTER && !grit)) return;
  const prev = m.onBeforeCompile, key = m.customProgramCacheKey(), own = { uSnow: { value: WINTER ? snow : 0 }, uGrit: { value: grit } };
  m.onBeforeCompile = (s, r) => {
    prev.call(m, s, r); Object.assign(s.uniforms, own);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vFW;').replace('#include <project_vertex>', '#include <project_vertex>\n vFW = (modelMatrix * vec4(transformed, 1.)).xz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      uniform float uSnow, uGrit; varying vec2 vFW;
      float fh(vec2 p){ return fract(sin(dot(p, vec2(12.9, 78.2))) * 4375.5); }
      float fn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(fh(i), fh(i+vec2(1,0)), f.x), mix(fh(i+vec2(0,1)), fh(i+vec2(1,1)), f.x), f.y); }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
      #ifdef USE_MAP
        if (uGrit > 0.) diffuseColor.rgb *= mix(1., clamp(texture2D(map, vMapUv * 4.3).g * 6.4, .5, 1.7), .7 * uGrit);
      #endif
      { float a = fn(vFW * .35) * .65 + fn(vFW * 2.1) * .35; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.70, .75, .84), clamp(uSnow * (.55 + .9 * a), 0., .96)); }`);
  };
  m.customProgramCacheKey = () => 'frost' + key;
}

// ---------- Текстуры: рисуются при запуске ----------
function layer(w, h, back, draw) {
  const el = document.createElement('canvas'); el.width = w; el.height = h;
  const c = el.getContext('2d', { willReadFrequently: true });
  c.fillStyle = back; c.fillRect(0, 0, w, h); draw(c, w, h);
  return el;
}
function texture(el, color, clamp) {
  const t = new T.CanvasTexture(el);
  if (color) t.colorSpace = T.SRGBColorSpace;
  if (!clamp) t.wrapS = t.wrapT = T.RepeatWrapping;
  t.anisotropy = 8;
  return t;
}
function grain(c, w, h, n, a) {
  for (let i = 0; i < n; i++) { c.fillStyle = `rgba(${rnd() < 0.5 ? '255,255,255' : '0,0,0'},${rnd() * a})`; c.fillRect(rnd() * w, rnd() * h, between(1, 3), between(1, 3)); }
}
function streaks(c, w, h, n, a) { // потёки
  for (let i = 0; i < n; i++) {
    const x = rnd() * w, y = rnd() * h, l = between(20, 120), g = c.createLinearGradient(0, y, 0, y + l);
    g.addColorStop(0, `rgba(40,36,30,${a})`); g.addColorStop(1, 'rgba(40,36,30,0)');
    c.fillStyle = g; c.fillRect(x, y, between(2, 9), l);
  }
}
function normals(el, power) { // рельеф из карты высот
  const w = el.width, h = el.height, s = el.getContext('2d').getImageData(0, 0, w, h).data;
  const out = document.createElement('canvas'); out.width = w; out.height = h;
  const c = out.getContext('2d'), im = c.createImageData(w, h), d = im.data;
  const at = (x, y) => s[(((y + h) % h) * w + (x + w) % w) * 4];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const nx = (at(x - 1, y) - at(x + 1, y)) / 255 * power, ny = (at(x, y + 1) - at(x, y - 1)) / 255 * power, l = Math.hypot(nx, ny, 1), i = (y * w + x) * 4;
    d[i] = (nx / l * 0.5 + 0.5) * 255; d[i + 1] = (ny / l * 0.5 + 0.5) * 255; d[i + 2] = (1 / l * 0.5 + 0.5) * 255; d[i + 3] = 255;
  }
  c.putImageData(im, 0, 0);
  return out;
}
const N = 512;
function glass(c, x, y, w, h) {
  const g = c.createLinearGradient(0, y, 0, y + h), v = rnd();
  g.addColorStop(0, v < 0.5 ? '#5d7183' : '#465867'); g.addColorStop(1, '#1d262e');
  c.fillStyle = g; c.fillRect(x, y, w, h);
  if (rnd() < 0.5) { c.fillStyle = `rgba(${rnd() < 0.5 ? '226,220,205' : '176,190,196'},.55)`; const k = between(0.2, 0.5); c.fillRect(x, y, w * k, h); if (rnd() < 0.6) c.fillRect(x + w * (1 - k), y, w * k, h); }
  c.fillStyle = 'rgba(255,255,255,.10)'; c.beginPath(); c.moveTo(x, y + h); c.lineTo(x + w * 0.5, y); c.lineTo(x + w * 0.75, y); c.lineTo(x + w * 0.25, y + h); c.fill();
}
// Фасад рисуется сразу в трёх картах: цвет, рельеф и блеск. Клетка — одно окно на одном этаже, всего 4 × 4.
function facade(back, cell, wear = 1) {
  const col = layer(N, N, back, (c) => { grain(c, N, N, 9000, 0.07); }), hei = layer(N, N, '#808080', () => {}), rou = layer(N, N, '#00e000', () => {});
  const c = col.getContext('2d'), h = hei.getContext('2d'), r = rou.getContext('2d'), s = N / 4;
  const pen = {
    s, c,
    wall(x, y, w, hh, color, z) { c.fillStyle = color; c.fillRect(x, y, w, hh); h.fillStyle = `rgb(${z},${z},${z})`; h.fillRect(x, y, w, hh); r.fillStyle = '#00d000'; r.fillRect(x, y, w, hh); },
    window(x, y, w, hh, frame, cross) {
      this.wall(x - 4, y - 4, w + 8, hh + 8, frame, 150);
      h.fillStyle = '#404040'; h.fillRect(x, y, w, hh); r.fillStyle = '#001800'; r.fillRect(x, y, w, hh); glass(c, x, y, w, hh);
      c.fillStyle = 'rgba(0,0,0,.35)'; c.fillRect(x, y, w, 4); // тень от перемычки
      c.fillStyle = frame; for (const k of cross) k[0] === 'v' ? c.fillRect(x + w * k[1] - 1.5, y, 3, hh) : c.fillRect(x, y + hh * k[1] - 1.5, w, 3);
    }
  };
  for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) cell(pen, i * s, j * s, i, j);
  streaks(c, N, N, 50 * wear, 0.10);
  return { map: texture(col, true), normalMap: texture(normals(hei, 2.2)), roughnessMap: texture(rou) };
}
const wallMat = (maps, o) => new T.MeshStandardMaterial({ ...maps, vertexColors: true, roughness: 1, metalness: 0, ...o });

// Мелкая фактура стены (камень, бетон, штукатурка) поверх нарисованных окон; на стекло не ложится
const shot = (name, color, back) => { const t = new T.Texture(photo[name] ?? layer(4, 4, back, () => {})); if (color) t.colorSpace = T.SRGBColorSpace; t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 8; t.needsUpdate = true; return t; };
const skins = {};
function skin(m, name, ku, kv, power = 1) {
  const tex = skins[name] ??= shot(name, true, '#bcbcbc');
  m.onBeforeCompile = (q) => {
    q.uniforms.skin = { value: tex };
    q.fragmentShader = q.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D skin;').replace('#include <color_fragment>', `#include <color_fragment>
      { vec3 k = texture2D(skin, vSkin * vec2(${ku.toFixed(3)}, ${kv.toFixed(3)})).rgb * 1.988;
      #ifdef USE_ROUGHNESSMAP
        k = mix(vec3(1.), k, smoothstep(.3, .6, texture2D(roughnessMap, vRoughnessMapUv).g));
      #endif
        diffuseColor.rgb *= mix(vec3(1.), k, ${power.toFixed(2)}); }`).replace('#include <common>', '#include <common>\nvarying vec2 vSkin;');
    q.vertexShader = q.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vSkin;').replace('#include <uv_vertex>', '#include <uv_vertex>\n vSkin = uv;');
  };
  m.customProgramCacheKey = () => name + ku + kv + power;
  if (!m.map) m.defines = { ...m.defines, USE_UV: '' };
  return m;
}

function materials() {
  const M = {};
  M.stucco = wallMat(facade('#e9e6df', (p, x, y) => {
    p.wall(x, y + 118, 128, 7, '#d8d4ca', 165);
    p.window(x + 38, y + 30, 52, 72, '#f3f1ec', [['v', 0.5], ['h', 0.3]]);
    p.wall(x + 30, y + 107, 68, 6, '#f1eee6', 200); p.wall(x + 32, y + 18, 64, 7, '#f1eee6', 185);
  }));
  M.panel = wallMat(facade('#dcd8cf', (p, x, y, i) => {
    if (i % 4 < 2) p.window(x + 34, y + 32, 60, 56, '#efefec', [['v', 0.36]]);
    else { p.window(x + 10, y + 18, 108, 48, '#e6e6e2', [['v', 0.25], ['v', 0.5], ['v', 0.75]]); p.wall(x + 6, y + 68, 116, 44, ['#b9c4bd', '#cfc6b2', '#c9cfd3'][Math.floor(rnd() * 3)], 205); }
    p.wall(x, y, 128, 2, '#8d897f', 60); if (i % 2 === 0) p.wall(x, y, 2, 128, '#8d897f', 60);
  }, 2));
  M.ribbon = wallMat(facade('#cfc8b8', (p, x, y, i) => {
    p.window(x, y + 26, 128, 62, '#f4f4f1', [['v', 0], ['v', 0.33], ['v', 0.66], ['h', 0.3]]);
    if (rnd() < 0.5) p.wall(x + between(4, 80), y + 50, 38, 38, '#e9ecec', 120);
  }));
  M.fins = wallMat(facade('#d5dde0', (p, x, y) => {
    p.window(x, y + 14, 128, 78, '#c9d6dd', [['h', 0.5]]);
    p.wall(x, y + 96, 128, 32, '#6fa3c4', 110);
    for (let k = 0; k < 4; k++) p.wall(x + k * 32, y, 7, 128, '#e9edee', 235);
  }));
  M.house = wallMat(facade('#ebe6da', (p, x, y, i, j) => {
    if (i % 2 === 0) p.window(x + 44, y + 34, 44, 54, '#f5f3ee', [['v', 0.5]]);
    p.wall(x, y + 116, 128, 12, '#a39c90', 170);
  }, 1.5));
  M.shop = wallMat(facade('#dcdcd8', (p, x, y, i) => {
    p.window(x + 6, y + 34, 116, 84, '#3c4248', i % 4 === 1 ? [['v', 0.5], ['h', 0.2]] : [['v', 0.33], ['v', 0.66]]);
    p.wall(x, y + 4, 128, 22, ['#8f3a34', '#41607f', '#e4e0d6', '#5c5f63'][i % 4], 200);
    p.wall(x, y + 122, 128, 6, '#6b6a68', 180);
  }));
  M.stone = wallMat(facade('#8a5f4e', (p, x, y) => { // паспортный стол: окна и коричневые плиты под ними
    p.wall(x, y + 84, 128, 44, ['#8f6250', '#82584a', '#966a57'][Math.floor(rnd() * 3)], 170); p.wall(x, y, 128, 14, '#5e2f28', 140);
    p.window(x + 6, y + 18, 116, 62, '#eef0f0', [['v', 0.25], ['v', 0.5], ['v', 0.75]]);
    if (rnd() < 0.45) p.wall(x + between(8, 76), y + 88, 34, 24, '#dcdedd', 235);
  }));
  M.hall = wallMat(facade('#b3a68c', (p, x, y) => { // примэрия: камень и высокие окна
    for (let k = 0; k < 5; k++) p.wall(x, y + k * 25.6, 128, 25, `rgb(${between(188, 200)},${between(175, 185)},${between(146, 156)})`, 150);
    p.window(x + 40, y + 28, 48, 72, '#f4f3ef', [['v', 0.5], ['h', 0.3]]); p.wall(x + 34, y + 104, 60, 6, '#c3b698', 205);
  }));
  M.rust = wallMat(facade('#8d8068', (p, x, y, i, j) => { // первый этаж из грубых блоков
    for (let k = 0; k < 6; k++) for (let m = -1; m < 3; m++) { const v = between(-10, 10); p.wall(x + m * 48 + (k % 2) * 24 + 1.5 + 0, y + k * 21.4 + 1.5, 45, 18.5, `rgb(${184 + v},${170 + v},${142 + v})`, between(165, 215)); }
    if (j < 4) p.window(x + 40, y + 24, 48, 66, '#f4f3ef', [['v', 0.5], ['h', 0.3]]);
  }));
  M.tower = wallMat(facade('#2f6fae', (p, x, y, i, j) => { // синяя стеклянная высотка
    const k = between(-14, 14); p.wall(x, y, 128, 128, `rgb(${44 + k},${104 + k},${168 + k})`, 128); const c = p.c, g = c.createLinearGradient(x, y, x + 128, y + 128); g.addColorStop(0, 'rgba(190,225,250,.35)'); g.addColorStop(0.5, 'rgba(20,50,90,.25)'); g.addColorStop(1, 'rgba(120,180,225,.25)'); c.fillStyle = g; c.fillRect(x, y, 128, 128);
    for (const v of [0, 64]) p.wall(x + v, y, 4, 128, '#7fa9cc', 190); p.wall(x, y + 118, 128, 10, '#1f4a78', 160);
  }, 0), { roughness: 0.12, metalness: 0.35, roughnessMap: null });
  { // кирпич театра: вертикальные полосы
    const col = layer(N, N, '#b98262', (c) => {
      for (let y = 0; y < 64; y++) for (let x = 0; x < 32; x++) { const v = between(-16, 16); c.fillStyle = `rgb(${206 + v},${131 + v * 0.8},${95 + v * 0.7})`; c.fillRect(x * 16 + (x % 2), y * 8, 14, 7); }
      grain(c, N, N, 7000, 0.10); streaks(c, N, N, 40, 0.10);
    }), hei = layer(N, N, '#505050', (c) => { for (let y = 0; y < 64; y++) for (let x = 0; x < 32; x++) { c.fillStyle = x % 2 ? '#c8c8c8' : '#969696'; c.fillRect(x * 16 + 1, y * 8, 14, 7); } });
    M.brick = wallMat({ map: texture(col, true), normalMap: texture(normals(hei, 1.6)) }, { roughness: 0.88 });
  }
  // ---- Земля ----
  const ground = (maps, order, o = {}) => {
    const m = new T.MeshStandardMaterial({ ...maps, vertexColors: true, roughness: 0.93, polygonOffset: true, polygonOffsetFactor: -order * 0.5, polygonOffsetUnits: -order * 6, ...o });
    m.onBeforeCompile = (s) => { // крупные пятна и грязь, чтобы плитка не повторялась
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
        float gh(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 9358.5); }
        float gn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(gh(i), gh(i+vec2(1,0)), f.x), mix(gh(i+vec2(0,1)), gh(i+vec2(1,1)), f.x), f.y); }`)
        .replace('#include <map_fragment>', `#include <map_fragment>
        { vec2 q = vMapUv; float a = gn(q*.31)*.5 + gn(q*.97+5.)*.32 + gn(q*2.7)*.18; diffuseColor.rgb *= mix(.84, 1.10, a); diffuseColor.rgb *= mix(vec3(1.), vec3(.89,.87,.84), smoothstep(.45,.95, gn(q*.23+9.)*.6 + gn(q*1.3+2.)*.4)); }`);
    };
    return m;
  };
  {
    M.paver = ground({ map: shot('paver', true, '#a4a2a1'), normalMap: shot('paver_n', false, '#8080ff') }, 5);
    M.path = ground({ map: M.paver.map, normalMap: M.paver.normalMap }, 3.5); // дорожки: выше тротуара, но под асфальтом дорог
    M.walk = ground({ map: shot('walk', true, '#aaa69e') }, 3);
    M.tar = ground({ map: shot('tar', true, '#6e6e6c') }, 4);
    M.lane = ground({ map: M.tar.map }, 3.75); // узкие проезды: под широкими дорогами
    M.yard = ground({ map: M.tar.map }, 0);
    M.grass = ground({ map: shot('grass', true, '#646e38') }, 1);
    M.paint = new T.MeshStandardMaterial({ color: 0xd9d7cf, roughness: 0.9, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -48 });
  }
  M.plain = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.82 });
  M.metal = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.42, metalness: 0.35 });
  M.hedge = new T.MeshStandardMaterial({ vertexColors: true, roughness: 1, map: texture(layer(256, 256, '#3c5524', (c) => { for (let i = 0; i < 5200; i++) { const v = rnd(); c.fillStyle = `rgb(${44 + v * 66},${66 + v * 66},${24 + v * 34})`; c.beginPath(); c.ellipse(rnd() * 256, rnd() * 256, 4, 2.2, rnd() * 6, 0, 6.3); c.fill(); } }), true) });
  M.roof = new T.MeshStandardMaterial({ map: M.tar.map, vertexColors: true, roughness: 0.95 });
  M.slate = skin(new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.9 }), 'd_roof', 2.5, 1.6);
  M.concrete = skin(new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.92 }), 'd_concrete', 1.33, 1.33);
  M.block = M.stucco.clone();
  for (const [m, snow, grit] of [[M.grass, 0.95], [M.walk, 0.6], [M.path, 0.6], [M.paver, 0.3], [M.yard, 0.4, 1], [M.tar, 0.07, 1], [M.lane, 0.14, 1], [M.roof, 0.9], [M.slate, 0.85], [M.hedge, 0.6]]) frost(m, snow, grit);
  skin(M.stucco, 'd_plaster', 6, 6.8); skin(M.block, 'd_stone', 5, 6); skin(M.panel, 'd_concrete', 4, 3.8); skin(M.house, 'd_plaster', 4.8, 6); skin(M.hall, 'd_blocks', 5.5, 5.5); skin(M.ribbon, 'd_plaster', 7, 7);
  return M;
}

// ---------- Сборка: всё с одним материалом и в одной клетке карты — одна сетка ----------
const CELL = 110;
const zone = (x, z) => Math.hypot(x - 130, z + 170) > 330 ? 'f' + (x > 130 ? 1 : 0) + (z > -170 ? 1 : 0) : Math.floor(x / CELL) + '_' + Math.floor(z / CELL); // клетки карты: рисуются и дают тень только ближние
class Builder {
  constructor(mats, cell = zone) { this.mats = mats; this.bins = new Map(); this.zone = cell; }
  bin(mat, x, z) {
    const flat = this.mats[mat] === this.mats.yard, key = mat + (flat ? '' : this.zone(x, z));
    let b = this.bins.get(key);
    if (!b) this.bins.set(key, b = { mat, cell: flat ? '' : this.zone(x, z), pos: [], nor: [], uv: [], col: [] });
    return b;
  }
  tri(b, p, n, uv, c) { if (b.mat === 'tar' || b.mat === 'lane') c = { r: 1, g: 1, b: 1 }; /* асфальт одного оттенка: куски лежат друг на друге, разный цвет давал прямоугольники */ for (let i = 0; i < 3; i++) { b.pos.push(...p[i]); b.nor.push(...n); b.uv.push(...uv[i]); b.col.push(c.r, c.g, c.b); } }
  quad(mat, p, uv, color) { // p: слева снизу, справа снизу, справа сверху, слева сверху — если смотреть снаружи
    const a = p[0], e = p[1], f = p[3], ux = e[0] - a[0], uy = e[1] - a[1], uz = e[2] - a[2], vx = f[0] - a[0], vy = f[1] - a[1], vz = f[2] - a[2];
    let n = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx]; const l = Math.hypot(...n) || 1; n = n.map((k) => k / l);
    const b = this.bin(mat, a[0], a[2]), c = color.isColor ? color : new T.Color(color);
    this.tri(b, [p[0], p[1], p[2]], n, [uv[0], uv[1], uv[2]], c); this.tri(b, [p[0], p[2], p[3]], n, [uv[0], uv[2], uv[3]], c);
  }
  flat(mat, poly, y, color, scale = 0.5) { // горизонтальный многоугольник
    const v = poly.map(([x, z]) => new T.Vector2(x, z)), c = color.isColor ? color : new T.Color(color);
    for (const t of T.ShapeUtils.triangulateShape(v, [])) {
      const [a, e, f] = t.map((i) => poly[i]), up = (e[1] - a[1]) * (f[0] - a[0]) - (e[0] - a[0]) * (f[1] - a[1]) > 0, q = up ? [a, e, f] : [a, f, e];
      this.tri(this.bin(mat, a[0], a[1]), q.map(([x, z]) => [x, y, z]), [0, 1, 0], q.map(([x, z]) => [x * scale, z * scale]), c);
    }
  }
  wall(mat, poly, y0, y1, color, uv = 0.25) { // стены по контуру, простая развёртка в метрах
    poly.forEach((b, i) => { const a = poly[(i || poly.length) - 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]) * uv; this.quad(mat, [[a[0], y0, a[1]], [b[0], y0, b[1]], [b[0], y1, b[1]], [a[0], y1, a[1]]], [[0, y0 * uv], [l, y0 * uv], [l, y1 * uv], [0, y1 * uv]], color); });
  }
  build(scene) {
    for (const b of this.bins.values()) {
      const g = new T.BufferGeometry();
      g.setAttribute('position', new T.Float32BufferAttribute(b.pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(b.nor, 3));
      g.setAttribute('uv', new T.Float32BufferAttribute(b.uv, 2)); g.setAttribute('color', new T.Float32BufferAttribute(b.col, 3));
      const m = new T.Mesh(g, this.mats[b.mat]), ground = /^(yard|paver|path|walk|lane|tar|grass|paint)$/.test(b.mat);
      m.receiveShadow = true; m.castShadow = !ground && !/^f/.test(b.cell); m.matrixAutoUpdate = false;
      if (ground) m.renderOrder = -10 + ['yard', 'grass', 'walk', 'path', 'lane', 'tar', 'paver', 'paint'].indexOf(b.mat);
      scene.add(m);
    }
  }
}
// Местная система координат у стены: u — вправо, y — вверх, w — от стены к зрителю
class Frame {
  constructor(B, x, z, rx, rz) { Object.assign(this, { B, x, z, rx, rz, nx: -rz, nz: rx }); }
  static edge(B, a, b) { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), f = new Frame(B, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (b[0] - a[0]) / l, (b[1] - a[1]) / l); f.len = l; return f; }
  at(u, y, w) { return [this.x + this.rx * u + this.nx * w, y, this.z + this.rz * u + this.nz * w]; }
  xz(u, w) { const p = this.at(u, 0, w); return [p[0], p[2]]; }
  // коробка: u0..u1, y0..y1, w0..w1
  box(u0, u1, y0, y1, w0, w1, color, mat = 'plain', k = 0.25) {
    const P = (u, y, w) => this.at(u, y, w), c = new T.Color(color), q = (p, a, b) => this.B.quad(mat, p, [[0, 0], [a * k, 0], [a * k, b * k], [0, b * k]], c), U = u1 - u0, Y = y1 - y0, W = w1 - w0;
    q([P(u0, y0, w1), P(u1, y0, w1), P(u1, y1, w1), P(u0, y1, w1)], U, Y); q([P(u1, y0, w0), P(u0, y0, w0), P(u0, y1, w0), P(u1, y1, w0)], U, Y);
    q([P(u1, y0, w1), P(u1, y0, w0), P(u1, y1, w0), P(u1, y1, w1)], W, Y); q([P(u0, y0, w0), P(u0, y0, w1), P(u0, y1, w1), P(u0, y1, w0)], W, Y);
    q([P(u0, y1, w1), P(u1, y1, w1), P(u1, y1, w0), P(u0, y1, w0)], U, W); if (y0 > 0.3) q([P(u0, y0, w0), P(u1, y0, w0), P(u1, y0, w1), P(u0, y0, w1)], U, W);
  }
  prism(shape, w0, w1, color, mat = 'plain') { // контур [u,y] против часовой стрелки, вытянутый вглубь
    const c = new T.Color(color), v = shape.map(([u, y]) => new T.Vector2(u, y));
    for (const t of T.ShapeUtils.triangulateShape(v, [])) for (const [w, s] of [[w1, 1], [w0, -1]]) {
      const [a, b, d] = t.map((i) => shape[i]), ccw = (b[0] - a[0]) * (d[1] - a[1]) - (b[1] - a[1]) * (d[0] - a[0]) > 0, q = ccw === (s > 0) ? [a, b, d] : [a, d, b];
      const p0 = this.at(...[q[0][0], q[0][1], w]);
      this.B.tri(this.B.bin(mat, p0[0], p0[2]), q.map(([u, y]) => this.at(u, y, w)), [this.nx * s, 0, this.nz * s], q.map(([u, y]) => [u * 0.25, y * 0.25]), c);
    }
    shape.forEach((b, i) => { const a = shape[(i || shape.length) - 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]) * 0.25, d = (w1 - w0) * 0.25; this.B.quad(mat, [this.at(a[0], a[1], w1), this.at(a[0], a[1], w0), this.at(b[0], b[1], w0), this.at(b[0], b[1], w1)], [[0, 0], [d, 0], [d, l], [0, l]], c); });
  }
  round(u, w, y0, y1, r0, r1, color, sides = 10, mat = 'plain') { // столб
    const c = new T.Color(color);
    for (let i = 0; i < sides; i++) {
      const a = i / sides * Math.PI * 2, b = (i + 1) / sides * Math.PI * 2, P = (t, r, y) => this.at(u + Math.cos(t) * r, y, w - Math.sin(t) * r);
      this.B.quad(mat, [P(a, r0, y0), P(b, r0, y0), P(b, r1, y1), P(a, r1, y1)].reverse().map((_, k, q) => q[[3, 2, 1, 0][k]]), [[0, 0], [1, 0], [1, 1], [0, 1]], c);
      const o = this.at(u, y1, w), p0 = P(a, r1, y1), p1 = P(b, r1, y1), bin = this.B.bin(mat, o[0], o[2]);
      this.B.tri(bin, [o, p0, p1], [0, 1, 0], [[0, 0], [0, 0], [0, 0]], c);
    }
  }
}

export function buildSquare(scene) {
  scene.fog.near = 90; scene.fog.far = 350;
  const M = materials(), B = new Builder(M); seed = 1971327238; // деревья и дома остаются на своих местах
  const square = pairs(D.square), terrace = pairs(D.terrace), roads = D.roads.map(([kind, w, f]) => ({ kind, w, line: pairs(f) })), areas = D.areas.map(([kind, f]) => ({ kind, poly: pairs(f) }));
  bend(roads);
  const pool = areas.find((a) => a.kind === 'fountain').poly;
  const solids = [], circles = []; // через что нельзя пройти
  const solid = (poly, big) => { const X = poly.map((p) => p[0]), Z = poly.map((p) => p[1]); solids.push({ poly, big, box: [Math.min(...X), Math.max(...X), Math.min(...Z), Math.max(...Z)] }); };
  const post = (x, z, r) => circles.push([x, z, r]);
  const lamps = [], shine = (p) => lamps.push(p); // где ночью горят фонари

  // ---------- Земля ----------
  const C0 = (u, w) => new Frame(B, -17.2, -82.9, 0.592, -0.806).xz(u, w);
  B.flat('yard', [[-1500, 760], [1300, 760], [1300, -2900], [-1500, -2900]], 0, new T.Color().setRGB(1.32, 1.26, 1.14), 0.2);
  for (const a of areas) if (a.kind === 'grass') B.flat('grass', a.poly, 0, 0xffffff, 0.35);
  B.flat('grass', [C0(-108, 12), C0(-79, 12), C0(-79, 43), C0(-108, 41)], 0, 0xffffff, 0.35); // под ёлками у дома Бодеску
  // края ленты со стыками «в ус»: на поворотах без ступенек и щелей
  const edges = (line, w) => {
    const p = line.filter((q, i) => !i || Math.hypot(q[0] - line[i - 1][0], q[1] - line[i - 1][1]) >= 0.05), h = w / 2;
    const dir = p.slice(1).map((q, i) => { const l = Math.hypot(q[0] - p[i][0], q[1] - p[i][1]); return [(q[0] - p[i][0]) / l, (q[1] - p[i][1]) / l]; });
    return p.map(([x, z], i) => {
      const a = dir[i - 1] ?? dir[i], b = dir[i] ?? dir[i - 1]; if (!a) return null;
      let mx = -a[1] - b[1], mz = a[0] + b[0]; const l = Math.hypot(mx, mz); if (l < 0.01) { mx = -b[1]; mz = b[0]; } else { mx /= l; mz /= l; }
      const k = h / Math.max(0.5, mx * -b[1] + mz * b[0]), e = !i ? -w * 0.2 : i === p.length - 1 ? w * 0.2 : 0; x += b[0] * e; z += b[1] * e;
      return [[x - mx * k, z - mz * k], [x + mx * k, z + mz * k]];
    }).filter(Boolean);
  };
  const ribbon = (mat, line, w, color, k) => {
    const e = edges(line, w);
    for (let i = 1; i < e.length; i++) B.flat(mat, [e[i - 1][0], e[i][0], e[i][1], e[i - 1][1]], 0, color, k);
  };
  for (const r of roads) if (/primary|secondary|tertiary|residential|unclassified/.test(r.kind)) ribbon('walk', r.line, r.w + 5, 0xffffff, 0.4);
  for (const r of [...roads].sort((a, b) => (b.kind === 'service') - (a.kind === 'service'))) { // сначала дворовые проезды, главные дороги поверх
    if (/footway|path|steps/.test(r.kind)) { const g = r.line.some(([x, z]) => x > 150 && x < 460 && z < -85 && z > -345); ribbon(g ? 'path' : 'walk', r.line, g ? 3.2 : r.w, g ? new T.Color().setRGB(1.12, 0.78, 0.72) : 0xf2ece2, 0.4); }
    else if (r.kind === 'pedestrian') ribbon('path', r.line, r.w, 0xffffff, 0.5);
    else ribbon(r.kind === 'service' || r.w <= 6 ? 'lane' : 'tar', r.line, r.w, r.kind === 'service' ? 0xdedede : 0xffffff, 0.2);
  }
  for (const a of areas) if (a.kind === 'parking') B.flat('tar', a.poly, 0, 0xe6e6e6, 0.2);
  for (const r of roads) if (/primary|tertiary|residential/.test(r.kind)) for (let i = 1; i < r.line.length; i++) { // разметка
    const f = Frame.edge(B, r.line[i - 1], r.line[i]);
    for (let u = -f.len / 2 + 1; u < f.len / 2 - 2; u += 6) B.flat('paint', [f.xz(u, -0.07), f.xz(u + 2.6, -0.07), f.xz(u + 2.6, 0.07), f.xz(u, 0.07)], 0, 0xffffff);
  }
  // Театр стоит вдоль площади, поэтому его система координат общая для всего центра: u — вдоль, w — от театра
  const C = new Frame(B, -17.2, -82.9, 0.592, -0.806);
  B.flat('paver', square, 0, 0xffffff);
  B.flat('paver', [C.xz(-80, 48.2), C.xz(136, 48.2), C.xz(136, 53.4), C.xz(-80, 53.4)], 0.012, new T.Color().setRGB(1.12, 0.74, 0.68)); // розовая дорожка вдоль площади
  B.flat('tar', [C.xz(-77, 40), C.xz(-39, 40), C.xz(-39, 48.2), C.xz(-77, 48.2)], 0.008, 0xffffff, 0.2);
  B.flat('walk', [C.xz(-40, 6), C.xz(46, 6), C.xz(46, 47.4), C.xz(-40, 47.4)], 0, 0xf4f0ea, 0.4); // двор перед театром
  for (let k = 0; k < 9; k++) { const f = C, u = -190 + k * 38, w = 62 + (k % 3) * 6, ring = []; for (let i = 0; i < 14; i++) ring.push(f.xz(u + Math.cos(i / 7 * Math.PI) * 0.36, w + Math.sin(i / 7 * Math.PI) * 0.36)); if (inside(square, ...f.xz(u, w))) B.flat('plain', ring, 0.012, 0x4a4643); }

  // ---------- Надписи ----------
  const words = ['MOLDTELECOM', 'PATRIA', 'UNIC', 'TEATRUL NAȚIONAL „Vasile Alecsandri”', 'CASA', 'FARMACIE', 'CAFENEA', 'CENTRUL MULTIFUNCȚIONAL BĂLȚI', 'FLORI', 'PÂINE CALDĂ', 'TEATRUL · AFIȘ', 'KVAS', 'NORTH', 'Mir', 'PATRIA MALL', 'STAR KEBAB', 'BANCĂ', 'TELEFOANE', 'BIJUTERII', 'COSMETICE', 'ELECTRONICE', 'HAINE', 'BOMBA', 'bonus', 'JYSK', 'HI-TECH', 'darwin', 'ELECTROCASNICE', 'moldcell', 'PIAȚA CENTRALĂ', 'OLIVA', 'RISTORANTE', 'PIZZA E PASTA FRESCA', 'ШКОЛА №6', 'HOT-DOG'];
  const wide = [];
  const board = layer(1024, 3072, '#fff', (c) => words.forEach((s, i) => {
    const y = i * 85; c.clearRect(0, y, 1024, 85);
    c.fillStyle = ['', '', '', '#b3202a', '#c0562f', '#1f7a45', '#5a3a26', '#1c3f94', '#8c2f6b', '#b5762a', '#d9b72c', '#a8332c', '', '', '#3c4043', '#c8102e', '#e9e9e4', '#141414', '#2b1416', '#171a1c', '#15171a', '#24303c', '#b5121f', '', '#1b3a8c', '#c3202b', '#15171a', '#b5121f', '#3d2468', '#f1ecdf', '#17191b', '#17191b', '#17191b', '', '#c3202b'][i] || 'rgba(0,0,0,0)'; c.fillRect(0, y, 1024, 85);
    c.fillStyle = ['#e9eef2', '#2b63c4', '#e23a30'][i] ?? ({ 10: '#3a2a10', 13: '#d3222a', 16: '#1c2d6b', 17: '#ff8a1c', 18: '#e8c98a', 23: '#0f6b62', 29: '#c3202b', 30: '#cfc4e6', 31: '#cfc4e6', 32: '#cfc4e6', 33: '#b39c5e' }[i] ?? '#fff'); c.textAlign = 'center'; c.textBaseline = 'middle';
    c.font = i === 13 ? 'italic bold 80px Georgia, serif' : i === 3 ? 'bold 50px Georgia, serif' : 'bold 74px Arial, sans-serif'; c.fillText(s, 512, y + 45, 990); wide[i] = Math.min(1, c.measureText(s).width / 1024 + 0.07) / 2;
  }));
  M.sign = new T.MeshStandardMaterial({ map: texture(board, true, true), transparent: true, alphaTest: 0.4, vertexColors: true, roughness: 0.6, side: T.DoubleSide });
  const sign = (f, i, u0, u1, y0, y1, w) => { // надпись не сплющивается: берём из картинки столько фона, сколько нужно по ширине
    const k = Math.min(0.5, Math.max(wide[i], (u1 - u0) / (y1 - y0) * 84 / 2048)), v0 = 1 - (i * 85 + 84) / 3072, v1 = 1 - (i * 85 + 1) / 3072;
    B.quad('sign', [f.at(u0, y0, w), f.at(u1, y0, w), f.at(u1, y1, w), f.at(u0, y1, w)], [[0.5 - k, v0], [0.5 + k, v0], [0.5 + k, v1], [0.5 - k, v1]], 0xffffff);
  };

  // ---------- Дома ----------
  const busy = roads.filter((r) => r.kind === 'pedestrian');
  const lively = (x, z) => Math.hypot(x - 235, z + 355) < 40 || edgeDistance(square, x, z) < 26 || busy.some((r) => edgeDistance(r.line, x, z, true) < 20); // первые этажи с витринами
  const tones = { // цвета с фотографий: известняк центра, серый бетон панелек, штукатурка частных домов
    block: [0xd6bfa4, 0xcdb89c, 0xdac8ae, 0xc8b7a0], stucco: [0xd9ccb4, 0xcfc6b4, 0xdcd4c4, 0xc9bda8], panel: [0xced0ce, 0xc4c6c5, 0xd6d5cf, 0xbfc3c4], house: [0xcfc4b0, 0xc2b9aa, 0xd8d0c0, 0xb9b2a6, 0xd2c8b6] };
  const roofs = [0x77746f, 0x6c6a66, 0x807c75, 0x64635f, 0x77746f, 0x6a3830, 0x85817a, 0x704438];
  const FL = { block: 3.4, stone: 3.3, stucco: 3.4, panel: 2.85, ribbon: 3.5, fins: 3.6, house: 3.0 };
  const redone = new Set([62, 129, 175, 249, 302]), drawHouse = ([type, floors, flat], id) => { // redone — дома с фотографий, нарисованы отдельно
    const poly = pairs(flat), cx = poly.reduce((s, p) => s + p[0], 0) / poly.length, cz = poly.reduce((s, p) => s + p[1], 0) / poly.length, d = Math.hypot(cx, cz), close = d < 150 || Math.hypot(cx - 190, cz + 330) < 95;
    if (type === 'pergola') return;
    solid(poly, true);
    if (type === 'theatre' || type === 'unic' || type === 'skip' || type === 'patria' || type === 'primaria' || type === 'clopot' || type === 'bomba' || type === 'market' || type === 'moldcell' || type === 'school' || type === 'oliva') return;
    const mat = type === 'stucco' && floors >= 3 ? 'block' : { cath: 'stucco', block: 'block', pass: 'stone', kiosks: 'house', patria: 'ribbon', telecom: 'ribbon', bodescu: 'stucco' }[type] ?? type, fh = FL[mat], base = type === 'pass' ? 1.9 : type === 'patria' ? 5 : type === 'house' ? 0.35 : 0.7;
    const color = new T.Color(type === 'cath' ? 0xf0e0b4 : type === 'block' ? 0xdfc8ac : type === 'bodescu' ? 0xf0a2b4 : type === 'pass' ? 0xffffff : type === 'kiosks' ? [0x17191b, 0x231517, 0x1c1f22, 0xdedbd3][id % 4] : type === 'telecom' ? 0xf2ead8 : type === 'patria' ? 0xe9e9e4 : tones[mat][Math.floor(rnd() * tones[mat].length)]);
    const row1 = floors === 1 && close && poly.some((p) => edgeDistance(square, p[0], p[1]) < 14), shops = floors > 1 && close && type !== 'bodescu' && type !== 'patria' && type !== 'pass' && type !== 'block', low = shops ? 4 : row1 ? 3.4 : base, h = row1 ? 4.1 : low + (floors - (shops ? 1 : 0)) * fh * (type === 'patria' ? 0.5 : 1) + (type === 'house' ? 0.25 : 0.5), row = Math.floor(rnd() * 4), roofed = type === 'house' && poly.length <= 6 && !row1;
    poly.forEach((b, i) => {
      const a = poly[(i || poly.length) - 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l < 0.05) return;
      const bay = mat === 'ribbon' || mat === 'fins' ? 3.6 : mat === 'house' ? 2.4 : 3, n = l < 1.9 ? 0 : Math.max(1, Math.round(l / bay)), u0 = Math.floor(rnd() * 4) / 4, u1 = n ? u0 + n / 4 : u0 + 0.01, v0 = row / 4, v1 = v0 + (h - low) / fh / 4;
      if (row1) B.quad('plain', [[a[0], low, a[1]], [b[0], low, b[1]], [b[0], h, b[1]], [a[0], h, a[1]]], [[0, 0], [0, 0], [0, 0], [0, 0]], color);
      else B.quad(mat, [[a[0], low, a[1]], [b[0], low, b[1]], [b[0], h, b[1]], [a[0], h, a[1]]], [[u0, v0], [u1, v0], [u1, v1], [u0, v1]], color);
      if (low > 0) {
        const mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2, open = shops && n && lively(mx, mz) || type === 'patria' || row1 && n;
        if (open) B.quad('shop', [[a[0], 0, a[1]], [b[0], 0, b[1]], [b[0], low, b[1]], [a[0], low, a[1]]], [[u0, 0], [u0 + Math.max(1, Math.round(l / 4)) / 4, 0], [u0 + Math.max(1, Math.round(l / 4)) / 4, 0.25], [u0, 0.25]], 0xffffff);
        else if (shops) B.quad(mat, [[a[0], 0, a[1]], [b[0], 0, b[1]], [b[0], low, b[1]], [a[0], low, a[1]]], [[u0, 0.0], [u1, 0.0], [u1, 0.25], [u0, 0.25]], color);
        else B.quad('plain', [[a[0], 0, a[1]], [b[0], 0, b[1]], [b[0], low, b[1]], [a[0], low, a[1]]], [[0, 0], [0, 0], [0, 0], [0, 0]], 0x8b867d);
      }
      if (close && l > 0.6 && !roofed) { // карниз и пояс над витринами
        const f = Frame.edge(B, a, b), e = l / 2 + 0.2;
        f.box(-e, e, h - 0.3, h + 0.35, -0.3, 0.28, type === 'telecom' ? 0x9d9484 : 0xece8df);
        if (shops) f.box(-e, e, low - 0.12, low + 0.16, -0.1, 0.24, 0xe6e2d8);
      }
      if (close && n > 2 && mat === 'panel' && rnd() < 0.8) { const f = Frame.edge(B, a, b); for (let k = 0; k < n / 2; k++) f.box(...((u) => [u, u + 0.85])(between(-l / 2 + 1, l / 2 - 2)), ...((y) => [y, y + 0.6])(low + fh * Math.floor(rnd() * (floors - 1)) + 0.4), 0, 0.36, 0xdedfdd); } // кондиционеры
    });
    if (roofed && poly.length >= 4) { // двускатная или шатровая крыша
      const v = poly.map((p) => [p[0] - cx, p[1] - cz]); let li = 0, best = 0;
      v.forEach((p, i) => { const q = v[(i || v.length) - 1], l = Math.hypot(p[0] - q[0], p[1] - q[1]); if (l > best) { best = l; li = i; } });
      const q = v[(li || v.length) - 1], rx = (v[li][0] - q[0]) / best, rz = (v[li][1] - q[1]) / best, U = v.map((p) => p[0] * rx + p[1] * rz), W = v.map((p) => -p[0] * rz + p[1] * rx);
      const f = new Frame(B, cx, cz, rx, rz), a = Math.min(...U) - 0.35, b = Math.max(...U) + 0.35, s = Math.min(...W) - 0.35, t = Math.max(...W) + 0.35, m = (s + t) / 2, k = Math.min((t - s) * 0.36, 3.2), y = h - 0.1, hip = Math.min((t - s) / 2, (b - a) / 2.4), c = roofs[id % roofs.length];
      const uv = (w, z) => [[0, 0], [w, 0], [w, z], [0, z]], R = [f.at(a + hip, y + k, m), f.at(b - hip, y + k, m)];
      B.quad('slate', [f.at(a, y, t), f.at(b, y, t), R[1], R[0]], uv((b - a) / 5, 1), c); B.quad('slate', [f.at(b, y, s), f.at(a, y, s), R[0], R[1]], uv((b - a) / 5, 1), c);
      B.quad('slate', [f.at(b, y, t), f.at(b, y, s), R[1], R[1]], uv(1, 1), c); B.quad('slate', [f.at(a, y, s), f.at(a, y, t), R[0], R[0]], uv(1, 1), c);
    } else B.flat('roof', poly, h - 0.02, type === 'bodescu' ? 0x9a5145 : type === 'cath' ? 0xc4c9cc : 0xb5b2ac, 0.2);
    if (close && floors >= 3 && !roofed) for (let k = 0; k < 3; k++) { const x = cx + between(-6, 6), z = cz + between(-6, 6); if (inside(poly, x, z)) new Frame(B, x, z, 1, 0).box(-0.9, 0.9, h, h + 1.6, -0.7, 0.7, 0xa8a196); }
    if (type === 'kiosks') { // вывески магазинчиков в сторону площади
      const v = poly.map(([x, z]) => [(x + 17.2) * 0.592 - (z + 82.9) * 0.806, (x + 17.2) * 0.806 + (z + 82.9) * 0.592]), w0 = Math.min(...v.map((p) => p[1])), u0 = Math.min(...v.map((p) => p[0])), u1 = Math.max(...v.map((p) => p[0]));
      if (w0 < 92) { const f = new Frame(B, ...C.xz((u0 + u1) / 2, w0 - 0.1), -C.rx, -C.rz), h2 = (u1 - u0) / 2 - 0.5; let k = id; for (let u = -h2; u < h2 - 4; u += 7.4, k++) { const c = [0x141414, 0x2b1416, 0xe6e3dc, 0x15171a, 0x24303c][k % 5]; f.box(u, u + 7, 3.1, 4.3, 0, 0.7, c); sign(f, [17, 18, 5, 20, 19, 21][k % 6], u + 1, u + 6, 3.3, 4.1, 0.73); f.box(u, u + 0.25, 0, 3.1, 0, 0.6, c); } }
    }
    if (type === 'telecom') {
      const f = Frame.edge(B, poly[3], poly[4]);
      f.box(-f.len / 2, f.len / 2, 0.02, 0.5, 0, 0.5, 0x2a63b4); f.box(-f.len / 2, f.len / 2, 3.3, 4.2, 0, 2.2, 0x1f57ae);
      for (let u = -f.len / 2 + 1; u < f.len / 2; u += 7) f.box(u, u + 1.1, 0, 3.4, 0, 0.7, 0x2a63b4);
      sign(f, 0, -11, 11, h + 0.5, h + 2.7, -0.6); f.box(-11, 11, h + 0.35, h + 0.5, -0.8, -0.6, 0x55595e);
      const m = new Frame(B, cx, cz, 1, 0); for (const [u, w] of [[-0.5, -0.5], [0.5, -0.5], [0, 0.6]]) m.box(u - 0.06, u + 0.06, h, h + 9, w - 0.06, w + 0.06, 0xc3c7ca, 'metal'); for (let y = 1; y < 9; y += 1.3) m.box(-0.6, 0.6, h + y, h + y + 0.07, -0.55, 0.6, 0xb8bcc0, 'metal'); m.box(-0.9, 0.9, h + 7.6, h + 9, -0.7, 0.8, 0xe4e6e7);
    }
    if (type === 'bodescu') {
      const f = Frame.edge(B, poly[12], poly[13]), W = 0xfaf6ee;
      f.box(-5, 5, 0, 0.5, 0, 2.6, 0xb9b3a8);
      for (let k = 0; k < 6; k++) f.round(-4.4 + k * 1.76, 1.9, 0.5, 4.1, 0.24, 0.2, W);
      f.box(-5, 5, 4.1, 4.7, 0, 2.5, W); for (let k = 0; k < 6; k++) f.box(-4.6 + k * 1.76, -4.2 + k * 1.76, 4.7, h, 0, 0.3, W);
      f.box(-5, 5, 4.7, 4.85, 0, 2.6, W); for (let u = -4.9; u < 5; u += 0.34) f.box(u, u + 0.1, 4.85, 5.5, 2.4, 2.5, W); f.box(-5, 5, 5.5, 5.62, 2.36, 2.54, W);
      for (let k = 0; k < 4; k++) f.box(-6 - k * 0.4, 6 + k * 0.4, 0, 0.5 - k * 0.13, 2.6 + k * 0.35, 2.95 + k * 0.35, 0xb9b3a8);
      f.prism([[-5.6, h + 0.3], [5.6, h + 0.3], [2.2, h + 1.5], [1.4, h + 2.6], [-1.4, h + 2.6], [-2.2, h + 1.5]], -0.4, 0.4, W);
      const c = f.at(0, h + 1.6, 0.42); for (let k = 0; k < 16; k++) { const a = k / 8 * Math.PI, b = (k + 1) / 8 * Math.PI, P = (t) => f.at(Math.cos(t) * 0.75, h + 1.6 + Math.sin(t) * 0.75, 0.42); B.tri(B.bin('plain', c[0], c[2]), [c, P(a), P(b)], [f.nx, 0, f.nz], [[0, 0], [0, 0], [0, 0]], new T.Color(0xe7ecef)); }
      f.box(-0.04, 0.04, h + 1.6, h + 2.2, 0.43, 0.46, 0x222222); f.box(0, 0.42, h + 1.56, h + 1.64, 0.43, 0.46, 0x222222);
    }
  };
  D.buildings.forEach((b, id) => { const keep = B.bins; if (redone.has(id)) B.bins = new Map(); drawHouse(b, id); B.bins = keep; if (id === 129 || id === 302) solids.pop(); });

  // ---------- Театр ----------
  {
    const poly = pairs(D.buildings.find((b) => b[0] === 'theatre')[2]), H = 15.6, W = 0xe9e5dc, K = -6, white = 0xf1eee7, slate = 0x3c3d40;
    B.wall('brick', poly, 0, H, 0xffffff, 0.24); B.flat('roof', poly, H - 0.02, 0xb5b2ac, 0.2);
    poly.forEach((b, i) => { const a = poly[(i || poly.length) - 1]; if (Math.hypot(b[0] - a[0], b[1] - a[1]) < 0.6) return; const f = Frame.edge(B, a, b); f.box(-f.len / 2 - 0.15, f.len / 2 + 0.15, H - 0.15, H + 0.45, -0.35, 0.22, W); });
    C.box(-27.4, -26.2, 4.2, H, 0, 0.45, W);
    // ряд окон на террасе и двери
    C.box(-22, 27, 4.2, 4.6, 0, 0.5, W); C.box(-22, 27, 7.7, 8.3, 0, 0.5, W);
    for (let u = -21.6; u < 27; u += 3.3) { if (u > K - 4.2 && u < K + 2) continue; C.box(u, u + 0.5, 4.2, 8, 0, 0.6, W); if (Math.round(u / 3.3) % 2) B.quad('ribbon', [C.at(u + 0.5, 4.6, 0.42), C.at(u + 3.3, 4.6, 0.42), C.at(u + 3.3, 7.7, 0.42), C.at(u + 0.5, 7.7, 0.42)], [[0.02, 0.33], [0.24, 0.33], [0.24, 0.43], [0.02, 0.43]], 0xffffff); }
    C.box(K - 3, K + 3, 4.2, 7.7, 0, 0.5, 0xb08a4c); for (let k = 0; k < 6; k++) C.box(K - 2.95 + k, K - 2.05 + k, 4.4, 7.3, 0.5, 0.56, 0x9a7539); for (const u of [K - 1, K + 1]) C.box(u - 0.04, u + 0.04, 5.2, 6.2, 0.56, 0.64, 0xe5c36a, 'metal');
    // козырёк с вывеской
    C.box(K - 16, K + 18, 8.3, 9.9, 0.2, 2.6, 0xffffff, 'brick', 0.24); C.box(K - 16.2, K + 18.2, 9.9, 10.15, 0.1, 2.8, W); C.box(K - 16.2, K + 18.2, 8.1, 8.3, 0.1, 2.8, W);
    C.box(K - 11.2, K + 11.2, 8.25, 9.95, 2.6, 2.8, 0xb3202a); sign(C, 3, K - 11, K + 11, 8.3, 9.9, 2.83);
    // узкие окна с тёмными «колокольнями» справа
    for (let k = 0; k < 3; k++) { const u = 14.6 + k * 4.4; C.prism([[u, 14.3], [u + 0.9, 12.6], [u + 2.1, 12.6], [u + 3, 14.3], [u + 3, 14.9], [u + 2.4, 14.9], [u + 2.3, 14.3], [u + 0.7, 14.3], [u + 0.6, 14.9], [u, 14.9]], 0, 0.6, slate); C.box(u + 1.25, u + 1.75, 9.4, 12.6, 0, 0.5, slate); C.box(u + 3, u + 4.2, 8.3, 14.9, 0, 0.35, W); C.box(u + 3.15, u + 4.05, 9.4, 12.2, 0.3, 0.42, 0x5b6c79, 'metal'); C.box(u + 3.15, u + 4.05, 13, 14.5, 0.3, 0.42, 0x4a4d50); }
    // башня сцены: кирпич и белые «рога» со всех четырёх сторон, стоит в глубине крыши
    { const c = 0xd9d6ce, m = -36, notch = (w) => [[-w, H - 0.5], [w, H - 0.5], [w, 27.6], [w * 0.62, 28.4], [w * 0.36, 25.4], [-w * 0.36, 25.4], [-w * 0.62, 28.4], [-w, 27.6]];
      C.box(K - 8.2, K + 8.2, H, 25.6, m - 7.2, m + 7.2, 0xffffff, 'brick', 0.24);
      const side = (u, w, rx, rz, k) => { const f = new Frame(B, ...C.xz(u, w), rx, rz); f.prism(notch(k), -0.6, 0.6, c); f.box(-k * 0.4, k * 0.4, H, 24.4, 0.6, 0.9, 0xffffff, 'brick', 0.24); };
      side(K, m + 7.6, C.rx, C.rz, 9); side(K, m - 7.6, -C.rx, -C.rz, 9); side(K + 8.6, m, -C.nx, -C.nz, 7.8); side(K - 8.6, m, C.nx, C.nz, 7.8);
      C.box(-20, -12, H, H + 3, -24, -17, 0xd9d6ce); C.box(12, 19, H, H + 2.4, -30, -22, 0xc7c3ba); C.B.flat('roof', [C.xz(-26, -47), C.xz(26, -47), C.xz(26, -1), C.xz(-26, -1)], H + 0.02, 0xd8d8d6, 0.2);
      for (const w of [-14, -24]) { const f = new Frame(B, ...C.xz(28.2, w), -C.nx, -C.nz); f.prism([[-2.6, 0], [2.6, 0], [2.6, 18.4], [1.2, 19.2], [0.4, 17], [-0.4, 17], [-1.2, 19.2], [-2.6, 18.4]], -1.2, 0.6, c); }
    }
    // скульптура «Театр»: тёмные фигуры и щиты
    for (const s of [-1, 1]) { C.box(K + s * 3.7 - 0.4, K + s * 3.7 + 0.4, 10.2, 14, 0, 0.5, W); C.prism([[K + s * 3 - 1.6, 13.6], [K + s * 3 + 1.6, 13.6], [K + s * 3 + 1.2, 14.1], [K + s * 3 - 1.2, 14.1]], 0, 0.8, slate); }
    const bronze = 0x2c2d2d; for (let k = 0; k < 9; k++) { const u = K - 3 + k * 0.72, t = between(14.2, 16.4); C.prism([[u, between(10.6, 11.6)], [u + 0.5, 10.7], [u + 0.62, t], [u - 0.1, t - between(0.2, 0.9)]], 0.2, between(0.5, 0.9), bronze, 'metal'); }
    for (let k = 0; k < 4; k++) { const u = K - 2.2 + k * 1.5, y = 11 + (k % 2) * 0.35; C.round(u, 1.05, y, y + 2.5, 0.5, 0.26, bronze, 8, 'metal'); C.round(u, 1.05, y + 2.5, y + 2.8, 0.15, 0.24, bronze, 8, 'metal'); C.round(u, 1.05, y + 2.8, y + 3.2, 0.24, 0.12, bronze, 8, 'metal'); C.box(u - 0.62, u + 0.62, y + 1.9, y + 2.25, 0.85, 1.25, bronze, 'metal'); }
    for (const s of [-1, 1]) for (let k = 0; k < 5; k++) C.prism([[K + s * 2.6, 11.4 + k * 0.3], [K + s * 2.6, 11.55 + k * 0.3], [K + s * 5.1, 12.3 + k * 0.42], [K + s * 5.1, 12.2 + k * 0.42]].slice()[s > 0 ? 'slice' : 'reverse'](), 0.5, 0.65, bronze, 'metal');
    // террасу убрали: тут проезд по дворовой дороге
    for (const [u0, u1, w] of [[-36, -20, 21], [9, 24, 21], [28, 42, 21], [-34, -18, 36]]) { // белые клумбы
      const m = C.xz((u0 + u1) / 2, w + 1.3); if (Math.hypot(m[0] + 8, m[1] + 34) < 10) continue; // эта стояла на дороге
      C.box(u0, u1, 0, 0.55, w, w + 2.6, 0xe5e1d8); C.box(u0 + 0.2, u1 - 0.2, 0.55, 0.58, w + 0.2, w + 2.4, 0x3b3226); solid([C.xz(u0, w + 2.6), C.xz(u1, w + 2.6), C.xz(u1, w), C.xz(u0, w)]);
    }
    // памятник Василе Александри: бюст на постаменте
    const [mu, mw] = [17, 27.5]; C.box(mu - 1.6, mu + 1.6, 0, 0.25, mw - 1.6, mw + 1.6, 0x8f8b86); C.box(mu - 0.62, mu + 0.62, 0.25, 0.7, mw - 0.62, mw + 0.62, 0x7b4a42); C.box(mu - 0.42, mu + 0.42, 0.7, 2.7, mw - 0.42, mw + 0.42, 0x8a544a); C.box(mu - 0.55, mu + 0.55, 2.7, 2.85, mw - 0.55, mw + 0.55, 0x7b4a42);
    const bust = new T.Group(), br = new T.MeshStandardMaterial({ color: 0x4a3b2a, roughness: 0.45, metalness: 0.6 }), add = (g, x, y, z, sx, sy, sz) => { const m = new T.Mesh(g, br); m.position.set(x, y, z); m.scale.set(sx, sy, sz); m.castShadow = true; bust.add(m); }, ball = new T.SphereGeometry(1, 16, 12);
    add(ball, 0, 0.18, 0, 0.44, 0.34, 0.25); add(new T.CylinderGeometry(0.13, 0.17, 0.3, 12), 0, 0.52, 0, 1, 1, 1); add(ball, 0, 0.8, 0.02, 0.18, 0.25, 0.21); add(ball, 0, 0.62, 0.14, 0.13, 0.14, 0.11); add(ball, 0, 0.8, 0.22, 0.035, 0.06, 0.05); add(ball, 0, 0.71, 0.2, 0.1, 0.03, 0.05);
    bust.position.set(...C.at(mu, 2.85, mw)); bust.rotation.y = Math.atan2(C.nx, C.nz); scene.add(bust); post(...C.xz(mu, mw), 1.3);
    // афиша
    C.box(-24.5, -21.5, 0, 0.5, 40, 40.8, 0xe5e1d8); C.box(-24.2, -21.8, 0.5, 3.1, 40.3, 40.45, 0xe9dfc8); sign(C, 10, -24.1, -21.9, 2.4, 3, 40.47); C.box(-24.7, -24.2, 0.5, 3.3, 40.3, 40.5, 0xe0b81f); C.box(-21.8, -21.3, 0.5, 3.3, 40.3, 40.5, 0xc63a2c); solid([C.xz(-24.7, 40.8), C.xz(-21.3, 40.8), C.xz(-21.3, 40), C.xz(-24.7, 40)]);
  }

  const potted = [], fixed = []; // кусты в вазонах и ёлки у паспортного стола
  // ---------- Фонтан ----------
  const px = pool.reduce((s, p) => s + p[0], 0) / 4, pz = pool.reduce((s, p) => s + p[1], 0) / 4;
  {
    solid(pool);
    pool.forEach((b, i) => { const a = pool[(i || 4) - 1], f = Frame.edge(B, a, b), e = f.len / 2; f.box(-e, e, 0, 0.62, -0.5, 0, 0x9c9184); f.box(-e, e, 0.62, 0.72, -0.62, 0.08, 0xb9aea0); for (let u = -e + 1.2; u < e; u += 1.2) f.box(u, u + 0.03, 0, 0.62, 0, 0.012, 0x6f665c); });
    const hei = layer(256, 256, '#808080', (c) => { for (let i = 0; i < 260; i++) { const x = rnd() * 256, y = rnd() * 256, r = between(8, 26), v = rnd() < 0.5 ? 255 : 0; for (const ox of [-256, 0, 256]) for (const oy of [-256, 0, 256]) { const g = c.createRadialGradient(x + ox, y + oy, 0, x + ox, y + oy, r); g.addColorStop(0, `rgba(${v},${v},${v},.28)`); g.addColorStop(1, `rgba(${v},${v},${v},0)`); c.fillStyle = g; c.fillRect(x + ox - r, y + oy - r, r * 2, r * 2); } } });
    const nm = texture(normals(hei, 4)); nm.repeat.set(1, 1);
    M.water = new T.MeshStandardMaterial({ color: 0x2f8f96, roughness: 0.06, metalness: 0.05, normalMap: nm, normalScale: new T.Vector2(0.5, 0.5) });
    const g = new T.BufferGeometry(), q = [pool[0], pool[1], pool[2], pool[0], pool[2], pool[3]];
    g.setAttribute('position', new T.Float32BufferAttribute(q.flatMap(([x, z]) => [x, 0.42, z]), 3)); g.setAttribute('normal', new T.Float32BufferAttribute(q.flatMap(() => [0, 1, 0]), 3)); g.setAttribute('uv', new T.Float32BufferAttribute(q.flatMap(([x, z]) => [x * 0.22, z * 0.22]), 2));
    const water = new T.Mesh(g, M.water); water.material.side = T.DoubleSide; water.receiveShadow = true; scene.add(water);
    water.onBeforeRender = () => { const t = performance.now() / 1000; nm.offset.set(t * 0.02 % 1, t * 0.031 % 1); jets.uniforms.t.value = t; };
    const f = new Frame(B, px, pz, 1, 0), R = 5.4, S = 22;
    for (let i = 0; i < S; i++) {
      const a = i / S * Math.PI * 2, b = (i + 1) / S * Math.PI * 2, P = (t, r) => [px + Math.cos(t) * r, pz - Math.sin(t) * r], e = Frame.edge(B, P(a, R), P(b, R)), h = e.len / 2 + 0.03;
      e.box(-h, h, 1.25, 1.6, -0.35, 0.05, 0xe9f0f2); e.box(-h, h, 2.75, 2.98, -0.35, 0.08, 0xf2f7f8); e.box(-h, h, 1.6, 2.75, -0.2, -0.1, 0x33485c); e.box(-0.11, 0.11, 1.6, 2.75, -0.15, 0.07, 0xeaf2f4);
      for (let k = -2; k <= 2; k++) if (k) e.box(k * 0.26 - 0.03, k * 0.26 + 0.03, 1.66, 2.68, -0.1, -0.03, 0xb9ccd6); for (const y of [1.95, 2.35]) e.box(-h, h, y, y + 0.05, -0.1, -0.03, 0xb9ccd6);
      if (i % 4 === 0) { const l = Frame.edge(B, P(a - 0.12, R - 0.2), P(a + 0.12, R - 0.2)); l.prism([[-0.75, 0], [0.75, 0], [0.55, 1.3], [-0.55, 1.3]], -0.9, 0.5, 0x77736e); }
    }
    B.flat('plain', Array.from({ length: 22 }, (_, i) => [px + Math.cos(i / 11 * Math.PI) * 5.2, pz + Math.sin(i / 11 * Math.PI) * 5.2]), 2.6, 0x35524f);
  }
  const jets = new T.ShaderMaterial({ // струи: капли летят по дуге
    transparent: true, depthWrite: false, uniforms: { t: { value: 0 } },
    vertexShader: 'attribute vec4 a; attribute vec3 v; uniform float t; varying float o; void main(){ float k = fract(t / a.w + a.x), s = k * a.w; vec3 p = position + v * s; p.y -= 4.9 * s * s; o = (1. - k * .5) * .5; vec4 m = modelViewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * m; gl_PointSize = a.y * (60. + 160. * k) / max(1., -m.z); }',
    fragmentShader: 'varying float o; void main(){ float d = length(gl_PointCoord - .5); if (d > .5) discard; gl_FragColor = vec4(.93, .97, 1., o * smoothstep(.5, .1, d)); }'
  });
  {
    const pos = [], a = [], v = [];
    for (let j = 0; j < 13; j++) { const mid = j === 0, an = j / 12 * Math.PI * 2, r = mid ? 0 : 3.6, up = mid ? 13.5 : 6.4; for (let i = 0; i < (mid ? 420 : 40); i++) { pos.push(px + Math.cos(an) * r, 2.7, pz + Math.sin(an) * r); const u = up * between(0.94, 1.02); v.push(between(-0.5, 0.5) - (mid ? 0 : Math.cos(an) * 1.5), u, between(-0.5, 0.5) - (mid ? 0 : Math.sin(an) * 1.5)); a.push(rnd(), between(0.6, 1.3), 0, u / 4.9); } }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('a', new T.Float32BufferAttribute(a, 4)); g.setAttribute('v', new T.Float32BufferAttribute(v, 3));
    const p = new T.Points(g, jets); p.frustumCulled = false; scene.add(p);
  }

  // ---------- «Патрия»: белый объём над магазинами, сзади бежевый зал бывшего кинотеатра ----------
  {
    const poly = pairs(D.buildings.find((b) => b[0] === 'patria')[2]), f = Frame.edge(B, poly[3], poly[4]), L = f.len / 2, white = 0xe3e5e4, blue = 0x2c4d74;
    const hall = [poly[1], f.xz(-L, -9), f.xz(L, -9), poly[0]]; if (hall.reduce((a, b, i) => a + hall[(i || 4) - 1][0] * b[1] - b[0] * hall[(i || 4) - 1][1], 0) > 0) hall.reverse();
    B.wall('plain', hall, 0, 13.6, 0xb9a989); B.flat('roof', hall, 13.6, 0xb5b2ac, 0.2);
    hall.forEach((b, i) => { const e = Frame.edge(B, hall[(i || 4) - 1], b), n = Math.round(e.len / 1.35); for (let k = 0; k < n; k++) { const u = -e.len / 2 + (k + 0.12) * e.len / n; e.box(u, u + e.len / n * 0.74, 5, 13.9, 0, 0.4, k % 7 === 3 ? 0xc3b392 : 0xcdbd9c); } e.box(-e.len / 2, e.len / 2, 0, 5, 0, 0.42, 0x8f9496); });
    B.quad('shop', [f.at(-L, 0, -0.2), f.at(L, 0, -0.2), f.at(L, 4, -0.2), f.at(-L, 4, -0.2)], [[0, 0], [2.25, 0], [2.25, 0.25], [0, 0.25]], 0x9aa0a4);
    f.box(-L, L, 4.6, 9.6, -9, 0.9, white); f.box(-L - 0.1, L + 0.1, 9.6, 9.95, -9.1, 1, 0xf1f2f1); f.box(-L, L, 0, 4.6, -9, -0.3, 0x5c6165); f.box(-L, L, 4.35, 4.6, -9, 0.95, 0x6f7578);
    for (let u = -L; u < L; u += 1.65) f.box(u, u + 0.05, 4.7, 9.6, 0.9, 0.93, 0xb9bdbd); for (const y of [6.3, 8]) f.box(-L, L, y, y + 0.05, 0.9, 0.93, 0xb9bdbd);
    for (const [u, w] of [[-9.6, 1.5], [-1, 1.5], [5.9, 2.2], [14.6, 1.1]]) f.box(u, u + w, 6.2, 8.5, 0.9, 0.97, blue, 'metal');
    for (const [a, b, y0, y1, c] of [[-15.6, -10, 5.1, 9.2, 0x23262b], [-7.6, -1.6, 5.1, 7, 0x4f7a58], [-7.6, -1.6, 7.2, 9.2, 0x35598f], [1.1, 5.2, 5.1, 9.2, 0xb8c4cc], [8.6, 14.2, 5.1, 9.2, 0x1d2126]]) { f.box(a, b, y0, y1, 0.95, 1.1, c); f.box(a + 0.4, a + (b - a) * 0.55, y0 + (y1 - y0) * 0.55, y0 + (y1 - y0) * 0.75, 1.1, 1.13, 0xe9ebec); f.box(a + 0.4, a + (b - a) * 0.4, y0 + (y1 - y0) * 0.35, y0 + (y1 - y0) * 0.45, 1.1, 1.13, c === 0x1d2126 ? 0xf07a1c : 0xcfd6da); }
    for (const [i, a, b] of [[15, -L, -7.6], [5, -7.6, 0.4], [16, 0.4, 7.2], [17, 7.2, L]]) { f.box(a, b, 3.3, 4.5, 0, 1.2, [0xc8102e, 0x1f7a45, 0xe9e9e4, 0x141414][[15, 5, 16, 17].indexOf(i)]); sign(f, i, a + 1, b - 1, 3.45, 4.35, 1.23); }
    { // Star Kebab: красная вывеска со звёздами, окна, дверь, окно выдачи с вертелом
      const a = -L, b = -7.6, m = (a + b) / 2, red = 0xc8102e, gold = 0xffc93c, dark = 0x1d1d20;
      f.box(a, b, 3.25, 5, 0, 1.3, red); f.box(a, b, 3.18, 3.3, 0, 1.36, gold); f.box(a, b, 4.98, 5.08, 0, 1.36, gold); sign(f, 15, a + 0.9, b - 0.9, 3.4, 4.85, 1.33);
      for (const u of [a + 0.55, b - 0.55]) f.prism(Array.from({ length: 10 }, (_, i) => { const t = i / 5 * Math.PI + Math.PI / 2, r = i % 2 ? 0.17 : 0.42; return [u + Math.cos(t) * r, 4.12 + Math.sin(t) * r]; }), 1.3, 1.36, gold);
      f.box(a, b, 0, 3.2, -0.15, 0.04, dark); const w3 = (b - a) / 3;
      for (const [u0, u1] of [[a + 0.25, a + w3 - 0.2], [a + w3 + 0.2, a + 2 * w3 - 0.2]]) { f.box(u0, u1, 0.55, 2.85, 0.04, 0.08, 0x6d8894, 'metal'); f.box((u0 + u1) / 2 - 0.04, (u0 + u1) / 2 + 0.04, 0.55, 2.85, 0.08, 0.12, dark); }
      const u0 = a + 2 * w3 + 0.15, u1 = b - 0.25, c = (u0 + u1) / 2; f.box(u0, u1, 1.05, 2.75, 0.04, 0.07, 0xffd9a0); f.round(c, 0.22, 1.2, 1.5, 0.12, 0.28, 0x9a5a2c, 10); f.round(c, 0.22, 1.5, 2.3, 0.28, 0.16, 0x7a3f1f, 10); f.round(c, 0.22, 1.05, 2.6, 0.025, 0.025, 0xc9cdd0, 6, 'metal'); f.box(u0 - 0.1, u1 + 0.1, 0.95, 1.07, 0.04, 0.55, gold);
      for (let k = 0; k < 10; k++) f.box(a + k * (b - a) / 10, a + (k + 1) * (b - a) / 10, 2.9, 3.02, 0.04, 1.2, k % 2 ? 0xf4f1ea : red);
      shine(f.at(m, 3.1, 1.5));
    }
    // кафе с зонтами
    for (let k = 0; k < 3; k++) { const u = -L + 2 + k * 3.6, w = 3.9; f.round(u, w, 0, 2.3, 0.05, 0.05, 0xd8dadb, 6, 'metal'); f.round(u, w, 2.25, 2.9, 1.75, 0.08, 0xc8102e, 8); f.round(u, w, 0.68, 0.74, 0.42, 0.42, 0x6b4a34, 10); for (const s of [-0.8, 0.8]) f.box(u + s - 0.22, u + s + 0.22, 0.4, 0.46, w - 0.22, w + 0.22, 0x2c2e30); }
    f.box(-L, -3.2, 0.1, 0.95, 5.9, 5.98, 0x1d1d20); f.box(-L, -3.2, 0.95, 1.05, 5.88, 6, 0xc8102e); f.box(-L, -L + 0.08, 0.1, 0.95, 1, 5.98, 0x1d1d20); solid([f.xz(-L, 6), f.xz(-3.2, 6), f.xz(-3.2, 1), f.xz(-L, 1)]);
    // вход «Patria Mall» сбоку и синяя крытая лестница с другой стороны
    { const e = new Frame(B, ...f.xz(-L - 0.42, -17), -f.nx, -f.nz); e.box(-8, 8, 3.4, 5.3, 0, 1.2, 0x3c4043); sign(e, 14, -6.5, 6.5, 3.75, 4.95, 1.23); e.box(-3, 3, 0, 3.3, 0, 0.2, 0x25292c, 'metal'); e.box(-1, 1, 0, 2.6, 0.2, 0.26, 0xe6e8e9); e.box(5, 13, 0.4, 3.2, 0, 0.6, 0x5a2f7d); }
    { const e = new Frame(B, ...f.xz(L + 1.9, 0), f.nx, f.nz); e.prism([[1, 0], [3.4, 0], [3.4, 2.7], [-7.5, 8.4], [-9.5, 8.4], [-9.5, 5]], -1.2, 1.2, 0x2467a8, 'metal'); for (let k = 0; k < 9; k++) { const u = 3 - k * 1.35, y = 2.7 + (3.4 - u) * 0.52; e.box(u - 0.05, u + 0.05, y - 2.4, y + 0.06, -1.25, 1.25, 0x17497c, 'metal'); } e.box(3.3, 3.45, 0, 2.4, -0.8, 0.8, 0x16202a); solid([e.xz(-10, 1.3), e.xz(3.5, 1.3), e.xz(3.5, -1.3), e.xz(-10, -1.3)]); }
  }
  // ---------- UNIC сейчас: голый каркас, стройка брошена ----------
  {
    const raw = (a, b, c, d, e, f, k) => C.box(a, b, c, d, e, f, k, 'concrete');
    const con = 0xb6b2a9, pale = 0xcfccc4, rust = 0x7d4a38, dark = 0x7f7b73, frame = (U0, U1, W0, W1, lv, nu, nw, top) => {
      lv.forEach((y, k) => { const last = top && k === lv.length - 1, e = last ? 1 : 0.35; raw(U0 - e, U1 + e * 0.4, y - 0.22, y, W0 - e, W1 + e * 0.4, last ? 0x8b8f86 : con); for (const w of [W0, W1 - 0.5]) raw(U0, U1, y - 0.95, y - 0.22, w, w + 0.5, pale); for (const u of [U0, U1 - 0.5]) raw(u, u + 0.5, y - 0.95, y - 0.22, W0, W1, pale); for (let j = 1; j < nw; j++) { const w = W0 + j * (W1 - W0) / nw; raw(U0, U1, y - 0.8, y - 0.22, w - 0.2, w + 0.2, dark); } });
      for (let i = 0; i <= nu; i++) for (let j = 0; j <= nw; j++) { const u = U0 + 0.3 + i * (U1 - U0 - 0.6) / nu, w = W0 + 0.3 + j * (W1 - W0 - 0.6) / nw; let y = 0; lv.concat(top ? [] : [lv[lv.length - 1] + between(1, 2.6)]).forEach((t, k) => { raw(u - 0.27, u + 0.27, y, t, w - 0.27, w + 0.27, (i * 7 + j * 3 + k * 5) % 9 < 2 ? rust : k % 2 ? con : pale); y = t; }); if (!top) for (const d of [-0.12, 0.12]) raw(u + d - 0.02, u + d + 0.02, y, y + 1.1, w + d - 0.02, w + d + 0.02, rust); }
      for (let i = 0; i < 70; i++) { const s = rnd() < 0.5, u = s ? U0 - 0.33 : between(U0, U1), w = s ? between(W0, W1) : W0 - 0.33, y = lv[Math.floor(rnd() * lv.length)]; raw(u - 0.02, u + 0.02, y - 0.7, y - 0.1, w - 0.02, w + 0.02, rust); }
    };
    B.flat('yard', [C.xz(-71, 95.8), C.xz(-15, 95.8), C.xz(-15, 146), C.xz(-71, 146)], 0.02, new T.Color().setRGB(1.05, 0.95, 0.8), 0.2);
    frame(-64.8, -29.2, 100, 140.6, [4.3, 8.1, 11.9, 15.7, 19.5], 5, 6, true); frame(-27.6, -16.4, 100, 139, [4.3, 8.1], 2, 5, false);
    raw(-50, -43, 0, 19.3, 118, 125, 0x9d978d); for (let i = 0; i < 26; i++) { const u = between(-63, -20), w = between(97.4, 99.4), k = between(0.4, 1.3); raw(u, u + k, 0, k * 0.6, w, w + k, rnd() < 0.5 ? 0x8f3f33 : 0x9b968c); }
    const fence = (u0, w0, u1, w1) => { const f = Frame.edge(B, C.xz(u0, w0), C.xz(u1, w1)); for (let u = -f.len / 2; u < f.len / 2 - 0.1; u += 2.1) { const e = Math.min(2.08, f.len / 2 - u); f.box(u, u + e, 0.1, 2.3, -0.03, 0.03, 0x1f5a45); f.box(u, u + 0.06, 0.1, 2.3, 0.03, 0.06, 0x18473a); f.box(u + e / 2, u + e / 2 + 0.06, 0.1, 2.3, 0.03, 0.06, 0x18473a); } };
    fence(-17, 96, -70, 96); fence(-70, 96, -70, 146); solid([C.xz(-70.2, 95.8), C.xz(-70.2, 146), C.xz(-16.4, 146), C.xz(-16.4, 95.8)].reverse(), true);
  }
  // ---------- Высотка North, серый корпус с вывесками и низкий «Mir» ----------
  {
    const h = 50, y0 = 4.4, fl = 3.5, grey = 0x7c8186, light = 0xa9adaf, W0 = 108, W1 = 137, bow = Array.from({ length: 9 }, (_, i) => { const t = i / 8; return [9 - t * 17.6, W0 - 1.9 * Math.sin(t * Math.PI)]; });
    const face = (p, q, y, top, u0, u1) => B.quad('tower', [C.at(p[0], y, p[1]), C.at(q[0], y, q[1]), C.at(q[0], top, q[1]), C.at(p[0], top, p[1])], [[u0, 0], [u1, 0], [u1, (top - y) / fl / 4], [u0, (top - y) / fl / 4]], 0xffffff);
    C.box(-13.4, 13, 0, h, W0 + 0.1, W1, light);
    // стекло смотрит на площадь: смотрим от площади, поэтому точки идут от большего u к меньшему
    for (let i = 1; i < bow.length; i++) face(bow[i - 1], bow[i], y0, h - 1.4, (i - 1) * 0.3, i * 0.3); B.flat('plain', bow.map(([u, w]) => C.xz(u, w)), h - 1.4, 0xc9cdcf); face([9, W0 - 0.02], [9, W0 - 0.02], y0, y0, 0, 0);
    face([-8.7, W0 - 0.7], [-12.9, W0 - 0.7], 0, h + 0.4, 0, 0.6); face([-12.9, W0 - 0.7], [-12.9, W0 + 0.1], 0, h + 0.4, 0, 0.1); face([-8.7, W0 + 0.1], [-8.7, W0 - 0.7], 0, h + 0.4, 0, 0.1); face([9, W0], [-8.7, W0], 0, y0, 0, 2.4); C.box(-8.7, 9, y0 - 0.5, y0, W0 - 2, W0, 0xe3e6e7);
    C.box(9, 13.2, 0, h - 2, W0 - 0.5, W0 + 0.2, grey); C.box(-13.6, 13.2, h - 0.4, h + 0.9, W0, W1, 0xb6babc); for (let u = -13; u < 13; u += 2) C.box(u, u + 0.05, h + 0.9, h + 1.9, W0 + 0.3, W0 + 0.36, 0xd8dbdc, 'metal'); C.box(-13, 13, h + 1.8, h + 1.86, W0 + 0.3, W0 + 0.36, 0xd8dbdc, 'metal');
    for (let y = 6.5; y < h - 4; y += fl) { // балкончики слева и дугой справа
      C.box(9.6, 12.6, y, y + 2.3, W0 - 0.56, W0 - 0.5, 0x3f6f9c, 'metal'); C.prism([[9.2, y - 0.3], [13, y - 0.3], [13, y], [9.2, y]], W0 - 1.9, W0 - 0.5, 0xc3c7c9); C.box(9.2, 13, y + 0.9, y + 0.95, W0 - 1.9, W0 - 1.85, 0xdfe2e3, 'metal'); for (let u = 9.2; u <= 13; u += 0.76) C.box(u, u + 0.04, y, y + 0.9, W0 - 1.9, W0 - 1.86, 0xdfe2e3, 'metal');
      const f = new Frame(B, ...C.xz(-13.4, 121), -C.nx * -1, -C.nz * -1); void f;
      const arc = Array.from({ length: 9 }, (_, i) => { const t = i / 8; return [-13.4 - 2.3 * Math.sin(t * Math.PI), 112.5 + t * 17]; }); C.box(-13.5, -13.36, y, y + 2.2, 113.5, 128.5, 0x3f6f9c, 'metal');
      for (let i = 1; i < arc.length; i++) for (const [a, b, m] of [[y - 0.35, y, 0xb9bdbf], [y + 0.88, y + 0.95, 0xe1e4e5]]) B.quad('plain', [C.at(arc[i - 1][0], a, arc[i - 1][1]), C.at(arc[i][0], a, arc[i][1]), C.at(arc[i][0], b, arc[i][1]), C.at(arc[i - 1][0], b, arc[i - 1][1])], [[0, 0], [0, 0], [0, 0], [0, 0]], m);
      const top = arc.map(([u, w]) => C.xz(u, w)); B.flat('plain', top, y, 0xaeb2b4);
    }
    // серый корпус с вывесками, наверху терраса под козырьком
    C.box(13, 25, 4.4, 15.6, W0 - 1.2, W1, 0x5b6064); C.box(13, 25, 0, 4.4, W0 + 0.6, W1, 0x3b3f42); for (let y = 6.6; y < 15; y += 2.2) C.box(13, 25, y, y + 0.05, W0 - 1.23, W0 - 1.2, 0x474b4f); for (const [u, w] of [[13.6, W0], [24, W0], [24, W0 + 10], [13.6, W0 + 10]]) C.box(u, u + 0.6, 15.6, 18.6, w, w + 0.6, 0xc9cccd); C.box(12.6, 25.6, 18.6, 19.6, W0 - 1.4, W0 + 12, 0xc4c8c9); C.box(13, 25, 16.5, 16.56, W0 - 1.1, W0 - 1.05, 0xdfe2e3, 'metal');
    const g = new Frame(B, ...C.xz(19, W0 - 1.2), -C.rx, -C.rz); sign(g, 12, -4, 4, 12.6, 14.2, 0.06); for (const [u, y, w, c] of [[-4, 10.8, 4.2, 0xe9ebec], [1, 10.9, 3, 0xcfd3d5], [-4.4, 8.7, 3.4, 0x58b947], [-0.4, 8.7, 2.8, 0xf0b92c], [2.8, 8.7, 2, 0x39b3c9]]) g.box(u, u + w, y, y + 0.7, 0, 0.08, c);
    // «Mir»: длинный бежевый фасад с арками
    C.box(25, 59, 0, 8.6, W0 + 2, 130, 0xcdbf9f); C.box(24.9, 59.2, 8.6, 9.1, W0 + 1.7, 130.2, 0xe5dcc6); const m = new Frame(B, ...C.xz(42, W0 + 2), -C.rx, -C.rz);
    for (let k = 0; k < 9; k++) { const u = -15 + k * 3.75, arch = [[u - 1.35, 4.4], [u + 1.35, 4.4], ...Array.from({ length: 7 }, (_, i) => [u + Math.cos(i / 6 * Math.PI) * 1.35, 6.3 + Math.sin(i / 6 * Math.PI) * 1.35])]; m.prism(arch, 0, 0.12, 0x4a5a66, 'metal'); m.box(u + 1.6, u + 2.15, 0, 8.6, 0, 0.3, 0xe5dcc6); m.box(u - 1.35, u + 1.35, 0.6, 3.6, 0, 0.1, 0x3b4a55, 'metal'); }
    sign(m, 13, 6, 14.5, 9.2, 12.4, -0.2); m.box(6, 14.5, 9.1, 9.2, -0.4, 0, 0x55595e);
  }
  // ---------- Паспортный стол (Centrul Multifuncțional) ----------
  {
    const f = new Frame(B, ...C.xz(-122.5, 133.6), -C.rx, -C.rz), H = 1.9 + 5 * 3.3 + 0.5, blue = 0x1c3f94, st = 0xd9d6cf; // w — от входа к площади
    f.box(-3.1, 3.1, 1.9, 5.5, 0, 0.5, 0x31475a, 'metal'); for (const u of [-3, -1.1, 1, 2.9]) f.box(u - 0.06, u + 0.06, 1.9, 5.4, 0.5, 0.6, 0xd6dcdf, 'metal'); f.box(-3, 3, 4.2, 4.3, 0.5, 0.6, 0xd6dcdf, 'metal'); f.box(-1, 0, 2, 4.2, 0.5, 0.58, 0x8fa9b5, 'metal');
    for (const u of [-3.7, 3.1]) f.box(u, u + 0.6, 0, 7, 0, 1.6, blue); f.box(-3.7, 3.7, 5.4, 7.2, 0, 1.8, blue); sign(f, 7, -3.5, 3.5, 5.75, 6.75, 1.83);
    for (const u of [-3.4, 2.9]) f.box(u, u + 0.5, 7.2, H + 0.6, 0, 0.7, 0xb9b2a6);
    for (let k = 0; k < 13; k++) f.box(-3.1, 1, 0, 1.9 - k * 0.146, 1.6 + k * 0.62, 1.6 + (k + 1) * 0.62, k % 2 ? 0xcfccc5 : 0xdedbd4);
    B.quad('plain', [f.at(1.1, 0.05, 10.8), f.at(3.1, 0.05, 10.8), f.at(3.1, 1.9, 1.6), f.at(1.1, 1.9, 1.6)], [[0, 0], [0, 0], [0, 0], [0, 0]], 0xd2cfc8); for (const [u, w] of [[-3.5, 1], [3.1, 1]]) { f.box(u, u + 0.4, 0, 0.9, 1.6, 10.8, st); f.box(u, u + 0.4, 0.9, 1.9, 1.6, 5.4, st); }
    for (const u of [-3.1, 1.05, 3.05]) for (let k = 0; k < 7; k++) { const w = 1.8 + k * 1.45, y = 1.9 - (w - 1.6) * 0.21; f.box(u - 0.03, u + 0.03, y, y + 0.95, w, w + 0.06, 0xaab0b3, 'metal'); if (k < 6) for (const dy of [0.5, 0.92]) B.quad('metal', [f.at(u, y + dy, w), f.at(u, y + dy - 0.305, w + 1.45), f.at(u, y + dy - 0.255, w + 1.45), f.at(u, y + dy + 0.05, w)], [[0, 0], [0, 0], [0, 0], [0, 0]], 0xaab0b3), B.quad('metal', [f.at(u + 0.02, y + dy - 0.305, w + 1.45), f.at(u + 0.02, y + dy, w), f.at(u + 0.02, y + dy + 0.05, w), f.at(u + 0.02, y + dy - 0.255, w + 1.45)], [[0, 0], [0, 0], [0, 0], [0, 0]], 0xaab0b3); }
    f.box(-3.6, 3.6, 0, 0.06, 10.8, 13, st); B.flat('paver', [f.xz(-6, 13), f.xz(6, 13), f.xz(6, 36), f.xz(-6, 36)], 0, 0xf2efe9);
    B.flat('paver', [f.xz(-1.6, 13), f.xz(1.6, 13), f.xz(1.6, 36), f.xz(-1.6, 36)], 0.012, new T.Color().setRGB(1.05, 0.58, 0.5));
    for (const s of [-1, 1]) { // шары-фонари, вазоны, живая изгородь, лавки
      for (const w of [4.4, 9]) { const u = s * 4.3; f.round(u, w, 0, 3.9, 0.07, 0.05, 0xdfe2e3, 8, 'metal'); for (const [a, b, y] of [[-0.45, 0, 3.7], [0.45, 0, 3.7], [0, 0, 4.15]]) { f.round(u + a, w + b, y - 0.2, y, 0.08, 0.2, 0xf3f4f2, 10); f.round(u + a, w + b, y, y + 0.22, 0.2, 0.06, 0xf3f4f2, 10); } f.box(u - 0.45, u + 0.45, 3.42, 3.48, w - 0.03, w + 0.03, 0xdfe2e3, 'metal'); post(...f.xz(u, w), 0.15); shine(f.at(u, 4, w)); }
      f.round(s * 3.9, 7, 0.9, 1.5, 0.35, 0.55, 0xa98a68, 8); const q = f.xz(s * 3.9, 7); potted.push([q[0], q[1], 0.6, 1.4]);
      const a = Math.min(s * 5.2, s * 20), b = Math.max(s * 5.2, s * 20); f.box(a, b, 0, 1.15, 11.6, 12.6, 0xffffff, 'hedge', 0.8); solid([f.xz(a, 12.6), f.xz(b, 12.6), f.xz(b, 11.6), f.xz(a, 11.6)]); B.flat('grass', [f.xz(a, 0.5), f.xz(b, 0.5), f.xz(b, 11.6), f.xz(a, 11.6)], 0, 0xffffff, 0.35);
      for (const w of [17, 23]) { const u = s * 6.4; f.box(u - 0.25, u + 0.25, 0.4, 0.48, w - 1, w + 1, 0x8f5a36); for (const e of [-0.8, 0.8]) f.box(u - 0.2, u + 0.2, 0, 0.4, w + e - 0.05, w + e + 0.05, 0x2f3336); solid([f.xz(u - 0.3, w + 1), f.xz(u + 0.3, w + 1), f.xz(u + 0.3, w - 1), f.xz(u - 0.3, w - 1)]); }
      for (const [u, w] of [[7, 3.6], [11.5, 5.4], [16, 4], [8.8, 8.6]]) { const g = f.xz(s * u, w); fixed.push([g[0], g[1], between(1.15, 1.4)]); post(...g, 0.3); }
    }
    f.box(-8.6, -8.45, 0, 1.2, 14.4, 16.2, blue); f.box(-8.62, -8.42, 1.2, 2.9, 14.2, 16.4, 0xe9edf0); solid([f.xz(-8.7, 16.4), f.xz(-8.3, 16.4), f.xz(-8.3, 14.2), f.xz(-8.7, 14.2)]);
    [[0x1f4fa8, 0x1f4fa8, 0x1f4fa8], [0x1b3f94, 0xf2c51d, 0xc22a30], [0x1f4fa8, 0x1f4fa8, 0x1f4fa8]].forEach((c, i) => { const u = 9.5 + i * 1.5; f.round(u, 14.5, 0, 7.6, 0.05, 0.035, 0xe3e6e8, 6, 'metal'); c.forEach((k, j) => f.box(u + 0.05 + j * 0.42, u + 0.47 + j * 0.42, 6, 7.4, 14.48 + j * 0.03, 14.52 + j * 0.03, k)); post(...f.xz(u, 14.5), 0.1); });
    solid([f.xz(-3.6, 10.9), f.xz(3.6, 10.9), f.xz(3.6, 0), f.xz(-3.6, 0)]);
  }
  // ---------- Танк Т-34 № 720 и Вечный огонь ----------
  {
    const T0 = C.xz(160.1, 65.8), f = new Frame(B, ...T0, -C.rx, -C.rz), tilt = 0.232; // u — куда смотрит ствол
    B.flat('paver', [C.xz(138, 48), C.xz(176, 48), C.xz(176, 84), C.xz(138, 84)], 0, 0xf4f0ea);
    f.box(-9.6, 9.6, 0, 0.16, -5.6, 5.6, 0xf1efe9); B.flat('grass', [f.xz(-9.4, 5.4), f.xz(9.4, 5.4), f.xz(9.4, -5.4), f.xz(-9.4, -5.4)], 0.17, 0xffffff, 0.35);
    for (const [a, b, c, d] of [[-8.6, 8.6, 3.7, 4.7], [-8.6, 8.6, -4.7, -3.7], [-8.6, -7.6, -3.7, 3.7]]) f.box(a, b, 0.16, 1.15, c, d, 0xffffff, 'hedge', 0.8);
    for (let i = 0; i < 520; i++) { const s = i % 2 ? 1 : -1, u = between(-9.2, 9.2), w = s * between(4.82, 5.32), g = between(0.03, 0.05); f.box(u - g, u + g, 0.16, between(0.26, 0.42), w - g, w + g, [0xf0b81c, 0xe58a1a, 0xc8323a, 0xf4e8d8, 0xf0c22a][i % 7] ?? 0x3f6a2c); }
    f.prism([[-5.2, 0.16], [4.9, 0.16], [4.1, 3.25], [3.6, 3.35], [-4.7, 1.38], [-5.2, 1.1]], -1.75, 1.75, 0xd9cdb6); f.prism([[-4.3, 1.42], [3.5, 3.27], [3.46, 3.45], [-4.36, 1.6]], -1.62, 1.62, 0x5b5852);
    solid([f.xz(-9.6, 5.6), f.xz(9.6, 5.6), f.xz(9.6, -5.6), f.xz(-9.6, -5.6)]);
    // сама машина: собрана из простых тел в одну сетку
    const pos = [], nor = [], col = [], add = (g, m, c) => { g = (g.index ? g.toNonIndexed() : g).applyMatrix4(m); const P = g.attributes.position.array, Q = g.attributes.normal.array, k = new T.Color(c); for (let i = 0; i < P.length; i += 3) { pos.push(P[i], P[i + 1], P[i + 2]); nor.push(Q[i], Q[i + 1], Q[i + 2]); col.push(k.r, k.g, k.b); } };
    const mt = (x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) => new T.Matrix4().compose(new T.Vector3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz)), new T.Vector3(sx, sy, sz));
    const ext = (pts, w) => new T.ExtrudeGeometry(new T.Shape(pts.map((p) => new T.Vector2(...p))), { depth: w, bevelEnabled: false }), cyl = (a, b, h, n = 20) => new T.CylinderGeometry(a, b, h, n), G = 0x2f4a3c, D = 0x1b2320, X = Math.PI / 2; // x — вперёд, y — вверх, z — вбок
    add(ext([[-2.95, 1.0], [-2.75, 1.45], [1.75, 1.45], [3.05, 0.95], [2.75, 0.5], [-2.6, 0.5]], 1.9), mt(0, 0, -0.95), G); add(ext([[-2.95, 0.98], [-2.7, 1.42], [1.72, 1.42], [2.2, 1.24], [2.2, 0.98]], 2.86), mt(0, 0, -1.43), G);
    for (const s of [-1, 1]) {
      const z = s * 1.2, tr = [[-2.75, 0.12], [2.2, 0.02], [2.95, 0.5], [3.02, 0.78], [2.8, 0.98], [-2.85, 0.98], [-3.05, 0.72], [-3.0, 0.4]], inn = tr.map(([x, y]) => [x * 0.965, 0.5 + (y - 0.5) * 0.82]), sh = new T.Shape(tr.map((p) => new T.Vector2(...p))); sh.holes.push(new T.Path(inn.map((p) => new T.Vector2(...p)))); add(new T.ExtrudeGeometry(sh, { depth: 0.5, bevelEnabled: false }), mt(0, 0, z - 0.25), D); add(ext([[-3.1, 1.0], [2.8, 1.0], [3.15, 0.86], [3.15, 0.9], [2.82, 1.05], [-3.1, 1.05]], 0.56), mt(0, 0, z - 0.28), G);
      for (const x of [-1.95, -1.0, -0.05, 0.98, 1.95]) { add(cyl(0.41, 0.41, 0.4), mt(x, 0.49, z, X), D); add(cyl(0.34, 0.34, 0.44), mt(x, 0.49, z, X), G); add(cyl(0.12, 0.15, 0.52, 12), mt(x, 0.49, z, X), 0x3c5a49); for (let k = 0; k < 6; k++) add(cyl(0.035, 0.035, 0.46, 6), mt(x + Math.cos(k * 1.047) * 0.24, 0.49 + Math.sin(k * 1.047) * 0.24, z, X), D); }
      for (const [x, y] of [[-2.68, 0.62], [2.66, 0.66]]) { add(cyl(0.3, 0.3, 0.42, 14), mt(x, y, z, X), D); add(cyl(0.2, 0.2, 0.46, 10), mt(x, y, z, X), G); }
      add(cyl(0.2, 0.2, 0.95, 14), mt(-1.95, 1.32, s * 1.28, 0, 0, X), G); for (const x of [-2.25, -1.65]) add(cyl(0.21, 0.21, 0.05, 14), mt(x, 1.32, s * 1.28, 0, 0, X), D);
      for (let k = 0; k < 4; k++) add(new T.BoxGeometry(0.3, 0.02, 0.05), mt(-0.6 + k * 0.55, 1.28, s * 1.3), 0x243a30);
    }
    add(ext([[-1.35, -0.78], [-0.5, -0.98], [0.55, -0.9], [1.05, -0.5], [1.05, 0.5], [0.55, 0.9], [-0.5, 0.98], [-1.35, 0.78]], 0.36), mt(0.45, 1.45, 0, -X), G); add(ext([[-1.25, -0.68], [-0.45, -0.85], [0.5, -0.78], [0.92, -0.42], [0.92, 0.42], [0.5, 0.78], [-0.45, 0.85], [-1.25, 0.68]], 0.34), mt(0.45, 1.8, 0, -X), G);
    add(cyl(0.36, 0.42, 0.5, 16), mt(1.5, 1.82, 0, 0, 0, X), G); add(cyl(0.13, 0.15, 0.7, 14), mt(2.0, 1.84, 0, 0, 0, X), G); add(cyl(0.062, 0.085, 3.5, 14), mt(3.7, 1.84, 0, 0, 0, X), 0x20342a); add(cyl(0.27, 0.3, 0.2, 16), mt(-0.05, 2.22, -0.35), G); add(cyl(0.24, 0.24, 0.08, 16), mt(0.45, 2.17, 0.35), G); add(cyl(0.05, 0.05, 1.0, 8), mt(2.35, 1.12, 0.45, 0, 0, X), 0x20342a); for (const z of [-0.45, 0.45]) add(new T.SphereGeometry(0.11, 10, 8), mt(-0.55, 2.16, z), G);
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new T.Float32BufferAttribute(col, 3));
    const tank = new T.Mesh(g, new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, metalness: 0.25 })); tank.castShadow = tank.receiveShadow = true;
    const num = layer(256, 128, '#fff', (c) => { c.clearRect(0, 0, 256, 128); c.fillStyle = '#eceee8'; c.font = 'bold 92px Arial'; c.textBaseline = 'middle'; c.fillText('720', 4, 66); c.fillStyle = '#f0c92e'; c.beginPath(); c.arc(208, 64, 34, 0, 6.3); c.fill(); c.fillStyle = '#c42a2a'; c.fillRect(186, 26, 44, 22); c.fillStyle = '#f7f4ec'; c.beginPath(); c.arc(208, 70, 20, 0, 6.3); c.fill(); c.fillStyle = '#c42a2a'; c.beginPath(); for (let k = 0; k < 10; k++) { const a = k * 0.628 - 1.571, r = k % 2 ? 7 : 16; c.lineTo(208 + Math.cos(a) * r, 70 + Math.sin(a) * r); } c.fill(); });
    const dm = new T.MeshStandardMaterial({ map: texture(num, true, true), transparent: true, alphaTest: 0.3, roughness: 0.6, polygonOffset: true, polygonOffsetFactor: -2 });
    for (const s of [-1, 1]) { const m = new T.Mesh(new T.PlaneGeometry(1.05, 0.5), dm); m.position.set(0.42, 1.68, s * 0.985); m.rotation.y = s > 0 ? 0.03 : Math.PI - 0.03; tank.add(m); }
    const body = new T.Group(); tank.rotation.z = tilt; tank.position.set(-0.45, 2.38, 0); body.add(tank); body.position.set(T0[0], 0, T0[1]); body.rotation.y = Math.atan2(-f.rz, f.rx); scene.add(body);
    // Вечный огонь
    const e = new Frame(B, ...C.xz(152.9, 65.8), C.rx, C.rz), star = Array.from({ length: 10 }, (_, k) => { const a = k * 0.628 + 0.314, r = k % 2 ? 0.75 : 1.9; return e.xz(Math.cos(a) * r, Math.sin(a) * r); });
    e.box(-2.3, 2.3, 0.1, 0.22, -2.6, 2.6, 0x55504c); B.flat('plain', star, 0.235, 0xa07a3a); e.round(0, 0, 0.22, 0.42, 0.42, 0.3, 0x6d5527, 12, 'metal'); f.box(4.86, 4.95, 1.5, 2.3, -0.85, 0.85, 0x6f7377, 'metal'); solid([e.xz(-2.7, 2.7), e.xz(2.7, 2.7), e.xz(2.7, -2.7), e.xz(-2.7, -2.7)]);
    const [ex, ez] = e.xz(0, 0), fire = new T.Mesh(new T.PlaneGeometry(0.9, 1.3), new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, uniforms: { t: { value: 0 } }, vertexShader: 'varying vec2 u; void main(){ u = uv; vec4 c = modelViewMatrix * vec4(0., 0., 0., 1.); vec3 up = (viewMatrix * vec4(0., 1., 0., 0.)).xyz; c.xyz += vec3(1., 0., 0.) * position.x + up * (position.y + .65); gl_Position = projectionMatrix * c; }', fragmentShader: 'varying vec2 u; uniform float t; void main(){ float x = (u.x - .5) * 2. + sin(u.y * 7. - t * 9.) * .16 * u.y + sin(u.y * 13. - t * 14.) * .07 * u.y; float w = (1. - u.y) * (.35 + .5 * sqrt(u.y)); float a = smoothstep(w, w * .35, abs(x)) * smoothstep(0., .06, u.y); gl_FragColor = vec4(mix(vec3(1., .33, .05), vec3(1., .86, .4), smoothstep(.75, .1, u.y + abs(x))), a * .92); }' }));
    fire.position.set(ex, 0.4, ez); fire.onBeforeRender = () => { fire.material.uniforms.t.value = performance.now() / 1000; }; scene.add(fire);
  }

  // ---------- Примэрия, Штефан чел Маре и колокольня ----------
  const hall = new Frame(B, 164.15, -310.05, -0.566, -0.8242), yardOf = (x, z) => { const a = x - hall.x, b = z - hall.z; return [a * hall.rx + b * hall.rz, a * hall.nx + b * hall.nz]; }, groves = [];
  {
    const F = hall, poly = pairs(D.buildings.find((b) => b[0] === 'primaria')[2]), S0 = 0xcabda1, S1 = 0xb7aa8f, RED = 0x9c3b30, bay = 3.6, G = 4.7, H = 16.6, white = 0xf1f0ec;
    // стены: окна по всем сторонам, главный фасад отдельно
    poly.forEach((b, i) => {
      const a = poly[(i || poly.length) - 1], f = Frame.edge(B, a, b), L = f.len / 2; if (f.len < 0.6) return;
      const m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], front = Math.abs(yardOf(...m)[1]) < 1.6, n = Math.max(1, Math.round(f.len / bay));
      if (!front) { const q = (mat, y0, y1, v) => B.quad(mat, [f.at(-L, y0, 0), f.at(L, y0, 0), f.at(L, y1, 0), f.at(-L, y1, 0)], [[0, 0], [n / 4, 0], [n / 4, v], [0, v]], 0xffffff); q('rust', 0, G, 0.25); q('hall', G, H, 0.75); f.box(-L, L, G - 0.1, G + 0.3, 0, 0.2, S0); }
      f.box(-L - 0.3, L + 0.3, H, H + 0.55, -0.4, 0.35, S0); f.box(-L - 0.6, L + 0.6, H + 0.55, H + 0.8, -0.4, 0.75, S1); f.box(-L - 0.8, L + 0.8, H + 0.8, H + 1.05, -0.4, 0.95, S0);
    });
    B.flat('roof', poly, H + 1.08, 0xe0604e, 0.2);
    const wall = (u0, u1, w, n) => { for (const [mat, y0, y1, v] of [['rust', 0, G, 0.25], ['hall', G, H, 0.75]]) B.quad(mat, [F.at(u0, y0, w), F.at(u1, y0, w), F.at(u1, y1, w), F.at(u0, y1, w)], [[0, 0], [n / 4, 0], [n / 4, v], [0, v]], 0xffffff); };
    const c = 4.5 * bay + 0.75, e = 38.7;
    wall(-4.5 * bay, 4.5 * bay, 0.9, 9); wall(-e, -c, 0.05, 6); wall(c, e, 0.05, 6); for (const s of [-1, 1]) { const a = s * 4.5 * bay, b = s * c; F.box(Math.min(a, b), Math.max(a, b), 0, H, 0, 0.9, S0); }
    F.box(-c - 0.05, c + 0.05, G - 0.05, G + 0.35, 0, 1.2, S0); for (const s of [-1, 1]) F.box(Math.min(s * c, s * e), Math.max(s * c, s * e), G - 0.05, G + 0.35, 0, 0.35, S0);
    F.box(-c - 0.1, c + 0.1, H - 0.75, H, 0.5, 1.5, S0); F.box(-c - 0.3, c + 0.3, H, H + 0.55, 0, 1.6, S0); F.box(-c - 0.6, c + 0.6, H + 0.55, H + 0.8, 0, 1.95, S1); F.box(-c - 0.8, c + 0.8, H + 0.8, H + 1.05, 0, 2.15, S0); for (let u = -c; u < c; u += 0.75) F.box(u, u + 0.32, H + 0.3, H + 0.55, 1.6, 1.85, S1);
    const cap = (u, w, k) => { F.box(u - 0.46 * k, u + 0.46 * k, H - 1.75, H - 1.55, w - 0.4, w + 0.46 * k, S1); F.prism([[u - 0.42 * k, H - 1.55], [u + 0.42 * k, H - 1.55], [u + 0.68 * k, H - 0.88], [u - 0.68 * k, H - 0.88]], w - 0.4, w + 0.5 * k, 0x9d917a); for (const t of [-0.45, 0, 0.45]) F.box(u + t * k - 0.1, u + t * k + 0.1, H - 1.5, H - 1, w, w + 0.58 * k, S0); F.box(u - 0.7 * k, u + 0.7 * k, H - 0.88, H - 0.72, w - 0.4, w + 0.62 * k, S0); };
    for (let i = 0; i < 10; i++) { const u = (i - 4.5) * bay; F.box(u - 0.62, u + 0.62, G + 0.35, G + 0.75, 0.7, 1.55, S0); F.round(u, 0.98, G + 0.75, H - 1.75, 0.5, 0.43, 0xc8bb9f, 14); cap(u, 0.98, 1); }
    for (const s of [-1, 1]) for (let i = 0; i <= 6; i++) { const u = s * (c + 0.45 + i * (e - c - 0.9) / 6); F.box(u - 0.42, u + 0.42, G + 0.35, H - 1.75, 0.05, 0.3, S0); for (const t of [-0.2, 0.06]) F.box(u + t, u + t + 0.14, G + 0.8, H - 2, 0.3, 0.36, S1); cap(u, 0.05, 0.85); }
    // парапет: кирпичные столбики и решётка, посередине белый щит с гербом
    const post0 = (u, k) => F.box(u - k, u + k, H + 1.05, H + 2.15, 0.1, 0.8, RED); for (let u = -37; u <= 37.1; u += 3.7) if (Math.abs(u) > 6.6) post0(u, 0.24); for (const u of [-17, 17]) post0(u, 0.9);
    for (const y of [1.25, 1.55, 1.95]) for (const s of [-1, 1]) F.box(Math.min(s * 6, s * 38), Math.max(s * 6, s * 38), H + y, H + y + 0.05, 0.42, 0.47, 0x5b5552, 'metal'); for (let u = -37.6; u < 37.6; u += 0.62) if (Math.abs(u) > 6) F.box(u, u + 0.05, H + 1.25, H + 1.98, 0.42, 0.47, 0x5b5552, 'metal');
    F.box(-6.1, 6.1, H + 1.05, H + 2.3, 0.2, 0.9, white); F.box(-6.3, 6.3, H + 2.3, H + 2.45, 0.1, 1, white); F.prism([[-2.3, H + 2.4], [2.3, H + 2.4], [2.3, H + 3], [1.6, H + 3.2], [1.45, H + 3.7], [0.95, H + 4.15], [-0.95, H + 4.15], [-1.45, H + 3.7], [-1.6, H + 3.2], [-2.3, H + 3]], 0.1, 1, white);
    const grey = 0x8d9092; F.prism([[-0.35, H + 1.6], [0.35, H + 1.6], [0.5, H + 2.8], [0.2, H + 3.3], [-0.2, H + 3.3], [-0.5, H + 2.8]], 1, 1.12, grey); for (const s of [-1, 1]) F.prism([[s * 0.4, H + 2.1], [s * 1.05, H + 1.7], [s * 1.2, H + 3.1], [s * 0.45, H + 2.9]][s > 0 ? 'slice' : 'reverse'](), 1, 1.1, grey); F.round(0, 1.06, H + 3.2, H + 3.55, 0.16, 0.12, grey, 8); F.prism([[-0.26, H + 1.95], [0, H + 1.65], [0.26, H + 1.95], [0.26, H + 2.5], [-0.26, H + 2.5]], 1.12, 1.17, 0x6f7275);
    F.round(0, 0.5, H + 4.1, H + 7.4, 0.05, 0.03, 0xd8dbdc, 6, 'metal'); [0x2450a8, 0xf5cf2f, 0xc8242f].forEach((k, i) => F.box(0.05 + i * 0.6, 0.65 + i * 0.6, H + 6.15, H + 7.3, 0.48 + i * 0.03, 0.5 + i * 0.03, k)); F.box(0.75, 1.15, H + 6.45, H + 7.0, 0.5, 0.55, 0x8a4b22);
    // три белые двери, таблички, кондиционеры
    for (const i of [-1, 0, 1]) { const u = i * bay; F.box(u - 0.95, u + 0.95, 0, 3.5, 0.9, 1.06, white); for (const t of [-0.42, 0.42]) { F.box(u + t - 0.33, u + t + 0.33, 1.05, 2.35, 1.06, 1.08, 0x33424d, 'metal'); F.box(u + t - 0.02, u + t + 0.02, 1.05, 2.35, 1.08, 1.1, white); F.box(u + t - 0.33, u + t + 0.33, 2.62, 3.25, 1.06, 1.08, 0x33424d, 'metal'); } F.box(u - 0.05, u + 0.05, 1, 1.35, 1.08, 1.14, 0x9a9a98, 'metal'); }
    for (const u of [-1.8, 1.8]) { F.box(u - 0.5, u + 0.5, 1.7, 2.5, 0.9, 0.97, 0x24272a); for (let k = 0; k < 4; k++) F.box(u - 0.36, u + 0.36 - (k % 2) * 0.12, 1.82 + k * 0.16, 1.88 + k * 0.16, 0.97, 0.98, 0xd6c27a); }
    for (let k = 0; k < 24; k++) { const i = Math.floor(between(-10, 11)), u = i * bay * (Math.abs(i) > 4 ? 0.985 : 1) + (rnd() < 0.5 ? -1.1 : 1.1), y = G + 0.5 + Math.floor(rnd() * 3) * 3.95, w = Math.abs(i) > 4 ? 0.05 : 0.9; F.box(u - 0.4, u + 0.4, y + 0.3, y + 0.85, w, w + 0.34, 0xe6e7e5); F.box(u - 0.1, u + 0.28, y + 0.38, y + 0.77, w + 0.34, w + 0.36, 0x9da2a4); }
    // двор: плиты, асфальт, клумбы у стены
    const flat = (mat, p, y, col, k) => B.flat(mat, p.map(([u, w]) => F.xz(u, w)), y, col, k), curb = (p) => p.forEach((b, i) => { const a = p[(i || p.length) - 1], f = Frame.edge(B, F.xz(...a), F.xz(...b)); f.box(-f.len / 2, f.len / 2, 0, 0.22, -0.12, 0.12, 0xe9e8e2); });
    flat('tar', [[-39, 0.9], [-39, 42], [39, 42], [39, 0.9]], 0, 0xf2f2f2, 0.2); flat('paver', [[-7.5, 0.9], [-11.5, 13], [11.5, 13], [7.5, 0.9]], 0, 0xfffaf0, 0.4); flat('paver', [[-6, 13], [-6.6, 24], [-3.6, 27], [3.6, 27], [6.6, 24], [6, 13]], 0, 0xfffaf0, 0.4); F.box(-6, 6, 0, 0.1, 0.9, 2.1, 0xc6bfb1);
    const bloom = (u0, u1, w0, w1, y, n, colors) => { for (let k = 0; k < n; k++) { const u = between(u0, u1), w = between(w0, w1), h = between(0.12, 0.3), q = between(0.07, 0.13); F.box(u - q, u + q, y, y + h, w - q, w + q, colors[Math.floor(rnd() * colors.length)]); } }, W2 = [0xf2f0ea, 0xf2f0ea, 0xcf5a94], Y2 = [0xf0bb22, 0xe58f1e, 0x9e2f2c];
    for (const s of [-1, 1]) {
      const o = (a, b) => [Math.min(s * a, s * b), Math.max(s * a, s * b)], bed = [[s * 10, 1.4], [s * 12.4, 4.6], [s * 37, 4.6], [s * 37, 1.4]]; if (s > 0) bed.reverse(); flat('grass', bed, 0.03, 0xffffff, 0.35); curb(bed); bloom(...o(12.6, 24), 2, 4.2, 0.03, 130, s > 0 ? W2.concat(0xb02a34) : Y2);
      for (const u of [12.5, 21, 30]) { F.round(s * u, 2.8, 0.03, 0.5, 0.5, 0.75, 0xffffff, 9, 'hedge'); F.round(s * u, 2.8, 0.5, 2.6, 0.75, 0.05, 0xffffff, 9, 'hedge'); }
      // ступенчатые цветочницы у памятника и большая клумба
      for (const [a, b, w0, w1, y] of [[6.9, 10.3, 14.2, 17.8, 0.85], [6.9, 10.3, 17.8, 21.6, 0.5]]) { const [u0, u1] = o(a, b); F.box(u0, u1, 0, y, w0, w1, 0xcfc8b6); F.box(u0 - 0.08, u1 + 0.08, y, y + 0.1, w0 - 0.08, w1 + 0.08, 0xddd7c8); F.box(u0 + 0.18, u1 - 0.18, y + 0.1, y + 0.16, w0 + 0.18, w1 - 0.18, 0xffffff, 'hedge'); bloom(u0 + 0.3, u1 - 0.3, w0 + 0.3, w1 - 0.3, y + 0.12, 90, W2); }
      { const [u0, u1] = o(6.9, 10.3); solid([F.xz(u0, 21.6), F.xz(u1, 21.6), F.xz(u1, 14.2), F.xz(u0, 14.2)]); }
      { const [u0, u1] = o(12.4, 19); F.box(u0, u1, 0, 0.6, 14.4, 18.2, 0xcfc8b6); F.box(u0 + 0.2, u1 - 0.2, 0.6, 0.66, 14.6, 18, 0xffffff, 'hedge'); bloom(u0 + 0.3, u1 - 0.3, 14.8, 17.8, 0.62, 120, Y2); solid([F.xz(u0, 18.2), F.xz(u1, 18.2), F.xz(u1, 14.4), F.xz(u0, 14.4)]); }
      const lawn = [[s * 20.5, 13.6], [s * 20.5, 19.4], [s * 37, 19.4], [s * 37, 13.6]]; if (s > 0) lawn.reverse(); flat('grass', lawn, 0.02, 0xffffff, 0.35); curb(lawn); for (const w of [13.9, 18.5]) { const [u0, u1] = o(20.8, 36.7); F.box(u0, u1, 0, 0.7, w, w + 0.6, 0xffffff, 'hedge'); solid([F.xz(u0, w + 0.6), F.xz(u1, w + 0.6), F.xz(u1, w), F.xz(u0, w)]); }
      for (const [u, w, k] of [[22.5, 16.4, 1.5], [29.5, 16.6, 1.35], [35.6, 16.4, 1.45]]) groves.push([...F.xz(s * u, w), k]);
      // фонари с шарами
      shine(F.at(s * 5.6, 3.95, 9.4)); { const u = s * 5.6, w = 9.4, k = 0x26282a; F.round(u, w, 0, 0.6, 0.2, 0.12, k, 8, 'metal'); F.round(u, w, 0.6, 4.1, 0.07, 0.05, k, 8, 'metal'); F.box(u - 0.8, u + 0.8, 3.55, 3.62, w - 0.03, w + 0.03, k, 'metal'); F.box(u - 0.03, u + 0.03, 3.55, 3.62, w - 0.8, w + 0.8, k, 'metal'); for (const [a, b, y] of [[0.75, 0, 3.6], [-0.75, 0, 3.6], [0, 0.75, 3.6], [0, -0.75, 3.6], [0, 0, 4.1]]) { F.round(u + a, w + b, y, y + 0.17, 0.08, 0.17, 0xf1efe6, 8); F.round(u + a, w + b, y + 0.17, y + 0.34, 0.17, 0.05, 0xf1efe6, 8); } post(...F.xz(u, w), 0.2); }
    }
    // сквер перед памятником: живая изгородь и цветы по кругу
    { const p = [[183, -341], [204, -355], [220, -332], [200, -318]], q = p.reduce((s, a, i) => s + p[(i || 4) - 1][0] * a[1] - a[0] * p[(i || 4) - 1][1], 0) > 0 ? p.reverse() : p, m = [201.8, -336.5], k = (t) => q.map(([x, z]) => [m[0] + (x - m[0]) * t, m[1] + (z - m[1]) * t]); solid(q);
      q.forEach((b, i) => { const f = Frame.edge(B, q[(i || 4) - 1], b); f.box(-f.len / 2, f.len / 2, 0, 0.22, -0.2, 0, 0xe9e8e2); }); k(0.96).forEach((b, i, a) => { const f = Frame.edge(B, a[(i || 4) - 1], b); f.box(-f.len / 2, f.len / 2, 0, 0.9, -0.9, 0, 0xffffff, 'hedge'); });
      for (const [t, y] of [[0.62, 0.4], [0.3, 0.7]]) k(t).forEach((b, i, a) => { const f = Frame.edge(B, a[(i || 4) - 1], b); f.box(-f.len / 2, f.len / 2, 0, y, -0.8, 0, 0xffffff, 'hedge'); for (let j = 0; j < f.len * 4; j++) { const u = between(-f.len / 2, f.len / 2), w = between(0.3, 1.3); f.box(u - 0.1, u + 0.1, 0, between(0.15, 0.32), w - 0.1, w + 0.1, [0xc02733, 0xe04a56, 0xf0bb22][j % 3]); } }); }

    // Памятник: пьедестал с углами и надписью
    const Q = new Frame(B, ...F.xz(0, 20), F.rx, F.rz), stone = 0xe0d6bb, light = 0xe9e1ca;
    const taper = (a, b, y0, y1, col, cut = 0.28) => { const ring = (h) => { const t = h * (1 - cut); return [[-t, h], [t, h], [h, t], [h, -t], [t, -h], [-t, -h], [-h, -t], [-h, t]]; }, p = ring(a), q = ring(b); for (let i = 0; i < 8; i++) { const j = (i + 1) % 8, l = Math.hypot(p[j][0] - p[i][0], p[j][1] - p[i][1]) * 0.25; B.quad('plain', [Q.at(p[i][0], y0, p[i][1]), Q.at(p[j][0], y0, p[j][1]), Q.at(q[j][0], y1, q[j][1]), Q.at(q[i][0], y1, q[i][1])], [[0, 0], [l, 0], [l, (y1 - y0) / 4], [0, (y1 - y0) / 4]], col); } B.flat('plain', q.map(([u, w]) => Q.xz(u, w)).reverse(), y1, col); };
    taper(3.2, 3.2, 0, 0.35, 0xcfc6ae, 0.16); taper(3.2, 1.75, 0.35, 1.15, 0xd8cfb8, 0.16); taper(1.65, 1.65, 1.1, 2.0, stone); taper(1.65, 1.36, 2.0, 2.25, stone); for (let k = 0; k < 3; k++) taper(1.36, 1.36, 2.27 + k * 0.72, 2.97 + k * 0.72, k % 2 ? stone : light); taper(1.3, 1.3, 2.2, 4.4, 0xb9af96); taper(1.36, 1.68, 4.41, 4.62, stone); taper(1.68, 1.68, 4.62, 5.75, light); taper(1.12, 1.12, 5.75, 5.9, 0x47544d);
    for (let k = 0; k < 70; k++) { const u = between(-1.1, 1.1), w = between(1.9, 3), q = between(0.06, 0.11), y = 1.15 - (w - 1.75) / 1.45 * 0.8; Q.box(u - q, u + q, y, y + 0.2, w - q, w + q, [0xc21f2e, 0xc21f2e, 0xe9e4da, 0x3f6b34][k % 4]); }
    solid([Q.xz(-3.3, 3.3), Q.xz(3.3, 3.3), Q.xz(3.3, -3.3), Q.xz(-3.3, -3.3)]);
    const txt = layer(512, 1024, '#fff', (c) => { c.clearRect(0, 0, 512, 1024); c.fillStyle = '#3a352c'; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.save(); c.translate(256, 170); c.beginPath(); c.moveTo(-34, -40); c.bezierCurveTo(-60, -20, -120, -40, -100, -120); c.bezierCurveTo(-140, -70, -140, 10, -52, 16); c.lineTo(-90, 34); c.lineTo(-44, 44); c.lineTo(-24, 110); c.lineTo(24, 110); c.lineTo(44, 44); c.lineTo(90, 34); c.lineTo(52, 16); c.bezierCurveTo(140, 10, 140, -70, 100, -120); c.bezierCurveTo(120, -40, 60, -20, 34, -40); c.closePath(); c.fill(); for (const [x, y] of [[0, -84], [-110, 104], [110, 104]]) { c.beginPath(); c.arc(x, y, 17, 0, 6.3); c.fill(); } c.restore();
      c.font = 'bold 74px Georgia, serif'; ['MARELE', 'ȘI', 'SFÂNTUL', 'ȘTEFAN'].forEach((t, i) => c.fillText(t, 256, 440 + i * 86, 480)); c.fillStyle = '#6d2f26'; c.fillText('1457', 256, 812); c.fillText('1504', 256, 898); });
    const tm = new T.MeshStandardMaterial({ map: texture(txt, true, true), transparent: true, alphaTest: 0.35, roughness: 0.7 }), face = (y0, y1, v0, v1, w) => { const g = new T.PlaneGeometry(1.9, y1 - y0), a = g.attributes.uv; a.setY(0, v1); a.setY(1, v1); a.setY(2, v0); a.setY(3, v0); const m = new T.Mesh(g, tm), p = Q.at(0, (y0 + y1) / 2, w); m.position.set(...p); m.rotation.y = Math.atan2(Q.nx, Q.nz); scene.add(m); };
    face(4.68, 5.7, 0.7, 1, 1.695); face(2.3, 4.38, 0.08, 0.63, 1.375);

    // Статуя: длинное платье, корона, правая рука вперёд, в левой держава с крестом
    const pos = [], nor = [], col = [], tmp = new T.Vector3(), dye = new T.Color(), add = (g, m, k = 0x48544f) => { const q = g.index ? g.toNonIndexed() : g; if (m) q.applyMatrix4(m); const P = q.attributes.position, V = q.attributes.normal; dye.set(k); for (let i = 0; i < P.count; i++) { pos.push(P.getX(i), P.getY(i), P.getZ(i)); nor.push(V.getX(i), V.getY(i), V.getZ(i)); const d = 0.86 + 0.14 * Math.sin(P.getX(i) * 9 + P.getY(i) * 5) + (V.getY(i) > 0.5 ? 0.18 : 0); col.push(dye.r * d, dye.g * d, dye.b * d); } };
    const loft = (rings, seg = 40, fold = 0) => { const g = new T.BufferGeometry(), v = [], ix = []; rings.forEach(([y, rx, rz, ox = 0, oz = 0, f = 0]) => { for (let i = 0; i <= seg; i++) { const a = i / seg * Math.PI * 2, k = 1 + f * (0.6 * Math.sin(a * 9 + 0.6) + 0.4 * Math.sin(a * 14 + y)); v.push(ox + Math.cos(a) * rx * k, y, oz + Math.sin(a) * rz * k); } }); for (let j = 0; j + 1 < rings.length; j++) for (let i = 0; i < seg; i++) { const a = j * (seg + 1) + i, b = a + seg + 1; ix.push(a, b, a + 1, b, b + 1, a + 1); } g.setAttribute('position', new T.Float32BufferAttribute(v, 3)); g.setIndex(ix); g.computeVertexNormals(); return g; };
    const at = (x, y, z, sx = 1, sy = 1, sz = 1, rx = 0, ry = 0, rz = 0) => new T.Matrix4().compose(new T.Vector3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz)), new T.Vector3(sx, sy, sz)), ball = (x, y, z, a, b, c, k) => add(new T.SphereGeometry(1, 18, 14), at(x, y, z, a, b, c), k);
    const limb = (a, b, r0, r1, k, squash = 1) => { const p = new T.Vector3(...a), q = new T.Vector3(...b), d = q.clone().sub(p), l = d.length(), g = new T.CylinderGeometry(r1, r0, l, 16, 1); add(g, new T.Matrix4().compose(p.clone().add(q).multiplyScalar(0.5), new T.Quaternion().setFromUnitVectors(tmp.set(0, 1, 0), d.normalize()), new T.Vector3(1, 1, squash)), k); };
    const D1 = 0x3d4844, D2 = 0x55625c;
    add(loft([[0, 0.98, 0.76, 0, 0, 0.05], [0.12, 1.0, 0.78, 0, 0, 0.055], [1.2, 0.86, 0.66, 0, 0, 0.05], [2.4, 0.76, 0.58, 0, 0, 0.035], [3.1, 0.76, 0.56, 0, 0, 0.02], [3.7, 0.84, 0.56, 0, 0, 0.01], [4.1, 0.86, 0.5], [4.32, 0.62, 0.4], [4.42, 0.32, 0.3], [4.6, 0.2, 0.22]]));
    add(loft([[0.05, 1.08, 0.62, 0, -0.24, 0.06], [2, 0.92, 0.54, 0, -0.2, 0.05], [3.6, 0.98, 0.5, 0, -0.14, 0.03], [4.15, 0.92, 0.46, 0, -0.1, 0.02], [4.44, 0.5, 0.36, 0, -0.06]]), null, D1); // плащ за спиной
    add(new T.BoxGeometry(0.36, 3.6, 0.06), at(0, 2.0, 0.66, 1, 1, 1, -0.05), D2); for (let k = 0; k < 9; k++) ball(0, 0.6 + k * 0.38, 0.75 - k * 0.022, 0.06, 0.06, 0.05, D2); add(new T.TorusGeometry(0.62, 0.1, 8, 28), at(0, 4.12, 0.06, 1, 0.72, 1, Math.PI / 2 - 0.25), D2);
    // правая рука
    ball(-0.82, 4.0, 0.02, 0.36, 0.34, 0.36); limb([-0.8, 4.0, 0.02], [-1.42, 3.72, 0.5], 0.36, 0.33); ball(-1.42, 3.72, 0.5, 0.33, 0.33, 0.33); limb([-1.42, 3.72, 0.5], [-1.98, 3.84, 1.02], 0.33, 0.27); limb([-1.3, 3.55, 0.42], [-1.72, 3.5, 0.78], 0.28, 0.2, D1); limb([-1.98, 3.84, 1.02], [-2.12, 3.87, 1.16], 0.15, 0.13, D2); ball(-2.23, 3.88, 1.27, 0.15, 0.09, 0.17, D2); for (let k = 0; k < 4; k++) { const t = -0.35 + k * 0.23; limb([-2.27 - t * 0.08, 3.88, 1.33 - t * 0.05], [-2.52 + t * 0.32, 3.86 - k * 0.012, 1.56 + t * 0.22], 0.04, 0.03, D2); } limb([-2.16, 3.9, 1.33], [-2.12, 3.98, 1.5], 0.042, 0.032, D2);
    // левая рука и держава
    ball(0.82, 4.0, 0.02, 0.36, 0.34, 0.36); limb([0.82, 4.0, 0.02], [1.12, 3.24, 0.22], 0.36, 0.34); ball(1.12, 3.24, 0.22, 0.34, 0.34, 0.34); limb([1.12, 3.24, 0.22], [0.78, 3.36, 0.78], 0.34, 0.24); limb([1.1, 3.02, 0.24], [0.9, 2.8, 0.52], 0.28, 0.12, D1); ball(0.7, 3.42, 0.9, 0.16, 0.12, 0.16, D2); ball(0.68, 3.7, 0.98, 0.26, 0.26, 0.26, D2); for (let k = 0; k < 4; k++) limb([0.52 + k * 0.1, 3.42, 1.04], [0.5 + k * 0.11, 3.64, 1.22], 0.04, 0.03, D2); add(new T.BoxGeometry(0.05, 0.3, 0.05), at(0.68, 4.08, 0.98), D2); add(new T.BoxGeometry(0.2, 0.05, 0.05), at(0.68, 4.12, 0.98), D2);
    // голова: длинные волосы, усы, корона
    ball(0, 4.86, 0.02, 0.27, 0.36, 0.3, D2); add(loft([[4.26, 0.5, 0.26, 0, -0.12, 0.05], [4.5, 0.46, 0.3, 0, -0.1, 0.06], [4.8, 0.37, 0.32, 0, -0.08, 0.05], [5.08, 0.33, 0.32, 0, -0.04, 0.03]]), null, D1); add(new T.ConeGeometry(0.07, 0.22, 8), at(0, 4.87, 0.33, 1, 1, 1, -0.25), D2); for (const s of [-1, 1]) { ball(s * 0.11, 4.96, 0.265, 0.09, 0.03, 0.05, D1); ball(s * 0.11, 4.9, 0.27, 0.045, 0.025, 0.03, 0x20282a); limb([s * 0.02, 4.75, 0.32], [s * 0.2, 4.67, 0.24], 0.045, 0.02, D1); ball(s * 0.14, 4.8, 0.22, 0.09, 0.08, 0.07, D2); } ball(0, 4.57, 0.2, 0.13, 0.1, 0.12, D2); ball(0, 4.685, 0.295, 0.07, 0.02, 0.03, D1);
    add(new T.CylinderGeometry(0.4, 0.35, 0.2, 24, 1, true), at(0, 5.14, 0), D2); add(new T.TorusGeometry(0.355, 0.035, 6, 28), at(0, 5.06, 0, 1, 1, 1, Math.PI / 2), D2); for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2, x = Math.sin(a) * 0.41, z = Math.cos(a) * 0.41, big = k % 2 === 0; add(new T.ConeGeometry(0.1, big ? 0.3 : 0.18, 4), at(x, 5.22 + (big ? 0.12 : 0.07), z, 1, 1, 0.4, 0, a), D2); if (big) { add(new T.BoxGeometry(0.05, 0.2, 0.04), at(x, 5.52, z, 1, 1, 1, 0, a), D2); add(new T.BoxGeometry(0.16, 0.05, 0.04), at(x, 5.53, z, 1, 1, 1, 0, a), D2); } } ball(0, 5.1, 0, 0.35, 0.2, 0.35, D1);
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new T.Float32BufferAttribute(col, 3));
    const king = new T.Mesh(g, new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, metalness: 0.45, side: T.DoubleSide })); king.castShadow = king.receiveShadow = true; king.position.set(...Q.at(0, 5.88, 0)); king.rotation.y = Math.atan2(Q.nx, Q.nz); scene.add(king);
  }
  { // колокольня собора Святого Николая
    const p = pairs(D.buildings.find((b) => b[0] === 'clopot')[2]), x = p.reduce((s, a) => s + a[0], 0) / 4, z = p.reduce((s, a) => s + a[1], 0) / 4, cream = 0xeadcb6, trim = 0xf6efda, dark = 0x3a3430;
    const e = p.map((b, i) => Frame.edge(B, p[(i || 4) - 1], b)), f0 = e.sort((a, b) => Math.hypot(a.x - 180.3, a.z + 322) - Math.hypot(b.x - 180.3, b.z + 322))[0], t = new Frame(B, x, z, f0.rx, f0.rz), k = 3.75;
    const side = [0, 1, 2, 3].map((i) => { const a = i * Math.PI / 2, c = Math.round(Math.cos(a)), s = Math.round(Math.sin(a)); return new Frame(B, x, z, t.rx * c + t.nx * s, t.rz * c + t.nz * s); });
    const arch = (f, u, y, w, h, d, col, o = 0.04) => f.prism([[u - w, y], [u + w, y], ...Array.from({ length: 9 }, (_, i) => [u + Math.cos(i / 8 * Math.PI) * w, y + h + Math.sin(i / 8 * Math.PI) * w])], d, d + o, col);
    const tier = (h, y0, y1) => { t.box(-h, h, y0, y1, -h, h, cream); t.box(-h - 0.3, h + 0.3, y1 - 0.3, y1 + 0.12, -h - 0.3, h + 0.3, trim); };
    for (const f of side) f.prism([[-k - 0.55, 0], [k + 0.55, 0], [k + 0.02, 6], [k, 10.2], [-k, 10.2], [-k - 0.02, 6]], k - 0.02, k + 0.02, cream); tier(k, 0, 10.3); tier(k * 0.95, 10.3, 15.6); tier(k * 0.9, 15.6, 19.8);
    for (const f of side) { arch(f, 0, 0, 1.25, 2.3, k + 0.02, trim, 0.12); arch(f, 0, 0, 0.95, 2.2, k + 0.13, dark); for (const u of [-0.95, 0, 0.95]) { arch(f, u, 5.6, 0.4, 2.1, k, trim, 0.08); arch(f, u, 5.7, 0.28, 2, k + 0.07, dark); arch(f, u, 11.4, 0.38, 1.9, k * 0.95, trim, 0.08); arch(f, u, 11.5, 0.27, 1.8, k * 0.95 + 0.07, dark); } const ring = (r) => Array.from({ length: 16 }, (_, i) => [Math.cos(i / 8 * Math.PI) * r, 17.6 + Math.sin(i / 8 * Math.PI) * r]); f.prism(ring(0.85), k * 0.9, k * 0.9 + 0.08, trim); f.prism(ring(0.62), k * 0.9 + 0.08, k * 0.9 + 0.12, dark); }
    t.round(0, 0, 19.8, 21.2, 3.15, 3.15, trim, 8); t.round(0, 0, 21.2, 24.3, 1.1, 1.1, 0x4b443c, 8); for (let i = 0; i < 8; i++) { const a = (i + 0.5) / 8 * Math.PI * 2; t.round(Math.cos(a) * 2.7, Math.sin(a) * 2.7, 21.2, 24.4, 0.34, 0.3, cream, 8); } t.round(0, 0, 24.3, 25.1, 3.1, 3.1, trim, 16); t.round(0, 0, 25.1, 25.3, 3.4, 3.2, 0xb9c0c4, 16, 'metal');
    for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI / 2, b = (i + 1) / 6 * Math.PI / 2; t.round(0, 0, 25.3 + Math.sin(a) * 2.7, 25.3 + Math.sin(b) * 2.7, Math.cos(a) * 2.75, Math.max(0.12, Math.cos(b) * 2.75), 0x9fb0ba, 16, 'metal'); } t.round(0, 0, 28, 28.9, 0.28, 0.1, 0x9fb0ba, 8, 'metal'); t.box(-0.05, 0.05, 28.9, 31, -0.05, 0.05, 0xd9b44a, 'metal'); t.box(-0.6, 0.6, 30.1, 30.2, -0.05, 0.05, 0xd9b44a, 'metal'); t.box(-0.33, 0.33, 30.5, 30.58, -0.05, 0.05, 0xd9b44a, 'metal');
  }

  // ---------- Магазины у примэрии: Bomba с соседями и Bonus ----------
  {
    const poly = pairs(D.buildings.find((b) => b[0] === 'bomba')[2]), h = 4.7; B.wall('plain', poly, 0, h, 0xd9d4c8); B.flat('roof', poly, h, 0x4a78c4, 0.2);
    const near2 = (e) => Math.hypot(e[0][0] + e[1][0] - 472, e[0][1] + e[1][1] + 703), e = poly.map((b, i) => [poly[(i || poly.length) - 1], b]).sort((p, q) => near2(p) - near2(q))[0], f = Frame.edge(B, ...e), L = f.len / 2, red = 0xb01824, dk = 0x26333d;
    const glass = (a, b, y0, y1, step = 1.5, w = 0.12) => { f.box(a, b, y0, y1, 0, w, dk, 'metal'); for (let u = a; u <= b + 0.01; u += (b - a) / Math.max(1, Math.round((b - a) / step))) f.box(u - 0.04, u + 0.04, y0, y1, w, w + 0.05, 0xd4d8da); };
    f.box(-L, L, 0, 0.35, 0, 0.3, 0x9a958b);
    // Darwin: чёрный угол
    f.box(-L, -23, 0.35, 4.9, 0, 0.1, 0x17191b); glass(-L + 0.6, -23.6, 0.5, 3.4); f.box(-L - 0.2, -23, 3.5, 5.1, 0, 0.9, 0x17191b); sign(f, 26, -L + 0.8, -L + 5, 3.8, 4.8, 0.93);
    // Bomba: красная стена с рекламой и вход-портал
    f.box(-23, -9, 0.35, 5, 0, 0.3, red); f.box(-22.4, -16.2, 0.7, 4.3, 0.3, 0.36, 0xc4303a); f.round(-19.6, 0.36, 0.7, 0.7, 0.01, 0.01, red, 4); f.prism(Array.from({ length: 20 }, (_, i) => [-20.4 + Math.cos(i / 10 * Math.PI) * 1.5, 2.5 + Math.sin(i / 10 * Math.PI) * 1.5]), 0.36, 0.4, 0xdfe6ea); f.box(-21.2, -19.6, 1.7, 2.7, 0.4, 0.44, 0x5d6b77); f.box(-20.9, -19.9, 2.7, 3.2, 0.4, 0.44, 0x7d8b96); sign(f, 22, -18.7, -16.4, 1.1, 1.8, 0.39);
    f.box(-15.6, -9.6, 0, 4.4, 0.3, 1.3, red); f.box(-14.4, -10.8, 0, 3.2, 1.3, 1.36, 0xe4e7e8); for (let k = 0; k < 4; k++) f.box(-14.3 + k * 0.88, -13.52 + k * 0.88, 0.15, 3.05, 1.36, 1.4, dk, 'metal'); for (const u of [-15.35, -10.55]) for (let k = 0; k < 6; k++) f.box(u, u + 0.7, 0.9 + k * 0.5, 1.12 + k * 0.5, 1.3, 1.33, 0xf0eeee);
    f.box(-16, -9.2, 4.3, 7.1, 0.5, 1.5, red); sign(f, 22, -15.6, -9.6, 5.2, 6.95, 1.53); sign(f, 27, -14.7, -10.5, 4.55, 5.1, 1.53);
    // сине-белый магазин, Hi-Tech и остальные
    f.box(-9, -2, 0.35, 5, 0, 0.12, 0xe8eaeb); glass(-8.6, -2.4, 0.5, 3.3, 1.5, 0.2); f.box(-9, -2, 3.5, 4.8, 0, 0.7, 0x2457b0); sign(f, 20, -8, -3, 3.65, 4.65, 0.73);
    f.box(-2, 11, 0.35, 5, 0, 0.12, 0xe8e6e0); glass(-1.6, 10.6, 0.5, 3.3, 1.5, 0.2); f.box(-2, 11, 3.5, 5, 0, 0.7, 0xc3202b); sign(f, 25, 2, 7.6, 3.65, 4.85, 0.73);
    let k = 0; for (let u = 11; u < L - 3; u += 6.6, k++) { const b = Math.min(L, u + 6.4); glass(u + 0.2, b, 0.5, 3.3, 1.5, 0.2); f.box(u, b, 3.5, 4.7, 0, 0.6, [0x1f6b45, 0x24303c, 0x141414][k % 3]); sign(f, [5, 21, 17][k % 3], u + 0.8, b - 0.8, 3.65, 4.55, 0.63); }
  }
  {
    const f = Frame.edge(B, [308, -322], [273, -305]), white = 0xe9e9e4, cream = 0xd6cbb0, dk = 0x22303b, foot = [[-19.4, 0], [14.6, 0], [17.8, -1.6], [19.9, -4.6], [20.6, -8.6], [20, -12.8], [18, -16.4], [15, -18.6], [-19.4, -18.6]], out = (k, d = 0) => foot.map(([u, w]) => f.xz(u * k, -9.3 + (w + 9.3) * k + d)), H = 11.3;
    solid(out(1), true); B.wall('plain', out(0.94), 0, 4.1, cream); B.wall('plain', out(1), 4, H, white); B.flat('plain', out(1).reverse(), 4, 0xb9b7b0); B.flat('roof', out(1), H, 0xd9d2bd, 0.2); f.box(-19.7, 14.7, 4, 4.95, 0, 0.55, white);
    out(1).forEach((b, i, a) => { if (i > 1 && i < 8) { const e = Frame.edge(B, a[i - 1], b); for (const y of [6.3, 8.7]) e.box(-e.len / 2, e.len / 2, y, y + 0.04, 0, 0.015, 0xb7b7b1); for (const t of [-1, 0]) e.box(t * e.len / 2, t * e.len / 2 + 0.04, 4, H, 0, 0.015, 0xb7b7b1); } });
    f.box(-19, 14.5, 5, 8.5, 0, 0.08, 0x33485a, 'metal'); for (let i = 0; i <= 20; i++) f.box(-19 + i * 1.675 - 0.035, -19 + i * 1.675 + 0.035, 5, 8.5, 0.08, 0.14, 0x1a2026); f.box(-19, 14.5, 7, 7.07, 0.08, 0.14, 0x1a2026);
    sign(f, 23, 3, 12.6, 8.95, 10.95, 0.06); f.box(1.6, 2.7, 8.95, 10.9, 0, 0.1, 0x27b07a); sign(f, 24, -5.6, -0.6, 8.9, 10.9, 0.08);
    f.box(-18, 13.4, 0.15, 3.9, -0.6, -0.4, dk, 'metal'); for (let i = 0; i <= 16; i++) f.box(-18 + i * 1.96 - 0.05, -18 + i * 1.96 + 0.05, 0.15, 3.9, -0.4, -0.34, 0x14181b);
    f.box(3.7, 5.9, 2.75, 3.85, -0.34, -0.2, 0x0f5a52); f.box(3.9, 5.7, 0.15, 2.7, -0.34, -0.28, 0x11161a, 'metal'); for (const u of [4.75, 4.85]) f.box(u - 0.02, u + 0.02, 1, 1.6, -0.28, -0.22, 0xc9ced1, 'metal'); f.box(7.2, 10.2, 2.75, 3.85, -0.34, -0.2, 0x1b3a8c); sign(f, 24, 7.3, 10.1, 2.8, 3.8, -0.17);
    f.box(10.8, 13.2, 0.15, 3.85, -0.34, -0.15, 0x2f9e3a); f.box(11.8, 12.7, 0.9, 2.3, -0.15, 0.05, 0xd4d8d9); f.box(11.95, 12.55, 1.6, 2.1, 0.05, 0.07, 0x2b4a63, 'metal'); 
    f.box(-17, 1.5, 0, 0.5, 0.9, 2.2, cream); for (let u = -17; u <= 1.4; u += 0.36) f.box(u, u + 0.03, 0.5, 1.4, 2.1, 2.13, 0x2e3133, 'metal'); f.box(-17, 1.5, 1.4, 1.45, 2.08, 2.15, 0x2e3133, 'metal'); solid([f.xz(-17, 2.2), f.xz(1.5, 2.2), f.xz(1.5, 0), f.xz(-17, 0)]);
    f.box(14, 21.5, 0, 1.1, 0.9, 2.3, cream); f.box(14.2, 21.3, 1.1, 1.45, 1.1, 2.1, 0xffffff, 'hedge'); solid([f.xz(14, 2.3), f.xz(21.5, 2.3), f.xz(21.5, 0.9), f.xz(14, 0.9)]);
  }

  // ---------- Рынок: арка с окнами, ряды и Moldcell ----------
  const alley = new Frame(B, 263.5, -246, 0.567, 0.8237);
  {
    const poly = pairs(D.buildings.find((b) => b[0] === 'market')[2]), m = new Frame(B, ...C.xz(104, 104.8), -C.rx, -C.rz), a = 26, sp = 4.6, rise = 8.6, R = (a * a + rise * rise) / 2 / rise, top = (u) => sp + Math.sqrt(Math.max(0, R * R - u * u)) - (R - rise), white = 0xe6e5dc, deep = -61;
    // низкая часть рядом и стены зала
    m.box(26, 45, 0, 7.6, deep, -2, 0xd2c9b4); m.box(25.8, 45.2, 7.6, 8, deep - 0.2, -1.8, 0xe6e1d2);
    for (const s of [-1, 1]) m.box(Math.min(s * a, s * (a - 0.4)), Math.max(s * a, s * (a - 0.4)), 0, sp, deep, 0, 0xd2c9b4);
    const N1 = 20, pt = (i) => -a + 2 * a * i / N1;
    for (let i = 0; i < N1; i++) { const u = pt(i), v = pt(i + 1), y = top(u), z = top(v); // свод, белый обод и рёбра
      B.quad('metal', [m.at(u, y, 0.9), m.at(v, z, 0.9), m.at(v, z, deep), m.at(u, y, deep)], [[0, 0], [1, 0], [1, 1], [0, 1]], i % 2 ? 0x59626a : 0x626c74);
      for (const [w0, w1] of [[0, 0.9], [deep, deep + 0.5]]) m.prism([[u, Math.max(0, y - 0.9)], [v, Math.max(0, z - 0.9)], [v, z + 0.12], [u, y + 0.12]], w0, w1, white);
      for (let w = -12; w > deep; w -= 12) m.prism([[u, y - 0.1], [v, z - 0.1], [v, z + 0.22], [u, y + 0.22]], w - 0.25, w + 0.25, 0x777f86); }
    const arch = [[-a + 0.4, 0], [a - 0.4, 0], ...Array.from({ length: 21 }, (_, i) => { const u = a - 0.4 - i * (2 * a - 0.8) / 20; return [u, top(u) - 0.4]; })];
    m.prism(arch, 0, 0.1, 0x3d4c58, 'metal'); m.prism(arch, deep, deep + 0.1, 0xd2c9b4);
    for (let u = -a + 1.4, k = 0; u < a - 1; u += 1.45, k++) { m.box(u - 0.05, u + 0.05, 4.2, top(u) - 0.6, 0.1, 0.2, 0xe9ebe9); for (let y = 6 + (k % 2) * 0.9; y < top(u + 1.45) - 0.9 && y < top(u) - 0.9; y += 2.3) m.box(u, u + 1.45, y, y + 0.08, 0.1, 0.18, 0xe9ebe9); }
    m.box(-a, a, 0, 4.2, 0, 0.25, 0xd9d2c0); m.box(-a, a, 4.1, 4.35, 0, 0.6, white);
    // вход под дугой
    m.box(0.2, 7, 0, 3.4, 0.25, 0.35, 0x2c363e, 'metal'); for (let k = 0; k <= 5; k++) m.box(0.2 + k * 1.36 - 0.05, 0.2 + k * 1.36 + 0.05, 0, 3.4, 0.35, 0.45, 0xf2f3f1); m.box(0.2, 7, 2.3, 2.4, 0.35, 0.45, 0xf2f3f1); m.box(0.1, 7.1, 3.4, 4.4, 0.3, 1.6, 0x4b2a6e);
    m.prism([[-0.4, 4.4], [7.6, 4.4], ...Array.from({ length: 11 }, (_, i) => [3.6 + Math.cos(i / 10 * Math.PI) * 4, 4.4 + Math.sin(i / 10 * Math.PI) * 2])], 0.4, 1.8, 0xf1ecdf); sign(m, 29, 0.6, 6.6, 4.55, 5.35, 1.83); m.prism(Array.from({ length: 14 }, (_, i) => [3.6 + Math.cos(i / 7 * Math.PI) * 0.95, 5.8 + Math.sin(i / 7 * Math.PI) * 0.36]), 1.8, 1.86, 0xc3202b);
    m.box(-13, -0.6, 3, 4.6, 0.3, 1.2, 0x1f6b45); sign(m, 5, -8, -1.4, 3.3, 4.35, 1.23); m.box(8.2, 20, 3, 4.6, 0.3, 1.2, 0xe9e6df); sign(m, 21, 10, 17, 3.3, 4.35, 1.23);
    // буквы над аркой
    const arc = layer(1024, 256, '#fff', (c) => { c.clearRect(0, 0, 1024, 256); c.fillStyle = '#c3202b'; c.strokeStyle = '#8f151e'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = 'bold 74px Arial, sans-serif'; const put = (t, from) => [...t].forEach((l, i) => { const u = from + i * 3.1, x = 512 + u * 25.6, y = 244 - (top(u) - 9.2) * 25.6 - 44; c.save(); c.translate(x, y); c.rotate(u / R); c.fillText(l, 0, 0); c.restore(); }); put('PIAȚA', -15.9); put('РЫНОК', 3.5); const y = 244 - (top(0) - 9.2) * 25.6 - 36; c.beginPath(); c.ellipse(512, y, 44, 28, 0, 0, 6.3); c.fill(); c.fillStyle = '#fff'; c.font = 'bold 17px Arial'; c.fillText('PIAȚA', 512, y - 9); c.fillText('CENTRALĂ', 512, y + 9, 76); });
    const am = new T.MeshStandardMaterial({ map: texture(arc, true, true), transparent: true, alphaTest: 0.4, roughness: 0.6, side: T.DoubleSide }), ap = new T.Mesh(new T.PlaneGeometry(40, 10), am); ap.position.set(...m.at(0, 9.2 + 5 - 0.47, 0.7)); ap.rotation.y = Math.atan2(m.nx, m.nz); ap.castShadow = true; scene.add(ap);
    // Moldcell
    { const p = pairs(D.buildings.find((b) => b[0] === 'moldcell')[2]), V = 0x46297a; B.flat('roof', p, 5.1, 0xb5b2ac, 0.2);
      p.forEach((b, i) => { const q = p[(i || p.length) - 1], f = Frame.edge(B, q, b), L = f.len / 2; if (f.len < 0.3) return; const n = Math.max(1, Math.round(f.len / 2.4)); f.box(-L, L, 0, 0.35, -0.2, 0.05, 0x5b5d60); B.quad('metal', [f.at(-L, 0.35, 0), f.at(L, 0.35, 0), f.at(L, 3.5, 0), f.at(-L, 3.5, 0)], [[0, 0], [1, 0], [1, 1], [0, 1]], 0x3a464f); if (f.len > 1.5) for (let k = 0; k <= n; k++) f.box(-L + k * f.len / n - 0.07, -L + k * f.len / n + 0.07, 0, 3.5, 0, 0.1, 0xe4e5e6); f.box(-L - 0.25, L + 0.25, 3.5, 5.3, -0.3, 0.3, V); if (f.len > 9.5) sign(f, 28, -3, 3, 3.75, 5.05, 0.33); }); }
    // торговые ряды: стол, навес, товар
    const stall = (u, w, dir, kind) => { const f = new Frame(B, ...C.xz(u, w), C.nx * dir * -1, C.nz * dir * -1), roof = [0x2a5fb4, 0x2f7f4f, 0xb52a32, 0xe0b23a][kind % 4]; // лицо к проходу
      for (const p of [-1.9, 1.9]) for (const d of [-0.65, 0.65]) f.box(p - 0.03, p + 0.03, 0, d > 0 ? 2.25 : 2.6, d - 0.03, d + 0.03, 0xaeb4b8, 'metal');
      f.prism([[-2.1, 0], [2.1, 0], [2.1, 0.01], [-2.1, 0.01]], 0, 0.01, 0xcccccc); B.quad('plain', [f.at(-2.1, 2.2, 1.05), f.at(2.1, 2.2, 1.05), f.at(2.1, 2.68, -0.8), f.at(-2.1, 2.68, -0.8)], [[0, 0], [1, 0], [1, 1], [0, 1]], roof); B.quad('plain', [f.at(2.1, 2.19, 1.05), f.at(-2.1, 2.19, 1.05), f.at(-2.1, 2.67, -0.8), f.at(2.1, 2.67, -0.8)], [[0, 0], [1, 0], [1, 1], [0, 1]], roof); f.box(-2.1, 2.1, 2.0, 2.2, 1.02, 1.06, roof);
      f.box(-1.8, 1.8, 0, 0.78, -0.35, 0.6, kind % 2 ? 0xe9e6df : 0x37506e); f.box(-1.85, 1.85, 0.78, 0.83, -0.4, 0.65, 0x8a6a48);
      if (kind % 2) for (let i = 0; i < 6; i++) { const x = -1.72 + i * 0.58, c = [0xc8362d, 0xe8a029, 0x5d9b3b, 0xd9cf3c, 0x7a3c78, 0xe2632b][(i + kind) % 6]; f.box(x, x + 0.52, 0.83, 0.98, -0.3, 0.55, 0x9a744a); for (let k = 0; k < 9; k++) { const p = x + 0.1 + (k % 3) * 0.16, d = -0.15 + Math.floor(k / 3) * 0.26; f.box(p - 0.07, p + 0.07, 0.96, 1.1, d - 0.07, d + 0.07, c); } }
      else { for (let i = 0; i < 9; i++) { const x = -1.7 + i * 0.38; f.box(x, x + 0.33, 0.83, 0.93 + (i % 3) * 0.04, -0.25, 0.5, [0xd8d2c4, 0x2f3e66, 0xa8323a, 0x3d3d40, 0xd99a9a][(i + kind) % 5]); } for (let i = 0; i < 8; i++) { const x = -1.7 + i * 0.44; f.box(x, x + 0.36, 1.2 + (i % 2) * 0.15, 2.05, -0.7, -0.64, [0x22252c, 0xb23a48, 0x30507a, 0xe3ddd0, 0x4d6b4a][(i * 2 + kind) % 5]); } f.box(-1.9, 1.9, 2.05, 2.08, -0.69, -0.65, 0xaeb4b8, 'metal'); }
      solid([f.xz(-1.95, 0.7), f.xz(1.95, 0.7), f.xz(1.95, -0.7), f.xz(-1.95, -0.7)]); };
    [[95, 83.2, 1, 0], [97.9, 93.2, 1, 1], [97.9, 98, 1, 2], [102.9, 84, -1, 3], [102.9, 88.8, -1, 2], [102.9, 93.6, -1, 1], [102.9, 98.4, -1, 4]].forEach((q) => stall(...q));
    { const f = new Frame(B, ...C.xz(97.6, 78.6), -C.rx, -C.rz); f.box(-0.8, 0.8, 0.25, 1.05, -0.45, 0.45, 0xc3202b); sign(f, 34, -0.75, 0.75, 0.4, 0.9, 0.47); f.box(-0.8, 0.8, 1.05, 1.1, -0.5, 0.55, 0xd3d6d8, 'metal'); for (const u of [-0.75, 0.75]) f.box(u - 0.03, u + 0.03, 1.1, 2.1, -0.4, -0.34, 0x26467f); f.box(-1, 1, 2.1, 2.22, -0.7, 0.8, 0x2a5fb4); for (const u of [-0.6, 0.6]) f.round(u, 0.5, 0, 0.3, 0.14, 0.14, 0x202224, 8); solid([f.xz(-0.85, 0.55), f.xz(0.85, 0.55), f.xz(0.85, -0.5), f.xz(-0.85, -0.5)]); }
    B.flat('paver', [C.xz(94, 80), C.xz(103.8, 80), C.xz(103.8, 104.5), C.xz(94, 104.5)], 0.004, 0xffffff);
  }
  // ---------- Лицей имени Гоголя (школа №6) ----------
  {
    const poly = pairs(D.buildings.find((b) => b[0] === 'school')[2]), H = 9.2, cream = 0xefe2b2, pale = 0xf6f0da, base = 0x868c93; B.flat('roof', poly, H + 0.3, 0xc06a4c, 0.2);
    poly.forEach((b, i) => {
      const a = poly[(i || poly.length) - 1], f = Frame.edge(B, a, b), L = f.len / 2, front = Math.hypot(f.x - 33.35, f.z + 195.8) < 3; if (f.len < 0.5) return;
      f.box(-L - 0.2, L + 0.2, H - 0.1, H + 0.2, -0.3, 0.35, front ? pale : 0xb4a78d); f.box(-L - 0.35, L + 0.35, H + 0.2, H + 0.42, -0.3, 0.6, front ? cream : 0xa89a80); f.box(-L, L, 0, 0.95, -0.1, 0.12, front ? base : 0x8b8578);
      const face = (u0, u1, n, col, mat) => B.quad(mat, [f.at(u0, 0.95, 0.01), f.at(u1, 0.95, 0.01), f.at(u1, H, 0.01), f.at(u0, H, 0.01)], [[0, 0], [n / 4, 0], [n / 4, 0.5], [0, 0.5]], col);
      if (!front) { face(-L, L, Math.max(1, Math.round(f.len / 3)), 0xe0d2b4, 'hall'); f.box(-L, L, 4.95, 5.12, 0, 0.12, 0xb4a78d); return; }
      // главный фасад: глухие края, окна, четыре колонны с фронтоном
      for (const s of [-1, 1]) {
        const o = (p, q) => [Math.min(s * p, s * q), Math.max(s * p, s * q)], [e0, e1] = o(12.6, L), [w0, w1] = o(4.7, 12.6);
        f.box(e0, e1, 0.95, H, -0.1, 0.03, cream); f.box(e0 + 0.5, e1 - 0.5, 1.6, H - 1.2, 0.03, 0.07, 0xe6d8a4); for (let y = 2; y < H - 1.3; y += 0.4) f.box(e0 + 0.5, e1 - 0.5, y, y + 0.025, 0.07, 0.08, 0xcfc08c);
        face(w0, w1, 3, 0xfff0c0, 'stucco'); for (let k = 0; k <= 3; k++) { const u = s * (4.7 + k * 2.633); f.box(u - 0.24, u + 0.24, 0.95, H - 0.9, 0, 0.18, cream); }
        for (let k = 0; k < 3; k++) { const u = s * (4.7 + (k + 0.5) * 2.633); f.box(u - 0.45, u + 0.45, 4.75, 5.45, 0.02, 0.1, pale); f.box(u - 0.18, u + 0.18, 4.95, 5.25, 0.1, 0.16, cream); }
      }
      f.box(-L, L, H - 0.9, H - 0.7, 0, 0.16, pale); face(-4.7, 4.7, 3, 0xfff0c0, 'stucco'); f.box(-0.95, 0.95, 0.95, 4.3, 0.02, 0.14, pale); for (const u of [-0.42, 0.42]) { f.box(u - 0.36, u + 0.36, 1.15, 3.2, 0.14, 0.18, 0xeef0ef); f.box(u - 0.24, u + 0.24, 1.9, 3, 0.18, 0.2, 0x39464f, 'metal'); } f.box(-0.78, 0.78, 3.35, 4.15, 0.14, 0.18, 0x39464f, 'metal');
      for (const u of [-4.2, -1.45, 1.45, 4.2]) { f.box(u - 0.55, u + 0.55, 1.1, 1.45, 1.1, 2.2, base); f.round(u, 1.65, 1.45, 7, 0.45, 0.38, cream, 14); f.round(u, 1.65, 7, 7.65, 0.4, 0.62, 0xe3d49a, 8); f.box(u - 0.6, u + 0.6, 7.65, 7.8, 1.05, 2.25, pale); }
      f.box(-5, 5, 7.8, 8.6, 0, 2.3, cream); f.box(-5.3, 5.3, 8.6, 8.9, 0, 2.6, pale); f.prism([[-5, 8.9], [5, 8.9], [0, 11.5]], 0, 2.1, cream); for (const s of [-1, 1]) f.prism(s < 0 ? [[-5.7, 8.85], [0, 11.75], [0, 12.05], [-5.9, 9.05]] : [[5.7, 8.85], [5.9, 9.05], [0, 12.05], [0, 11.75]], -2, 2.7, 0x8a5a48);
      sign(f, 33, -1.9, 1.9, 9.05, 9.75, 2.13); f.prism(Array.from({ length: 12 }, (_, i) => [Math.cos(i / 6 * Math.PI) * 0.42, 10.25 + Math.sin(i / 6 * Math.PI) * 0.42]), 2.1, 2.2, 0xe3d49a); for (const s of [-1, 1]) f.prism([[s * 0.5, 10.1], [s * 1.9, 9.85], [s * 1.7, 10.15], [s * 0.6, 10.55]][s > 0 ? 'slice' : 'reverse'](), 2.1, 2.17, 0xe3d49a);
      for (let k = 0; k < 7; k++) f.box(-5 - k * 0.32, 5 + k * 0.32, 0, 1.1 - k * 0.157, 2.2 + (k ? (k - 1) * 0.36 : -2.2), 2.2 + k * 0.36, k % 2 ? 0x8d857b : 0x968e83); solid([f.xz(-7, 4.4), f.xz(7, 4.4), f.xz(7, 0), f.xz(-7, 0)]);
      for (const u of [-1.7, 1.3]) for (const [a0, a1, y0, y1] of [[2.4, 4.4, 2, 0.95]]) { for (let k = 0; k <= 4; k++) { const w = a0 + (a1 - a0) * k / 4, y = y0 + (y1 - y0) * k / 4; f.box(u - 0.025, u + 0.025, y - 0.95, y, w - 0.025, w + 0.025, 0x24282b, 'metal'); if (k < 4) f.box(u - 0.03, u + 0.03, y - 0.28, y - 0.2, w, w + 0.5, 0x24282b, 'metal'); } }
      f.box(6.4, 7.7, 5.5, 6.2, 0.18, 0.24, 0x274b9c); f.box(-7.5, -6.6, 5.5, 6, 0.18, 0.24, 0x274b9c); for (const u of [-14, -10.5, 9.5, 12.5, 16]) { f.round(u, 6.4, 0, 0.5, 0.5, 0.62, 0xeeeeea, 8); f.round(u, 6.4, 0.5, 0.8, 0.45, 0.2, 0xffffff, 8, 'hedge'); post(...f.xz(u, 6.4), 0.6); }
    });
  }
  // ---------- Ресторан Oliva ----------
  {
    const poly = pairs(D.buildings.find((b) => b[0] === 'oliva')[2]), wood = 0x7a4a2a, brick = 0xb0604a, blk = 0x17191b, dk = 0x2d3238; B.wall('plain', poly, 0, 4.6, 0xe6dfcf);
    poly.forEach((b, i) => { const a = poly[(i || poly.length) - 1], f = Frame.edge(B, a, b), L = f.len / 2; if (f.len < 0.4) return; const east = f.x > 183 && f.z < -205; if (f.len > 2) for (let u = -L + 0.3; u < L - 1.2; u += 2.1) { const e = Math.min(L - 0.3, u + 1.8); f.box(u, e, east ? 1.3 : 1.7, 4, 0, 0.06, dk, 'metal'); f.box(u - 0.1, e + 0.1, 3.95, 4.1, 0, 0.12, wood); f.box((u + e) / 2 - 0.05, (u + e) / 2 + 0.05, 1.6, 4, 0.06, 0.12, wood); if (!east) f.box(u, e, 0.5, 1.6, 0, 0.08, 0x4f8573); } f.box(-L - 0.3, L + 0.3, 4.5, 4.8, -0.2, 0.55, 0x5a3a2a); });
    const cx = poly.reduce((q, p) => q + p[0], 0) / poly.length, cz = poly.reduce((q, p) => q + p[1], 0) / poly.length, O = B.bin('roof', cx, cz), rc = new T.Color(0x8a5a44); // невысокая черепичная крыша
    poly.forEach((b, i) => { const a = poly[(i || poly.length) - 1], p = [a[0], 4.75, a[1]], q = [b[0], 4.75, b[1]], t = [cx, 6.7, cz], n = new T.Vector3(q[0] - p[0], 0, q[2] - p[2]).cross(new T.Vector3(t[0] - p[0], t[1] - p[1], t[2] - p[2])).normalize(); B.tri(O, [p, q, t], n.toArray(), [[0, 0], [Math.hypot(b[0] - a[0], b[1] - a[1]) / 4, 0], [0.5, 2]], rc); });
    const f = new Frame(B, 180, -221.2, -0.7134, 0.7007);
    f.box(-10.6, -1.4, 0, 6.5, -6, 0.6, brick, 'brick', 0.24); f.box(-8.9, -2.3, 0.6, 4.2, 0.6, 0.66, 0xa35643); f.box(-11, -1.4, 4.7, 6.2, 0.5, 1.3, blk); sign(f, 32, -9.2, -3.2, 5.05, 5.95, 1.33);
    f.box(-1.4, 7.4, 0, 1.45, -3, 0.4, 0xe6dfcf); f.box(-1.4, 7.4, 1.45, 4.7, -3, 0.1, 0xe6dfcf); f.box(-1.4, 9, 4.6, 6.8, -3, 3, blk); sign(f, 30, -0.9, 2.5, 4.95, 6.5, 3.03); sign(f, 31, 3.6, 7.6, 5.3, 6.2, 3.03);
    f.box(-1, 1.4, 1.5, 4.4, 0.1, 0.2, wood); for (const u of [-0.4, 0.78]) { f.box(u - 0.42, u + 0.42, 1.7, 3.3, 0.2, 0.24, 0x6f8894, 'metal'); f.box(u - 0.42, u + 0.42, 3.45, 4.25, 0.2, 0.24, dk, 'metal'); }
    for (const [a, b] of [[2, 4.6], [4.8, 7.3]]) { f.box(a, b, 1.6, 4.5, 0.1, 0.16, dk, 'metal'); f.box(a, b, 1.55, 1.68, 0.1, 0.24, wood); f.box(a, b, 3.2, 3.28, 0.16, 0.24, wood); for (const u of [a, (a + b) / 2, b]) f.box(u - 0.06, u + 0.06, 1.55, 4.55, 0.1, 0.24, wood); }
    f.box(1.6, 9, 1.3, 1.5, 0, 2.8, 0xa9aaa6); f.box(-1.4, 1.8, 0, 1.45, 0, 1.2, 0x9b9c98); for (const u of [1.8, 5.4, 8.8]) f.box(u - 0.06, u + 0.06, 0, 4.6, 2.6, 2.74, blk); for (let u = 1.9; u < 9; u += 0.22) f.box(u, u + 0.03, 1.5, 2.35, 2.68, 2.71, blk, 'metal'); f.box(1.8, 9, 2.35, 2.42, 2.64, 2.76, blk);
    for (let k = 0; k < 8; k++) f.box(-1.2, 1.6, 0, 1.45 - k * 0.18, 1.2 + k * 0.32, 1.52 + k * 0.32, 0xa4a5a1); for (const u of [-1.45, 1.85]) for (let k = 0; k < 4; k++) { const w = 1.5 + k * 0.66, y = 1.3 - k * 0.36; f.round(u, w, 0, y + 0.25, 0.16, 0.2, 0x8a5a3c, 8); for (let j = 0; j < 14; j++) { const p = u + between(-0.27, 0.27), q = w + between(-0.27, 0.27), h = y + between(0.25, 0.62); f.box(p - 0.07, p + 0.07, h, h + 0.13, q - 0.07, q + 0.07, j % 4 ? 0xa03f94 : 0x3f6b34); } }
    solid([f.xz(-11, 1.3), f.xz(9, 1.3), f.xz(9, -6), f.xz(-11, -6)], true); solid([f.xz(-1.7, 4), f.xz(9, 4), f.xz(9, 0), f.xz(-1.7, 0)]);
    B.flat('paver', [f.xz(-1.3, 3.8), f.xz(1.7, 3.8), f.xz(1.7, 21), f.xz(-1.3, 21)], 0.01, 0xf4f4f4); // дорожка-мостик с перилами
    for (const u of [-1.5, 1.9]) { f.box(u - 0.04, u + 0.04, 0.98, 1.06, 4.2, 15.5, 0x26282a, 'metal'); f.box(u - 0.03, u + 0.03, 0.12, 0.17, 4.2, 15.5, 0x26282a, 'metal'); for (let w = 4.2; w < 15.5; w += 0.24) f.box(u - 0.015, u + 0.015, 0.1, 1, w, w + 0.03, 0x26282a, 'metal'); solid([f.xz(u - 0.08, 15.6), f.xz(u + 0.08, 15.6), f.xz(u + 0.08, 4), f.xz(u - 0.08, 4)]); for (const w of [5, 10, 15.2]) { f.round(u, w, 0, 2.5, 0.05, 0.04, 0x1f2123, 8, 'metal'); f.round(u, w, 2.5, 2.8, 0.08, 0.15, 0xf0e3b8, 6); f.round(u, w, 2.8, 3, 0.18, 0.02, 0x1f2123, 6, 'metal'); } }
    for (const [u, w] of [[-4, 6], [-6, 8.5], [-5, 11], [4.5, 6.5], [6.5, 9], [5, 12]]) { f.round(u, w, 0, 0.25, 0.3, 0.45, 0xffffff, 9, 'hedge'); f.round(u, w, 0.25, 1.7, 0.45, 0.04, 0xffffff, 9, 'hedge'); }
  }
  // ---------- Центральный парк: розовая аллея и мемориал Высоцкого ----------
  {
    const f = alley, pink = new T.Color().setRGB(1.14, 0.75, 0.69), flat = (mat, p, y, col, k) => B.flat(mat, p.map(([u, w]) => f.xz(u, w)), y, col, k), curb = (u0, u1, w0, w1) => { for (const w of [w0, w1]) f.box(u0, u1, 0, 0.14, w - 0.07, w + 0.07, 0xb9a7a0); for (const u of [u0, u1]) f.box(u - 0.07, u + 0.07, 0, 0.14, w0, w1, 0xb9a7a0); };
    flat('paver', [[-1, -7.6], [92, -7.6], [92, 7.6], [-1, 7.6]], 0.004, pink, 0.5); flat('paver', Array.from({ length: 28 }, (_, i) => [101 + Math.cos(i / 14 * Math.PI) * 15, Math.sin(i / 14 * Math.PI) * 15]), 0.006, pink, 0.5); flat('paver', [[112, -6.4], [205, -6.4], [205, 6.4], [112, 6.4]], 0.004, pink, 0.5);
    // верх аллеи: ступени (пока ровные) и ржавые стальные борта
    flat('plain', [[-26, -8], [-1, -8], [-1, 8], [-26, 8]], 0.03, 0xa39e94); for (let u = -24; u < -2; u += 2.2) f.box(u, u + 0.14, 0, 0.05, -8, 8, 0x7f7a71); for (const s of [-1, 1]) { const w = s * 8.3, p = [[-26, 1.7], [-20, 1.25], [-19.8, 1.6], [-12, 0.9], [-11.8, 1.25], [-4, 0.55], [-3.8, 0.85], [-0.6, 0.4]]; f.prism([[-26, 0], [-0.6, 0], ...p.slice().reverse()], w - 0.16, w + 0.16, 0xa5532a); solid([f.xz(-26, w + 0.2), f.xz(-0.6, w + 0.2), f.xz(-0.6, w - 0.2), f.xz(-26, w - 0.2)]); }
    // клумбы посередине, фонари, лавки и урны
    const bed = (u0, u1, k) => { curb(u0, u1, -1.5, 1.5); flat('grass', [[u0, -1.45], [u1, -1.45], [u1, 1.45], [u0, 1.45]], 0.05, 0xffffff, 0.35); for (const s of [-1, 1]) f.box(u0 + 0.5, u1 - 0.5, 0, 0.55, s * 1.05 - 0.25, s * 1.05 + 0.25, 0xffffff, 'hedge'); for (let i = 0; i < 26; i++) { const u = between(u0 + 0.7, u1 - 0.7), w = between(-0.6, 0.6); f.box(u - 0.08, u + 0.08, 0.05, between(0.2, 0.42), w - 0.08, w + 0.08, [0xc02733, 0xf0bb22, 0xeeeae0][(i + k) % 3]); } solid([f.xz(u0, 1.5), f.xz(u1, 1.5), f.xz(u1, -1.5), f.xz(u0, -1.5)]); };
    for (let u = 6, k = 0; u < 84; u += 13.5, k++) bed(u, u + 10, k); for (let u = 124, k = 0; u < 196; u += 13.5, k++) bed(u, u + 10, k);
    const lamp = (u, w) => { f.round(u, w, 0, 0.5, 0.12, 0.08, 0x23272a, 8, 'metal'); f.round(u, w, 0.5, 5.2, 0.05, 0.045, 0x23272a, 8, 'metal'); f.round(u, w, 5.2, 5.32, 0.05, 0.28, 0x23272a, 10, 'metal'); f.round(u, w, 5.14, 5.2, 0.24, 0.24, 0xf4efdc, 10); post(...f.xz(u, w), 0.14); shine(f.at(u, 5.05, w)); };
    const seat = (u, w) => { const s = Math.sign(w), g = new Frame(B, ...f.xz(u, w), f.rx * -s, f.rz * -s), o = 0x4a2f25; for (const t of [-0.8, 0.8]) { g.box(t - 0.03, t + 0.03, 0, 0.44, -0.25, 0.25, 0x26292b, 'metal'); g.box(t - 0.03, t + 0.03, 0.44, 0.92, -0.3, -0.24, 0x26292b, 'metal'); } for (let i = 0; i < 4; i++) g.box(-1, 1, 0.44, 0.48, -0.22 + i * 0.12, -0.12 + i * 0.12, o); for (const y of [0.58, 0.74]) g.box(-1, 1, y, y + 0.1, -0.26, -0.22, o); solid([g.xz(-1, 0.28), g.xz(1, 0.28), g.xz(1, -0.3), g.xz(-1, -0.3)]); g.box(1.35, 1.8, 0, 1.15, -0.25, 0.2, 0x34393f, 'metal'); g.box(1.4, 1.75, 0.82, 1, 0.2, 0.21, 0x101214); post(...g.xz(1.57, 0), 0.32); };
    for (let u = 5; u < 90; u += 14) for (const s of [-1, 1]) { seat(u, s * 6.9); lamp(u + 7, s * 7.2); } for (let u = 122; u < 200; u += 14) for (const s of [-1, 1]) { seat(u, s * 5.7); lamp(u + 7, s * 6); }
    // мемориал Высоцкого: белая стена полукругом, чёрные плиты, рама и бронзовая гитара
    { const c = [101, 0], r0 = 12.5, wall = 0xe4e0d6, P = (a, r) => [c[0] + Math.cos(a) * r, c[1] + Math.sin(a) * r], a0 = -2.35, a1 = -0.85, n = 9;
      for (let i = 0; i < n; i++) { const p = P(a0 + (a1 - a0) * i / n, r0), q = P(a0 + (a1 - a0) * (i + 1) / n, r0), g = Frame.edge(B, f.xz(...q), f.xz(...p)), L = g.len / 2; const toC = (f.x + f.rx * c[0] - g.x) * g.nx + (f.z + f.rz * c[0] - g.z) * g.nz > 0 ? 1 : -1, W = (p0, p1) => toC > 0 ? [p0, p1] : [-p1, -p0];
        g.box(-L, L, 0.75, 2.35, ...W(-0.25, 0.1), wall); for (const u of [-L, L - 0.35]) g.box(u, u + 0.35, 0, 0.75, ...W(-0.25, 0.1), wall); g.box(-L + 0.05, L - 0.05, 1.1, 2.05, ...W(0.1, 0.14), 0x191b1d); for (let k = 0; k < 4; k++) g.box(-L + 0.25, L - 0.35 - (k % 2) * 0.4, 1.22 + k * 0.2, 1.26 + k * 0.2, ...W(0.14, 0.15), 0xb79a55); g.box(-L, L, 0.42, 0.5, ...W(0.45, 0.95), 0xa9803f); solid([g.xz(-L, 0.95), g.xz(L, 0.95), g.xz(L, -0.95), g.xz(-L, -0.95)]); }
      const e = P(a0 - 0.12, r0), h = P(a1 + 0.16, r0), F1 = new Frame(B, ...f.xz(...e), f.rx, f.rz), G = new Frame(B, ...f.xz(...h), 0, 0), dx = f.x + f.rx * c[0] - G.x, dz = f.z + f.rz * c[0] - G.z, dl = Math.hypot(dx, dz); Object.assign(G, { nx: dx / dl, nz: dz / dl, rx: dz / dl, rz: -dx / dl });
      for (const u of [-1.4, 1]) F1.box(u, u + 0.4, 0, 3.4, -0.25, 0.25, wall); F1.box(-1.4, 1.4, 3, 3.4, -0.25, 0.25, wall); solid([F1.xz(-1.5, 0.3), F1.xz(1.5, 0.3), F1.xz(1.5, -0.3), F1.xz(-1.5, -0.3)]);
      G.box(-1.5, 1.5, 0, 4, -0.3, 0.3, wall); G.box(-1.2, 1.2, 0.8, 1.6, 0.3, 0.34, 0x191b1d); for (let k = 0; k < 2; k++) G.box(-0.8 + k * 0.2, 0.8 - k * 0.2, 1.3 - k * 0.24, 1.38 - k * 0.24, 0.34, 0.35, 0xd8d8d4); const br = 0x7a5a32, disc = (x, y, r, w) => G.prism(Array.from({ length: 16 }, (_, i) => [x + Math.cos(i / 8 * Math.PI) * r, y + Math.sin(i / 8 * Math.PI) * r]), 0.3, w, br, 'metal'); disc(-0.45, 2.35, 0.48, 0.42); disc(-0.1, 2.72, 0.36, 0.42); G.prism([[-0.05, 2.62], [0.05, 2.52], [1.18, 3.42], [1.05, 3.55]], 0.3, 0.44, br, 'metal'); G.prism([[1.02, 3.45], [1.2, 3.3], [1.38, 3.5], [1.2, 3.68]], 0.3, 0.44, br, 'metal'); G.prism(Array.from({ length: 12 }, (_, i) => [-0.35 + Math.cos(i / 6 * Math.PI) * 0.15, 2.45 + Math.sin(i / 6 * Math.PI) * 0.15]), 0.42, 0.44, 0x2a2118); solid([G.xz(-1.6, 0.4), G.xz(1.6, 0.4), G.xz(1.6, -0.4), G.xz(-1.6, -0.4)]);
      for (let i = 0; i < 24; i++) { const u = between(-1.1, 1.1), w = between(0.5, 1); G.box(u - 0.07, u + 0.07, 0, between(0.12, 0.3), w - 0.07, w + 0.07, [0xc21f2e, 0xe9e4da, 0x3f6b34][i % 3]); } }
  }

  for (const [t, , flat] of D.buildings) if (t === 'pergola') { // летний навес у Oliva
    const p = pairs(flat); B.flat('metal', p, 3, 0x4a3a32); B.flat('plain', p.slice().reverse(), 2.96, 0x3a2e28); p.forEach((b, i) => { const a = p[(i || p.length) - 1], f = Frame.edge(B, a, b), L = f.len / 2; f.box(-L, L, 2.75, 3.08, -0.1, 0.1, 0x2a2522); if (f.len > 1.5) for (let k = 0; k <= Math.round(f.len / 3.4); k++) { const u = -L + k * f.len / Math.max(1, Math.round(f.len / 3.4)); f.box(u - 0.06, u + 0.06, 0, 2.8, -0.12, 0, 0x2a2522); post(...f.xz(u, -0.06), 0.08); } });
  }

  // ---------- Деревья ----------
  const built = D.buildings.map((b) => pairs(b[2])).concat([terrace]);
  const door = C.xz(-122.5, 118);
  const free = (x, z, r, onSquare) => Math.hypot(x - 4, z + 65) > 11 && !(((du, dv) => du > 24 && du < 118 && dv > 3 && dv < 96)((x + 232) * 0.6702 + (z + 837) * 0.7422, (x + 232) * 0.7422 - (z + 837) * 0.6702)) && (Math.hypot(x - door[0], z - door[1]) > 17 || r < 1) && (Math.hypot(x - 111, z + 100.5) > 15 || r < 1) && (onSquare || !inside(square, x, z)) && !inside(pool, x, z) && !(((q) => Math.abs(q[0]) < 39 && q[1] > 0 && q[1] < 42)(yardOf(x, z)) && r > 1) && !(((x - alley.x) * alley.rx + (z - alley.z) * alley.rz) > -28 && ((x - alley.x) * alley.rx + (z - alley.z) * alley.rz) < 210 && Math.abs((x - alley.x) * alley.nx + (z - alley.z) * alley.nz) < 9 && r > 1) && !solids.some((s) => x > s.box[0] - r && x < s.box[1] + r && z > s.box[2] - r && z < s.box[3] + r && (inside(s.poly, x, z) || edgeDistance(s.poly, x, z) < r)) && !roads.some((q) => edgeDistance(q.line, x, z, true) < q.w / 2 + 0.5) && !circles.some((c) => Math.hypot(c[0] - x, c[1] - z) < r + 0.8);
  const spots = { broad: [], round: [], fir: [...fixed], bush: [...potted] };
  const plant = (kind, x, z, s, gap = 1.6, sq) => { if (free(x, z, gap, sq)) { spots[kind].push([x, z, s]); if (kind !== 'bush') post(x, z, 0.28 * s); return true; } };
  for (let u = -72; u < 130; u += 8.5) { if (u > -20 && u < 10) continue; plant(u < -38 || u > 44 ? 'broad' : 'round', ...C.xz(u + between(-0.6, 0.6), 45.3), between(0.85, 1.15), 1.2); }
  for (const [k, u, w] of [['fir', -37, 29], ['fir', -34, 33], ['fir', -29, 30], ['broad', 31, 34], ['broad', 38, 30], ['broad', 43, 36]]) plant(k, ...C.xz(u, w), between(0.95, 1.15), 1.2);
  for (let u = -200; u < 145; u += 9) plant('broad', ...C.xz(u, 86.5), between(0.9, 1.3), 1.2);
  for (let i = 0; i < 26; i++) plant(i % 3 ? 'fir' : 'broad', ...C.xz(between(-112, -74), between(8, 45)), between(0.9, 1.35), 2.2); // ёлки у дома Бодеску
  for (const a of areas) if (a.kind === 'grass') { const X = a.poly.map((p) => p[0]), Z = a.poly.map((p) => p[1]), n = Math.min(75, (Math.max(...X) - Math.min(...X)) * (Math.max(...Z) - Math.min(...Z)) / 130); for (let i = 0; i < n; i++) { const x = between(Math.min(...X), Math.max(...X)), z = between(Math.min(...Z), Math.max(...Z)); if (inside(a.poly, x, z) && (Math.hypot(x, z) < 210 || Math.hypot(x - 200, z + 300) < 150)) plant(rnd() < 0.2 ? 'fir' : 'broad', x, z, between(0.85, 1.5), 1.8); } }
  for (const [x, z, s] of groves) { spots.broad.push([x, z, s]); post(x, z, 0.32 * s); }
  for (let i = 0; i < 70; i++) { const x = between(85, 330), z = between(-520, -215); if (!areas.some((a) => a.kind === 'parking' && inside(a.poly, x, z))) plant('broad', x, z, between(0.8, 1.3), 2.4); }
  for (let i = 0; i < 380; i++) { const x = between(140, 440), z = between(-335, -60); if (areas.some((a) => a.kind === 'grass' && inside(a.poly, x, z)) && Math.hypot(x - 320, z + 163) > 16) plant(i % 7 ? 'broad' : 'fir', x, z, between(1, 1.6), 2); }
  for (let i = 0; i < 110; i++) { const x = between(-170, 170), z = between(-170, 170); plant('broad', x, z, between(0.6, 1.1), 2.2); }
  for (const [u0, u1, w] of [[-36, -20, 21], [9, 24, 21], [28, 42, 21], [-34, -18, 36]]) for (let u = u0 + 0.9; u < u1 - 0.4; u += 1.25) { const p = C.xz(u, w + 1.3 + between(-0.3, 0.3)); spots.bush.push([p[0], p[1], between(0.75, 1.1), 0.5]); }

  { // убрать деревья с остановок и большой платан на клумбе
    const K = new Frame(B, -211.4, -94.6, 0.828, -0.56), bad = (x, z) => { const a = x - K.x, b = z - K.z, u = a * K.rx + b * K.rz, w = a * K.nx + b * K.nz; return u > -62 && u < 43 && w > -8 && w < 25 || Math.hypot(x + 139.4, z + 64.3) < 7 || u > -22 && u < 48 && w > -81 && w < -70 || u > 36 && u < 49 && w < -20 && w > -74; };
    for (const k in spots) { for (const [x, z] of spots[k]) if (bad(x, z)) { const i = circles.findIndex((c) => c[0] === x && c[1] === z); if (i >= 0) circles.splice(i, 1); } spots[k] = spots[k].filter(([x, z]) => !bad(x, z)); }
    for (let u = -118, k = 0; u < 262; u += 13, k++) for (const w of [-23.2, -4.6]) { if (u > -70 && u < 58 && (w > -10 || u > 24 || u < -24)) continue; const [x, z] = K.xz(u + (k % 3), w - (u > 60 ? (u - 60) * 0.009 : 0)); if (free(x, z, 1.1)) { spots.broad.push([x, z, 1.15 + (k % 4) * 0.12]); post(x, z, 0.32); } }
    const [x, z] = K.xz(-24, -5); spots.broad.push([x, z, 1.75]); post(x, z, 0.5);
  }
  for (const [x, z, s, k] of S2.trees) { spots[k ? 'fir' : 'broad'].push([x, z, s]); post(x, z, 0.3 * s); } // деревья у дороги и автовокзала
  for (const [x, z, s, k] of greens) { spots[['broad', 'fir', 'bush'][k]].push([x, z, s]); if (k < 2) post(x, z, 0.3 * s); } // пустые места
  for (const t of S3) for (const [x, z, s, k] of t.trees) { spots[k ? 'fir' : 'broad'].push([x, z, s]); post(x, z, 0.3 * s); }
  const foliage = (needles) => { // веточка с листьями, прозрачный фон
    const el = layer(256, 256, 'rgba(0,0,0,0)', (c) => {
      c.clearRect(0, 0, 256, 256); c.lineCap = 'round';
      if (needles) for (let k = 0; k < 7; k++) { const y0 = 20 + k * 34; for (const s of [-1, 1]) for (let i = 0; i < 46; i++) { const x = 128 + s * i * 2.6 * (1 - k * 0.02), y = y0 + i * 0.45, v = rnd(); c.strokeStyle = `rgb(${30 + v * 34},${54 + v * 42},${36 + v * 26})`; c.lineWidth = 2.6; c.beginPath(); c.moveTo(x, y); c.lineTo(x + s * between(3, 9), y + between(9, 24)); c.stroke(); } }
      else for (let i = 0; i < 330; i++) { const a = rnd() * 6.28, r = Math.sqrt(rnd()) * 112, v = rnd(); c.save(); c.translate(128 + Math.cos(a) * r, 128 + Math.sin(a) * r); c.rotate(rnd() * 6.28); c.fillStyle = `rgb(${78 + v * 70},${106 + v * 62},${40 + v * 32})`; c.beginPath(); c.ellipse(0, 0, between(6, 10), between(3.2, 5.5), 0, 0, 6.28); c.fill(); c.strokeStyle = 'rgba(30,40,14,.35)'; c.lineWidth = 0.8; c.beginPath(); c.moveTo(-8, 0); c.lineTo(8, 0); c.stroke(); c.restore(); }
      const im = c.getImageData(0, 0, 256, 256), d = im.data; for (let i = 0; i < d.length; i += 4) if (d[i + 3] < 8) { d[i] = needles ? 44 : 84; d[i + 1] = needles ? 70 : 108; d[i + 2] = needles ? 46 : 42; d[i + 3] = 1; } c.putImageData(im, 0, 0);
    });
    const t = texture(el, true, true); t.premultiplyAlpha = false;
    return new T.MeshStandardMaterial({ map: t, alphaTest: 0.38, side: T.DoubleSide, roughness: 0.85, envMapIntensity: 0.6, forceSinglePass: true });
  };
  const leafMat = foliage(false), firMat = foliage(true), barkMat = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 });
  frost(leafMat, 0.55); frost(firMat, 0.4);
  // Крона: плоские ветки, а нормали смотрят от середины кроны — свет ложится мягко, как на шар
  function crown(n, place) {
    const pos = [], nor = [], uv = [], col = [], q = new T.Quaternion(), v = new T.Vector3(), o = new T.Object3D();
    for (let i = 0; i < n; i++) {
      const { p, s, c, look, dark } = place(i, n);
      o.position.copy(p); if (look) { o.up.set(0, 1, 0); o.lookAt(look); } else o.rotation.set(rnd() * 6.28, rnd() * 6.28, rnd() * 6.28); o.updateMatrix(); q.copy(o.quaternion);
      const P = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, y]) => v.set(x * s[0], y * s[1], 0).applyMatrix4(o.matrix).toArray()), k = [0, 1, 2, 0, 2, 3], U = [[0, 0], [1, 0], [1, 1], [0, 1]];
      for (const j of k) { pos.push(...P[j]); const m = v.set(P[j][0] - c.x, P[j][1] - c.y, P[j][2] - c.z).normalize(); nor.push(m.x * 0.8, m.y * 0.7 + 0.55, m.z * 0.8); uv.push(...U[j]); col.push(dark, dark, dark); }
    }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new T.Float32BufferAttribute(col, 3));
    return g;
  }
  const blob = (n, cy, rx, ry, size) => { const c = new T.Vector3(0, cy, 0); return crown(n, () => { const a = rnd() * 6.28, h = between(-1, 1), r = Math.sqrt(1 - h * h), k = 0.55 + 0.45 * Math.sqrt(rnd()), bump = 1 + 0.16 * Math.sin(a * 3 + h * 4); return { p: new T.Vector3(Math.cos(a) * r * rx * k * bump, cy + h * ry * k, Math.sin(a) * r * rx * k * bump), s: [between(0.8, 1.2) * size, between(0.8, 1.2) * size], c, dark: 0.62 + 0.5 * k * (0.75 + 0.25 * h) }; }); };
  function trunk(h, r, limbs, spread, lime) { // ствол с ветками, низ побелён
    const pos = [], nor = [], col = [], tube = (a, b, r0, r1, rows) => { const d = new T.Vector3().subVectors(b, a).normalize(), x = new T.Vector3(1, 0.01, 0).cross(d).normalize(), y = new T.Vector3().crossVectors(d, x), pt = (t, k) => { const n = x.clone().multiplyScalar(Math.cos(t)).addScaledVector(y, Math.sin(t)); return [a.clone().lerp(b, k).addScaledVector(n, r0 + (r1 - r0) * k), n]; };
      for (let s = 0; s + 1 < rows.length; s++) for (let i = 0; i < 7; i++) { const t0 = i / 7 * 6.2832, t1 = (i + 1) / 7 * 6.2832, A = pt(t0, rows[s]), Q = pt(t1, rows[s]), E = pt(t1, rows[s + 1]), F = pt(t0, rows[s + 1]); for (const [p, n] of [A, Q, E, A, E, F]) { pos.push(p.x, p.y, p.z); nor.push(n.x, n.y, n.z); if (p.y < lime && s === 0) col.push(0.82, 0.8, 0.74); else { const v = 0.2 + 0.05 * Math.sin(p.y * 9 + i * 2); col.push(v * 1.15, v * 0.92, v * 0.72); } } } };
    const top = new T.Vector3(0.12, h, -0.08); tube(new T.Vector3(), top, r, r * 0.7, lime ? [0, lime / h * 0.99, 1] : [0.001, 1]);
    for (let i = 0; i < limbs; i++) { const a = i / limbs * 6.28 + between(-0.3, 0.3); tube(top.clone().multiplyScalar(between(0.8, 1)), new T.Vector3(Math.cos(a) * spread, h + between(0.9, 1.5) * spread, Math.sin(a) * spread), r * 0.5, r * 0.12, [0, 1]); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new T.Float32BufferAttribute(col, 3)); return g;
  }
  const kinds = {
    broad: [trunk(2.9, 0.19, 6, 1.7, 1.15), blob(135, 5.7, 2.6, 2.5, 0.98), leafMat],
    round: [trunk(2.0, 0.14, 6, 1.1, 1.05), blob(100, 3.25, 1.8, 1.0, 0.68), leafMat],
    bush: [null, blob(16, 0.35, 0.75, 0.4, 0.42), leafMat],
    fir: [trunk(9.6, 0.17, 0, 0, 0), crown(96, (i) => { const k = i / 96, y = 1.1 + k * 8.6, r = 2.5 * (1 - k) + 0.12, a = i * 2.4, p = new T.Vector3(Math.cos(a) * r * 0.52, y, Math.sin(a) * r * 0.52); return { p, s: [Math.max(0.35, r * 0.62), Math.max(0.5, r * 0.5)], c: new T.Vector3(0, y - 0.6, 0), look: new T.Vector3(p.x * 4, y + 1.6 * r + 0.4, p.z * 4), dark: 0.62 + 0.38 * k }; }), firMat]
  };
  leafMat.vertexColors = firMat.vertexColors = true;
  for (const m of [leafMat, firMat]) m.onBeforeCompile = (q) => { q.fragmentShader = q.fragmentShader.replace('#include <map_fragment>', 'if (length(vViewPosition) < 2.4) discard; // ветки не закрывают камеру\n#include <map_fragment>'); };
  const o = new T.Object3D(), tint = new T.Color();
  // Рядом — подробное дерево с тенью, дальше NEAR метров — упрощённое, за спиной — ничего
  const NEAR = 40, FAR = 340, simple = {
    broad: [trunk(2.9, 0.19, 2, 1.7, 1.15), blob(42, 5.7, 2.5, 2.4, 1.7)],
    round: [trunk(2.0, 0.14, 2, 1.1, 1.05), blob(30, 3.25, 1.7, 0.95, 1.2)],
    bush: [null, blob(6, 0.35, 0.65, 0.36, 0.66)],
    fir: [trunk(9.6, 0.17, 0, 0, 0), crown(38, (i) => { const k = i / 38, y = 1.1 + k * 8.6, r = 2.5 * (1 - k) + 0.12, a = i * 2.4, p = new T.Vector3(Math.cos(a) * r * 0.5, y, Math.sin(a) * r * 0.5); return { p, s: [Math.max(0.45, r * 0.95), Math.max(0.6, r * 0.62)], c: new T.Vector3(0, y - 0.6, 0), look: new T.Vector3(p.x * 4, y + 1.6 * r + 0.4, p.z * 4), dark: 0.62 + 0.38 * k }; })]
  };
  const groves2 = Object.entries(kinds).filter(([k]) => spots[k].length).map(([k, [stem, top, mat]]) => {
    const n = spots[k].length, M4 = new Float32Array(n * 16), bark = new Float32Array(n * 3), leaf = new Float32Array(n * 3);
    spots[k].forEach(([x, z, s, y = 0], i) => { o.position.set(x, y, z); o.rotation.set(0, x * 7 + z * 3, 0); o.scale.set(s, s * (0.92 + 0.16 * ((x * 13.7 % 1 + 1) % 1)), s); o.updateMatrix(); o.matrix.toArray(M4, i * 16); const v = ((x * 3.1 + z * 5.3) % 1 + 1) % 1; tint.setScalar(0.88 + v * 0.24).toArray(bark, i * 3); if (mat === leafMat && k !== 'bush') tint.setRGB(0.9 + v * 0.35, 1.0 + v * 0.08, 0.85 - v * 0.15); tint.toArray(leaf, i * 3); });
    const sets = [[stem, top], simple[k]].map((pair, far) => pair.map((g, j) => {
      if (!g) return null;
      const mesh = new T.InstancedMesh(g, j ? mat : barkMat, n); mesh.setColorAt(0, tint); mesh.instanceMatrix.setUsage(T.DynamicDrawUsage); mesh.instanceColor.setUsage(T.DynamicDrawUsage);
      mesh.frustumCulled = false; mesh.count = 0; mesh.receiveShadow = !far; mesh.castShadow = !far; scene.add(mesh); return { mesh, tone: j ? leaf : bark };
    }).filter(Boolean));
    return { at: spots[k], M4, sets };
  });
  const seen = { x: 1e9, z: 0, dx: 0, dz: 0 }, look = new T.Vector3();
  const trees = (camera, hx, hz) => {
    camera.getWorldDirection(look); const l = Math.hypot(look.x, look.z) || 1, dx = look.x / l, dz = look.z / l, cx = camera.position.x, cz = camera.position.z;
    if (Math.hypot(cx - seen.x, cz - seen.z) < 1.5 && dx * seen.dx + dz * seen.dz > 0.998) return; // камера почти не сдвинулась
    Object.assign(seen, { x: cx, z: cz, dx, dz });
    const wide = Math.cos(Math.min(1.5, Math.atan(Math.tan(camera.fov * Math.PI / 360) * camera.aspect) + 0.2));
    for (const g of groves2) {
      const count = [0, 0];
      g.at.forEach(([x, z], i) => {
        const vx = x - cx, vz = z - cz, d = Math.hypot(vx, vz), near = Math.min(d, Math.hypot(x - hx, z - hz)) < NEAR;
        if (!near && (d > FAR || vx * dx + vz * dz < d * wide - 7)) return;
        const f = near ? 0 : 1, c = count[f]++, m = g.M4.subarray(i * 16, i * 16 + 16);
        for (const { mesh, tone } of g.sets[f]) { mesh.instanceMatrix.array.set(m, c * 16); const t = mesh.instanceColor.array; t[c * 3] = tone[i * 3]; t[c * 3 + 1] = tone[i * 3 + 1]; t[c * 3 + 2] = tone[i * 3 + 2]; }
      });
      g.sets.forEach((set, f) => set.forEach(({ mesh }) => { mesh.count = count[f]; mesh.visible = count[f] > 0; for (const q of [mesh.instanceMatrix, mesh.instanceColor]) { q.clearUpdateRanges(); q.addUpdateRange(0, count[f] * q.itemSize); q.needsUpdate = true; } }));
    }
  };

  // ---------- Штефан чел Маре у остановки «Центр»: магазины, клумба, заборчик, часы ----------
  { const K = new Frame(B, -211.4, -94.6, 0.828, -0.56), face = (u, w) => new Frame(B, ...K.xz(u, w), -0.828, 0.56); let q = 7; const own = (a, b) => a + (b - a) * ((q = q * 16807 % 2147483647) / 2147483647);
    const names = [['Orange', '#141414', '#ff6a13'], ['MOLDINDCONBANK', '#243a8c', '#f5b52e'], ['CENTRU', '#2b2d30', '#f0f0ee'], ['Benita', '#16181a', '#35c2a6'], ['FinComBank', '#13808a', '#ffffff'], ['FARMACIE', '#1f7a45', '#ffffff'], ['LOMBARD', '#23418f', '#ffffff'], ['BĂLȚI', '#ecebe7', '#8d2f3a']];
    M.shopname = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, map: texture(layer(1024, 1024, '#fff', (c) => names.forEach(([t, b, k], i) => { c.fillStyle = b; c.fillRect(0, i * 128, 1024, 128); c.fillStyle = k; c.font = 'bold 92px Arial, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(t, 512, i * 128 + 68, 960); })), true, true) });
    const name = (f, i, u0, u1, y0, y1, w) => { const k = Math.min(0.5, (u1 - u0) / (y1 - y0) / 16); B.quad('shopname', [f.at(u0, y0, w), f.at(u1, y0, w), f.at(u1, y1, w), f.at(u0, y1, w)], [[0.5 - k, 1 - (i + 0.98) / 8], [0.5 + k, 1 - (i + 0.98) / 8], [0.5 + k, 1 - (i + 0.02) / 8], [0.5 - k, 1 - (i + 0.02) / 8]], 0xffffff); };
    const glazed = (f, u0, u1, y0, y1, w, bar, n, tone = 0x46525a) => { f.box(u0, u1, y0, y1, w - 0.1, w, tone, 'metal'); for (let k = 0; k <= n; k++) { const u = u0 + (u1 - u0) * k / n; f.box(u - 0.05, u + 0.05, y0, y1, w, w + 0.08, bar); } f.box(u0, u1, (y0 + y1) / 2 - 0.04, (y0 + y1) / 2 + 0.04, w, w + 0.07, bar); };
    const windows = (f, u0, u1, h, w) => { const k = Math.round((u1 - u0) / 4) / 4; B.quad('shop', [f.at(u0, 0, w), f.at(u1, 0, w), f.at(u1, h, w), f.at(u0, h, w)], [[0, 0], [k, 0], [k, 0.25], [0, 0.25]], 0xffffff); };
    const shell = (id, h, c) => { const p = pairs(D.buildings[id][2]); B.wall('plain', p, 0, h, c); B.flat('roof', p, h, 0xb5b2ac, 0.2); };
    B.flat('paver', [K.xz(-57, 2), K.xz(43, 2), K.xz(43, 9), K.xz(-57, 9)], 0.006, 0xe9e4de);
    // Moldindconbank и торговый центр
    { shell(62, 7.2, 0xd3ccbd); const f = face(-28.4, 8.85), L = 27.5; windows(f, -L, L, 3.1, 0.12); f.box(-L, L, 3.05, 4.15, -0.6, 0.5, 0xd9d4c8);
      f.box(-L, L, 6.75, 7.5, -0.6, 0.6, 0xe4dfd3); for (const u of [-L, -10.6, -4.4, L - 0.7]) f.box(u, u + 0.7, 0, 7.4, -0.6, 0.55, 0xe4dfd3); glazed(f, -L + 0.7, -10.6, 4.15, 6.75, 0.3, 0xcfd2d1, 11, 0x39434a); glazed(f, -3.7, L - 0.7, 4.15, 6.75, 0.3, 0xc3c8c8, 18, 0x41505a);
      f.box(-9.9, -4.4, 3.1, 7.4, -0.5, 0.5, 0x2b2d30); name(f, 2, -9.6, -4.7, 6.3, 7.1, 0.53); name(f, 3, -9.2, -5.1, 3.3, 4.1, 0.53); f.box(-9.4, -4.9, 4.6, 6, 0.5, 0.54, 0x3d6fb0);
      f.box(-L + 0.7, -10.6, 3.1, 4.1, 0.5, 0.6, 0x243a8c); name(f, 1, -24.5, -13, 3.15, 4.05, 0.62); f.box(-3.7, 4, 3.1, 4.1, 0.5, 0.6, 0x2f6c9e); f.box(4.3, 12, 3.1, 4.1, 0.5, 0.6, 0x1f7a45); name(f, 5, 5, 11, 3.2, 4, 0.62); f.box(12.3, 19, 3.1, 4.1, 0.5, 0.6, 0x23418f); name(f, 6, 13, 18.4, 3.2, 4, 0.62); f.box(19.3, L - 0.7, 3.1, 4.1, 0.5, 0.6, 0x8c2f3a); }
    // Orange: слоистый коричневый камень, козырёк-крыша
    { const f = face(8.25, 9.6), L = 3.25, H = 8, stone = [0x7d6a5b, 0x94806e, 0x6a584c, 0x877362, 0xa08c79]; for (let y = 0, k = 0; y < H; y += 0.5, k++) f.box(-L, L, y, y + 0.5, -14, 0, stone[(k * 3) % 5]);
      f.box(-L - 0.35, L + 0.6, H, H + 0.55, -14.3, 0.9, 0x57332c); f.box(L - 0.02, L + 0.5, 0, H, -0.5, 0.75, 0x6a584c); glazed(f, -L + 0.4, L - 0.1, 3.75, 6, 0.12, 0x2a2c2e, 5); f.box(-L - 0.1, L + 0.1, 2.75, 3.65, 0, 0.7, 0x141414); name(f, 0, -1.6, 2.6, 2.82, 3.58, 0.73);
      B.quad('shopname', [f.at(-2.2, 6.35, 0.06), f.at(2.2, 6.35, 0.06), f.at(2.2, 7.35, 0.06), f.at(-2.2, 7.35, 0.06)], [[0.22, 0.877], [0.78, 0.877], [0.78, 0.998], [0.22, 0.998]], 0xffffff);
      f.box(-L, L, 0, 2.75, 0, 0.06, 0x1b1c1e); f.box(-1, 1.6, 0, 2.7, 0.06, 0.2, 0xf26a1b); f.box(-0.5, 1.1, 0, 2.3, 0.2, 0.24, 0x2c3338, 'metal'); solid([f.xz(-L, 0.1), f.xz(L, 0.1), f.xz(L, -14), f.xz(-L, -14)], true); }
    // FinComBank с белой террасой
    { shell(249, 6.6, 0xbdb98a); const f = face(27.6, 8.3), L = 9.5; f.box(-L, L, 0, 6.6, -2.6, 0, 0xc9c5a0); windows(f, -L, L, 2.9, 0.05); f.box(-L, L, 2.85, 3.6, 0, 0.7, 0x13808a); name(f, 4, -2.5, 3.6, 2.9, 3.55, 0.73); name(f, 5, -8.8, -4.6, 2.9, 3.55, 0.73); f.box(-9.2, -8.95, 2.95, 3.5, 0.7, 0.75, 0x25c069); glazed(f, -L + 0.3, L - 0.3, 3.6, 5.6, 0.06, 0xf0f0ee, 12, 0x5e6e74); f.box(-L - 0.1, L + 0.1, 5.6, 6.8, -2.6, 0.3, 0xb7b57c); f.box(2, 6.4, 5.75, 6.65, 0.3, 0.36, 0x2a5da8); solid([f.xz(-L, 0.1), f.xz(L, 0.1), f.xz(L, -2.6), f.xz(-L, -2.6)], true);
      shell(175, 3.3, 0xeeedea); const t = face(15.7, 9.3); windows(t, -2.2, 2.2, 2.6, 0.06); t.box(-2.4, 2.4, 2.6, 4.2, -0.1, 0.35, 0xf2f1ee); for (const w of [-1.8, -4.6]) for (const u of [-1.1, 1.1]) { t.round(u, w, 3.3, 5.1, 0.04, 0.04, 0xd8dadb, 6, 'metal'); t.round(u, w, 5, 5.5, 1.15, 0.06, 0xc4232b, 8); } }
    // Клумба между улицей и карманом для троллейбусов
    const bed = (a, b) => { K.box(a, b, 0, 0.13, -7.2, -3, 0xb9b5ac); B.flat('grass', [K.xz(a + 0.15, -7.05), K.xz(b - 0.15, -7.05), K.xz(b - 0.15, -3.15), K.xz(a + 0.15, -3.15)], 0.14, 0xffffff, 0.35); solid([K.xz(a, -7.2), K.xz(b, -7.2), K.xz(b, -6.9), K.xz(a, -6.9)]);
      for (let u = a + 0.8; u < b - 0.6; u += 1.15) { const w = own(-6.4, -3.9), r = own(0.22, 0.42), g = [0xc9e29a, 0xe2efa8, 0xa9cc86][Math.floor(own(0, 3))]; K.round(u, w, 0.13, 0.13 + r, r, r * 0.55, g, 7, 'hedge'); for (let k = 0; k < 6; k++) { const x = u + own(-0.6, 0.6), z = own(-6.6, -3.6); K.round(x, z, 0.13, 0.26, 0.03, 0.03, 0x5b7a34, 4); K.round(x, z, 0.24, 0.33, 0.05, 0.1, [0xd23a4c, 0xe9b43a, 0xe8e4da, 0xc75a86][Math.floor(own(0, 4))], 6); } } };
    bed(-60, -31.5); bed(-29.5, 32);
    // Красно-белый заборчик
    const rails = (a, b) => { for (let u = a; u < b - 0.1; u += 2) { K.box(u - 0.05, u + 0.05, 0, 0.98, -2.65, -2.55, 0xf0efec); for (const y of [0.42, 0.78]) for (let k = 0; k < 2; k++) K.box(u + k, u + k + 1, y, y + 0.14, -2.63, -2.57, k ? 0xf0efec : 0xb3262e); } K.box(b - 0.05, b + 0.05, 0, 0.98, -2.65, -2.55, 0xf0efec); solid([K.xz(a, -2.68), K.xz(b, -2.68), K.xz(b, -2.5), K.xz(a, -2.5)]); }; rails(-60, -32); rails(-29, 31);
    // Дом 60 и 60А: старая почта, La Crème, Shock
    { const e60 = (id, i) => { const P = pairs(D.buildings[id][2]); return Frame.edge(B, P[i], P[i + 1]); }, f = e60(289, 4), g = e60(216, 1), cream = 0xf1e7d2, trim = 0xfbf7ee;
      M.shop60 = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, map: texture(layer(1024, 384, '#fff', (c) => [['POȘTA MOLDOVEI', '#f6c500', '#15357a'], ['La Crème', '#5b2f38', '#f7e6d6'], ['SHOCK', '#0f1012', '#ffffff']].forEach(([t, b, k], i) => { c.fillStyle = b; c.fillRect(0, i * 128, 1024, 128); c.fillStyle = k; c.font = i === 1 ? 'italic bold 96px Georgia, serif' : 'bold 92px Arial, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(t, 512, i * 128 + 68, 960); })), true, true) });
      const put = (e, i, u0, u1, y0, y1, w) => { const k = Math.min(0.5, (u1 - u0) / (y1 - y0) / 16); e.box(u0 - 0.1, u1 + 0.1, y0 - 0.1, y1 + 0.1, 0, w - 0.02, 0x2b2d30); B.quad('shop60', [e.at(u0, y0, w), e.at(u1, y0, w), e.at(u1, y1, w), e.at(u0, y1, w)], [[0.5 - k, 1 - (i + 0.98) / 3], [0.5 + k, 1 - (i + 0.98) / 3], [0.5 + k, 1 - (i + 0.02) / 3], [0.5 - k, 1 - (i + 0.02) / 3]], 0xffffff); };
      f.box(-13.2, 13.2, 0, 0.75, -0.2, 0.22, 0xa79f92); f.box(-13.3, 13.3, 3.95, 4.2, -0.2, 0.28, trim); f.box(-13.5, 13.5, 7.35, 7.95, -0.3, 0.5, trim); for (const u of [-13, -4.4, 4.4, 13]) f.box(u - 0.35, u + 0.35, 0.75, 7.4, -0.1, 0.2, cream);
      f.box(-1.5, 1.5, 0, 3.4, 0, 0.32, trim); f.box(-1.05, 1.05, 0.4, 2.9, 0.32, 0.38, 0x4a2f22); for (let k = 0; k < 3; k++) f.box(-1.8 - k * 0.3, 1.8 + k * 0.3, 0, 0.42 - k * 0.14, 0.3 + k * 0.32, 0.64 + k * 0.32, 0xb7b0a4); put(f, 0, -3.4, 3.4, 4.35, 5.25, 0.45); f.prism([[-4.8, 7.9], [4.8, 7.9], [0, 9.5]], -0.3, 0.3, trim);
      windows(g, -6, 6, 3.1, 0.12); g.box(-6.1, 6.1, 3.1, 4.1, -0.2, 0.35, 0x24262a); put(g, 1, -5.8, -0.4, 3.2, 4, 0.5); put(g, 2, 0.4, 5.8, 3.2, 4, 0.5); g.box(-6.2, 6.2, 7.3, 7.9, -0.3, 0.45, trim); }
    // Перекрёсток: ровный островок, зебры, светофор
    { const flat = (m, u0, u1, w0, w1, y, c = 0xffffff, k = 0.4) => B.flat(m, [K.xz(u0, w0), K.xz(u1, w0), K.xz(u1, w1), K.xz(u0, w1)], y, c, k);
      flat('tar', 32, 52, -7.7, 2, 0.004, 0xffffff, 0.2); flat('walk', 33.4, 43, -7.5, -2.2, 0.012); flat('walk', 38, 58, -24, -20.6, 0.008);
      for (let w = -20.2; w < -7.9; w += 1.1) flat('paint', 39.6, 43, w, w + 0.55, 0.01); for (let u = 30.9; u < 37.6; u += 1.1) flat('paint', u, u + 0.55, -24.6, -21.6, 0.01); for (let u = -36.2; u < -28.6; u += 1.1) flat('paint', u, u + 0.55, -24.6, -21.6, 0.01); for (let w = -1.7; w < 1.9; w += 1.1) flat('paint', 39.6, 43, w, w + 0.55, 0.01);
      const lens = (n, c) => M[n] = new T.MeshBasicMaterial({ color: c }); lens('goR', 0xff2b20); lens('goY', 0x3a2c08); lens('goG', 0x0b3216); lens('noR', 0x3a0d0b); lens('noY', 0x3a2c08); lens('noG', 0x23e07a);
      const light = (u, w, a, set, arm) => { const [x, z] = K.xz(u, w), rx = K.rx * Math.cos(a) - K.rz * Math.sin(a), rz = K.rz * Math.cos(a) + K.rx * Math.sin(a), f = new Frame(B, x, z, rx, rz); f.round(0, 0, 0, arm ? 5.6 : 3.4, 0.09, 0.07, 0x6f767b, 8, 'metal'); post(x, z, 0.14); if (arm) f.box(-arm, 0, 5.4, 5.52, -0.05, 0.05, 0x6f767b, 'metal');
        for (const [cu, y] of arm ? [[0, 2.6], [-arm, 4.75]] : [[0, 2.5]]) { f.box(cu - 0.19, cu + 0.19, y - 0.05, y + 1.05, 0.08, 0.32, 0x15171a); ['G', 'Y', 'R'].forEach((k, i) => { f.box(cu - 0.12, cu + 0.12, y + 0.05 + i * 0.33, y + 0.29 + i * 0.33, 0.32, 0.34, 0xffffff, set + k); f.box(cu - 0.17, cu + 0.17, y + 0.3 + i * 0.33, y + 0.33 + i * 0.33, 0.32, 0.46, 0x15171a); }); } };
      light(44.4, -21.2, -Math.PI / 2, 'go', 3.6); light(38.4, -7, Math.PI / 2, 'go', 3.6); light(38.6, -21, Math.PI, 'no', 0); light(43.8, -6.9, 0, 'no', 0);
      let step = 0; const phase = () => { const t = step++ % 24, main = t < 12 ? 'G' : t < 14 ? 'Y' : t < 22 ? 'R' : 'Y', side = t >= 14 && t < 21 ? 'G' : 'R', on = { R: 0xff2b20, Y: 0xffc02e, G: 0x23e07a }, off = { R: 0x3a0d0b, Y: 0x3a2c08, G: 0x0b3216 }; for (const k of ['R', 'Y', 'G']) { M['go' + k].color.setHex(main === k ? on[k] : off[k]); M['no' + k].color.setHex(side === k ? on[k] : off[k]); } }; phase(); setInterval(phase, 1000); }
    // Часы BĂLȚI
    { const f = face(20, -5), g = 0xd9d9d5; f.round(0, 0, 0.1, 4, 0.17, 0.15, 0xa9adae, 10, 'metal'); f.box(-0.85, 0.85, 3.9, 6.5, -0.85, 0.85, g); f.box(-0.95, 0.95, 6.5, 6.62, -0.95, 0.95, 0xb4b6b4); f.box(-0.8, 0.8, 6.62, 8.2, -0.8, 0.8, 0xf1f1ee); f.box(-0.88, 0.88, 8.2, 8.3, -0.88, 0.88, 0xb4b6b4); post(...f.xz(0, 0), 0.25);
      for (let s = 0; s < 4; s++) { const a = s * Math.PI / 2, e = new Frame(B, f.x, f.z, f.rx * Math.cos(a) - f.rz * Math.sin(a), f.rz * Math.cos(a) + f.rx * Math.sin(a)); e.box(-0.72, 0.72, 4.75, 6.35, 0.85, 0.88, 0xc9ccd0); name(e, 7, -0.72, 0.72, 4.05, 4.6, 0.88); for (let k = 0; k < 12; k++) { const t = k / 6 * Math.PI, x = Math.sin(t) * 0.6, y = 7.41 + Math.cos(t) * 0.6; e.box(x - 0.035, x + 0.035, y - 0.035, y + 0.035, 0.8, 0.83, 0x26282a); } e.box(-0.03, 0.03, 7.41, 7.9, 0.81, 0.84, 0x26282a); e.box(0, 0.34, 7.38, 7.44, 0.81, 0.84, 0x26282a); } }
  }
  // ---------- Троллейбус: остановка «Центр», столбы и провода ----------
  { const routes = ['1', '3', '5', '8', '11', '12', '13', '20'], el = layer(512, 1024, '#1f4f9c', (c) => {
      c.fillStyle = '#fff'; c.fillRect(14, 14, 484, 996); c.fillStyle = '#1f4f9c'; c.fillRect(26, 26, 460, 430);
      c.strokeStyle = c.fillStyle = '#fff'; c.lineWidth = 13; c.lineJoin = c.lineCap = 'round'; c.strokeRect(116, 176, 280, 180); c.beginPath(); c.moveTo(116, 280); c.lineTo(396, 280); c.moveTo(210, 176); c.lineTo(210, 280); c.moveTo(302, 176); c.lineTo(302, 280); c.moveTo(270, 172); c.lineTo(150, 84); c.moveTo(310, 172); c.lineTo(190, 84); c.moveTo(96, 72); c.lineTo(416, 72); c.stroke(); for (const x of [178, 334]) { c.beginPath(); c.arc(x, 366, 30, 0, 7); c.fill(); }
      c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#15233c'; c.font = 'bold 96px Arial, sans-serif'; c.fillText('CENTRU', 256, 530); c.font = '52px Arial, sans-serif'; c.fillText('Центр', 256, 612);
      const n = Math.min(4, Math.ceil(routes.length / 2)); routes.forEach((t, i) => { const w = 440 / n, x = 36 + (i % n + 0.5) * w, y = 735 + Math.floor(i / n) * 150; c.fillStyle = '#c3202b'; c.fillRect(x - w / 2 + 7, y - 60, w - 14, 120); c.fillStyle = '#fff'; c.font = 'bold 76px Arial, sans-serif'; c.fillText(t, x, y + 5, w - 26); });
    });
    M.stop = new T.MeshStandardMaterial({ map: texture(el, true, true), vertexColors: true, roughness: 0.5 });
    M.pane = new T.MeshStandardMaterial({ color: 0x9fb4bb, roughness: 0.08, transparent: true, opacity: 0.28, side: T.DoubleSide, depthWrite: false });
    const dark = 0x3a4046, plate = (f, u, w) => { f.round(u, w, 0, 3.1, 0.045, 0.045, 0x8f979b, 8, 'metal'); f.box(u - 0.32, u + 0.32, 1.86, 3.14, w - 0.03, w + 0.03, 0xd8dcde, 'metal');
      B.quad('stop', [f.at(u - 0.31, 1.87, w + 0.034), f.at(u + 0.31, 1.87, w + 0.034), f.at(u + 0.31, 3.13, w + 0.034), f.at(u - 0.31, 3.13, w + 0.034)], [[0, 0], [1, 0], [1, 1], [0, 1]], 0xffffff);
      B.quad('stop', [f.at(u + 0.31, 1.87, w - 0.034), f.at(u - 0.31, 1.87, w - 0.034), f.at(u - 0.31, 3.13, w - 0.034), f.at(u + 0.31, 3.13, w - 0.034)], [[0, 0], [1, 0], [1, 1], [0, 1]], 0xffffff); post(...f.xz(u, w), 0.1); };
    // Навес нового образца, как на улице Конева: коричнево-серый металл, выгнутая прозрачная крыша, сбоку рекламный щит. u — вдоль дороги, w — к дороге
    const metal = 0x6f675f, pane = (p) => B.quad('pane', p, [[0, 0], [1, 0], [1, 1], [0, 1]], 0xffffff), across = (p, rx, rz) => plate(new Frame(B, ...p, rx, rz), 0, 0);
    const shelter = (f) => { const L = 2.1;
      B.flat('paver', [f.xz(-7, -0.1), f.xz(7, -0.1), f.xz(7, 2.45), f.xz(-7, 2.45)], 0.012, 0xffffff); B.flat('paver', [f.xz(-7, -0.1), f.xz(7, -0.1), f.xz(7, 0.5), f.xz(-7, 0.5)], 0.02, new T.Color().setRGB(1.12, 0.74, 0.68));
      for (const u of [-L, 0, L]) f.box(u - 0.05, u + 0.05, 0, 2.35, 0.25, 0.35, metal, 'metal'); for (const u of [-L, L]) f.box(u - 0.05, u + 0.05, 0, 2.35, 1.5, 1.6, metal, 'metal');
      const arc = Array.from({ length: 7 }, (_, k) => { const t = k / 6; return [0.05 + t * 1.95, 2.35 + Math.sin(t * Math.PI) * 0.42]; }), e = L + 0.3;
      arc.forEach((q, k) => { if (!k) return; const p = arc[k - 1]; pane([f.at(-e, p[1], p[0]), f.at(e, p[1], p[0]), f.at(e, q[1], q[0]), f.at(-e, q[1], q[0])]);
        for (let u = -e; u <= e + 0.01; u += e / 2) { const y0 = Math.min(p[1], q[1]), y1 = Math.max(p[1], q[1]); f.box(u - 0.035, u + 0.035, y0 - 0.05, y1 + 0.03, p[0], q[0], metal, 'metal'); } });
      for (const w of [0.05, 1.93]) f.box(-e, e, 2.28, 2.4, w, w + 0.08, metal, 'metal');
      for (const [a, b] of [[-L, 0], [0, L]]) { pane([f.at(a, 0.35, 0.3), f.at(b, 0.35, 0.3), f.at(b, 2.2, 0.3), f.at(a, 2.2, 0.3)]); f.box(a, b, 0.29, 0.35, 0.27, 0.33, metal, 'metal'); f.box(a, b, 2.2, 2.26, 0.27, 0.33, metal, 'metal'); }
      pane([f.at(-L, 0.35, 0.35), f.at(-L, 0.35, 1.5), f.at(-L, 2.2, 1.5), f.at(-L, 2.2, 0.35)]);
      f.box(L - 0.09, L + 0.09, 0.3, 2.3, 0.3, 1.6, metal, 'metal'); for (const s of [-1, 1]) f.box(Math.min(L + s * 0.09, L + s * 0.1), Math.max(L + s * 0.09, L + s * 0.1), 0.42, 2.18, 0.4, 1.5, 0xaebfba);
      for (const u of [-1.4, 0, 1.4]) f.box(u - 0.03, u + 0.03, 0, 0.42, 0.45, 0.78, metal, 'metal'); for (let i = 0; i < 3; i++) f.box(-1.7, 1.7, 0.42, 0.47, 0.42 + i * 0.15, 0.54 + i * 0.15, 0x9a6137);
      f.round(-L - 0.6, 0.5, 0, 0.8, 0.19, 0.23, metal, 10, 'metal'); post(...f.xz(-L - 0.6, 0.5), 0.24);
      solid([f.xz(-L, 0.8), f.xz(L, 0.8), f.xz(L, 0.2), f.xz(-L, 0.2)]); for (const u of [-L, L]) solid([f.xz(u - 0.1, 1.6), f.xz(u + 0.1, 1.6), f.xz(u + 0.1, 0.2), f.xz(u - 0.1, 0.2)]);
      across(f.xz(-4.2, 1.9), f.nx, f.nz);
    };
    // «Центр» у кольца, по фото: длинный синий навес, табло на столбе, павильоны с синими козырьками
    { const K = new Frame(B, -211.4, -94.6, 0.828, -0.56), f = new Frame(B, ...K.xz(4, -79), 0.828, -0.56), L = 22, blue = 0x1d62b4, deep = 0x174a8a;
      M.bluepane = new T.MeshStandardMaterial({ color: 0x1b6fd6, roughness: 0.25, transparent: true, opacity: 0.74, side: T.DoubleSide, depthWrite: false });
      B.flat('walk', [f.xz(-L - 2, -0.4), f.xz(L + 2, -0.4), f.xz(L + 2, 7.4), f.xz(-L - 2, 7.4)], 0.006, 0xffffff, 0.4);
      for (let u = -L; u < L; u += 4) B.quad('bluepane', [f.at(u, 2.62, 0), f.at(u, 3.2, 4.7), f.at(u + 4, 3.2, 4.7), f.at(u + 4, 2.62, 0)], [[0, 0], [0, 1], [1, 1], [1, 0]], 0xffffff);
      for (let u = -L; u <= L + 0.1; u += 4) { f.box(u - 0.08, u + 0.08, 0, 3.05, 4, 4.16, blue, 'metal'); f.box(u - 0.07, u + 0.07, 0, 2.6, 0.1, 0.24, blue, 'metal'); post(...f.xz(u, 4.08), 0.12);
        const g = new Frame(B, ...f.xz(u, 0), f.nx, f.nz); g.prism([[0, 2.36], [4.7, 2.94], [4.7, 3.14], [0, 2.58]], -0.05, 0.05, blue, 'metal'); }
      for (const [w, y] of [[0.12, 2.5], [1.6, 2.66], [3.1, 2.84], [4.02, 2.94], [4.62, 3.02]]) f.box(-L, L, y, y + 0.12, w, w + 0.08, blue, 'metal');
      for (let u = -L, k = 0; u < L; u += 4, k++) { f.box(u + 0.1, u + 3.9, 0.35, 2.3, 0.12, 0.2, k % 3 === 1 ? 0xdfe5e8 : deep, 'metal'); if (k % 3 === 1) f.box(u + 0.4, u + 3.6, 0.6, 2.1, 0.2, 0.23, [0xc23b32, 0xe2b13c, 0x3f8f5a, 0x7b4aa0][k % 4]); if (k % 3 !== 2) { for (const s of [0.7, 3.3]) f.box(u + s - 0.04, u + s + 0.04, 0, 0.42, 0.45, 0.85, deep, 'metal'); for (let i = 0; i < 3; i++) f.box(u + 0.4, u + 3.6, 0.42, 0.47, 0.42 + i * 0.16, 0.55 + i * 0.16, 0x9a6137); } else { f.round(u + 2, 0.7, 0, 0.8, 0.2, 0.24, deep, 10, 'metal'); } }
      solid([f.xz(-L, 0.95), f.xz(L, 0.95), f.xz(L, 0), f.xz(-L, 0)]);
      M.led = new T.MeshBasicMaterial({ map: texture(layer(512, 224, '#0b0c0e', (c) => { c.font = 'bold 44px monospace'; c.fillStyle = '#ff2a1c'; [['8 CENTRU', '2 min'], ['1 AEROPORT', '4 min'], ['3 AEROPORT', '7 min'], ['20 TC BUM', '9 min']].forEach(([a, b], i) => { c.textAlign = 'left'; c.fillText(a, 18, 50 + i * 50, 320); c.textAlign = 'right'; c.fillText(b, 494, 50 + i * 50); }); }), true, true) });
      { const [x, z] = f.xz(6, 5.6), p = new Frame(B, x, z, f.nx, f.nz), q = [0xb9b2a4, 0xa8a193]; p.round(0, 0, 0, 1.1, 0.24, 0.22, q[1], 10); p.round(0, 0, 1.1, 8.2, 0.22, 0.15, q[0], 10); post(x, z, 0.26); for (const y of [4.45, 5.05]) p.box(-0.6, 0, y, y + 0.06, -0.04, 0.04, 0x33373b, 'metal'); p.box(-2.75, -0.55, 4.25, 5.25, -0.12, 0.12, 0x17181a, 'metal');
        for (const s of [1, -1]) B.quad('led', (s > 0 ? [[-2.68, 4.32], [-0.62, 4.32], [-0.62, 5.18], [-2.68, 5.18]] : [[-0.62, 4.32], [-2.68, 4.32], [-2.68, 5.18], [-0.62, 5.18]]).map(([u, y]) => p.at(u, y, s * 0.13)), [[0, 0], [1, 0], [1, 1], [0, 1]], 0xffffff); }
      across(f.xz(-9, 6.6), f.nx, f.nz);
      // ряд павильонов: белые домики, синие козырьки со стороны кольца
      { const g = new Frame(B, ...K.xz(41.2, -48), K.nx, K.nz), H = 23.6; g.box(-H, H, 0, 3.1, -5.4, 0, 0xe4e3de); g.box(-H - 0.2, H + 0.2, 3.1, 3.3, -5.6, 0.2, 0x8f979b); solid([g.xz(-H, 0.1), g.xz(H, 0.1), g.xz(H, -5.4), g.xz(-H, -5.4)], true);
        for (let u = -H, k = 0; u < H - 1; u += 5.9, k++) { const e = u + 5.9, n = Math.round(5.6 / 4) / 4; B.quad('shop', [g.at(u + 0.2, 0, 0.04), g.at(e - 0.2, 0, 0.04), g.at(e - 0.2, 2.5, 0.04), g.at(u + 0.2, 2.5, 0.04)], [[0, 0], [n, 0], [n, 0.25], [0, 0.25]], 0xffffff); const h = new Frame(B, ...g.xz(u + 0.1, 0), g.nx, g.nz); h.prism([[0, 2.95], [0, 3.05], [1.9, 2.45], [1.9, 2.1], [1.82, 2.1], [1.82, 2.4]].reverse(), -5.7, 0, k % 3 ? 0x2459b8 : 0x2f6fd0); if (k % 2 === 0) for (let i = 0; i < 9; i++) { g.round(u + 0.8 + (i % 5) * 0.9, 1.3 + Math.floor(i / 5) * 0.55, 0, 0.32, 0.1, 0.15, 0x3a4a3a, 6); g.round(u + 0.8 + (i % 5) * 0.9, 1.3 + Math.floor(i / 5) * 0.55, 0.32, 0.62, 0.1, 0.24, [0xd23a4c, 0xe9b43a, 0xf0ece2, 0xc75a86][(i + k) % 4], 7); } } }
      // дом 54: светлые стены, тёмно-красный край крыши
      pairs(D.buildings[157][2]).forEach((b, i, P) => { const e = Frame.edge(B, P[(i || P.length) - 1], b); if (e.len > 0.5) e.box(-e.len / 2 - 0.3, e.len / 2 + 0.3, 14.85, 15.45, -0.3, 0.5, 0x7a2a33); });
    }
    shelter(new Frame(B, -139.4, -64.3, -0.56, -0.828)); // рядом с домом Бодеску
    across([-204.4, -95.8], 0.556, 0.831);
    // Контактная сеть: два провода на каждое направление, столбы по краям улицы
    const wires = [], line = (a, b) => wires.push(...a, ...b), H = 5.7, cars = roads.filter((r) => /primary|secondary|tertiary|residential|service/.test(r.kind));
    const clear = (x, z) => ![[-139.4, -64.3], [-204.4, -95.8]].some((q) => Math.hypot(q[0] - x, q[1] - z) < 7) && !cars.some((r) => edgeDistance(r.line, x, z, true) < r.w / 2 + 0.35) && !solids.some((s) => x > s.box[0] - 0.4 && x < s.box[1] + 0.4 && z > s.box[2] - 0.4 && z < s.box[3] + 0.4 && (inside(s.poly, x, z) || edgeDistance(s.poly, x, z) < 0.4)) && !circles.some((c) => Math.hypot(c[0] - x, c[1] - z) < c[2] + 0.5);
    const poles = [], pole = (x, z, nx, nz) => { poles.push([x, z]); if (nx || nz) { const a = new Frame(B, x, z, nx, nz); a.round(0, 0, 7.2, 8.6, 0.1, 0.07, 0x9ca3a6, 6, 'metal'); a.prism([[0, 8.4], [1.5, 9], [2.3, 9.05], [2.3, 9.13], [1.45, 9.1], [0, 8.55]], -0.04, 0.04, 0x9ca3a6, 'metal'); a.box(1.9, 2.75, 8.98, 9.1, -0.14, 0.14, 0xe6e8e4, 'metal'); } const p = new Frame(B, x, z, 1, 0); p.round(0, 0, 0, 0.5, 0.2, 0.17, 0x7f868a, 8, 'metal'); p.round(0, 0, 0.5, 7.4, 0.14, 0.1, 0x9ca3a6, 8, 'metal'); post(x, z, 0.2); };
    const along = (path, d) => { for (let i = 1; i < path.length; i++) { const a = path[i - 1], b = path[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (d <= l || i === path.length - 1) { const k = d / l, rx = (b[0] - a[0]) / l, rz = (b[1] - a[1]) / l; return { x: a[0] + (b[0] - a[0]) * k, z: a[1] + (b[1] - a[1]) * k, nx: -rz, nz: rx }; } d -= l; } };
    const net = (path, offsets, reach, step, lamps) => {
      const len = path.reduce((s, p, i) => i ? s + Math.hypot(p[0] - path[i - 1][0], p[1] - path[i - 1][1]) : 0, 0), side = (p, o, y) => [p.x + p.nx * o, y, p.z + p.nz * o];
      for (const o of offsets) for (const g of [-0.3, 0.3]) for (let d = 0; d < len; d += 4) line(side(along(path, d), o + g, H), side(along(path, Math.min(len, d + 4)), o + g, H));
      for (let d = 6; d < len - 2; d += step) {
        const ends = [-1, 1].map((s) => { for (const t of [0, 2, -2, 4, -4, 6, -6, 8]) { const p = along(path, Math.max(0.1, Math.min(len - 0.1, d + t))); for (const e of [0, 0.7, 1.4]) { const q = side(p, s * (reach + e), 6.9), old = poles.find((o) => Math.hypot(o[0] - q[0], o[1] - q[2]) < 9); if (old) return [old[0], 6.9, old[1]]; if (clear(q[0], q[2])) { pole(q[0], q[2], lamps ? -s * p.nx : 0, lamps ? -s * p.nz : 0); return q; } } } return null; });
        const mid = along(path, d), w = Math.max(...offsets.map(Math.abs)) + 0.3, A = side(mid, -w, H + 0.35), Z = side(mid, w, H + 0.35);
        if (ends[0]) line(ends[0], A); if (ends[1]) line(ends[1], Z); if (ends[0] || ends[1]) { line(A, Z); for (const o of offsets) for (const g of [-0.3, 0.3]) line(side(mid, o + g, H + 0.35), side(mid, o + g, H)); }
      }
    };
    const same = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]) < 1, parts = roads.filter((r) => r.kind === 'primary').map((r) => r.line.slice()); let street = parts.shift() ?? [];
    for (let i = 0; i < parts.length;) { const p = parts[i], a = street[0], b = street[street.length - 1]; if (same(p[0], b)) street = street.concat(p.slice(1)); else if (same(p[p.length - 1], a)) street = p.slice(0, -1).concat(street); else { i++; continue; } parts.splice(i, 1); i = 0; }
    net(street, [-3.6, 3.6], 7.2, 32, true);
    const W = new Frame(B, -211.4, -94.6, 0.828, -0.56), north = (l) => l.filter(([x, z]) => (x - W.x) * W.nx + (z - W.z) * W.nz < -25);
    const ring = roads.find((r) => r.kind === 'residential' && r.line.some(([x, z]) => Math.hypot(x + 247.7, z + 152.1) < 1)); if (ring) net([W.xz(54, -17.8), W.xz(44, -18.3), W.xz(37, -21.5), W.xz(34, -27), ...north(ring.line), W.xz(-34, -21), W.xz(-41, -18.2), W.xz(-52, -17.7)], [0], 4.3, 24);
    const lane = roads.find((r) => r.kind === 'residential' && same(r.line[0], [-172.5, -120.9])); if (lane) net([W.xz(20, -10.5), W.xz(34, -10.4), W.xz(43, -7.5), W.xz(46.6, -1), ...lane.line.slice(1)], [0], 4.3, 24); // от Штефан чел Маре к дому Бодеску
    const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.Float32BufferAttribute(wires, 3)); const web = new T.LineSegments(geo, new T.LineBasicMaterial({ color: 0x23272b, transparent: true, opacity: 0.8 })); web.matrixAutoUpdate = false; scene.add(web);
  }
  // ---------- Фонари, лавки, урны, киоски ----------
  const mast = (x, z) => { if (!free(x, z, 0.5, true)) return; const f = new Frame(B, x, z, C.rx, C.rz); f.round(0, 0, 0, 1.2, 0.17, 0.14, 0x8f979b, 8, 'metal'); f.round(0, 0, 1.2, 9, 0.11, 0.07, 0xa9b0b3, 8, 'metal'); for (const s of [-1, 1]) { f.prism([[0, 8.2], [s * 1.6, 10.2], [s * 2.6, 10.7], [s * 2.6, 10.8], [s * 1.55, 10.32], [0, 8.5]][s > 0 ? 'slice' : 'reverse'](), -0.04, 0.04, 0xa9b0b3, 'metal'); f.box(Math.min(s * 2.4, s * 3.1), Math.max(s * 2.4, s * 3.1), 10.66, 10.8, -0.13, 0.13, 0xd9dddf, 'metal'); } post(x, z, 0.2); for (const s of [-1, 1]) shine(f.at(s * 2.8, 10.5, 0)); };
  for (let u = -190; u < 140; u += 27) { mast(...C.xz(u, 49.5)); mast(...C.xz(u + 13, 80)); }
  const lantern = (u, w) => { const [x, z] = C.xz(u, w); if (!free(x, z, 0.4, true)) return; const f = new Frame(B, x, z, C.rx, C.rz), c = 0x2b2a2a; f.round(0, 0, 0, 0.5, 0.16, 0.1, c, 8, 'metal'); f.round(0, 0, 0.5, 4.2, 0.07, 0.05, c, 8, 'metal'); f.box(-0.75, 0.75, 3.75, 3.82, -0.03, 0.03, c, 'metal'); for (const s of [-1, 1]) { f.round(s * 0.72, 0, 3.8, 4.02, 0.09, 0.2, 0xe8c58b, 8); f.round(s * 0.72, 0, 4.02, 4.22, 0.2, 0.08, 0xe8c58b, 8); } post(x, z, 0.16); shine(f.at(0, 4.05, 0)); };
  for (const u of [-30, -17, 5, 24, 38]) lantern(u, 19.5); for (const u of [-38, -12, 12, 34]) lantern(u, 41);
  const benches = [];
  const bench = (u, w, back) => { const [x, z] = C.xz(u, w); if (!free(x, z, 1.1, true)) return; const f = new Frame(B, x, z, C.rx * back, C.rz * back), wood = 0x9a6137; for (const s of [-0.8, 0.8]) { f.box(s - 0.04, s + 0.04, 0, 0.42, -0.22, 0.24, 0x2f3336); f.box(s - 0.04, s + 0.04, 0.42, 0.9, -0.26, -0.2, 0x2f3336); } for (let i = 0; i < 4; i++) f.box(-1, 1, 0.42, 0.46, -0.2 + i * 0.115, -0.11 + i * 0.115, wood); for (const y of [0.56, 0.72]) f.box(-1, 1, y, y + 0.11, -0.24, -0.2, wood); solid([f.xz(-1, 0.25), f.xz(1, 0.25), f.xz(1, -0.25), f.xz(-1, -0.25)]); benches.push({ x, z, nx: f.nx, nz: f.nz }); const b = f.xz(1.7, 0); new Frame(B, ...b, 1, 0).round(0, 0, 0, 0.75, 0.2, 0.25, 0x3f6f9e, 10); post(...b, 0.25); };
  for (let u = -68; u < 125; u += 8.5) { bench(u - 0.1, 48.2, 1); } for (let u = -60; u < 130; u += 17) bench(u, 83, -1); for (const u of [-14, 2, 26]) bench(u, 30, 1);
  const kiosk = (u, w, i, c) => { const [x, z] = C.xz(u, w); if (!free(x, z, 1.9, true)) return; const f = new Frame(B, x, z, -C.rx, -C.rz); f.box(-1.7, 1.7, 0, 0.9, -1.1, 1.1, c); f.box(-1.6, 1.6, 0.9, 2.2, -1, 1, 0x55656f, 'metal'); for (const s of [-1.65, 0, 1.65]) f.box(s - 0.06, s + 0.06, 0.9, 2.2, 0.98, 1.08, 0xf0f0ee); f.box(-1.9, 1.9, 2.2, 2.75, -1.25, 1.5, 0xf0f0ee); sign(f, i, -1.5, 1.5, 2.26, 2.69, 1.53); solid([f.xz(-1.7, 1.1), f.xz(1.7, 1.1), f.xz(1.7, -1.1), f.xz(-1.7, -1.1)]); };
  kiosk(52, 79.5, 6, 0x7a4a2c); kiosk(70, 79, 8, 0x3f7a4c); kiosk(-50, 91, 9, 0xb5762a); kiosk(96, 76, 11, 0xa8332c);
  B.build(scene);
  const kit = { Builder, Frame, M, layer, texture, pairs, solid, post, shine, roads, areas, ribbons: (b, list) => {
    const strip = (mat, line, w, k) => { const e = edges(line, w), mix = (p, q, t) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]; for (let i = 1; i < e.length; i++) { const [l0, r0] = e[i - 1], [l1, r1] = e[i], n = Math.ceil(Math.hypot(l1[0] - l0[0], l1[1] - l0[1]) / 60) || 1; for (let j = 0; j < n; j++) b.flat(mat, [mix(l0, l1, j / n), mix(l0, l1, (j + 1) / n), mix(r0, r1, (j + 1) / n), mix(r0, r1, j / n)], 0, 0xffffff, k); } };
    for (const r of list) if (r.w > 6) strip('walk', r.line, r.w + 5, 0.4); for (const r of list) strip(r.w > 6 ? 'tar' : 'lane', r.line, r.w, 0.2);
  } }; signSetup(kit); buildStation(scene, kit); buildSigns(scene, kit); const towns = [...buildDistricts(scene, kit), ...buildFill(scene, kit)]; buildFood(scene, kit);

  // ---------- Для игры: стены, камера, мини-карта ----------
  const near = (x, z, r) => solids.filter((s) => x > s.box[0] - r && x < s.box[1] + r && z > s.box[2] - r && z < s.box[3] + r);
  { // тупиков не должно быть: от конца дороги прокладываем проезд шириной 6 м до ближайшей другой дороги, мимо построек
    const cars = roads.filter((r) => !/foot|path|steps|pedestrian/.test(r.kind)), W = 6, pos = [];
    const close = (p, a, b) => { const ex = b[0] - a[0], ez = b[1] - a[1], k = Math.max(0, Math.min(1, ((p[0] - a[0]) * ex + (p[1] - a[1]) * ez) / (ex * ex + ez * ez || 1))), q = [a[0] + ex * k, a[1] + ez * k]; return [Math.hypot(q[0] - p[0], q[1] - p[1]), q]; };
    const within = (P, x, z) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [ax, az] = P[j], [bx, bz] = P[i]; if ((az > z) !== (bz > z) && x < (bx - ax) * (z - az) / (bz - az) + ax) c = !c; } return c; };
    const wall = (x, z) => solids.some((q) => { const b = q.box; return x > b[0] && x < b[1] && z > b[2] && z < b[3] && Math.max(b[1] - b[0], b[3] - b[2]) >= 16 && within(q.poly, x, z); });
    const free = (a, b) => { const d = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = -(b[1] - a[1]) / d, nz = (b[0] - a[0]) / d; for (let k = 1; k <= d; k++) for (const s of [-W / 2, 0, W / 2]) if (wall(a[0] + (b[0] - a[0]) * k / d + nx * s, a[1] + (b[1] - a[1]) * k / d + nz * s)) return false; return true; };
    for (const r of cars.slice()) for (const head of [true, false]) {
      const L = r.line, end = head ? L[0] : L[L.length - 1], prev = head ? L[1] : L[L.length - 2]; if (!prev) continue;
      if (cars.some((o) => o !== r && o.line.some((p, i) => i && close(end, o.line[i - 1], p)[0] < 3))) continue; // уже соединён
      const dx = end[0] - prev[0], dz = end[1] - prev[1], l = Math.hypot(dx, dz) || 1, found = [];
      for (const o of cars) if (o !== r) for (let i = 1; i < o.line.length; i++) { const [d, q] = close(end, o.line[i - 1], o.line[i]); if (d < 180) { const ahead = ((q[0] - end[0]) * dx + (q[1] - end[1]) * dz) / (d * l); if (ahead > -0.5) found.push([d * (1.6 - ahead * 0.6), d, q, o, i]); } }
      found.sort((a, b) => a[0] - b[0]);
      const hit = found.find((f) => free(end, f[2]));
      if (!hit) { // проезд не проложить: в конце площадка, чтобы развернуться и разъехаться двум машинам
        for (let k = 0; k < 20; k++) { const a = k / 20 * Math.PI * 2, b = (k + 1) / 20 * Math.PI * 2; pos.push(end[0], 0.012, end[1], end[0] + Math.cos(b) * 7, 0.012, end[1] + Math.sin(b) * 7, end[0] + Math.cos(a) * 7, 0.012, end[1] + Math.sin(a) * 7); }
        for (let i = circles.length - 1; i >= 0; i--) if (Math.hypot(circles[i][0] - end[0], circles[i][1] - end[1]) < 7) circles.splice(i, 1);
        for (let i = solids.length - 1; i >= 0; i--) { const [x0, x1, z0, z1] = solids[i].box; if (Math.max(x1 - x0, z1 - z0) < 16 && Math.hypot((x0 + x1) / 2 - end[0], (z0 + z1) / 2 - end[1]) < 8) solids.splice(i, 1); }
        continue;
      }
      const [, d, q, o, i] = hit; o.line.splice(i, 0, q); roads.push({ kind: 'service', w: W, line: [end, q] });
      const nx = -(q[1] - end[1]) / (d || 1) * W / 2, nz = (q[0] - end[0]) / (d || 1) * W / 2, A = [end[0] + nx, 0.012, end[1] + nz], B = [end[0] - nx, 0.012, end[1] - nz], C = [q[0] - nx, 0.012, q[1] - nz], D = [q[0] + nx, 0.012, q[1] + nz];
      pos.push(...A, ...D, ...C, ...A, ...C, ...B);
    }
    if (pos.length) {
      const g = new T.BufferGeometry(), uv = [], col = [];
      for (let i = 0; i < pos.length; i += 3) { pos[i + 1] = 0; uv.push(pos[i] * 0.2, pos[i + 2] * 0.2); col.push(1, 1, 1); }
      g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new T.Float32BufferAttribute(col, 3)); g.computeVertexNormals();
      const m = new T.Mesh(g, M.lane); m.receiveShadow = true; m.frustumCulled = false; m.renderOrder = -6; scene.add(m);
    }
  }
  { // мелкие предметы (столбы, стойки, ящики), оказавшиеся на проезжей части, не мешают ехать; здания остаются
    const on = [], near = (x, z, m) => on.some(([ax, az, ex, ez]) => { const k = Math.max(0, Math.min(1, ((x - ax) * ex + (z - az) * ez) / (ex * ex + ez * ez || 1))); return Math.hypot(ax + ex * k - x, az + ez * k - z) < m; });
    for (const r of roads) if (!/foot|path|steps|pedestrian/.test(r.kind)) for (let i = 1; i < r.line.length; i++) on.push([...r.line[i - 1], r.line[i][0] - r.line[i - 1][0], r.line[i][1] - r.line[i - 1][1]]);
    for (let i = solids.length - 1; i >= 0; i--) { const [a, b, c, d] = solids[i].box; if (Math.max(b - a, d - c) < 16 && near((a + b) / 2, (c + d) / 2, 1.6 + Math.min(b - a, d - c) / 2)) solids.splice(i, 1); }
    for (let i = circles.length - 1; i >= 0; i--) if (near(circles[i][0], circles[i][1], 1.4 + circles[i][2])) circles.splice(i, 1);
  }
  { // подъезд и парковка к автосалону (salon.js), от проезда восточнее
    const b = new Builder(M), drive = { kind: 'service', w: 6, line: [[-89, -1478], [-55, -1478], [86.7, -1483.7]] };
    kit.ribbons(b, [drive, { kind: 'service', w: 13, line: [[-104, -1481], [-74, -1481]] }]); b.build(scene); roads.push(drive);
  }
  { // заезды к SNTF SERVICE (tune.js): широкий асфальт от улицы до ворот
    const b = new Builder(M);
    for (const line of [[[-108, -677], [-90.7, -678]], [[822, -679], [812.5, -672]]]) { const d = { kind: 'service', w: 13, line }; kit.ribbons(b, [d]); roads.push({ ...d, w: 6 }); }
    b.build(scene);
  }
  decorate(scene, { roads, solids, circles, towns });
  return {
    benches, towns, roads, solids, circles, trees, lamps, materials: M, spots: spots.broad, frames: { C, hall, alley },
    places: [[...pool.reduce((s, p) => [s[0] + p[0] / pool.length, s[1] + p[1] / pool.length], [0, 0]), 'Фонтан', 2, '#5aa9ff'], [...C.xz(160, 66), 'Танк Т-34', 1], [...hall.xz(0, 20), 'Штефан чел Маре', 2], [...hall.xz(-25, 35), '2027', 2, '#ffc247'], [...alley.xz(101, 0), 'Центральный парк', 1, '#3ddc84'], [-252, -162, 'Остановка «Центру»', 1, '#5aa9ff'], [...C.xz(0, 122), 'North', 2], [843, -870, 'Автовокзал', 1, '#5aa9ff'], [546, -680, 'Zen', 1, '#ffc247'], [800, -400, 'Plaza', 1], [960, -635, 'Evimall', 1, '#ffc247'], [-774, 306, '8-й квартал', 1, '#3ddc84'], [-482, -1660, 'БАМ', 1, '#3ddc84'], [-492, -1597, 'ТЦ Bum', 2], [-128, -753, 'Orso', 2, '#ffc247'], [-452, -1209, 'Orso', 2, '#ffc247'], [784, -283, 'Orso', 2, '#ffc247'], [584, -715, 'Linella', 3], [960, -480, 'Metro', 2], [889, -776, 'VisPas', 3], [740, -716, 'Petrom', 2, '#ffd21e'], [828, -603, 'Rompetrol', 2, '#f08a1c'], ...gas.map(([x, z], i) => [x, z, ['Vento', 'Tirex Petrol'][i], 2, ['#c4262e', '#1c4fa8'][i]]), ...parks.map(([x, z]) => [x, z, 'Таксопарк', 1, '#ffd21e'])],
    resolve(p) {
      const R = 0.38;
      for (let pass = 0; pass < 2; pass++) for (const s of near(p.x, p.z, R)) {
        let best = 1e9, qx = 0, qz = 0;
        s.poly.forEach((b, i) => { const a = s.poly[(i || s.poly.length) - 1], q = nearest(a[0], a[1], b[0], b[1], p.x, p.z), d = Math.hypot(q[0] - p.x, q[1] - p.z); if (d < best) { best = d; [qx, qz] = q; } });
        const inn = inside(s.poly, p.x, p.z); if (!inn && best >= R) continue;
        const l = best || 1e-4, k = inn ? (best + R) / l : (best - R) / l; p.x += (qx - p.x) * k; p.z += (qz - p.z) * k;
      }
      for (const [x, z, r] of circles) { const dx = p.x - x, dz = p.z - z, d = Math.hypot(dx, dz), m = r + 0.3; if (d < m) { const k = m / (d || 1e-4); p.x = x + dx * k; p.z = z + dz * k; } }
    },
    view(ax, az, bx, bz) { // какая часть пути от героя до камеры свободна от зданий
      let free = 1; const L = Math.hypot(bx - ax, bz - az) || 1;
      for (const s of near((ax + bx) / 2, (az + bz) / 2, L / 2 + 0.5)) if (s.big) s.poly.forEach((q, i) => {
        const p = s.poly[(i || s.poly.length) - 1], ex = q[0] - p[0], ez = q[1] - p[1], dx = bx - ax, dz = bz - az, k = dx * ez - dz * ex; if (Math.abs(k) < 1e-9) return;
        const t = ((p[0] - ax) * ez - (p[1] - az) * ex) / k, u = ((p[0] - ax) * dz - (p[1] - az) * dx) / k; if (t >= 0 && t <= 1 + 0.3 / L && u >= 0 && u <= 1) free = Math.min(free, t - 0.3 / L);
      });
      return Math.max(0.1, free);
    },
    draw(ctx, k, x, z, R = 60) { // мини-карта: только то, что рядом с героем
      const path = (p, open) => { ctx.beginPath(); p.forEach((q, i) => i ? ctx.lineTo(q[0] * k, q[1] * k) : ctx.moveTo(q[0] * k, q[1] * k)); if (!open) ctx.closePath(); };
      const far = (p) => { let a = 1e9, b = -1e9, c = 1e9, d = -1e9; for (const q of p) { a = Math.min(a, q[0]); b = Math.max(b, q[0]); c = Math.min(c, q[1]); d = Math.max(d, q[1]); } return x < a - R || x > b + R || z < c - R || z > d + R; };
      for (const a of areas) if (a.kind === 'grass' && !far(a.poly)) { path(a.poly); ctx.fillStyle = '#4c6b45'; ctx.fill(); }
      ctx.lineJoin = 'round';
      for (const r of roads) if (!far(r.line)) { path(r.line, true); ctx.strokeStyle = r.kind === 'pedestrian' ? '#8f8a80' : /foot|path|steps/.test(r.kind) ? '#6f7178' : '#30333a'; ctx.lineWidth = r.w * k; ctx.stroke(); }
      path(square); ctx.fillStyle = '#a39c90'; ctx.fill(); path(pool); ctx.fillStyle = '#4c9ac2'; ctx.fill();
      for (const s of solids) if (s.big && x > s.box[0] - R && x < s.box[1] + R && z > s.box[2] - R && z < s.box[3] + R) { path(s.poly); ctx.fillStyle = '#d3d7da'; ctx.fill(); }
    }
  };
}
