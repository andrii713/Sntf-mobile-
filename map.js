// Большая карта: открывается нажатием на мини-карту. Рисуется из тех же данных, что и город
const PLACES = [ // x, z, название, важность (1 видно всегда)
  [44, -53, 'Главная ёлка', 1, '#3ddc84'], [-46, -93, 'Театр Александри', 1], [144, -296, 'Примэрия', 1],
  [-40, -27, 'Патрия', 2], [-89, -5, 'Дом Бодеску', 2], [16, -177, 'Лицей Гоголя', 2], [149, -79, 'Рынок', 1], [28, 90, 'Паспортный стол', 2], [-113, 63, 'Moldtelecom', 2], [183, -214, 'Oliva', 3], [121, -120, 'Moldcell', 3], [238, -364, 'Bomba', 3], [180, -422, 'Колокольня', 2]
];
const FONT = '600 13px Inter,Roboto,sans-serif';
export function bigMap({ plaza, edge, hero, car, rotated, onToggle, onTap, marks, path }) {
  const box = document.querySelector('#city'), el = document.querySelector('#citymap'), c = el.getContext('2d'), X = edge.map((p) => p[0]), Z = edge.map((p) => p[1]), mid = [(Math.min(...X) + Math.max(...X)) / 2, (Math.min(...Z) + Math.max(...Z)) / 2], span = [Math.max(...X) - Math.min(...X), Math.max(...Z) - Math.min(...Z)];
  for (const [x, z, name, rank, color] of plaza.places ?? []) { const old = PLACES.find((p) => p[2] === name); if (old) [old[0], old[1]] = [x, z]; else PLACES.push([x, z, name, rank, color]); }
  PLACES.sort((a, b) => a[3] - b[3]);
  let open = false, k = 1, cx = 0, cz = 0, low = 1, timer = 0; const touches = new Map();
  const limit = () => { k = Math.max(low, Math.min(6, k)); cx = Math.max(Math.min(...X), Math.min(Math.max(...X), cx)); cz = Math.max(Math.min(...Z), Math.min(Math.max(...Z), cz)); };
  let base = null;
  function paint(w, h, d) {
    const layer = base?.el ?? document.createElement('canvas'); layer.width = el.width; layer.height = el.height; const g = layer.getContext('2d'); g.setTransform(d, 0, 0, d, 0, 0); g.translate(w / 2 - cx * k, h / 2 - cz * k);
    const border = () => { g.beginPath(); for (const [x, z] of edge) g.lineTo(x * k, z * k); g.closePath(); };
    border(); g.fillStyle = '#4b4f59'; g.fill(); g.save(); border(); g.clip(); plaza.draw(g, k, cx, cz, Math.hypot(w, h) / k); g.restore(); border(); g.strokeStyle = '#e9c3a8'; g.lineWidth = 2; g.stroke();
    base = { el: layer, k, cx, cz };
  }
  function draw() {
    const w = el.clientWidth, h = el.clientHeight, d = Math.min(devicePixelRatio || 1, 2); if (el.width !== Math.round(w * d) || el.height !== Math.round(h * d)) { el.width = Math.round(w * d); el.height = Math.round(h * d); }
    c.setTransform(d, 0, 0, d, 0, 0); c.fillStyle = '#17191f'; c.fillRect(0, 0, w, h); const to = (x, z) => [w / 2 + (x - cx) * k, h / 2 + (z - cz) * k];
    // город рисуется в запас и только когда вид изменился; пока палец на экране, двигается готовая картинка
    if (!base || base.el.width !== el.width || base.el.height !== el.height || !touches.size && (base.k !== k || base.cx !== cx || base.cz !== cz)) paint(w, h, d);
    { const q = k / base.k; c.drawImage(base.el, w / 2 + (base.cx - cx) * k - w / 2 * q, h / 2 + (base.cz - cz) * k - h / 2 * q, w * q, h * q); }
    border(); c.fillStyle = '#4b4f59'; c.fill(); c.save(); border(); c.clip(); plaza.draw(c, k, cx, cz, Math.hypot(w, h) / k); c.restore(); border(); c.strokeStyle = '#e9c3a8'; c.lineWidth = 2; c.stroke(); c.restore();
    { const [x, y] = to(car.position.x, car.position.z); c.save(); c.translate(x, y); c.rotate(-car.heading); c.fillStyle = '#e0452f'; c.strokeStyle = '#fff'; c.lineWidth = 1.5; c.beginPath(); c.roundRect(-4.5, -8.5, 9, 17, 3); c.fill(); c.stroke(); c.restore(); }
    const way = path?.(); if (way) { c.strokeStyle = '#ffd34d'; c.lineWidth = 4; c.lineJoin = 'round'; c.beginPath(); for (const [x, z] of way) c.lineTo(...to(x, z)); c.stroke(); }
    const live = marks(); for (const m of live) if (!m.name) { const [x, y] = to(m.x, m.z); c.fillStyle = m.color; c.strokeStyle = '#fff'; c.lineWidth = 2; c.beginPath(); c.roundRect(x - 6, y - 6, 12, 12, 3); c.fill(); c.stroke(); }
    const [hx, hy] = to(hero.position.x, hero.position.z), taken = [[hx - 14, hy - 14, hx + 14, hy + 14]]; c.font = FONT; c.textBaseline = 'middle'; c.lineJoin = 'round';
    const icons = []; // значки не наезжают друг на друга
    for (const [x, z, name, rank, color = '#ffd9bd'] of [...live.filter((m) => m.name).map((m) => [m.x, m.z, m.name, 1, m.color]), ...PLACES.filter((p) => /^(ForȘaj|AvtoKris|Таксопарк)$/.test(p[2]))] /* подписаны только места, где можно что-то делать */) {
      const [px, py] = to(x, z); if (px < -80 || px > w + 80 || py < -20 || py > h + 20) continue;
      const AREA = /^(БАМ|8-й квартал|Центральный парк)$/.test(name), icon = name === 'ForȘaj' || name === 'AvtoKris' ? '🎓' : name === 'Таксопарк' ? 'T' : /Petrom|Rompetrol|Vento|Tirex/.test(name) ? '⛽' : name === 'Автовокзал' ? 'A' : name === 'Главная ёлка' ? '▲' : /Рынок|Evimall|Plaza|Zen|Metro|Orso|Linella|Bum/.test(name) ? '$' : '';
      if (AREA) { c.font = '700 22px Inter'; c.textAlign = 'center'; c.strokeStyle = '#17191f'; c.lineWidth = 5; c.strokeText(name, px, py); c.fillStyle = '#ffd9bd'; c.fillText(name, px, py); c.textAlign = 'left'; c.font = FONT; taken.push([px - 60, py - 14, px + 60, py + 14]); continue; }
      if (icon && icon !== 'T') { if (icons.some(([a, b]) => Math.hypot(a - px, b - py) < 20)) continue; }
      if (icon) icons.push([px, py]);
      const R = icon ? 11 : 5; c.fillStyle = color; c.strokeStyle = icon ? '#fff' : '#17191f'; c.lineWidth = 2; c.beginPath(); c.arc(px, py, R, 0, 7); c.fill(); c.stroke();
      if (icon) { c.fillStyle = '#17191f'; c.textAlign = 'center'; c.fillText(icon, px, py + 1); c.textAlign = 'left'; }
      const t = c.measureText(name).width, tries = [[px + 14, py], [px - 14 - t, py], [px - t / 2, py - 15], [px - t / 2, py + 15]], spot = tries.find(([a, b]) => a > 2 && a + t < w - 2 && taken.every((q) => a > q[2] || a + t < q[0] || b - 8 > q[3] || b + 8 < q[1])); taken.push([px - 6, py - 6, px + 6, py + 6]);
      if (!spot || rank > 1 && k < low * (rank > 2 ? 2 : 1.25)) continue; taken.push([spot[0] - 3, spot[1] - 9, spot[0] + t + 3, spot[1] + 9]); c.strokeStyle = '#17191fe6'; c.lineWidth = 4; c.strokeText(name, ...spot); c.fillStyle = '#fff'; c.fillText(name, ...spot);
    }
    c.save(); c.translate(hx, hy); c.fillStyle = '#ffffff33'; c.beginPath(); c.arc(0, 0, 17, 0, 7); c.fill(); c.rotate(Math.PI - hero.rotation.y); c.fillStyle = '#fff'; c.strokeStyle = '#a3163a'; c.lineWidth = 2; c.beginPath(); c.moveTo(0, -12); c.lineTo(9, 10); c.lineTo(0, 5); c.lineTo(-9, 10); c.closePath(); c.fill(); c.stroke(); c.restore();
  }
  function toggle(on) {
    open = on; box.hidden = !on; onToggle(on); clearInterval(timer); touches.clear(); if (!on) return;
    low = Math.min(el.clientWidth / (span[0] + 30), el.clientHeight / (span[1] + 30)); k = low; [cx, cz] = mid; draw(); timer = setInterval(draw, 200);
  }
  const at = (e) => { const b = el.getBoundingClientRect(); return rotated.matches ? [e.clientY - b.top, b.right - e.clientX] : [e.clientX - b.left, e.clientY - b.top]; }; // игра в вертикальном телефоне повёрнута
  const zoom = (f, x, y) => { const w = el.clientWidth / 2, h = el.clientHeight / 2, ax = cx + (x - w) / k, az = cz + (y - h) / k; k *= f; limit(); cx = ax - (x - w) / k; cz = az - (y - h) / k; limit(); };
  let tap = null; // короткое касание без сдвига ставит свою метку
  el.addEventListener('pointerdown', (e) => { el.setPointerCapture(e.pointerId); touches.set(e.pointerId, at(e)); tap = touches.size === 1 ? { id: e.pointerId, p: at(e), t: performance.now() } : null; });
  el.addEventListener('pointermove', (e) => {
    const old = touches.get(e.pointerId); if (!old) return; const now = at(e); if (tap && Math.hypot(now[0] - tap.p[0], now[1] - tap.p[1]) > 10) tap = null; const other = [...touches].find(([id]) => id !== e.pointerId)?.[1];
    if (other) { const a = Math.hypot(old[0] - other[0], old[1] - other[1]), b = Math.hypot(now[0] - other[0], now[1] - other[1]); if (a > 5) zoom(b / a, (now[0] + other[0]) / 2, (now[1] + other[1]) / 2); }
    const n = other ? 2 : 1; cx -= (now[0] - old[0]) / k / n; cz -= (now[1] - old[1]) / k / n; limit(); touches.set(e.pointerId, now); draw();
  });
  el.addEventListener('pointerup', (e) => { if (tap?.id === e.pointerId && performance.now() - tap.t < 500) { onTap?.(cx + (tap.p[0] - el.clientWidth / 2) / k, cz + (tap.p[1] - el.clientHeight / 2) / k, 22 / k); draw(); } tap = null; });
  for (const t of ['pointerup', 'pointercancel']) el.addEventListener(t, (e) => { touches.delete(e.pointerId); if (open && !touches.size) draw(); });
  el.addEventListener('wheel', (e) => { e.preventDefault(); zoom(e.deltaY < 0 ? 1.2 : 1 / 1.2, ...at(e)); draw(); }, { passive: false });
  document.querySelector('#mapin').addEventListener('click', () => { zoom(1.6, el.clientWidth / 2, el.clientHeight / 2); draw(); }); document.querySelector('#mapout').addEventListener('click', () => { zoom(1 / 1.6, el.clientWidth / 2, el.clientHeight / 2); draw(); });
  document.querySelector('#mapme').addEventListener('click', () => { cx = hero.position.x; cz = hero.position.z; k = Math.max(k, 2.4); limit(); draw(); });
  document.querySelector('#mapclose').addEventListener('click', () => toggle(false)); document.querySelector('#map').addEventListener('click', () => toggle(true)); addEventListener('keydown', (e) => { if (e.code === 'KeyM' && !e.target.matches?.('input') || open && e.code === 'Escape') toggle(!open); });
  return { get open() { return open; } };
}
