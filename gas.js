// Заправки: остановись у колонок на машине и нажми кнопку. Цена как в Молдове, 28 лей за литр. Денег меньше — зальют на сколько есть
const PRICE = 28;
const STATIONS = () => { const at = (x, z, rx, rz, u, w) => [x + rx * u - rz * w, z + rz * u + rx * w];
  return [at(-756.08, 381.66, -0.7355, 0.6775, 0.75, 4.6), at(38.39, -350.23, -0.8873, 0.4612, 0, 1.5), [744.5, -718], [826, -604]]; };

export function makeGas({ car, sound, money, pay, onChange }) {
  const places = STATIONS(), btn = document.createElement('button'), info = document.createElement('div'), game = document.querySelector('#taxiinfo').parentElement;
  btn.id = 'gasbtn'; info.id = 'gasinfo'; info.className = 'hud'; btn.hidden = info.hidden = true; game.append(btn, info);
  const style = document.createElement('style'); style.textContent = `#gasbtn{display:none}#gasinfo{position:absolute;left:50%;top:calc(96px + var(--t));transform:translateX(-50%);white-space:nowrap;padding:6px 12px;border-radius:10px;background:#141216b3;color:#fff;font-size:13px;pointer-events:none}#gasinfo[hidden]{display:none}`; document.head.append(style);
  let until = 0;
  const say = (t) => { info.textContent = t; info.hidden = false; until = performance.now() + 4000; };
  const need = () => car.tank - car.fuel;
  btn.addEventListener('click', () => {
    const litres = Math.min(need(), money() / PRICE); if (litres < 0.5) return say(`Бензин ${PRICE} лей за литр, денег не хватает.`);
    const cost = Math.min(money(), Math.round(litres * PRICE)); car.fuel = Math.min(car.tank, car.fuel + litres); pay(-cost); sound.play('good', 0.8); say(`Залито ${litres.toFixed(1)} л за ${cost} лей.`); onChange();
  });
  return {
    places,
    marks: () => places.map(([x, z]) => ({ x, z, color: '#ff9f2e' })),
    update(busy) {
      const p = car.position, here = !busy && car.driven && Math.abs(car.speed) < 0.8 && need() > 1 && places.some(([x, z]) => Math.hypot(p.x - x, p.z - z) < 11);
      btn.hidden = !here; if (here) btn.textContent = `Заправить · ${Math.max(0, Math.min(money(), Math.round(need() * PRICE)))} лей`;
      if (!info.hidden && performance.now() > until) info.hidden = true;
    }
  };
}
