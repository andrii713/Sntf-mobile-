// Аккаунт и сохранение. Гость хранится в телефоне, после входа через Google — в отдельной базе игры (Supabase).
// Ключ ниже открытый по назначению: доступ к строкам ограничен правилами базы, каждый видит только себя.
const URL_ = 'https://crjyyrctyjfvmrgvqkpg.supabase.co', KEY = 'sb_publishable_oVyz2bHdgvWrOXF4qJC_Ww_3loj64dZ';
const LOCAL = 'sntf-save', EVERY = 10000;
const $ = (s) => document.querySelector(s);
const store = { get() { try { return JSON.parse(localStorage.getItem(LOCAL)) || {}; } catch { return {}; } }, set(v) { try { localStorage.setItem(LOCAL, JSON.stringify(v)); } catch { /* память закрыта */ } } };
const inApp = /TikTok|musical_ly|Bytedance|trill|Instagram|FBAN|FBAV|Telegram|; wv\)/i.test(navigator.userAgent); // Google не пускает из встроенных браузеров

export function startAccount(game) { // game: get() — что сохранить, set(s) — восстановить
  const start = $('#start'), note = $('#start-note'), google = [...document.querySelectorAll('.google')], play = $('#play'), mail = $('.mail'), who = $('#who'), out = $('#signout'), del = $('#delete');
  let sb = null, user = null, nick = '', playing = false, sent = '', busy = false, canGoogle = true, choosing = false, offline = false;
  const say = (t) => { note.textContent = t; $('#account-note').textContent = t; };
  let waiting = false; try { waiting = Boolean(localStorage.getItem('sntf-mobile-auth')) || new URLSearchParams(location.search).has('code'); } catch { /* память закрыта */ } // уже входил: кнопки не мелькают
  const me = $('#me'), hello = () => {
    const known = Boolean(user && nick); me.hidden = true; $('#leave').hidden = !user || waiting; if (known) { $('#hello').textContent = nick; $('#face').textContent = [...nick][0].toUpperCase(); }
    play.lastElementChild.textContent = waiting ? 'Вхожу…' : 'Играть'; play.disabled = waiting;
  };
  const show = () => {
    who.textContent = user ? nick || 'без ника' : 'гость'; hello();
    if (user || waiting) choosing = false; for (const b of google) b.hidden = Boolean(user) || waiting || !canGoogle || start.contains(b); mail.hidden = true; out.hidden = del.hidden = !user; const naming = Boolean(user) && !nick && !waiting; if (naming) { $('#leave').hidden = true; if (kind !== 'name') { mode('name'); box.hidden = false; } } play.hidden = naming;
  };
  const letters = (v) => { v = v.replace(/[^A-Za-zА-Яа-яЁёЇїІіЄєҐґĂăÂâÎîȘșȚțŞşŢţ]/g, ''); return v.charAt(0).toUpperCase() + v.slice(1); };
  const clean = (n) => n.split('_').map(letters).join('_');
  const NAME = /^[^_]{2,12}_[^_]{2,14}$/, box = $('#mailbox'), mnote = $('#mailnote'), mgo = $('#mailgo'), pass = $('#pass'), m1 = $('#m1'), m2 = $('#m2'), tell = (t) => { mnote.textContent = t; }, full = () => `${letters(m1.value)}_${letters(m2.value)}`;
  let kind = ''; const email = $('#email'), REMEMBER = '';
  const mode = (k) => { // in: вход, new: регистрация, forgot: забыл пароль, name: имя после Google
    kind = k; const isNew = k === 'new', name = k === 'name', forgot = k === 'forgot', enterIn = k === 'in';
    $('#mailtitle').textContent = name ? 'Как тебя звать?' : isNew ? 'Регистрация' : forgot ? 'Забыл пароль' : 'С возвращением!';
    $('#mailsub').hidden = !enterIn; $('#mailnames').hidden = !(isNew || name); $('#mailrow').hidden = name || forgot; $('#mailpass').hidden = name || forgot; mgo.hidden = forgot;
    $('#maillinks').hidden = name; $('#forgot').hidden = !enterIn; $('#tomode').textContent = enterIn ? 'Регистрация' : isNew ? 'Уже есть аккаунт? Войти' : '← Назад ко входу'; $('#mailor').hidden = $('#mailsocial').hidden = !enterIn;
    email.placeholder = isNew ? 'Почта' : 'Почта или ник'; email.setAttribute('aria-label', email.placeholder); $('#mailclose').setAttribute('aria-label', name ? 'Выйти из профиля' : 'Закрыть');
    mgo.textContent = name ? 'Готово' : isNew ? 'Создать аккаунт' : 'Войти'; pass.placeholder = isNew ? 'Пароль, от 8 знаков' : 'Пароль'; pass.autocomplete = isNew ? 'new-password' : 'current-password';
    if (name) preview(); else tell(forgot ? 'Письма для восстановления скоро заработают' : REMEMBER);
  };
  const preview = () => { const n = full(); if (kind === 'name') tell(NAME.test(n) ? `В игре: ${n}` : 'Придумай имя и фамилию, например Andrei_Rusu'); };
  const save = async (now) => {
    if (!playing) return; const s = game.get(); if (!s) return; const text = JSON.stringify(s);
    store.set({ uid: user?.id ?? null, at: Date.now(), s }); if (!user || !nick || text === sent || busy && !now) return;
    busy = true; const { error } = await sb.from('players').update({ save: s }).eq('id', user.id); busy = false; if (!error) sent = text;
  };
  const enter = async () => { // вошёл: взять сохранение из базы, у нового игрока спросить ник
    const { data, error } = await sb.from('players').select('nick,save,updated_at,vip').eq('id', user.id).maybeSingle();
    if (error) { user = null; offline = true; say('Нет связи с сохранением, прогресс останется в телефоне'); show(); return; }
    const mine = store.get();
    if (data) { nick = data.nick; game.setVip(data.vip); const newer = mine.uid === user.id && mine.at > Date.parse(data.updated_at) + 2000; const s = newer ? mine.s : data.save; if (s && s.v) game.set(s); say(`${nick}, на счету ${(s?.money ?? 50).toLocaleString('ru-RU')} лей`); }
    else { // имя из регистрации
      const n = user.user_metadata?.nick; let busyName = false;
      if (NAME.test(n || '') && clean(n) === n) { const { error: e } = await sb.from('players').insert({ id: user.id, nick: n, save: game.get() ?? {} }); if (!e) { nick = n; say('Готово, теперь всё сохраняется'); } else busyName = true; }
      if (!nick) { show(); mode('name'); box.hidden = false; if (busyName) tell(`${n} уже занято, поменяй имя или фамилию`); }
    }
    show();
  };
  for (const b of google) b.addEventListener('click', async () => {
    if (inApp) { say('Здесь Google не пускает. Нажми ⋮ и выбери «Открыть в браузере», потом войди.'); return; }
    say('Открываю Google…'); for (let i = 0; !sb && i < 40; i++) await new Promise((ok) => setTimeout(ok, 250)); if (!sb) { say('Нет связи, попробуй ещё раз'); return; } await save(true); const { error } = await sb.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: location.origin + location.pathname, queryParams: { prompt: 'select_account' } } }); if (error) say('Не получилось войти');
  });
  const first = ['Andrei', 'Ion', 'Mihai', 'Vasile', 'Nicu', 'Dorin', 'Sergiu', 'Radu', 'Artur', 'Denis', 'Maria', 'Ana', 'Cristina', 'Doina', 'Elena', 'Nadia'], last = ['Rusu', 'Ceban', 'Munteanu', 'Popescu', 'Moraru', 'Lungu', 'Cojocaru', 'Botnaru', 'Ursu', 'Bujor', 'Codreanu', 'Balan'];
  const any = (a) => a[Math.floor(Math.random() * a.length)];
  $('#dice').addEventListener('click', () => { m1.value = any(first); m2.value = any(last); preview(); });
  $('#switch').addEventListener('click', () => out.click()); $('#leave').addEventListener('click', () => { $('#leave').disabled = play.disabled = true; $('#leave').textContent = 'Выхожу…'; out.click(); });
  const wide = async () => { // на телефоне: во весь экран и боком, тогда клавиатура тоже встаёт боком. Где нельзя, остаётся как есть
    if (!matchMedia('(pointer:coarse)').matches || document.fullscreenElement) return;
    try { await document.documentElement.requestFullscreen({ navigationUI: 'hide' }); await screen.orientation.lock('landscape'); } catch { /* браузер не разрешил */ }
  };
  const go = () => { // нет персонажа: сначала выбор, потом город. Переходы через темноту
    if (playing) return; playing = true; const shade = $('#shade'), dark = (then) => { shade.style.zIndex = 56; shade.classList.add('on'); setTimeout(() => { then(); shade.classList.remove('on'); }, 720); };
    const town = () => dark(() => { start.hidden = true; $('#game').classList.remove('menu-open'); game.begin(); });
    if (game.person()) town(); else dark(() => { start.hidden = true; game.pick(() => { game.begin(); save(true); }); });
  };
  play.addEventListener('click', () => { wide(); if (user && nick || offline) return go(); say(''); mode('in'); box.hidden = false; });
  // Имя, фамилия и пароль
  const login = async (n) => { const h = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(n.toLowerCase())); return [...new Uint8Array(h)].slice(0, 20).map((b) => b.toString(16).padStart(2, '0')).join('') + '@players.sntf.store'; }; // базе нужен адрес, поэтому он собирается из имени, писем туда нет
  mode('in'); mail.addEventListener('click', () => { box.hidden = false; }); $('#mailclose').addEventListener('click', () => { if (kind === 'name') out.click(); else box.hidden = true; });
  { let off = 0; const f = $('#mailform'); f.addEventListener('focusin', (e) => { clearTimeout(off); if (e.target.matches('input')) box.classList.add('typing'); }); f.addEventListener('focusout', () => { off = setTimeout(() => { if (!f.contains(document.activeElement)) box.classList.remove('typing'); }, 400); }); }
  $('#tomode').addEventListener('click', () => mode(kind === 'in' ? 'new' : 'in')); $('#forgot').addEventListener('click', () => mode('forgot'));
  $('#tgin').addEventListener('click', () => tell('Вход через Telegram скоро заработает'));
  $('#eye').addEventListener('click', () => { const on = pass.type === 'password'; pass.type = on ? 'text' : 'password'; $('#eye').setAttribute('aria-pressed', on); });
  for (const el of [m1, m2]) el.addEventListener('input', () => { if (el === m1 && /[_ ]$/.test(el.value) && letters(el.value).length > 1) m2.focus(); const v = letters(el.value); if (v !== el.value) el.value = v; preview(); });
  const SOON = 'Пока не получается, попробуй позже', TAKEN = 'Эта почта уже занята, нажми «Войти»', WHY = { invalid_credentials: 'Почта, ник или пароль не подходят', user_already_exists: TAKEN, email_exists: TAKEN, email_not_confirmed: SOON, email_address_not_authorized: SOON, email_address_invalid: 'Проверь почту', validation_failed: 'Проверь почту', over_email_send_rate_limit: SOON, weak_password: 'Пароль слишком простой, придумай другой', over_request_rate_limit: 'Слишком много попыток, подожди минуту' };
  $('#mailform').addEventListener('submit', async (e) => {
    e.preventDefault(); if (mgo.disabled || kind === 'forgot') return; const isNew = kind === 'new', password = pass.value, typed = email.value.trim(), byMail = typed.includes('@'), n = kind === 'in' ? clean(typed.replace(/\s+/g, '_')) : full();
    if ((kind !== 'in' || !byMail) && !NAME.test(n)) return tell(kind === 'in' ? 'Напиши почту или ник, например Andrei_Rusu' : 'Напиши имя и фамилию, только буквы, от 2 в каждом');
    if (isNew && (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(typed) || /@players\.sntf\.store$/i.test(typed))) return tell('Проверь почту');
    if (kind === 'name') { // вошёл через Google, осталось имя
      if (!user || nick) return; mgo.disabled = true; wide(); tell('Секунду…');
      const { error } = await sb.from('players').insert({ id: user.id, nick: n, save: game.get() ?? {} }); mgo.disabled = false;
      if (error) return tell(error.code === '23505' ? `${n} уже занято, поменяй имя или фамилию` : 'Не получилось, попробуй ещё раз');
      nick = n; document.activeElement?.blur(); box.hidden = true; say('Готово, теперь всё сохраняется'); show(); return go();
    }
    if (password.length < (isNew ? 8 : 1)) return tell(isNew ? 'Пароль должен быть от 8 знаков' : 'Напиши пароль');
    mgo.disabled = true; tell('Секунду…');
    try {
      for (let i = 0; !sb && i < 40; i++) await new Promise((ok) => setTimeout(ok, 250));
      if (isNew) { const { data: free, error: e } = await sb.rpc('nick_free', { n }); if (e) throw e; if (!free) { tell('Это имя уже занято, придумай другое'); mgo.disabled = false; return; } }
      const address = isNew || byMail ? typed.toLowerCase() : await login(n);
      const { data, error } = isNew ? await sb.auth.signUp({ email: address, password, options: { data: { nick: n } } }) : await sb.auth.signInWithPassword({ email: address, password });
      if (error) tell(WHY[error.code] || 'Не получилось, попробуй ещё раз');
      else if (!data.session) tell(SOON);
      else { user = data.user; pass.value = ''; document.activeElement?.blur(); await enter(); if (nick) { box.hidden = true; go(); } }
    } catch { tell('Нет связи, попробуй ещё раз'); }
    mgo.disabled = false;
  });
  $('#swap').addEventListener('click', () => { if (!playing) return; if (game.driving()) { say('Сначала выйди из машины'); return; } $('#options').hidden = true; game.pick(() => save(true)); });
  out.addEventListener('click', async () => { await save(true); await sb.auth.signOut({ scope: 'local' }); store.set({}); location.reload(); });
  let sure = false; del.addEventListener('click', async () => {
    if (!sure) { sure = true; del.textContent = 'Точно удалить? Нажми ещё раз'; setTimeout(() => { sure = false; del.textContent = 'Удалить аккаунт'; }, 5000); return; }
    playing = false; const { error } = await sb.rpc('delete_my_account'); if (error) { playing = true; say('Не получилось удалить'); return; } await sb.auth.signOut({ scope: 'local' }); store.set({}); location.reload();
  });
  { const mine = store.get(); if (!mine.uid && mine.s?.v) game.set(mine.s); }
  show(); setInterval(save, EVERY); setInterval(() => { if (!playing) return; const s = game.get(); if (s) store.set({ uid: user?.id ?? null, at: Date.now(), s }); }, 2000); addEventListener('pagehide', () => save(true)); document.addEventListener('visibilitychange', () => { if (document.hidden) save(true); });
  (async () => { try {
    const m = await import('./lib/supabase.js');
    sb = m.createClient(URL_, KEY, { auth: { flowType: 'pkce', storageKey: 'sntf-mobile-auth' }, global: { fetch: (u, o) => fetch(u, { ...o, keepalive: o?.method === 'PATCH' }) } });
    const failed = new URLSearchParams(location.search).get('error_description');
    const [{ data }, set] = await Promise.all([sb.auth.getSession(), fetch(URL_ + '/auth/v1/settings', { headers: { apikey: KEY } }).then((r) => r.json())]);
    if (location.search) history.replaceState(null, '', location.pathname);
    canGoogle = Boolean(set.external?.google); user = data.session?.user ?? null; if (failed) say('Вход отменён'); if (user) await enter(); waiting = false; show();
  } catch (e) { console.warn(e); waiting = false; offline = true; choosing = false; say('Нет связи, прогресс сохранится только в телефоне'); show(); } })();
  return { save: () => save(true) };
}
