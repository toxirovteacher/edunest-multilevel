/* EDUNEST Multi-Level · Telegram Mini App (bot @edunest_sefr_bot) · since 1 Dec 2026
   Its own small file (site: js/tgapp.js; source: platform/tgapp.js), loaded just BEFORE each page's own script. It talks only to
   its own server function `tgapp` (supabase/functions/tgapp); in a normal browser it does nothing but the teacher's card (1).
   1. Ustoz paneli → Sozlamalar gets a "Telegram Mini App" card under the "Telegram bot" card. The teacher pastes the bot's token
      there HIMSELF: it goes straight to the server function and is kept only in the database, never in the site or a chat.
   2. Opened inside Telegram (the bot's «Platforma» button), on index.html:
      - signs in by the Telegram account: the server checks Telegram's signature and finds the student linked to that account
        (the same link the login bot @teachertx_bot makes). A saved sign-in on this phone is used at once; a different student's
        is replaced. Not linked yet: the sign-in page; after ID + password the account is linked, so next time it opens by itself.
      - "Telegram’ni ulash" (the reminder on the home page) links in one tap, without the other bot.
   3. Inside Telegram, on every page: Telegram's own back button presses the page's back button; a swipe down no longer closes
      the app while scrolling; Telegram's header takes the page's colours; links to other sites open in Telegram / the browser.
      In Telegram's apps (Telegram 8.0+: phones and computers, not Telegram Web) the app opens FULL SCREEN (the owner asked for it
      on 1 Dec 2026): the page then runs under the status bar and Telegram's own buttons, so what the page pins to the top moves
      below them (see fsApply below).
   How it hooks into js/app.js (only inside Telegram): it replaces three of its functions at run time (tgOffer, tgLinkModal,
   enter → wrapped), and signs in the way app.js start() does for a saved session (U, P, lastFetch, enterApp, route). If those
   names ever change, it falls back to a page reload, which signs in from the saved session. */
