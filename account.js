// Аккаунт и сохранение. Гость хранится в телефоне, после входа через Google — в отдельной базе игры (Supabase).
// Ключ ниже открытый по назначению: доступ к строкам ограничен правилами базы, каждый видит только себя.
const URL_ = 'https://crjyyrctyjfvmrgvqkpg.supabase.co', KEY = 'sb_publishable_oVyz2bHdgvWrOXF4qJC_Ww_3loj64dZ';
const LOCAL = 'sntf-save', EVERY = 25000;
const $ = (s) => document.querySelector(s);
const store = { get() { try { return JSON.parse(localStorage.getItem(LOCAL)) || {}; } catch { return {}; } }, set(v) { try { localStorage.setItem(LOCAL, JSON.stringify(v)); } catch { /* память закрыта */ } } };
const inApp = /TikTok|musical_ly|Bytedance|trill|Instagram|FBAN|FBAV|Telegram|; wv\)/i.test(navigator.userAgent); // Google не пускает из встроенных браузеров

export function startAccount(game) { // game: get() — что сохранить, set(s) — восстановить
  const start = $('#start'), note = $('#start-note'), google = [...document.querySelectorAll('.google')], play = $('#play'), form = $('#nickform'), nameIn = $('#name1'), lastIn = $('#name2'), who = $('#who'), out = $('#signout'), del = $('#delete');
  let sb = null, user = null, nick = '', playing = false, sent = '', busy = false, canGoogle = true;
  const say = (t) => { note.textContent = t; $('#account-note').textContent = t; };
  let waiting = false; try { waiting = Boolean(localStorage.getItem('sntf-mobile-auth')) || new URLSearchParams(location.search).has('code'); } catch { /* память закрыта */ } // уже входил: кнопки не мелькают
  const me = $('#me'), hello = () => {
    const known = Boolean(user && nick); me.hidden = !known; if (known) { $('#hello').textContent = nick; $('#face').textContent = [...nick][0].toUpperCase(); }
    play.lastElementChild.textContent = waiting ? 'Вхожу…' : 'Играть'; play.disabled = waiting;
  };
  const show = () => {
    who.textContent = user ? nick || 'без ника' : 'гость'; hello();
    for (const b of google) b.hidden = Boolean(user) || waiting || !canGoogle; out.hidden = del.hidden = !user; form.hidden = !user || Boolean(nick) || waiting; play.hidden = !form.hidden;
  };
  const letters = (v) => { v = v.replace(/[^A-Za-zА-Яа-яЁёЇїІіЄєҐґĂăÂâÎîȘșȚțŞşŢţ]/g, ''); return v.charAt(0).toUpperCase() + v.slice(1); };
  const NAME = /^[^_]{2,12}_[^_]{2,14}$/, full = () => `${letters(nameIn.value)}_${letters(lastIn.value)}`;
  const preview = () => { const n = full(); say(NAME.test(n) ? `В игре: ${n}` : 'Придумай имя и фамилию, например Andrei_Rusu'); };
  const save = async (now) => {
    if (!playing) return; const s = game.get(); if (!s) return; const text = JSON.stringify(s);
    store.set({ uid: user?.id ?? null, at: Date.now(), s }); if (!user || !nick || text === sent || busy && !now) return;
    busy = true; const { error } = await sb.from('players').update({ save: s }).eq('id', user.id); busy = false; if (!error) sent = text;
  };
  const enter = async () => { // вошёл: взять сохранение из базы, у нового игрока спросить ник
    const { data, error } = await sb.from('players').select('nick,save,updated_at,vip').eq('id', user.id).maybeSingle();
    if (error) { user = null; say('Нет связи с сохранением. Можно играть гостем.'); show(); return; }
    const mine = store.get();
    if (data) { nick = data.nick; game.setVip(data.vip); const newer = mine.uid === user.id && mine.at > Date.parse(data.updated_at) + 2000; const s = newer ? mine.s : data.save; if (s && s.v) game.set(s); say(`С возвращением! На счету ${(s?.money ?? 1250).toLocaleString('ru-RU')} лей`); }
    else preview();
    show();
  };
  form.addEventListener('submit', async (e) => {
    e.preventDefault(); const n = full(); if (nick || !NAME.test(n)) { say('Имя и фамилия: только буквы, от 2 в каждом'); return; } $('#save').disabled = true;
    const { error } = await sb.from('players').insert({ id: user.id, nick: n, save: game.get() ?? {} });
    $('#save').disabled = false;
    if (error) { say(error.code === '23505' ? `${n} уже занят, поменяй имя или фамилию` : 'Не получилось, попробуй ещё раз'); return; }
    nick = n; nameIn.blur(); lastIn.blur(); say('Готово, теперь всё сохраняется'); show(); go();
  });
  for (const b of google) b.addEventListener('click', async () => {
    if (inApp) { say('Здесь Google не пускает. Нажми ⋮ и выбери «Открыть в браузере», потом войди.'); return; }
    say('Открываю Google…'); for (let i = 0; !sb && i < 40; i++) await new Promise((ok) => setTimeout(ok, 250)); if (!sb) { say('Нет связи, попробуй ещё раз'); return; } await save(true); const { error } = await sb.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: location.origin + location.pathname, queryParams: { prompt: 'select_account' } } }); if (error) say('Не получилось войти');
  });
  const first = ['Andrei', 'Ion', 'Mihai', 'Vasile', 'Nicu', 'Dorin', 'Sergiu', 'Radu', 'Artur', 'Denis', 'Maria', 'Ana', 'Cristina', 'Doina', 'Elena', 'Nadia'], last = ['Rusu', 'Ceban', 'Munteanu', 'Popescu', 'Moraru', 'Lungu', 'Cojocaru', 'Botnaru', 'Ursu', 'Bujor', 'Codreanu', 'Balan'];
  const any = (a) => a[Math.floor(Math.random() * a.length)];
  $('#dice').addEventListener('click', () => { nameIn.value = any(first); lastIn.value = any(last); preview(); });
  for (const el of [nameIn, lastIn]) el.addEventListener('input', () => { if (el === nameIn && /[_ ]$/.test(el.value) && letters(el.value).length > 1) lastIn.focus(); const v = letters(el.value); if (v !== el.value) el.value = v; preview(); });
  $('#switch').addEventListener('click', () => out.click());
  const go = () => { // нет персонажа: сначала выбор, потом город. Переходы через темноту
    if (playing) return; playing = true; const shade = $('#shade'), dark = (then) => { shade.style.zIndex = 56; shade.classList.add('on'); setTimeout(() => { then(); shade.classList.remove('on'); }, 720); };
    const town = () => dark(() => { start.hidden = true; $('#game').classList.remove('menu-open'); game.begin(); });
    if (game.person()) town(); else dark(() => { start.hidden = true; game.pick(() => { game.begin(); save(true); }); });
  };
  play.addEventListener('click', go);
  $('#swap').addEventListener('click', () => { if (!playing) return; if (game.driving()) { say('Сначала выйди из машины'); return; } $('#options').hidden = true; game.pick(() => save(true)); });
  out.addEventListener('click', async () => { await save(true); await sb.auth.signOut({ scope: 'local' }); store.set({}); location.reload(); });
  let sure = false; del.addEventListener('click', async () => {
    if (!sure) { sure = true; del.textContent = 'Точно удалить? Нажми ещё раз'; setTimeout(() => { sure = false; del.textContent = 'Удалить аккаунт'; }, 5000); return; }
    playing = false; const { error } = await sb.rpc('delete_my_account'); if (error) { playing = true; say('Не получилось удалить'); return; } await sb.auth.signOut({ scope: 'local' }); store.set({}); location.reload();
  });
  { const mine = store.get(); if (!mine.uid && mine.s?.v) game.set(mine.s); }
  show(); setInterval(save, EVERY); document.addEventListener('visibilitychange', () => { if (document.hidden) save(true); });
  (async () => { try {
    const m = await import('./lib/supabase.js');
    sb = m.createClient(URL_, KEY, { auth: { flowType: 'pkce', storageKey: 'sntf-mobile-auth' }, global: { fetch: (u, o) => fetch(u, { ...o, keepalive: o?.method === 'PATCH' }) } });
    const failed = new URLSearchParams(location.search).get('error_description');
    const [{ data }, set] = await Promise.all([sb.auth.getSession(), fetch(URL_ + '/auth/v1/settings', { headers: { apikey: KEY } }).then((r) => r.json())]);
    if (location.search) history.replaceState(null, '', location.pathname);
    canGoogle = Boolean(set.external?.google); user = data.session?.user ?? null; if (failed) say('Вход отменён'); if (user) await enter(); waiting = false; show();
  } catch (e) { console.warn(e); waiting = false; say('Нет связи, можно играть гостем'); show(); } })();
}
