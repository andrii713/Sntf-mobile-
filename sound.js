// Звуки игры: шаги, удары, двери, город. Громкость каждой группы настраивается и хранится в телефоне
const FILES = { step: 5, hit: 3, soft: 3, swish: 2, dooropen: 0, doorclose: 0, click: 0, pick: 0, good: 0, talk: 0, bark: 4, wings: 2 }; // число вариантов, 0 — один файл без номера
const KEY = 'sntf-sound', DEFAULT = { all: 80, city: 60, steps: 70, car: 80 };
let levels = { ...DEFAULT }; try { const v = JSON.parse(localStorage.getItem(KEY)) || {}; for (const k in DEFAULT) if (v[k] >= 0 && v[k] <= 100) levels[k] = v[k]; } catch { /* память закрыта */ }
let ctx = null, all, city, fx, bed = null; const bank = {}, last = {}, listeners = [], voices = {}; let speech = null, turn = 0;
const curve = (v) => (v / 100) ** 2 * 1.6; // слух: половина ползунка звучит вдвое тише
const load = async (name) => ctx.decodeAudioData(await (await fetch(`sounds/${name}.mp3?v=1`)).arrayBuffer());
function apply() { if (ctx) { const t = ctx.currentTime; all.gain.setTargetAtTime(curve(levels.all), t, 0.03); city.gain.setTargetAtTime(curve(levels.city) * 0.6, t, 0.05); fx.gain.setTargetAtTime(curve(levels.steps), t, 0.03); } for (const f of listeners) f(); }
function open() { // браузер разрешает звук только после касания
  if (ctx) { if (ctx.state === 'suspended' && !document.hidden) ctx.resume(); return; }
  try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { return; }
  [all, city, fx] = [0, 0, 0].map(() => ctx.createGain()); for (const g of [all, city, fx]) g.gain.value = 0; city.connect(all); fx.connect(all); all.connect(ctx.destination); apply();
  for (const [name, n] of Object.entries(FILES)) { bank[name] = []; for (let i = 0; i < (n || 1); i++) load(name + (n ? i : '')).then((b) => bank[name].push(b)).catch(() => {}); }
}
for (const t of ['pointerdown', 'pointerup', 'keydown']) addEventListener(t, open, { capture: true });
document.addEventListener('visibilitychange', () => { if (ctx) document.hidden ? ctx.suspend() : ctx.resume(); });
export const sound = {
  levels, get ctx() { return ctx; }, get fx() { return fx; }, carLevel: () => curve(levels.all) * curve(levels.car),
  onChange(f) { listeners.push(f); },
  set(k, v) { levels[k] = v; apply(); try { localStorage.setItem(KEY, JSON.stringify(levels)); } catch { /* память закрыта */ } },
  play(name, power = 1, rate = 1, pan = 0) {
    const list = bank[name]; if (!ctx || ctx.state !== 'running' || !list?.length) return;
    let i = Math.floor(Math.random() * list.length); if (list.length > 1 && i === last[name]) i = (i + 1) % list.length; last[name] = i; // не повторять один и тот же подряд
    const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = list[i]; s.playbackRate.value = rate * (0.95 + Math.random() * 0.1); g.gain.value = power; s.connect(g); if (pan && ctx.createStereoPanner) { const p = ctx.createStereoPanner(); p.pan.value = pan; g.connect(p).connect(fx); } else g.connect(fx); s.start();
  },
  async ready(name) { try { voices[name] ??= load(name); return await voices[name]; } catch { delete voices[name]; } }, // голос загружается заранее, когда подходишь
  async say(name) { // речь персонажа: город на это время тише. Возвращает длину в секундах
    this.hush(); const my = ++turn; if (!ctx) return 0; const b = await this.ready(name); if (!b || my !== turn || ctx.state !== 'running') return 0;
    const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = b; g.gain.value = 1.15; s.connect(g).connect(all); s.start(); speech = { s, g }; city.gain.setTargetAtTime(curve(levels.city) * 0.2, ctx.currentTime, 0.15); s.onended = () => { if (speech?.s === s) speech = null; apply(); }; return b.duration;
  },
  hush() { turn++; if (speech) { const { s, g } = speech; speech = null; g.gain.setTargetAtTime(0, ctx.currentTime, 0.08); s.stop(ctx.currentTime + 0.4); } },
  town() { // шум города по кругу. У mp3 по краям тишина, поэтому круг берётся из середины
    if (bed || !ctx) return; bed = true; load('city').then((b) => { const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = b; s.loop = true; s.loopStart = 0.06; s.loopEnd = Math.min(b.duration, 40); g.gain.setValueAtTime(0, ctx.currentTime); g.gain.linearRampToValueAtTime(1, ctx.currentTime + 3); s.connect(g).connect(city); s.start(); }).catch(() => { bed = null; });
  }
};
document.querySelector('#game').addEventListener('click', (e) => { if (e.target.closest('.pill, .btn, #faces button, .tabs button, #leave, #options header button, #gear')) sound.play('click', 0.35); });
for (const el of document.querySelectorAll('[data-sound]')) {
  const k = el.dataset.sound, out = el.parentElement.querySelector('output'), show = () => { out.textContent = levels[k] ? levels[k] + '%' : 'выкл'; };
  el.value = levels[k]; show(); el.addEventListener('input', () => { sound.set(k, Number(el.value)); show(); });
  el.addEventListener('change', () => { if (k !== 'city') sound.play(k === 'car' ? 'doorclose' : 'step', 0.9); });
}