(function () {
  'use strict';
  const API = 'https://tuffyskazbkbezsghgtk.supabase.co/functions/v1/tgapp';
  const SDK = 'https://telegram.org/js/telegram-web-app.js';
  const ST = 'edunest_mlb:';                     // js/app.js storage prefix (Multi-Level)
  const TP = '__telegram__initParams';           // where Telegram's own script keeps the launch data for this tab
  const $id = id => document.getElementById(id);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const say = m => { const t = $id('toast'); if (!t) return; t.textContent = m; t.classList.add('show'); clearTimeout(t._t); t._t = setTimeout(() => t.classList.remove('show'), 2600); };
  const post = async body => (await fetch(API, { method: 'POST', body: JSON.stringify(body) })).json();
  const ls = (k, v) => { try { if (v === undefined) return localStorage.getItem(k); if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) {} return null; };
  const ss = k => { try { return sessionStorage.getItem(k); } catch (e) { return null; } };
  const vis = el => !!(el && el.getClientRects().length);
  const isIndex = !!($id('app') && $id('view'));

  /* ---------- 1. the teacher's card ---------- */
  let busy = false;
  function card() {
    const anchor = $id('tgSave'), box = anchor && anchor.closest('.card');
    if (!box || $id('tgaCard')) return;
    const c = document.createElement('div');
    c.className = 'card sec'; c.id = 'tgaCard';
    c.innerHTML = '<h3>Telegram Mini App</h3><div id="tgaSt"><p class="muted">Tekshirilmoqda…</p></div>' +
      '<div class="setrow"><input id="tgaTok" type="password" autocomplete="off" spellcheck="false" placeholder="123456789:AA…" aria-label="Mini App botining tokeni">' +
      '<button class="btn red" id="tgaSave">Ulash</button></div>';
    box.after(c);
    $id('tgaSave').onclick = save;
    $id('tgaTok').onkeydown = e => { if (e.key === 'Enter') save(); };
    status();
  }
  async function status() {
    let j = null;
    try { j = await (await fetch(API + '?action=cfg&hook=1', { cache: 'no-store' })).json(); } catch (e) {}
    const st = $id('tgaSt'), b = $id('tgaSave');
    if (!st) return;
    if (!j || !j.ok) { st.innerHTML = '<p class="muted">Holatni tekshirib bo‘lmadi (internet). Tokenni baribir qo‘ya olasiz.</p>'; return; }
    if (!j.bot) {
      st.innerHTML = '<p class="muted">Multi-Level platformasi uchun <b>alohida bot</b> (@teachertx_bot emas). @BotFather bergan tokenni shu yerga <b>o‘zingiz</b> qo‘ying va «Ulash» ni bosing. ' +
        'Token faqat serverda saqlanadi: saytda ham, chatda ham ko‘rinmaydi.</p>';
      if (b) b.textContent = 'Ulash';
      return;
    }
    const h = j.hook, recent = h && h.err && h.errAt && Date.now() / 1000 - h.errAt < 3600;
    st.innerHTML = '<p class="muted">Ulangan: <a href="https://t.me/' + esc(j.bot) + '" target="_blank" rel="noopener"><b>@' + esc(j.bot) + '</b></a>. ' +
      'O‘quvchilar botdagi <b>«Platforma»</b> tugmasi bilan platformani Telegram ichida ochadi; Telegram’i ulangan o‘quvchi o‘zi kiradi.</p>' +
      (!h ? '' : !h.ok ? '<p class="lerr">⚠️ Bot serverga ulanmagan. Tokenni qayta qo‘ying.</p>'
        : recent ? '<p class="lerr">⚠️ Telegram oxirgi xabarni yetkaza olmadi: ' + esc(h.err) + '</p>' : '<p>✅ Bot ishlayapti.</p>');
    const tok = $id('tgaTok');
    if (b) b.textContent = 'Almashtirish';
    if (tok) tok.placeholder = 'Yangi token (almashtirish uchun)';
  }
  async function save() {
    const inp = $id('tgaTok'), btn = $id('tgaSave');
    if (!inp || !btn || busy) return;
    const tok = inp.value.trim();
    if (!/^\d{6,12}:[\w-]{30,}$/.test(tok)) { say('Token noto‘g‘ri ko‘rinishda'); inp.focus(); return; }
    const key = ss(ST + 't');   // the teacher password js/app.js keeps for this tab
    if (!key) { say('Ustoz paneliga qayta kiring'); return; }
    busy = true; btn.disabled = true;
    const label = btn.textContent; btn.textContent = 'Ulanmoqda…';
    let j = null;
    try { j = await post({ action: 'setAppBot', key: key, token: tok }); } catch (e) {}
    busy = false; btn.disabled = false; btn.textContent = label;
    if (j && j.ok) { inp.value = ''; say('Mini App bot ulandi: @' + j.bot); status(); return; }
    const E = { format: 'Token noto‘g‘ri ko‘rinishda', token: 'Telegram bu tokenni qabul qilmadi. @BotFather’dagi oxirgi tokenni qo‘ying.',
      same: 'Bu @teachertx_bot tokeni. Mini App uchun yangi botning tokenini qo‘ying.', webhook: 'Telegram botni ulamadi. Bir daqiqadan keyin qayta urining.',
      'wrong teacher key': 'Ustoz paroli o‘zgargan. Chiqib, qayta kiring.' };
    say(j ? (E[j.error] || 'Ulab bo‘lmadi. Qayta urining.') : 'Internet yo‘q. Qayta urining.');
  }
  if (isIndex) {   // the settings tab is drawn by js/app.js; the card is added whenever it appears
    let q = 0;
    new MutationObserver(() => { if (!q) { q = 1; requestAnimationFrame(() => { q = 0; card(); }); } }).observe(document.body, { childList: true, subtree: true });
  }

  /* ---------- inside Telegram? (the launch data comes in the address after #; Telegram's script keeps it for the tab) ---------- */
  const dec = x => { try { return decodeURIComponent(String(x).replace(/\+/g, '%20')); } catch (e) { return x; } };
  function hashParams(h) {   // = urlParseHashParams() in telegram-web-app.js, so both read the same data
    h = String(h || '').replace(/^#/, '');
    const o = {};
    if (!h) return o;
    if (h.indexOf('=') < 0 && h.indexOf('?') < 0) { o._path = dec(h); return o; }
    const qi = h.indexOf('?');
    if (qi >= 0) { o._path = dec(h.slice(0, qi)); h = h.slice(qi + 1); }
    for (const part of h.split('&')) { if (!part) continue; const kv = part.split('='); o[dec(kv[0])] = kv[1] == null ? null : dec(kv[1]); }
    return o;
  }
  let L = {};
  try { L = hashParams(location.hash); } catch (e) {}
  try { const kept = JSON.parse(sessionStorage.getItem(TP) || 'null'); if (kept && typeof kept === 'object') for (const k in kept) if (L[k] === undefined) L[k] = kept[k]; } catch (e) {}
  const INIT = typeof L.tgWebAppData === 'string' ? L.tgWebAppData : '';
  if (!INIT) return;   // a normal browser: nothing else to do
  try { sessionStorage.setItem(TP, JSON.stringify(L)); } catch (e) {}
  if (/tgWebApp/.test(location.hash)) {   // the page's router must not see Telegram's launch data
    history.replaceState(null, '', location.pathname + location.search + (typeof L._path === 'string' && L._path.charAt(0) === '/' ? '#' + L._path : ''));
  }
  const root = document.documentElement;
  root.classList.add('tga');
  // first time on this phone: the platform's dark mode follows Telegram's theme (js/app.js reads this when it starts)
  try {
    const bg = (JSON.parse(L.tgWebAppThemeParams || '{}').bg_color || '').replace('#', '');
    if (ls(ST + 'dark') == null && /^[0-9a-f]{6}$/i.test(bg)) {
      const n = parseInt(bg, 16), lum = (0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255;
      ls(ST + 'dark', lum < 0.5 ? '1' : '0');
    }
  } catch (e) {}

  /* the sign-in starts now, while js/app.js is still loading */
  const teacher = () => !!ss(ST + 't');
  const loginP = isIndex && !teacher() ? post({ action: 'login', init: INIT }).catch(() => null) : null;
  let booting = false;
  if (isIndex && loginP && !ls(ST + 'session')) {   // nobody signed in on this phone: a spinner instead of the landing page until we know
    booting = true;
    root.classList.add('tga-boot');
    const st = document.createElement('style');
    st.textContent = 'html.tga-boot body>*:not(#tgaBoot){visibility:hidden!important}#tgaBoot{position:fixed;left:50%;top:46%;width:34px;height:34px;margin:-17px 0 0 -17px;' +
      'border-radius:50%;border:3px solid rgba(128,128,128,.25);border-top-color:#E3101F;animation:tgaSpin .8s linear infinite;z-index:99999}' +
      'html:not(.tga-boot) #tgaBoot{display:none}@keyframes tgaSpin{to{transform:rotate(360deg)}}';
    document.head.appendChild(st);
    const sp = document.createElement('div'); sp.id = 'tgaBoot'; sp.setAttribute('aria-label', 'Yuklanmoqda'); document.body.appendChild(sp);
    setTimeout(() => finish(), 12000);   // never stuck on the spinner
  }
  let W = null, finished = false, readied = false;
  const ready = () => { if (W && !readied) { readied = true; try { W.ready(); } catch (e) {} } };   // Telegram hides its loading screen
  function finish() {
    if (finished) return;
    finished = true; booting = false;
    root.classList.remove('tga-boot');
    if (W) { ready(); paint(); }
  }

  /* Telegram's own script, only inside Telegram */
  const sdk = new Promise(res => {
    if (window.Telegram && window.Telegram.WebApp) return res(window.Telegram.WebApp);
    const s = document.createElement('script');
    s.src = SDK; s.async = true;
    s.onload = () => res((window.Telegram && window.Telegram.WebApp) || null);
    s.onerror = () => res(null);
    document.head.appendChild(s);
    setTimeout(() => res((window.Telegram && window.Telegram.WebApp) || null), 10000);
  });
  sdk.then(w => { if (!w) return; W = w; try { setup(); } catch (e) {} if (finished || !booting) ready(); });

  const at = v => { try { return W.isVersionAtLeast(v); } catch (e) { return false; } };
  function setup() {
    try { W.expand(); } catch (e) {}
    if (at('7.7')) try { W.disableVerticalSwipes(); } catch (e) {}
    if (at('8.0')) {   // full screen in Telegram's apps
      const fs = () => { try { fsApply(); } catch (e) {} };
      try { W.onEvent('fullscreenChanged', fs); W.onEvent('safeAreaChanged', fsKeep); W.onEvent('contentSafeAreaChanged', fsKeep); } catch (e) {}
      if (!W.isFullscreen && FULL.test(W.platform || '')) try { W.requestFullscreen(); } catch (e) {}
      fs();   // already full screen: opened that way, or the previous page of the app was
    }
    paint();
    new MutationObserver(paint).observe(document.body, { attributes: true, attributeFilter: ['class'] });
    addEventListener('hashchange', () => { paint(); syncBack(); });
    if (at('6.1')) {
      W.BackButton.onClick(back);
      const mo = new MutationObserver(syncBack);
      for (const el of document.querySelectorAll('#backBtn, #back, #app')) mo.observe(el, { attributes: true, attributeFilter: ['class', 'hidden', 'style', 'href'] });
      syncBack();
    }
    document.addEventListener('click', outLink);
  }
  /* Telegram's header and background take the page's own colours (light or dark) */
  const hex = c => { const m = String(c).match(/rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?\)/); return !m || (m[4] !== undefined && +m[4] < 0.99) ? '' : '#' + [m[1], m[2], m[3]].map(x => (+x).toString(16).padStart(2, '0')).join(''); };
  let painted = '';
  function paint() {
    if (!W) return;
    const bar = [...document.querySelectorAll('.topbar, header.bar, .lp-bar')].find(vis);
    const bg = hex(getComputedStyle(document.body).backgroundColor), head = (bar && hex(getComputedStyle(bar).backgroundColor)) || bg;
    if (capEl) capEl.style.background = head || '';
    if (!bg || head + bg === painted) return;
    painted = head + bg;
    try { if (at('6.9')) W.setHeaderColor(head); } catch (e) {}
    try { if (at('6.1')) W.setBackgroundColor(bg); } catch (e) {}
    try { if (at('7.10')) W.setBottomBarColor(bg); } catch (e) {}
  }
  /* Telegram's back button = the page's own back button (index: #backBtn, shown on inner screens; other pages: their header link) */
  const backEl = () => [$id('backBtn'), $id('back')].find(vis) || null;
  function syncBack() {
    if (!W || !at('6.1')) return;
    const show = isIndex ? !!backEl() : true;
    try { if (show) W.BackButton.show(); else W.BackButton.hide(); } catch (e) {}
  }
  function back() {
    const b = backEl();
    if (b) { b.click(); return; }
    if (!isIndex) { if (history.length > 1) history.back(); else location.href = './#/me'; }
  }
  /* other sites (t.me, YouTube …) and files (the free PDF) open outside the app; this site's own links stay inside it */
  function outLink(e) {
    if (e.defaultPrevented || e.button) return;
    const a = e.target.closest && e.target.closest('a[href]');
    if (!a) return;
    let u;
    try { u = new URL(a.href, location.href); } catch (x) { return; }
    if (!/^https?:$/.test(u.protocol)) return;
    const home = new URL('./', location.href);
    const inside = u.origin === home.origin && u.pathname.indexOf(home.pathname) === 0;
    const file = a.hasAttribute('download') || /\.pdf$/i.test(u.pathname);
    if (inside && !file) { if (a.target === '_blank') { e.preventDefault(); location.href = u.href; } return; }
    try {
      if (/^(t\.me|telegram\.me)$/i.test(u.hostname) && at('6.1')) { e.preventDefault(); W.openTelegramLink(u.href); }
      else { e.preventDefault(); W.openLink(u.href); }
    } catch (x) {}
  }

  /* FULL SCREEN in Telegram's apps (Telegram 8.0+). The page then runs under the phone's status bar and Telegram's own buttons (Close, ⋯).
     Asked for on phones and in the computer apps (an app that can't do it just says no, and nothing changes); not in Telegram Web,
     where it would take over the whole browser.
     Telegram's script keeps their sizes in the css variables --tg-safe-area-inset-* and --tg-content-safe-area-inset-*, so:
     - every fixed or sticky `top` in the page's own css gets + --tga-top (read from the page's style sheets, so new pages and new
       bars of the platform are covered without changes here), the page starts --tga-top lower, and a strip in the header colour
       (#tgaCap) fills that space under Telegram's buttons;
     - at the bottom the page already makes room for the phone with env(safe-area-inset-bottom), which may be 0 inside Telegram:
       Telegram's number is used when it is bigger. env(safe-area-inset-top) becomes 0: the top is handled as above.
     Nothing of this runs in a normal browser, or while Telegram is not in full screen. */
  const FULL = /^(android|android_x|ios|tdesktop|macos|unigram)$/;   // Telegram's apps; not Telegram Web (weba, webk)
  const FSK = ST + 'tgaIns';   // the last sizes Telegram sent: the app's next page starts with them instead of 0
  let fsEl = null, capEl = null;
  function fsKeep() {
    try {
      const a = W.safeAreaInset || {}, b = W.contentSafeAreaInset || {};
      sessionStorage.setItem(FSK, JSON.stringify({ t: +a.top || 0, c: +b.top || 0, b: +a.bottom || 0, cb: +b.bottom || 0 }));
    } catch (e) {}
  }
  const envFix = v => v.replace(/env\(\s*safe-area-inset-(top|bottom)\s*(?:,[^)]*)?\)/g,
    (m, side) => side === 'top' ? '0px' : 'max(env(safe-area-inset-bottom, 0px), var(--tga-bot, 0px))');
  function fsRules(list, out) {
    for (const r of list) {
      let wrap = '';
      try {
        if (window.CSSMediaRule && r instanceof CSSMediaRule) wrap = '@media ' + r.media.mediaText;
        else if (window.CSSSupportsRule && r instanceof CSSSupportsRule) wrap = '@supports ' + r.conditionText;
      } catch (e) {}
      if (wrap) {
        const inner = [];
        try { fsRules(r.cssRules, inner); } catch (e) {}
        if (inner.length) out.push(wrap + '{' + inner.join('') + '}');
        continue;
      }
      const s = r.style;
      if (!s || !r.selectorText) continue;
      let d = '';
      if (s.cssText.indexOf('safe-area-inset-') >= 0)
        for (const m of s.cssText.matchAll(/(?:^|;)\s*([\w-]+)\s*:\s*([^;]*safe-area-inset-[^;]*?)\s*(!\s*important)?\s*(?=;|$)/g))
          d += m[1] + ':' + envFix(m[2]) + (m[3] ? '!important' : '') + ';';
      const top = s.getPropertyValue('top').trim();
      if (/^(fixed|sticky|-webkit-sticky)$/.test(s.getPropertyValue('position').trim()) && top && top !== 'auto')
        d += 'top:calc(' + envFix(top) + ' + var(--tga-top, 0px))' + (s.getPropertyPriority('top') ? '!important' : '') + ';';
      if (d) out.push(r.selectorText + '{' + d + '}');
    }
  }
  function fsApply() {
    const on = !!(W && W.isFullscreen);
    if (on && !fsEl) {
      let k = {};
      try { k = JSON.parse(ss(FSK) || '{}') || {}; } catch (e) {}
      const px = n => (+n || 0) + 'px';
      const out = [];
      for (const sh of document.styleSheets) {
        let rs = null;
        try { rs = sh.cssRules; } catch (e) {}   // another site's sheet (the fonts) can't be read: nothing is pinned there
        if (rs) fsRules(rs, out);
      }
      fsEl = document.createElement('style');
      fsEl.id = 'tgaFs';
      fsEl.textContent =
        'html.tga-fs{--tga-top:calc(var(--tg-safe-area-inset-top, ' + px(k.t) + ') + var(--tg-content-safe-area-inset-top, ' + px(k.c) + '));' +
        '--tga-bot:calc(var(--tg-safe-area-inset-bottom, ' + px(k.b) + ') + var(--tg-content-safe-area-inset-bottom, ' + px(k.cb) + '));' +
        'padding-top:var(--tga-top);padding-bottom:var(--tga-bot)}' +
        '#tgaCap{position:fixed;left:0;right:0;top:0;height:var(--tga-top, 0px);z-index:79}\n' + out.join('\n');
      document.body.appendChild(fsEl);   // after the page's own css, so where both say the same thing these rules win
      capEl = document.createElement('div');
      capEl.id = 'tgaCap';
      capEl.setAttribute('aria-hidden', 'true');
      document.body.appendChild(capEl);
    }
    root.classList.toggle('tga-fs', on);
    if (fsEl) fsEl.disabled = !on;
    if (capEl) capEl.hidden = !on;
    paint();
  }

  if (!isIndex) return;

  /* ---------- 2. sign-in by the Telegram account (index.html) ---------- */
  const cur = () => { try { return U || null; } catch (e) { return null; } };   // js/app.js's signed-in user
  function signIn(uid, t) {
    const s = { role: 'student', id: uid, t: t, guest: false };
    try {
      const u = cur();
      if (u && u.role === 'student' && String(u.id) !== String(uid)) logout(true);   // another student's things off this phone first
      ls(ST + 'session', JSON.stringify(s));
      U = s; P = null; lastFetch = 0;                                                 // what js/app.js start() does for a saved session
      enterApp(); history.replaceState(null, '', '#/me'); route();
    } catch (e) { ls(ST + 'session', JSON.stringify(s)); history.replaceState(null, '', location.pathname + location.search + '#/me'); location.reload(); }
  }
  let linking = false;
  async function link(asked) {
    const u = cur();
    if (!u || u.role !== 'student' || u.guest || !u.id || !u.t || linking) return;
    linking = true;
    let j = null;
    try { j = await post({ action: 'link', init: INIT, id: u.id, t: u.t }); } catch (e) {}
    linking = false;
    if (j && j.ok) {
      if (j.t && j.t !== u.t) { u.t = j.t; ls(ST + 'session', JSON.stringify(u)); }
      try { if (P && P.student) { P.student.tg = true; P.student.tgu = j.tgu || ''; } } catch (e) {}
      const n = document.querySelector('.tgnudge'); if (n) n.remove();
      if (asked) try { closeModals(); } catch (e) {}
      say('Telegram ulandi ✓ Keyingi safar platforma o‘zi ochiladi');
      return;
    }
    if (j && j.error === 'taken') say('Bu Telegram boshqa o‘quvchiga ulangan. Ustozga murojaat qiling.');
    else if (asked) say('Telegram’ni ulab bo‘lmadi. Keyinroq urinib ko‘ring.');
  }
  function hooks() {   // js/app.js has run: replace what makes no sense inside Telegram
    if (typeof window.tgOffer === 'function') window.tgOffer = async function () {
      const box = $id('tgBox'); if (!box) return;
      box.innerHTML = '<div class="pinnote" style="margin-bottom:14px"><b>Telegram orqali kirish.</b> Bir marta ID va parolingiz bilan kiring: shu Telegram’ga ulanadi va keyingi safar platforma o‘zi ochiladi.</div>';
    };
    if (typeof window.tgLinkModal === 'function') window.tgLinkModal = () => link(true);
    if (typeof window.enter === 'function') {
      const enter0 = window.enter;
      window.enter = function (j, isGuest) {
        const r = enter0.apply(this, arguments);
        try { if (!isGuest && j && j.student && j.student.type !== 'guest' && !j.student.tg) link(false); } catch (e) {}   // signed in by hand inside Telegram: link it
        return r;
      };
    }
  }
  async function takeOver() {
    hooks();
    if (!loginP) { finish(); return; }   // the Ustoz panel is open in this tab
    const had = cur();
    if (had) finish();                   // a saved sign-in shows at once; the answer below only corrects it
    const j = await Promise.race([loginP, new Promise(r => setTimeout(() => r(null), 10000))]);
    try {
      const u = cur();
      if (teacher() || (u && u.role === 'teacher')) { /* the teacher signed in meanwhile: leave him */ }
      else if (j && j.ok && j.uid && j.t) { if (!(u && u.role === 'student' && String(u.id) === String(j.uid) && u.t === j.t)) signIn(String(j.uid), String(j.t)); }
      else if (!u) go('#/login', true);  // not linked yet, or no answer: the sign-in page, not the landing page
    } catch (e) {}
    finish();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', takeOver);
  else setTimeout(takeOver, 0);
})();
