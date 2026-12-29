// Загрузка: сначала скачиваются все файлы игры, потом появляется «Играть». Скачанное хранится в телефоне, второй раз почти не качается
(() => {
  const FILES = [["models/persons/moves.glb?v=1",720660],["models/cars/vaz2107.glb?v=2",791812],["models/boxer.glb?v=3",1466964],["models/santa.glb?v=2",1175164],["textures/d_blocks.webp?v=1",11460],["textures/d_concrete.webp?v=1",33666],["textures/d_plaster.webp?v=1",34114],["textures/d_roof.webp?v=1",4478],["textures/d_stone.webp?v=1",55922],["textures/grass.webp?v=1",251788],["textures/paver.webp?v=1",97200],["textures/paver_n.webp?v=1",44218],["textures/tar.webp?v=1",259388],["textures/walk.webp?v=1",57006],["models/animals/dog1.glb?v=1",397100],["models/animals/dog2.glb?v=1",367508],["models/animals/pigeon.glb?v=1",52764],["models/people/female04.glb?v=1",236668],["models/people/female07.glb?v=1",206472],["models/people/female09.glb?v=1",208488],["models/people/female12.glb?v=1",202384],["models/people/female14.glb?v=1",222676],["models/people/female15.glb?v=1",233312],["models/people/male02.glb?v=1",181872],["models/people/male03.glb?v=1",208784],["models/people/male07.glb?v=1",159380],["models/people/male11.glb?v=1",134068],["models/people/male13.glb?v=1",138368],["models/people/male14.glb?v=1",135096],["sounds/bark0.mp3?v=1",3805],["sounds/bark1.mp3?v=1",3596],["sounds/bark2.mp3?v=1",4014],["sounds/bark3.mp3?v=1",3805],["sounds/city.mp3?v=1",400763],["sounds/click.mp3?v=1",670],["sounds/ded_after.mp3?v=1",38287],["sounds/ded_finish.mp3?v=1",69634],["sounds/ded_search.mp3?v=1",38287],["sounds/ded_start.mp3?v=1",131074],["sounds/doorclose.mp3?v=1",7776],["sounds/dooropen.mp3?v=1",7567],["sounds/good.mp3?v=1",4850],["sounds/hit0.mp3?v=1",5686],["sounds/hit1.mp3?v=1",4850],["sounds/hit2.mp3?v=1",4223],["sounds/pick.mp3?v=1",1297],["sounds/soft0.mp3?v=1",4014],["sounds/soft1.mp3?v=1",3805],["sounds/soft2.mp3?v=1",4850],["sounds/step0.mp3?v=1",1297],["sounds/step1.mp3?v=1",1506],["sounds/step2.mp3?v=1",1506],["sounds/step3.mp3?v=1",1506],["sounds/step4.mp3?v=1",1506],["sounds/swish0.mp3?v=1",5477],["sounds/swish1.mp3?v=1",6731],["sounds/talk.mp3?v=1",4432],["sounds/wings0.mp3?v=1",19688],["sounds/wings1.mp3?v=1",19688],["faces/f1.webp?v=1",3272],["faces/f2.webp?v=1",3292],["faces/m1.webp?v=1",2924],["faces/m2.webp?v=1",3276],["faces/m3.webp?v=1",2372],["faces/m4.webp?v=1",4376]];
  const HEROES = [["models/persons/f1.glb?v=1",1125548],["models/persons/f2.glb?v=1",1154516],["models/persons/m1.glb?v=1",845264],["models/persons/m2.glb?v=1",877128],["models/persons/m3.glb?v=1",706752],["models/persons/m4.glb?v=1",915584],["models/persons/sntf.glb?v=1",1276416]];
  const ROOM = 'sntf-mobile', real = window.fetch.bind(window), full = (u) => new URL(u, document.baseURI).href;
  const bar = document.querySelector('#bar'), text = document.querySelector('#percent'), box = document.querySelector('#loading'), words = box.querySelector('span'), normal = words.firstChild.data;
  let now = 0; window.loadShow = (k) => { now = Math.max(now, Math.min(1, k)); bar.style.transform = `translateX(${now * 100 - 100}%)`; text.textContent = Math.floor(now * 100) + '%'; };
  let mine = ''; try { mine = JSON.parse(localStorage.getItem('sntf-save'))?.s?.person || ''; } catch { /* память закрыта */ }
  // Новому игроку нужны все герои, потому что он будет выбирать, остальным только свой
  const list = [...FILES, ...HEROES.filter(([u]) => !mine && !u.includes('/sntf.') || mine && u.includes(`/${mine}.glb`))], later = ([u]) => /^(models\/(people|animals|boxer)|sounds\/)/.test(u) || mine && u.startsWith('models/santa'), total = list.filter((f) => !later(f)).reduce((s, f) => s + f[1], 0), done = new Map(), store = new Map();
  const show = () => { let s = 0; for (const [u, v] of done) if (!later([u])) s += v; loadShow(0.9 * Math.min(1, s / total)); };
  const room = (async () => { try { return await caches.open(ROOM); } catch { return null; } })();
  let waiting = [];
  const again = () => { const w = waiting; waiting = []; words.firstChild.data = normal; text.hidden = false; box.style.pointerEvents = ''; for (const go of w) go(); };
  const stuck = () => new Promise((ok) => { waiting.push(ok); words.firstChild.data = 'Нет связи. Нажми, чтобы повторить'; text.hidden = true; box.style.pointerEvents = 'auto'; });
  box.addEventListener('click', () => { if (waiting.length) again(); }); addEventListener('online', () => { if (waiting.length) again(); });
  async function take(url) {
    const cut = new AbortController(); let timer; const alive = () => { clearTimeout(timer); timer = setTimeout(() => cut.abort(), 20000); }; alive(); // 20 секунд тишины считаются обрывом
    try {
      const r = await real(url, { signal: cut.signal }); if (!r.ok) throw new Error(r.status + ' ' + url); if (!r.body) return await r.arrayBuffer();
      const read = r.body.getReader(), parts = []; let n = 0;
      for (;;) { const { done: end, value } = await read.read(); if (end) break; alive(); parts.push(value); n += value.length; done.set(url, n); show(); }
      const all = new Uint8Array(n); let at = 0; for (const p of parts) { all.set(p, at); at += p.length; } return all.buffer;
    } finally { clearTimeout(timer); }
  }
  async function bring([url, size]) {
    const c = await room; let b = null;
    try { b = await (await c?.match(full(url)))?.arrayBuffer(); } catch { /* хранилище закрыто */ }
    for (let k = 0; !b; k++) { try { b = await take(url); try { c?.put(full(url), new Response(b.slice(0))).catch(() => {}); } catch { /* нет места */ } } catch (e) { console.warn(e); done.set(url, 0); if (k % 3 === 2) await stuck(); else await new Promise((ok) => setTimeout(ok, 700 * (k % 3 + 1))); } }
    done.set(url, size); show(); return b;
  }
  const job = (f) => { let ok; store.set(full(f[0]), new Promise((q) => { ok = q; })); return async () => ok(await bring(f)); };
  const first = list.filter((f) => !later(f)).map(job), rest = list.filter(later).map(job);
  const run = (queue, n) => Promise.all(Array.from({ length: n }, async () => { while (queue.length) await queue.shift()(); }));
  window.gameFiles = run(first, 6); gameFiles.then(() => run(rest, 3));
  // Игра просит файл как обычно, а получает уже скачанный
  window.fetch = async (what, opt) => {
    const url = typeof what === 'string' ? full(what) : what?.url; if (!url || (opt?.method || what?.method || 'GET') !== 'GET') return real(what, opt);
    if (store.has(url)) { const b = await store.get(url); store.delete(url); return new Response(b); }
    if (url.startsWith(full('./')) && /\?v=/.test(url)) { try { const hit = await (await room)?.match(url); if (hit) return hit; } catch { /* хранилище закрыто */ } }
    return real(what, opt);
  };
  window.fileUrl = async (url) => URL.createObjectURL(await (await fetch(url)).blob());
  // Старые версии файлов из хранилища убираем
  gameFiles.then(async () => { const c = await room, keep = new Set([...FILES, ...HEROES].map(([u]) => full(u))); if (c) for (const q of await c.keys()) if (!keep.has(q.url)) c.delete(q); }).catch(() => {});
})();
