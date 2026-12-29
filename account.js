// Аккаунт и сохранение. Гость хранится в телефоне, после входа через Google — в отдельной базе игры (Supabase).
// Ключ ниже открытый по назначению: доступ к строкам ограничен правилами базы, каждый видит только себя.
const URL_ = 'https://crjyyrctyjfvmrgvqkpg.supabase.co', KEY = 'sb_publishable_oVyz2bHdgvWrOXF4qJC_Ww_3loj64dZ';
const LOCAL = 'sntf-save', EVERY = 25000;
const $ = (s) => document.querySelector(s);
const store = { get() { try { return JSON.parse(localStorage.getItem(LOCAL)) || {}; } catch { return {}; } }, set(v) { try { localStorage.setItem(LOCAL, JSON.stringify(v)); } catch { /* память закрыта */ } } };
const inApp = /TikTok|musical_ly|Bytedance|trill|Instagram|FBAN|FBAV|Telegram|; wv\)/i.test(navigator.userAgent); // Google не пускает из встроенных браузеров

export function startAccount(game) { // game: get() — что сохранить, set(s) — восстановить
  const start = $('#start'), note = $('#start-note'), google = [...document.querySelectorAll('.google')], play = $('#play'), form = $('#nickform'), nickIn = $('#nick'), who = $('#who'), out = $('#signout'), del = $('#delete');
  let sb = null, user = null, nick = '', playing = false, sent = '', busy = false, canGoogle = false;
  const say = (t) => { note.textContent = t; $('#account-note').textContent = t; };
  const show = () => {
    who.textContent = user ? nick || 'без ника' : 'гость'; play.textContent = user && nick ? `Играть: ${nick}` : 'Играть';
    for (const b of google) b.hidden = Boolean(user) || !canGoogle; out.hidden = del.hidden = !user; form.hidden = !user || Boolean(nick); play.hidden = !form.hidden;
  };
  const save = async (now) => {
    if (!playing) return; const s = game.get(); if (!s) return; const text = JSON.stringify(s);
    store.set({ uid: user?.id ?? null, at: Date.now(), s }); if (!user || !nick || text === sent || busy && !now) return;
    busy = true; const { error } = await sb.from('players').update({ save: s }).eq('id', user.id); busy = false; if (!error) sent = text;
  };
  const enter = async () => { // вошёл: взять сохранение из базы, у нового игрока спросить ник
    const { data, error } = await sb.from('players').select('nick,save,updated_at').eq('id', user.id).maybeSingle();
    if (error) { user = null; say('Нет связи с сохранением. Можно играть гостем.'); show(); return; }
    const mine = store.get();
    if (data) { nick = data.nick; const newer = mine.uid === user.id && mine.at > Date.parse(data.updated_at) + 2000; const s = newer ? mine.s : data.save; if (s && s.v) game.set(s); say('Сохранение загружено'); }
    else say('Придумай ник');
    show();
  };
  form.addEventListener('submit', async (e) => {
    e.preventDefault(); const n = nickIn.value.trim(); if (!/^[\p{L}\p{N}_ .-]{3,16}$/u.test(n)) { say('Ник: от 3 до 16 букв или цифр'); return; }
    const { error } = await sb.from('players').insert({ id: user.id, nick: n, save: game.get() ?? {} });
    if (error) { say(error.code === '23505' ? 'Такой ник занят, выбери другой' : 'Не получилось, попробуй ещё раз'); return; }
    nick = n; say('Готово, всё сохраняется'); show();
  });
  for (const b of google) b.addEventListener('click', async () => {
    if (inApp) { say('Здесь Google не пускает. Нажми ⋮ и выбери «Открыть в браузере», потом войди.'); return; }
    await save(true); say('Открываю Google…'); const { error } = await sb.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: location.origin + location.pathname, queryParams: { prompt: 'select_account' } } }); if (error) say('Не получилось войти');
  });
  play.addEventListener('click', () => { playing = true; start.hidden = true; nickIn.blur(); });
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
    canGoogle = Boolean(set.external?.google); user = data.session?.user ?? null; if (failed) say('Вход отменён'); show(); if (user) await enter();
  } catch (e) { console.warn(e); say('Нет связи, играешь гостем'); } })();
}
