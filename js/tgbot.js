/* EDUNEST Multi-Level · Telegram bot: the «Telegram xabarlar» card and the Telegram pages · v2 (09.12.2026) · owner: ML - TEACHER PANEL (session 3)
   Its own small file (site: js/tgbot.js; source: platform/tgbot.js), loaded after js/app.js on index.html only. It talks only to its
   own server function `tgbot` (supabase/functions/tgbot) and changes nothing else on the page.
   1) Ustoz paneli → Sozlamalar gets one full-width card at the end of the settings:
      - the teacher's own Telegram (connect it inside the Mini App, a test report, disconnect) and who the bot can reach in each group;
      - seven parts: Eslatma (a reminder to the ticked students), E’lon (a text, a photo or a voice note to whole groups), AI (the AI checks
        of the last 7 days and his mark: confirm, his own score, a comment, a voice note), Mocklar (the last 24 hours, «Tabriklash»),
        Kun savoli (23.12.2026: one small question a day in a class's own Telegram group; each group is connected, switched on and timed here, all OFF at first),
        Sozlash (every switch, the hours, the daily limit, the texts, «Namunalar»), Jurnal (the last 60 messages).
   2) Inside Telegram (a web_app button of @edunest_sefr_bot) a page over the platform, checked by Telegram's signed launch data, never
      the teacher password: ?tb=me the student's own messages (switches, a daily message) · ?tb=w today's 5 words ·
      ?tb=ai[&p=N] the teacher's AI checks · ?tb=q the teacher's quick view (today, who is away, one student, one group).
      The teacher opening ?tb=me or ?tb=w sees a sample; a student opening ?tb=ai or ?tb=q sees «only for the teacher».
   The teacher's buttons ?tb=rem|ann|ai|mocks|kun|set|log open a part of the card (after he signs in it goes to Sozlamalar by itself).
   Voice notes are recorded here (3 minutes at most); Chrome's WebM is repacked as OGG (the same Opus sound, nothing re-encoded) so
   that Telegram shows it as a voice message. Cheap: it watches the page only while the address is a teacher page or such a link waits. */
(function () {
  'use strict';
  const API = 'https://tuffyskazbkbezsghgtk.supabase.co/functions/v1/tgbot';
  const ST = 'edunest_mlb:';                  // js/app.js storage prefix (Multi-Level)
  const TP = '__telegram__initParams';        // inside Telegram: the launch data Telegram's script keeps for this tab
  const $id = id => document.getElementById(id);
  const VIEW = $id('view');
  if (!$id('app') || !VIEW) return;           // index.html only
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const ss = k => { try { return sessionStorage.getItem(k); } catch (e) { return null; } };
  const key = () => ss(ST + 't');             // the teacher password js/app.js keeps for this tab
  const initData = () => { try { const L = JSON.parse(ss(TP) || 'null'); return L && typeof L.tgWebAppData === 'string' ? L.tgWebAppData : ''; } catch (e) { return ''; } };
  const say = m => { const t = $id('toast'); if (!t) return; t.textContent = m; t.classList.add('show'); clearTimeout(t._t); t._t = setTimeout(() => t.classList.remove('show'), 3600); };
  const ask = (html, yes, f) => {             // the panel's own window when it is there
    if (typeof window.modal === 'function') window.modal(html, [{ t: 'Bekor qilish' }, { t: yes, cls: 'red', f }]);
    else if (window.confirm(html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim())) f();
  };
  const on = (id, f) => { const e = $id(id); if (e) e.onclick = f; };
  async function req(body, ms) {
    const c = typeof AbortController === 'function' ? new AbortController() : null, t = c ? setTimeout(() => c.abort(), ms || 45000) : 0;
    try { return await (await fetch(API, { method: 'POST', body: JSON.stringify(body), signal: c ? c.signal : undefined })).json(); }
    catch (e) { return null; } finally { clearTimeout(t); }
  }
  const post = (body, ms) => (key() ? req(Object.assign({ key: key() }, body), ms) : Promise.resolve({ ok: false, error: 'wrong teacher key' }));
  const mini = (op, body, ms) => (initData() ? req(Object.assign({ action: 'mini', init: initData(), op }, body), ms) : Promise.resolve({ ok: false, error: 'init' }));

  const TZ = 5 * 3600e3, pad = n => String(n).padStart(2, '0');   // Tashkent time, as the server counts it
  const iso = ms => new Date(ms + TZ).toISOString();
  const today = () => iso(Date.now()).slice(0, 10);
  const dmy = d => (d ? d.slice(8, 10) + '.' + d.slice(5, 7) + '.' + d.slice(0, 4) : '');
  const dm = d => (d ? d.slice(8, 10) + '.' + d.slice(5, 7) : '');
  const when = ms => (!Number.isFinite(ms) || !ms ? '' : (iso(ms).slice(0, 10) === today() ? '' : iso(ms).slice(8, 10) + '.' + iso(ms).slice(5, 7) + ' ') + iso(ms).slice(11, 16));
  const mmss = s => Math.floor(s / 60) + ':' + pad(Math.floor(s % 60));
  const first = n => String(n || '').trim().split(/\s+/)[0] || '';
  const fillT = (tpl, v) => String(tpl || '').replace(/\{(ism|kun|test|natija)\}/g, (m, k) => (v[k] != null ? v[k] : m));
  const LOADING = '<div class="loading"><div class="spin"></div>Yuklanmoqda…</div>';
  const demoBanner = t => `<div class="tb-demo">🧪 ${t}</div>`;

  const WHY = { unlinked: 'Telegram ulanmagan', limit: 'bugungi limit tugagan', blocked: 'botni bloklagan', no: 'botni ochmagan («Start» bosmagan)',
    gone: 'Telegram akkaunti o‘chirilgan', busy: 'Telegram band edi', net: 'aloqa xatosi', err: 'Telegram xatosi', old: '12 soatdan eskirgan',
    off: 'o‘chirilgan', noteacher: 'Telegram’ingiz ulanmagan', today: 'bugun platformaga kirgan', voice: 'matn bordi, ovozli izoh bormadi',
    wait: 'ertalab yuboriladi (tinch soat)', sending: 'yuborilmoqda', stuoff: 'o‘quvchi o‘zi o‘chirgan', empty: 'bo‘sh', nothing: 'yuboradigan narsa yo‘q',
    past: 'muddati o‘tgan', hidden: 'ko‘rsatilmaydi', done: 'allaqachon yuborilgan', nogrp: 'bot guruhda yo‘q', mute: 'bot guruhda yoza olmaydi',
    kpage: 'savollar sahifasi ochilmadi' };
  const KIND = { s1: 'Mock natijasi → o‘quvchiga', t2: 'Mock xabari → sizga', t1: 'Kechki hisobot → sizga', rem: 'Eslatma', cong: 'Tabrik',
    hello: 'Ulanish xabari → sizga', test: 'Sinov hisoboti → sizga', s2: 'AI natijasi → o‘quvchiga', t4: 'AI tekshiruvi → sizga',
    mk: 'Bahoyingiz → o‘quvchiga', ann: 'E’lon', smp: 'Namunalar → sizga', day: 'Kunlik xabar → o‘quvchiga', s6: 'Yutuq → o‘quvchiga',
    s7: 'Yakshanba kartasi → o‘quvchiga', t7: 'Guruh hisoboti → sizga', t10g: 'Yangi mehmon → sizga',
    t10e: 'Mehmon muddati → sizga', t10p: 'Rasm tasdig‘i → sizga', kun: 'Kun savoli → guruhga', kunt: 'Kun savoli namunasi → sizga' };
  const E = { 'wrong teacher key': 'Ustoz paroli o‘zgargan. Chiqib, qayta kiring.', quiet: 'Hozir tinch soat: o‘quvchilarga xabar yuborilmaydi.',
    none: 'Hech kim tanlanmagan', 'no bot': 'Mini App boti ulanmagan', noteacher: 'Avval Telegram’ingizni ulang',
    init: 'Telegram ma’lumotini tekshirib bo‘lmadi. Sahifani yopib, @edunest_sefr_bot dagi tugma bilan qayta oching.',
    done: 'Bu allaqachon yuborilgan', bad: 'Topilmadi', server: 'Serverda xatolik. Birozdan keyin qayta urining.',
    empty: 'Avval matn, rasm yoki ovoz qo‘shing', long: 'Matn juda uzun', big: 'Rasm yoki ovoz juda katta',
    hidden: 'Bu tekshiruv ko‘rsatilmaydi', 'unknown action': 'Bu amal hozircha ishlamaydi',
    kinvite: 'Bu taklif havolasi. Guruhdagi biror xabarning havolasi kerak («Copy Link»).', klink: 'Bu xabar havolasi emas. U shunday ko‘rinadi: https://t.me/c/1234567890/25',
    knobot: 'Bot bu guruhda yo‘q. Avval 1-qadamdagi tugma bilan botni guruhga qo‘shing.', kchannel: 'Bu kanal. Telegram guruhi kerak.',
    kmute: 'Bu guruhda faqat adminlar yozadi, bot yoza olmaydi. Botni guruhda admin qiling.', ktaken: 'Bu Telegram guruhi boshqa guruhga ulangan',
    knotyours: 'Siz bu Telegram guruhida yo‘qsiz. O‘z guruhingizdagi xabar havolasini qo‘ying.', kquiet: 'Bu tinch soat: boshqa soatni tanlang',
    knolink: 'Avval Telegram guruhini ulang', kpage: 'Savollar sahifasi ochilmadi. Birozdan keyin qayta urining.' };
  const err = j => (!j ? 'Internet yo‘q yoki javob kelmadi. Qayta urining.' : E[j.error] || WHY[j.error] || 'Bo‘lmadi. Qayta urining.');

  const TABS = [['rem', 'Eslatma'], ['ann', 'E’lon'], ['ai', 'AI'], ['mocks', 'Mocklar'], ['kun', 'Kun savoli'], ['set', 'Sozlash'], ['log', 'Jurnal']];
  const PAGES = { me: '⚙️ Xabarlarim', w: '📖 Bugungi so‘zlar', ai: '📝 AI tekshiruvlari', q: '⚡ Tezkor ko‘rinish' };
  const ML = ['SHARKS', 'FARMERS'];           // = ML_GROUPS in tgbot/logic.ts
  const CN = [['task', 'Topshiriq'], ['fluency', 'Ravonlik'], ['grammar', 'Grammatika'], ['vocabulary', 'Lug‘at'], ['organisation', 'Bog‘lanish'],
    ['mechanics', 'Imlo'], ['pronunciation', 'Talaffuz']];   // = AI_CN in platform/body.html
  const lvc = l => (l === 'C1' ? '#159947' : l === 'B2' ? '#2F80ED' : l === 'B1' ? '#D98A06' : '#E3101F');   // = aiLvC in platform/body.html
  const DOW = ['Du', 'Se', 'Ch', 'Pa', 'Ju', 'Sh', 'Ya'];
  const ANB = { site: '📚 Platformani ochish', me: '⚙️ Xabarlarni sozlash', w: '📖 Bugungi so‘zlar' };   // = ANN_BTN in tgbot/logic.ts

  let want = '', page = '', wantP = '';       // ?tb=: the card part or the Telegram page a button asked for; &p=: one AI check
  try {
    const u = new URLSearchParams(location.search), t = u.get('tb') || '', p = u.get('p') || '';
    if (/^\d{1,18}$/.test(p)) wantP = p;
    if (PAGES[t] && initData()) page = t;
    else if (TABS.some(x => x[0] === t)) want = t;
    else if (t) dropTb();
  } catch (e) {}
  let S = null, at = 0, tab = 'rem', who = false, busy = false, probing = false, autoP = false, wantScroll = false, SD = null, smpBusy = false;
  const R = { g: '', f: '3', tone: 'gentle', ticked: null, last: null };                     // Eslatma
  const A = { g: null, text: '', photo: null, voice: null, btn: 'site', last: null };       // E’lon

  /* ---------- when to draw the card ---------- */
  let mo = null, q = 0;
  const sched = () => { if (!q) { q = 1; setTimeout(() => { q = 0; check(); }, 0); } };   // once per change, after the panel has drawn
  function watch() {
    const w = location.hash.indexOf('#/teacher') === 0 || !!want;
    if (w && !mo) { mo = new MutationObserver(sched); mo.observe(VIEW, { childList: true, subtree: true }); }
    else if (!w && mo) { mo.disconnect(); mo = null; }
    if (w) sched();
  }
  function check() {
    if (!key()) return;
    const h = location.hash;
    if (want && /^#\/teacher(\/students)?\/?$/.test(h)) { location.hash = '#/teacher/settings'; return; }   // just signed in from a Telegram button
    if (h.indexOf('#/teacher/settings') === 0) mount();
  }
  function dropTb() {
    try {
      const u = new URL(location.href);
      if (!u.searchParams.has('tb')) return;
      u.searchParams.delete('tb'); u.searchParams.delete('p');
      history.replaceState(history.state, '', u.pathname + u.search + u.hash);
    } catch (e) {}
  }

  function mount() {
    if ($id('tbCard')) return;
    const grid = document.querySelector('#tBody .setg');
    if (!grid || !$id('tgSave')) return;
    css();
    const c = document.createElement('div');
    c.className = 'card sec'; c.id = 'tbCard';
    c.innerHTML = '<h3>📨 Telegram xabarlar <small id="tbBot"></small></h3><div id="tbBody"></div>';
    grid.appendChild(c);
    if (want) { tab = want; want = ''; wantScroll = true; dropTb(); watch(); setTimeout(() => c.scrollIntoView({ block: 'start', behavior: 'smooth' }), 80); }
    if (S) draw(); else $id('tbBody').innerHTML = LOADING;
    load();
  }
  async function load() {
    const j = await post({ action: 'status' });
    if (!$id('tbBody')) return;
    if (!j || !j.ok) {
      if (S) { say(err(j)); return; }
      $id('tbBody').innerHTML = '<p class="lerr">' + esc(err(j)) + '</p><div class="tb-row"><button class="btn ghost" id="tbRe">Qayta urinish</button></div>';
      on('tbRe', () => { $id('tbBody').innerHTML = LOADING; load(); });
      return;
    }
    S = j; at = Date.now();
    const gs = S.groups.filter(g => g.n);
    if (!gs.some(g => g.g === R.g)) { R.g = gs.length ? gs[0].g : ''; R.ticked = null; }
    if (!A.g) A.g = new Set(gs.map(g => g.g));
    draw();
    if (wantScroll) { wantScroll = false; const c = $id('tbCard'); if (c) c.scrollIntoView({ block: 'start', behavior: 'smooth' }); }
    if (tab === 'ai' && wantP) { const p = wantP; wantP = ''; AVC.open(p); }
    if (!autoP && S.ready && S.groups.some(g => g.unknown)) { autoP = true; probe(true); }   // once per tab: who has never been checked
  }

  /* ---------- drawing ---------- */
  function keepFocus(box, fn) {   // a redraw while he types (a refresh after an action) keeps the cursor where it was
    const a = document.activeElement, id = a && a.id && box.contains(a) ? a.id : '';
    let sel = null;
    try { if (id && typeof a.selectionStart === 'number') sel = [a.selectionStart, a.selectionEnd]; } catch (e) {}
    fn();
    const e = id && $id(id);
    if (!e) return;
    try { e.focus({ preventScroll: true }); if (sel) e.setSelectionRange(sel[0], sel[1]); } catch (x) {}
  }
  function draw() {
    const b = $id('tbBody');
    if (!b || !S) return;
    const bn = $id('tbBot');
    if (bn) bn.textContent = S.bot ? '@' + S.bot + ' orqali' : '';
    keepFocus(b, () => { b.innerHTML = head() + '<div class="seg tb-seg" role="tablist">' +
      TABS.map(([k, t]) => `<button role="tab" data-tbtab="${k}" class="${k === tab ? 'on' : ''}" aria-selected="${k === tab}">${t}</button>`).join('') +
      '</div><div id="tbPane">' + pane() + '</div>'; });
    on('tbConn', connect); on('tbTest', test); on('tbOff', off); on('tbProbe', probe);
    on('tbWho', () => { who = !who; draw(); });
    document.querySelectorAll('#tbCard [data-tbtab]').forEach(x => {
      x.onclick = () => { if (REC.who) recStop(true); tab = x.dataset.tbtab; draw(); if (Date.now() - at > 30000) load(); };
    });
    bindPane();
  }
  function head() {
    if (!S.ready) return '<p class="lerr">Mini App boti ulanmagan: avval «Telegram Mini App» kartasida botni ulang.</p>';
    const bot = esc(S.bot || 'edunest_sefr_bot'), T = S.teacher;
    let h = '<div class="tb-box">';
    if (T.on) h += `<p><b>✅ Telegram’ingiz ulangan${T.first ? ': ' + esc(T.first) : ''}.</b> Hisobotlar, mock va AI xabarlari shu yerga keladi.</p>` +
      '<div class="tb-row"><button class="btn ghost" id="tbTest">🧪 Sinov hisoboti</button><button class="btn ghost" id="tbOff">Uzish</button></div>';
    else if (initData()) h += '<p><b>Telegram’ingiz hali ulanmagan.</b> Hisobotlar va xabarlar kelishi uchun shu Telegram’ni ulang.</p>' +
      '<div class="tb-row"><button class="btn red" id="tbConn">Shu Telegram’ni ulash</button></div>';
    else h += '<p><b>Telegram’ingiz hali ulanmagan.</b> Ulash uchun telefoningizda:</p>' +
      `<ol class="tb-ol"><li>Telegram’da <a href="https://t.me/${bot}" target="_blank" rel="noopener"><b>@${bot}</b></a> ni oching va <b>«Platforma»</b> tugmasini bosing.</li>` +
      '<li>Ustoz sifatida kiring → <b>Sozlamalar</b> → shu kartada <b>«Shu Telegram’ni ulash»</b>.</li></ol>';
    h += '</div><div class="tb-reach">' + S.groups.filter(g => g.n).map(g => `<div><b>${esc(g.g)}</b> · ${+g.n} o‘quvchi · Telegram ulagan: <b>${+g.tg}</b>` +
      ` · bot yeta oladi: <b>${+g.ok}</b>${g.no ? ' · yeta olmaydi: ' + (+g.no) : ''}${g.unknown ? ' · tekshirilmagan: ' + (+g.unknown) : ''}</div>`).join('') + '</div>' +
      `<div class="tb-row"><button class="btn ghost" id="tbProbe"${probing ? ' disabled' : ''}>${probing ? 'Tekshirilmoqda…' : '🔄 Qayta tekshirish'}</button>` +
      `<button class="lnk" id="tbWho">${who ? 'Ro‘yxatni yopish' : 'Kimlarga yetib bormaydi?'}</button></div>` + (who ? whoList() : '');
    return h;
  }
  function whoList() {
    const K = [['tg', 'Telegram ulamagan'], ['no', 'Botni ochmagan («Start» bosmagan)'], ['blocked', 'Botni bloklagan'], ['q', 'Hali tekshirilmagan']];
    const st = s => (!s.tg ? 'tg' : s.reach === 'no' || s.reach === 'blocked' ? s.reach : s.reach === 'ok' ? '' : 'q');
    let h = '<div class="tb-who">';
    for (const g of S.groups) {
      const L = S.students.filter(s => s.grp === g.g);
      for (const [k, t] of K) { const n = L.filter(s => st(s) === k); if (n.length) h += `<p><b>${esc(g.g)} · ${t} (${n.length}):</b> ${n.map(s => esc(s.name)).join(', ')}</p>`; }
    }
    return h + `<p class="muted">Darsda ayting: Telegram’da @${esc(S.bot || 'edunest_sefr_bot')} ni ochib <b>«Start»</b> ni bossin, keyin <b>«Platforma»</b> orqali ` +
      'bir marta kirsin. Shundan keyin bot ularga yoza oladi.</p></div>';
  }
  const quietNote = () => (S.quiet ? `<p class="lerr">🌙 Hozir tinch soat (${pad(S.cfg.quiet[0])}:00–${pad(S.cfg.quiet[1])}:00): o‘quvchilarga xabar yuborilmaydi.</p>` : '');
  const pane = () => (tab === 'ann' ? paneAnn() : tab === 'ai' ? '<div id="tbAV"></div>' : tab === 'mocks' ? paneMocks() : tab === 'kun' ? paneKun() : tab === 'set' ? paneSet() : tab === 'log' ? paneLog() : paneRem());
  function drawPane() { const p = $id('tbPane'); if (!p) return; keepFocus(p, () => { p.innerHTML = pane(); }); bindPane(); }
  function bindPane() {
    const all = sel => document.querySelectorAll('#tbPane ' + sel);
    if (tab === 'rem') {
      all('[data-tbg]').forEach(b => { b.onclick = () => { R.g = b.dataset.tbg; R.ticked = null; R.last = null; drawPane(); }; });
      all('[data-tbf]').forEach(b => { b.onclick = () => { R.f = b.dataset.tbf; R.ticked = null; drawPane(); }; });
      all('[data-tbt]').forEach(b => { b.onclick = () => { R.tone = b.dataset.tbt; drawPane(); }; });
      all('[data-tbid]').forEach(c => { c.onchange = () => { if (c.checked) R.ticked.add(c.dataset.tbid); else R.ticked.delete(c.dataset.tbid); remCount(); }; });
      on('tbAll', () => { remList().filter(x => x.tg).forEach(x => R.ticked.add(x.id)); drawPane(); });
      on('tbNone', () => { R.ticked = new Set(); drawPane(); });
      on('tbSend', sendRem);
    } else if (tab === 'ann') annBind(all);
    else if (tab === 'ai') { if (!AVC.V.c) AVC.V.list = S.ai || []; AVC.draw(); }
    else if (tab === 'mocks') all('[data-tbcg]').forEach(b => { b.onclick = () => cong(b.dataset.tbcg); });
    else if (tab === 'kun') kunBind(all);
    else if (tab === 'set') setBind(all);
  }

  /* ---------- Eslatma: T3 + S4 (each message has the «📚 Davom etish» button) ---------- */
  const DAYS = s => (s.days == null ? 'hech kirmagan' : s.days === 0 ? 'bugun kirgan' : s.days + ' kun');
  const TGS = s => (!s.tg ? '📵 Telegram yo‘q' : s.reach === 'ok' ? '✅' : s.reach === 'no' ? '⛔ botni ochmagan' : s.reach === 'blocked' ? '⛔ bloklagan' : '❔');
  const remList = () => S.students.filter(s => s.grp === R.g && (R.f === 'all' || s.days == null || s.days >= +R.f));
  const prevText = ex => '<b>Ustozingizdan:</b> ' + esc(fillT(R.tone === 'firm' ? S.cfg.firm : S.cfg.gentle,
    { ism: ex ? first(ex.name) : '{ism}', kun: !ex ? '{kun}' : ex.days == null ? 'bir necha' : String(ex.days) }));
  function paneRem() {
    const L = remList();
    if (!R.ticked) R.ticked = new Set(L.filter(s => s.tg && s.reach !== 'no' && s.reach !== 'blocked').map(s => s.id));
    const tk = L.filter(s => R.ticked.has(s.id));
    return quietNote() +
      '<div class="gchips tb-ch">' + S.groups.filter(g => g.n).map(g => `<button class="gchip ${g.g === R.g ? 'on' : ''}" data-tbg="${esc(g.g)}">${esc(g.g)}</button>`).join('') + '</div>' +
      '<div class="gchips tb-ch">' + [['3', '3+ kun kelmagan'], ['7', '7+ kun'], ['all', 'Hammasi']].map(([k, t]) => `<button class="gchip ${k === R.f ? 'on' : ''}" data-tbf="${k}">${t}</button>`).join('') + '</div>' +
      '<div class="seg tb-tone">' + [['gentle', 'Yumshoq'], ['firm', 'Qat’iy']].map(([k, t]) => `<button data-tbt="${k}" class="${k === R.tone ? 'on' : ''}">${t}</button>`).join('') + '</div>' +
      `<div class="tb-prev"><span id="tbPrevT">${prevText(tk[0] || L[0])}</span><span class="tb-fake">📚 Davom etish</span></div>` +
      (L.length ? `<div class="tb-row tb-sm"><button class="lnk" id="tbAll">Hammasini belgilash</button><span>·</span><button class="lnk" id="tbNone">Tozalash</button>` +
        `<span class="muted" id="tbCnt">${tk.length} / ${L.length} belgilandi</span></div><div class="tb-list">` +
        L.map(s => `<label class="tb-li${s.tg ? '' : ' off'}"><input type="checkbox" data-tbid="${esc(s.id)}"${R.ticked.has(s.id) ? ' checked' : ''}${s.tg ? '' : ' disabled'}>` +
          `<span class="tb-n">${esc(s.name)}</span><small>${DAYS(s)}</small><small>${TGS(s)}</small></label>`).join('') + '</div>'
        : '<p class="muted">Bu guruhda bunday o‘quvchi yo‘q.</p>') +
      `<div class="tb-row"><button class="btn red" id="tbSend"${S.quiet || !tk.length ? ' disabled' : ''}>🔔 Yuborish (${tk.length} ta)</button></div>` +
      '<div id="tbOut">' + (R.last ? outHtml(R.last) : '') + '</div>';
  }
  function remCount() {
    const L = remList(), tk = L.filter(s => R.ticked.has(s.id));
    const c = $id('tbCnt'), b = $id('tbSend'), p = $id('tbPrevT');
    if (c) c.textContent = tk.length + ' / ' + L.length + ' belgilandi';
    if (b) { b.textContent = '🔔 Yuborish (' + tk.length + ' ta)'; b.disabled = !!S.quiet || !tk.length; }
    if (p) p.innerHTML = prevText(tk[0] || L[0]);
  }
  const outHtml = o => `<div class="tb-box"><div class="tb-big">Yetkazildi: ${+o.sent} / ${+o.total}</div>` + (o.fails.length ? '<p class="muted">Yetib bormadi:</p><ul class="tb-ul">' +
    o.fails.map(f => `<li>${esc(f.name)} — ${esc(WHY[f.why] || f.why)}</li>`).join('') + '</ul>' : '') + '</div>';
  function sendRem() {
    const ids = remList().filter(s => R.ticked.has(s.id) && s.tg).map(s => s.id);
    if (!ids.length || busy) return;
    ask(`<h3>${ids.length} ta o‘quvchiga eslatma yuborilsinmi?</h3><p class="muted" style="margin-top:6px">${R.tone === 'firm' ? 'Qat’iy' : 'Yumshoq'} matn, ` +
      `Telegram orqali (@${esc(S.bot)}). Har bir xabarda «📚 Davom etish» tugmasi bo‘ladi.</p>`, 'Yuborish', async () => {
      busy = true;
      const b = $id('tbSend');
      if (b) { b.disabled = true; b.textContent = 'Yuborilmoqda…'; }
      const j = await post({ action: 'remind', ids, tpl: R.tone }, 150000);
      busy = false;
      if (j && j.ok) { R.last = j; R.ticked = new Set(); say(`Yetkazildi: ${j.sent} / ${j.total}`); drawPane(); load(); }
      else { say(err(j)); drawPane(); }
    });
  }

  /* ---------- E’lon: T5, a text, a photo or a voice note to whole groups ---------- */
  function annPrev() {
    const t = A.text.trim();
    return (A.photo ? `<img class="tb-pvi" src="${esc(A.photo.url)}" alt="">` : '') + (A.voice ? `<div class="tb-pvv">🎤 Ovozli xabar · ${mmss(A.voice.secs)}</div>` : '') +
      (t ? '📢 <b>Ustozingizdan e’lon:</b>\n' + esc(t) : '📢 <b>Ustozingizdan e’lon</b>') + (ANB[A.btn] ? `<span class="tb-fake">${ANB[A.btn]}</span>` : '');
  }
  const annLim = () => (A.photo || A.voice ? 900 : 3500);
  const annCan = () => { const n = A.text.trim().length; return !!A.g.size && (n || A.photo || A.voice) && n <= annLim() && !S.quiet && !busy && !REC.who; };
  function annReach() {
    const n = S.groups.filter(g => A.g.has(g.g)).reduce((s, g) => s + (+g.tg || 0), 0);
    return !A.g.size ? 'Guruh tanlang' : `Telegram ulagan ${n} ta o‘quvchiga` + (A.g.has('GUEST') ? ' va Telegram ulagan mehmonlarga' : '') + ' boradi';
  }
  function paneAnn() {
    const n = A.text.trim().length, lim = annLim();
    return quietNote() +
      '<div class="gchips tb-ch">' + S.groups.filter(g => g.n).map(g => [g.g, g.g]).concat([['GUEST', 'Mehmonlar']])
        .map(([k, t]) => `<button class="gchip ${A.g.has(k) ? 'on' : ''}" data-ang="${esc(k)}" aria-pressed="${A.g.has(k)}">${esc(t)}</button>`).join('') + '</div>' +
      `<p class="muted" id="tbAnR">${annReach()}</p>` +
      `<textarea id="tbAnT" class="tb-ta" maxlength="3500" placeholder="E’lon matni…">${esc(A.text)}</textarea>` +
      `<div class="tb-cnt${n > lim ? ' bad' : ''}" id="tbAnC">${n} / ${lim}</div>` +
      (A.photo ? `<div class="tb-ph"><img src="${esc(A.photo.url)}" alt=""><button type="button" class="lnk" id="tbAnPX">Rasmni olib tashlash</button></div>` : '') +
      (A.photo ? '' : recHtml('an', A.voice, 'Ovozli e’lon yozish')) +
      (A.voice || A.photo || REC.who === 'an' ? '' : '<div class="tb-row"><button type="button" class="btn ghost" id="tbAnP">🖼 Rasm qo‘shish</button></div>') +
      '<div class="tb-lbl">Xabar ostidagi tugma</div><div class="gchips tb-ch">' +
      [['', 'Yo‘q'], ['site', '📚 Platforma'], ['me', '⚙️ Sozlash'], ['w', '📖 So‘zlar']].map(([k, t]) => `<button class="gchip ${A.btn === k ? 'on' : ''}" data-anb="${k}">${t}</button>`).join('') + '</div>' +
      `<div class="tb-lbl">O‘quvchi shunday ko‘radi</div><div class="tb-prev" id="tbAnV">${annPrev()}</div>` +
      `<div class="tb-row"><button class="btn red" id="tbAnS"${annCan() ? '' : ' disabled'}>📢 Yuborish</button></div>` +
      '<div id="tbAnO">' + (A.last ? annOut(A.last) : '') + '</div>';
  }
  function annLive() {
    const n = A.text.trim().length, lim = annLim(), c = $id('tbAnC'), v = $id('tbAnV'), s = $id('tbAnS');
    if (c) { c.textContent = n + ' / ' + lim; c.className = 'tb-cnt' + (n > lim ? ' bad' : ''); }
    if (v) v.innerHTML = annPrev();
    if (s) s.disabled = !annCan();
  }
  function annBind(all) {
    all('[data-ang]').forEach(b => { b.onclick = () => { const g = b.dataset.ang; if (A.g.has(g)) A.g.delete(g); else A.g.add(g); drawPane(); }; });
    all('[data-anb]').forEach(b => { b.onclick = () => { A.btn = b.dataset.anb; drawPane(); }; });
    const t = $id('tbAnT');
    if (t) t.oninput = () => { A.text = t.value; annLive(); };
    on('tbAnP', pickPhoto);
    on('tbAnPX', () => { A.photo = null; drawPane(); });
    on('tbAnS', annSend);
    recBind('an', v => { A.voice = v; if (v) A.photo = null; }, () => { if (tab === 'ann') drawPane(); });
  }
  const annOut = o => `<div class="tb-box"><div class="tb-big">Yetkazildi: ${+o.sent} / ${+o.total}</div>` +
    (o.nolink ? `<p class="muted">Telegram ulamaganlar: ${+o.nolink} ta — ularga bormadi.</p>` : '') +
    (o.fails.length ? '<p class="muted">Yetib bormadi:</p><ul class="tb-ul">' + o.fails.map(f => `<li>${esc(f.name)} — ${esc(WHY[f.why] || f.why)}</li>`).join('') + '</ul>' : '') + '</div>';
  function pickPhoto() {
    const i = document.createElement('input');
    i.type = 'file'; i.accept = 'image/*';
    i.onchange = () => { if (i.files && i.files[0]) loadPhoto(i.files[0]); };
    i.click();
  }
  function loadPhoto(f) {   // any photo → a JPEG Telegram takes (at most 1600 px), white under transparent parts
    if (!/^image\//.test(f.type || '')) { say('Bu rasm emas'); return; }
    const url = URL.createObjectURL(f), img = new Image();
    img.onload = () => {
      let out = null;
      for (const [mx, qq] of [[1600, 0.85], [1280, 0.75], [1024, 0.7]]) {
        const k = Math.min(1, mx / Math.max(img.naturalWidth, img.naturalHeight)), w = Math.max(1, Math.round(img.naturalWidth * k)), h = Math.max(1, Math.round(img.naturalHeight * k));
        const cv = document.createElement('canvas');
        cv.width = w; cv.height = h;
        const x = cv.getContext('2d');
        x.fillStyle = '#fff'; x.fillRect(0, 0, w, h); x.drawImage(img, 0, 0, w, h);
        const d = cv.toDataURL('image/jpeg', qq), b = d.slice(d.indexOf(',') + 1);
        if (b.length <= 3.9e6) { out = { b64: b, url: d }; break; }
      }
      URL.revokeObjectURL(url);
      if (!out) { say('Rasm juda katta'); return; }
      A.photo = out; A.voice = null;
      if (tab === 'ann') drawPane();
    };
    img.onerror = () => { URL.revokeObjectURL(url); say('Rasmni ochib bo‘lmadi'); };
    img.src = url;
  }
  function annSend() {
    if (!annCan()) return;
    const groups = [...A.g], text = A.text.trim(), names = groups.map(g => (g === 'GUEST' ? 'Mehmonlar' : g)).join(', ');
    ask(`<h3>E’lon yuborilsinmi?</h3><p class="muted" style="margin-top:6px">${esc(names)} · ${esc(annReach())}</p>` +
      `<div class="tb-prev" style="margin-top:10px">${annPrev()}</div>`, 'Yuborish', async () => {
      busy = true;
      const b = $id('tbAnS');
      if (b) { b.disabled = true; b.textContent = 'Yuborilmoqda…'; }
      const j = await post({ action: 'announce', groups, text, photo: A.photo ? A.photo.b64 : '', voice: A.voice ? A.voice.b64 : '', mime: A.voice ? A.voice.mime : '', btn: A.btn }, 170000);
      busy = false;
      if (j && j.ok) {
        Object.assign(A, { text: '', photo: null, voice: null, last: j });
        say(`Yetkazildi: ${j.sent} / ${j.total}`);
        if (tab === 'ann') drawPane();
        load();
      } else {
        say(!j ? 'Javob kelmadi. Qayta yuborishdan oldin «Jurnal»ni ko‘ring: e’lon ketgan bo‘lishi mumkin.' : err(j));
        if (tab === 'ann') drawPane();
      }
    });
  }

  /* ---------- AI: T4 and the teacher's mark; the same view in the card (teacher password) and on the Telegram page ---------- */
  function makeAV(mode, root) {
    const p = mode === 'page' ? 'avp' : 'avc', V = { list: null, pos: '', c: null, f: null, busy: false };
    const call = (op, body, ms) => (mode === 'page' ? mini(op, body, ms) : post(Object.assign({ action: op }, body), ms));
    const split = sc => { sc = String(sc || ''); const i = sc.indexOf(' · '); return i < 0 ? [sc, ''] : [sc.slice(0, i), sc.slice(i + 3)]; };
    const sentOk = m => m && (m.sent === 'ok' || m.sent === 'voice');
    const mkTxt = m => (!m ? '' : m.sent === 'ok' ? '✓ bahoyingiz yuborildi' : m.sent === 'voice' ? '✓ yuborildi (ovozli izoh bormadi)' : m.sent === 'wait' ? '🌙 ertalab yuboriladi'
      : !m.sent || m.sent === 'sending' ? 'yuborilmoqda…' : 'yetib bormadi: ' + (WHY[m.sent] || m.sent));
    const mkShort = m => (!m ? '' : sentOk(m) ? '✓ baholandi' : m.sent === 'wait' ? '🌙 ertalab' : !m.sent || m.sent === 'sending' ? '⏳' : '⚠️ yetmadi');
    const badge = sc => { const [v, lv] = split(sc); return `<span class="ailv" style="background:${lv ? lvc(lv) : '#8A94A6'}">${esc(lv === 'B1 dan past' ? 'B1−' : lv || 'AI')}<small>${esc(v)}</small></span>`; };
    const box = () => $id(root);
    function listHtml() {
      if (!V.list) return LOADING;
      if (!V.list.length) return '<p class="muted">So‘nggi 7 kunda AI tekshiruvi yo‘q.</p>';
      return '<p class="muted">So‘nggi 7 kun. Bittasini bosing: o‘quvchi matni, AI topgan xatolar va sizning bahoyingiz.</p><div class="tb-list">' +
        V.list.map(c => `<button type="button" class="tb-li tbav-i" data-av="${esc(c.pos)}">${badge(c.score)}<span class="tb-n">${esc(c.name)}` +
          `<small>${esc(c.grp)} · ${esc(c.tn)} · ${when(c.at)}</small></span><small class="${sentOk(c.mk) ? 'tb-g' : ''}">${esc(mkShort(c.mk))}</small></button>`).join('') + '</div>';
    }
    function oneHtml() {
      const c = V.c, r = c.r || {}, sc = r.scores || {}, all = r.mistakes || [], er = all.filter(m => m.kind !== 'tip'), tp = all.filter(m => m.kind === 'tip');
      const [v, lv] = split(c.sc), mi = (m, i) => `<div class="aimi"><b>${i + 1}.</b> <del>${esc(m.original)}</del> → <ins>${esc(m.correction)}</ins><small>${esc(m.explain_uz)}</small></div>`;
      return `<button type="button" class="lnk" id="${p}Back">← Ro‘yxat</button>` +
        (c.demo ? demoBanner('Namuna: o‘ylab topilgan o‘quvchi. Bahoyingiz hech kimga yuborilmaydi.') : '') +
        `<div class="tbav-h"><b>${esc(c.name)}</b><small>${esc(c.grp)} · ${esc(c.tn)} · ${when(c.at)}</small></div>` +
        (c.task ? `<div class="aiblk"><h4>Topshiriq</h4><p class="pre">${esc(c.task)}</p></div>` : '') +
        `<div class="aiblk"><h4>${/^S/.test(c.task_type) ? 'Aytgani (AI transkripti)' : 'O‘quvchi matni'} · ${+c.words || 0} so‘z</h4><p class="pre">${esc(c.answer)}</p></div>` +
        `<div class="aiblk"><h4>Ballar · AI, taxminiy</h4><div class="aisc">${CN.filter(([k]) => k in sc).map(([k, n]) => `<span><b>${esc(sc[k])}/10</b>${n}</span>`).join('')}` +
        `<span><b>${esc(v)}</b>${esc(lv)}</span></div>${r.summary_uz ? `<p>${esc(r.summary_uz)}</p>` : ''}${r.word_note_uz ? `<p>⚠️ ${esc(r.word_note_uz)}</p>` : ''}</div>` +
        `<div class="aiblk"><h4>Xatolar (${er.length})</h4>${er.length ? er.map(mi).join('') : '<p>Xato topilmadi.</p>'}</div>` +
        (tp.length ? `<div class="aiblk"><h4>Tavsiyalar (${tp.length}) — xato emas</h4>${tp.map(mi).join('')}</div>` : '') + markHtml();
    }
    function markHtml() {
      const c = V.c, m = c.mk;
      if (m) return '<div class="aiblk"><h4>Sizning bahoyingiz</h4>' + (m.score ? `<p>Ustoz bahosi: <b>${esc(m.score)}</b></p>` : m.ok ? '<p>✅ AI bahosini tasdiqladingiz</p>' : '') +
        (m.note ? `<p class="pre">${esc(m.note)}</p>` : '') + (m.voice ? '<p>🎤 Ovozli izoh bilan</p>' : '') + `<p class="${sentOk(m) ? 'tb-g' : 'muted'}"><b>${esc(mkTxt(m))}</b></p></div>`;
      const f = V.f;
      return '<div class="aiblk tbav-f"><h4>Sizning bahoyingiz → o‘quvchiga</h4>' +
        `<label class="tb-ck"><input type="checkbox" id="${p}Ok"${f.ok ? ' checked' : ''}><span>✅ AI bahosini tasdiqlayman<small>${esc(c.sc)}</small></span></label>` +
        `<label class="tb-tl" for="${p}Sc">Yoki o‘z bahoyingiz</label><input class="tb-in" id="${p}Sc" maxlength="20" placeholder="masalan: 13/20" value="${esc(f.score)}">` +
        `<label class="tb-tl" for="${p}No">Izoh</label><textarea class="tb-ta" id="${p}No" maxlength="1500" placeholder="O‘quvchiga bir-ikki gap…">${esc(f.note)}</textarea>` +
        recHtml(p, f.voice, 'Ovozli izoh yozish') +
        `<p class="muted">${c.demo ? 'Namuna: hech kimga yuborilmaydi.' : c.tg ? 'O‘quvchiga Telegram orqali boradi; tinch soatlarda bo‘lsa, ertalab boradi. Bir marta yuboriladi.'
          : '⚠️ Bu o‘quvchi Telegram’ni ulamagan: bahoyingiz saqlanadi, lekin unga yetib bormaydi.'}</p>` +
        `<div class="tb-row"><button type="button" class="btn red" id="${p}Send"${V.busy || REC.who ? ' disabled' : ''}>${V.busy ? 'Yuborilmoqda…' : 'Yuborish'}</button></div></div>`;
    }
    function draw() {
      const b = box();
      if (!b) return;
      keepFocus(b, () => { b.innerHTML = V.c ? oneHtml() : listHtml(); });
      b.querySelectorAll('[data-av]').forEach(x => { x.onclick = () => open(x.dataset.av); });
      on(p + 'Back', () => { recStop(true); V.c = null; V.pos = ''; if (mode === 'page') list(); else { V.list = S ? S.ai || [] : []; draw(); } });
      const ok = $id(p + 'Ok'), sc = $id(p + 'Sc'), no = $id(p + 'No');
      if (ok) ok.onchange = () => { V.f.ok = ok.checked; if (ok.checked && sc) { sc.value = ''; V.f.score = ''; } };
      if (sc) sc.oninput = () => { V.f.score = sc.value; if (sc.value.trim() && ok) { ok.checked = false; V.f.ok = false; } };
      if (no) no.oninput = () => { V.f.note = no.value; };
      recBind(p, v => { if (V.f) V.f.voice = v; }, draw);
      on(p + 'Send', send);
    }
    async function list() {
      V.c = null; V.list = null; draw();
      const j = await call('ailist');
      if (V.c) return;
      V.list = j && j.ok ? j.list : [];
      if (!j || !j.ok) say(err(j));
      draw();
    }
    async function open(pos) {
      recStop(true);
      pos = String(pos); V.pos = pos; V.c = null; V.f = { ok: false, score: '', note: '', voice: null };
      const b = box();
      if (b) b.innerHTML = LOADING;
      const j = await call('aione', { pos });
      if (V.pos !== pos) return;
      if (j && j.ok) V.c = j.c; else { say(err(j)); V.pos = ''; if (mode === 'card' && !V.list) V.list = S ? S.ai || [] : []; }
      draw();
      if (mode === 'page') pgTop(); else if (b) b.scrollIntoView({ block: 'start', behavior: 'smooth' });
      if (!V.c && mode === 'page' && !V.list) list();
    }
    function send() {
      const c = V.c, f = V.f;
      if (!c || !f || V.busy || REC.who) return;
      const score = f.score.trim(), note = f.note.trim();
      if (!f.ok && !score && !note && !f.voice) { say('Tasdiqlang yoki baho, izoh, ovoz qo‘shing'); return; }
      const prev = '🧑‍🏫 <b>Ustozingiz AI tekshiruvingizni ko‘rib chiqdi</b>\n' + esc(c.tn) +
        (score ? `\nUstoz bahosi: <b>${esc(score)}</b> (AI taxmini: ${esc(c.sc)})` : f.ok ? `\n✅ AI bahosini tasdiqladi: <b>${esc(c.sc)}</b>` : '') +
        (note ? '\n\n💬 ' + esc(note) : '') + (f.voice ? '\n\n🎤 Ovozli izoh keyingi xabarda.' : '');
      ask(`<h3>O‘quvchiga yuborilsinmi?</h3><p class="muted" style="margin-top:6px">${esc(c.name)} · ${esc(c.tn)}. Keyin o‘zgartirib bo‘lmaydi.</p>` +
        `<div class="tb-prev" style="margin-top:10px">${prev}</div>`, 'Yuborish', async () => {
        V.busy = true; draw();
        const j = await call('mark', { pos: c.pos, ok: !!f.ok, score, note, voice: f.voice ? f.voice.b64 : '', mime: f.voice ? f.voice.mime : '' }, 120000);
        V.busy = false;
        if (j && j.ok) {
          say(j.demo ? 'Namuna: hech narsa yuborilmadi' : j.wait ? 'Saqlandi: tinch soat tugagach, ertalab yuboriladi' : j.why === 'voice' ? 'Baho yuborildi, ovozli izoh bormadi'
            : j.sent ? 'Yuborildi ✓' : 'Saqlandi, lekin yetib bormadi: ' + (WHY[j.why] || j.why));
          if (j.demo) { V.f = { ok: false, score: '', note: '', voice: null }; draw(); return; }
          await open(c.pos);
          if (mode === 'card') load();
        } else { say(err(j)); draw(); }
      });
    }
    return { V, draw, list, open };
  }
  const AVC = makeAV('card', 'tbAV'), AVP = makeAV('page', 'tbPgIn');

  /* ---------- Mocklar: T2 in the panel, «Tabriklash» ---------- */
  function paneMocks() {
    if (!S.mocks.length) return '<p class="muted">So‘nggi 24 soatda to‘liq mock ishlanmagan.</p>';
    return '<div class="tb-list">' + S.mocks.map(m => {
      const s1 = !m.s1 || m.s1 === 'off' ? '' : m.s1 === 'ok' ? '<small class="tb-g">✓ natija o‘quvchiga yuborildi</small>'
        : `<small>natija yuborilmadi: ${esc(WHY[m.s1] || m.s1)}</small>`;
      const act = m.cg ? '<span class="tag">✓ Tabriklandi</span>' : m.grp === 'mehmon' ? '' : !m.tg ? '<small>📵 Telegram yo‘q</small>'
        : `<button class="btn ghost" data-tbcg="${esc(m.pos)}">🎉 Tabriklash</button>`;
      return `<div class="tb-li"><span class="tb-n">${esc(m.name)} <small>${esc(m.grp)} · ${when(m.at)}</small><br>` +
        `<span class="tb-r">${esc(m.title)} — <b>${esc(m.res)}</b></span>${s1 ? '<br>' + s1 : ''}</span>${act}</div>`;
    }).join('') + '</div>';
  }
  function cong(pos) {
    const m = S.mocks.find(x => x.pos === pos);
    if (!m || busy) return;
    const text = fillT(S.cfg.cong, { ism: first(m.name), test: m.title, natija: m.res });
    ask(`<h3>Tabrik yuborilsinmi?</h3><div class="tb-prev" style="margin-top:10px"><b>Ustozingizdan:</b> ${esc(text)}<span class="tb-fake">📚 Davom etish</span></div>`, 'Yuborish', async () => {
      busy = true;
      const j = await post({ action: 'cong', pos });
      busy = false;
      if (j && j.ok) { m.cg = true; say('Tabrik yuborildi'); drawPane(); load(); }
      else say(j && j.error === 'done' ? 'Bu natija uchun tabrik allaqachon yuborilgan' : err(j));
    });
  }

  /* ---------- Sozlash ---------- */
  function paneSet() {
    const c = SD || S.cfg, st = S.stu || { daily: 0, words: 0 };
    const hrs = (v, a, b) => Array.from({ length: b - a + 1 }, (_, i) => i + a).map(h => `<option value="${h}"${h === v ? ' selected' : ''}>${pad(h)}:00</option>`).join('');
    const ck = (id, v, t, sub) => `<label class="tb-ck"><input type="checkbox" id="${id}"${v ? ' checked' : ''}><span>${t}${sub ? `<small>${sub}</small>` : ''}</span></label>`;
    return '<div class="tb-set">' +
      ck('tbOn', c.on, '<b>Avtomatik xabarlar</b>', 'o‘chirsangiz, bot o‘zi hech narsa yubormaydi; eslatma, tabrik, e’lon va bahoyingiz baribir ishlaydi') +
      '<div class="tb-sub"><div class="tb-lbl">Sizga</div>' +
      `<label class="tb-ck"><input type="checkbox" id="tbRep"${c.report ? ' checked' : ''}><span>Kechki hisobot, soat <select id="tbHour" class="tb-sel">${hrs(c.hour, 0, 23)}</select></span></label>` +
      ck('tbT7', c.t7, 'Yakshanba: guruhlarning haftalik hisoboti (rasm)', 'kechki hisobot soatida') +
      ck('tbT2', c.t2, 'O‘quvchi to‘liq mockni tugatdi') +
      ck('tbT4', c.t4, 'Yangi AI tekshiruvi (matni bilan)', '«📝 Ko‘rib chiqish» tugmasi bilan: baho, izoh, ovozli izoh') +
      ck('tbT10', c.t10, 'Mehmonlar va rasmlar', 'yangi mehmon, mehmonning 3 kuni tugashi, tasdiq kutayotgan rasm') +
      '<div class="tb-lbl">O‘quvchilarga</div>' +
      ck('tbS1', c.s1, 'Mock natijasi', 'to‘liq mockni tugatishi bilan') +
      `<div class="tb-sub2">${ck('tbS3', c.s3, 'sertifikat rasmi bilan')}</div>` +
      ck('tbS2', c.s2, 'AI tekshiruvi natijasi', 'AI Writing / Speaking bahosi, «taxminiy» deb') +
      ck('tbS5', c.s5, 'Kunlik xabar', `har o‘quvchi o‘zi tanlaydi: eslatma, 5 ta so‘z, xatolar · tanlaganlar: ${+st.daily} (so‘zlar: ${+st.words})`) +
      ck('tbS6', c.s6, 'Yutuqlar', 'seriya, yangi daraja, poyga o‘rni, rasm tasdiqlandi; kuniga ko‘pi bilan 1 ta') +
      `<label class="tb-ck"><input type="checkbox" id="tbS7"${c.s7 ? ' checked' : ''}><span>Yakshanba kartasi (rasm), soat <select id="tbS7h" class="tb-sel">${hrs(c.s7h, 8, 21)}</select>` +
      '<small>shu hafta mashq qilganlarga</small></span></label>' +
      '<p class="muted">O‘quvchi bu xabarlarni «⚙️ Xabarlarni sozlash» tugmasi orqali o‘zi ham o‘chira oladi.</p>' +
      (S.km ? '' : '<p class="muted">km, daraja va poyga o‘rni hozir xabarlarda ko‘rsatilmaydi: Multi-Level serveridan km ma’lumoti kelmadi.</p>') + '</div>' +
      `<label class="tb-ck">Tinch soatlar: <select id="tbQ1" class="tb-sel">${hrs(c.quiet[0], 0, 23)}</select> dan <select id="tbQ2" class="tb-sel">${hrs(c.quiet[1], 0, 23)}</select> gacha</label>` +
      '<p class="muted">Tinch soatlarda o‘quvchilarga hech narsa yuborilmaydi: mock va AI natijalari ertalab boradi (12 soatdan eskisi bormaydi), bahoyingiz ham ertalab boradi; ' +
      'eslatma, tabrik va e’lonni yuborib bo‘lmaydi. Sizga keladigan xabarlar bu vaqtda ovozsiz keladi.</p>' +
      `<label class="tb-ck">Bir o‘quvchiga kuniga ko‘pi bilan <select id="tbLim" class="tb-sel">${Array.from({ length: 10 }, (_, i) =>
        `<option value="${i + 1}"${i + 1 === c.limit ? ' selected' : ''}>${i + 1}</option>`).join('')}</select> ta xabar</label>` +
      '<details class="tb-det"><summary>Xabar matnlari</summary><p class="muted">{ism} — o‘quvchining ismi · {kun} — necha kun kirmagani · {test} — mock nomi · {natija} — natijasi</p>' +
      `<label class="tb-tl" for="tbGentle">Yumshoq eslatma</label><textarea id="tbGentle" maxlength="600">${esc(c.gentle)}</textarea>` +
      `<label class="tb-tl" for="tbFirm">Qat’iy eslatma</label><textarea id="tbFirm" maxlength="600">${esc(c.firm)}</textarea>` +
      `<label class="tb-tl" for="tbCong">Tabrik</label><textarea id="tbCong" maxlength="600">${esc(c.cong)}</textarea></details>` +
      `<div class="tb-row"><button class="btn red" id="tbSave">Saqlash</button>${SD ? '<small class="muted">saqlanmagan o‘zgarishlar bor</small>' : ''}</div></div>` +
      '<div class="tb-box"><b>📨 Namunalar</b><p class="muted">Har bir xabarning namunasi (13 ta, o‘ylab topilgan o‘quvchi «Kamola Karimova» bilan) Telegram’ingizga keladi. ' +
      'O‘quvchilarga hech narsa bormaydi. Yangi xabarlarni o‘quvchilarga yoqishdan oldin ko‘rib chiqing.</p>' +
      `<div class="tb-row"><button class="btn ghost" id="tbSmp"${S.teacher.on && !smpBusy ? '' : ' disabled'}>${smpBusy ? 'Yuborilmoqda… (30 soniyagacha)' : '📨 Namunalarni yuborish'}</button></div>` +
      (S.teacher.on ? '' : '<p class="muted">Avval Telegram’ingizni ulang.</p>') + '</div>';
  }
  function readSet() {
    const v = id => $id(id), n = id => parseInt(v(id).value, 10), b = id => !!(v(id) && v(id).checked);
    return { on: b('tbOn'), report: b('tbRep'), hour: n('tbHour'), t7: b('tbT7'), t2: b('tbT2'), t4: b('tbT4'), t10: b('tbT10'),
      s1: b('tbS1'), s3: b('tbS3'), s2: b('tbS2'), s5: b('tbS5'), s6: b('tbS6'), s7: b('tbS7'), s7h: n('tbS7h'),
      quiet: [n('tbQ1'), n('tbQ2')], limit: n('tbLim'), gentle: v('tbGentle').value, firm: v('tbFirm').value, cong: v('tbCong').value };
  }
  function setBind(all) {
    all('input, select, textarea').forEach(x => { x.addEventListener(x.tagName === 'TEXTAREA' ? 'input' : 'change', () => { SD = readSet(); }); });
    on('tbSave', save);
    on('tbSmp', samples);
  }
  async function save() {
    if (busy) return;
    const cfg = readSet();
    busy = true; $id('tbSave').disabled = true;
    const j = await post({ action: 'save', cfg });
    busy = false;
    if ($id('tbSave')) $id('tbSave').disabled = false;
    if (j && j.ok) { S.cfg = j.cfg; SD = null; say('Saqlandi'); load(); } else say(err(j));
  }
  async function samples() {
    if (smpBusy) return;
    smpBusy = true;
    if (tab === 'set') drawPane();
    const j = await post({ action: 'samples' }, 150000);
    smpBusy = false;
    if (j && j.ok) say(j.sent === j.total ? `Yuborildi: ${j.sent} ta namuna. Telegram’ingizni oching` : `Yuborildi: ${j.sent} / ${j.total}` + (j.why ? ' · ' + (WHY[j.why] || j.why) : ''));
    else say(err(j));
    if (tab === 'set') drawPane();
    load();
  }

  /* ---------- Kun savoli: one small question a day in a class's own Telegram group (tgbot/tkun.ts) ---------- */
  let KN = null, kFail, kBusy = false;                        // the server's answer · its error (undefined: not asked yet) · a request is on its way
  const KL = { g: '', link: '', found: null, err: '' };       // connecting: whose form is open, the link he pasted, the group that was found
  const kSeen = new Set();                                    // the groups whose next question is open to read
  const kDay = d => (d === today() ? 'bugun' : d === iso(Date.now() + 864e5).slice(0, 10) ? 'ertaga' : dm(d));
  const kQuiet = h => { const [a, b] = KN.quiet; return a === b ? false : a < b ? h >= a && h < b : h >= a || h < b; };   // = isQuiet in tgbot/logic.ts
  const kErr = j => (j && j.error === 'ktaken' && j.by ? `Bu Telegram guruhi ${j.by} ga ulangan` : err(j));
  const tgHtml = t => String(t || '').replace(/\n*(<\/?blockquote>)\n*/g, '$1').split(/(<\/?(?:b|i|u|blockquote)>)/)    // the message as Telegram shows it: these four tags, all else is text
    .map((x, i) => (i % 2 ? x : esc(x.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&')))).join('');
  async function kunDo(action, b) {
    if (kBusy) return null;
    kBusy = true;
    if (tab === 'kun') drawPane();
    const j = await post(Object.assign({ action }, b));
    kBusy = false;
    if (j && j.ok && j.groups) { KN = j; kFail = undefined; } else if (!KN) kFail = err(j);
    if (tab === 'kun') drawPane();
    return j;
  }
  function paneKun() {
    const top = '<p><b>Har kuni bitta kichik savol.</b> Bot uni rasmi bilan guruhning o‘z Telegram guruhiga yozadi. Tugmasi savol sahifasini ochadi, javob o‘sha yerda tekshiriladi. Hech kimning ismi yozilmaydi.</p>' +
      '<p class="muted" lang="en">One small question a day with a picture, posted by the bot in the class’s own Telegram group. Everything is off until you switch it on.</p>';
    if (!KN) return top + (kFail === undefined ? LOADING : `<p class="lerr">${esc(kFail)}</p><div class="tb-row"><button class="btn ghost" id="tbKRe">Qayta urinish</button></div>`);
    let h = top;
    if (!KN.page) h += '<p class="lerr">Savollar sahifasi hozir ochilmayapti. U ochilguncha bot guruhlarga hech narsa yozmaydi.</p>';
    if (!KN.on) h += '<p class="lerr">«Avtomatik xabarlar» o‘chirilgan («Sozlash» bo‘limida): kun savoli ham yuborilmaydi.</p>';
    if (!KN.join) h += '<p class="lerr">Bot hozir guruhlarga qo‘shilmaydi. Telegram’da @BotFather → /setjoingroups → bot → «Enable».</p>';
    return h + KN.groups.map(kunBox).join('') +
      `<p class="muted">Hamma guruhga bir xil savol boradi: saytdagi bugungi savol. ${+KN.total || 30} tasi tugagach, boshidan boshlanadi. Tinch soatlarda (${pad(KN.quiet[0])}:00–${pad(KN.quiet[1])}:00) yuborilmaydi.</p>`;
  }
  function kunBox(r) {
    const d = kBusy ? ' disabled' : '', L = r.last, a = `<div class="tb-box tbk" data-kg="${esc(r.g)}"><div class="tbk-h"><b>${esc(r.g)}</b> <small>${esc(r.t)}</small>` +
      (r.linked ? `<span class="tbk-s${r.on ? ' on' : ''}">${r.on ? '✓ yoqilgan' : 'o‘chirilgan'}</span>` : '') + '</div>';
    if (!r.linked) return a + (KL.g === r.g ? kunForm(r, d) : `<div class="tb-row"><button class="btn ghost" data-kl="${esc(r.g)}"${d}>🔗 Telegram guruhini ulash</button></div>`) + '</div>';
    const hs = Array.from({ length: 24 }, (_, i) => i).filter(x => x === r.h || !kQuiet(x)), bad = kQuiet(r.h);
    let h = a + `<p>Telegram guruhi: <b>${esc(r.title || 'nomsiz')}</b> · <button class="lnk" data-kx="${esc(r.g)}"${d}>Uzish</button></p>` +
      `<label class="tb-ck"><input type="checkbox" data-kon="${esc(r.g)}"${r.on ? ' checked' : ''}${d}><span>Har kuni yuborilsin, soat <select class="tb-sel" data-kh="${esc(r.g)}" aria-label="${esc(r.g)}: soat"${d}>` +
      hs.map(x => `<option value="${x}"${x === r.h ? ' selected' : ''}>${pad(x)}:00</option>`).join('') + '</select></span></label>';
    if (bad) h += '<p class="lerr">Bu soat endi tinch soatga to‘g‘ri keladi, savol yuborilmaydi. Boshqa soatni tanlang.</p>';
    if (r.next && KN.on && KN.page) h += `<p>Keyingi savol: <b>${kDay(r.next.day)} ${pad(r.next.h)}:00</b></p>`;
    if (L) h += `<p class="muted">Oxirgisi: ${when(L.at)} · ${L.ok ? '<span class="tb-g">✓ yuborildi</span>' : esc(L.err ? WHY[L.err] || L.err : '…')}</p>`;
    if (r.q) h += `<details class="tb-det" data-kq="${esc(r.g)}"${kSeen.has(r.g) ? ' open' : ''}><summary>${r.next ? 'Keyingi' : 'Bugungi'} savolni o‘qish</summary><div class="tb-prev">${r.q.pic ? `<img class="tbk-pic" src="${esc(r.q.pic)}" alt="${esc(r.q.title)}" width="900" height="900" loading="lazy">` : ''}${tgHtml(r.q.text)}<span class="tb-fake">✍️ Javob berish</span></div>` +
      `<div class="tb-row"><button class="btn ghost" data-kt="${esc(r.g)}"${d}>📨 Menga namuna yuborish</button></div></details>`;
    return h + '</div>';
  }
  function kunForm(r, d) {   // the bot never hears which groups it is in (its webhook is the Mini App's): a message link says which one
    const bot = esc(KN.bot || S.bot || 'edunest_sefr_bot');
    if (KL.found) return `<p>Topildi: <b>${esc(KL.found.title)}</b>${KL.found.n ? ' · ' + (+KL.found.n) + ' a’zo' : ''}. ${esc(r.g)} guruhining savollari shu yerga yozilsinmi?</p>` +
      `<div class="tb-row"><button class="btn red" id="tbKYes"${d}>Ha, shu guruh</button><button class="btn ghost" id="tbKNo"${d}>Yo‘q, boshqasi</button></div>`;
    return `<ol class="tb-ol"><li>Botni ${esc(r.g)} ning Telegram guruhiga qo‘shing: <a href="https://t.me/${bot}?startgroup=true" id="tbKAdd" target="_blank" rel="noopener"><b>➕ @${bot} ni qo‘shish</b></a></li>` +
      '<li>O‘sha guruhdagi istalgan xabarni bosib turing va <b>«Copy Link»</b> (havolani nusxalash) ni tanlang.</li>' +
      '<li>Havolani shu yerga qo‘ying:</li></ol>' +
      `<div class="tb-row"><input class="tb-in tbk-in" id="tbKLink" type="url" inputmode="url" autocomplete="off" placeholder="https://t.me/c/…" aria-label="Xabar havolasi" value="${esc(KL.link)}"${d}>` +
      `<button class="btn red" id="tbKFind"${d}>${kBusy ? 'Tekshirilmoqda…' : 'Tekshirish'}</button><button class="lnk" id="tbKStop"${d}>Bekor qilish</button></div>` +
      (KL.err ? `<p class="lerr" role="alert">${esc(KL.err)}</p>` : '') +
      '<p class="muted">«Copy Link» yo‘qmi? Guruh sozlamalarida «Chat history for new members» ni «Visible» qiling, keyin yana urinib ko‘ring.</p>';
  }
  function kunBind(all) {
    if (!KN && kFail === undefined && !kBusy) { kunDo('kun'); return; }
    on('tbKRe', () => { kFail = undefined; drawPane(); });
    const G = g => KN.groups.find(x => x.g === g), form = o => { Object.assign(KL, { g: '', link: '', found: null, err: '' }, o); drawPane(); };
    all('[data-kl]').forEach(b => { b.onclick = () => { form({ g: b.dataset.kl }); const e = $id('tbKLink'); if (e) e.focus({ preventScroll: true }); }; });
    all('[data-kq]').forEach(x => { x.ontoggle = () => { if (x.open) kSeen.add(x.dataset.kq); else kSeen.delete(x.dataset.kq); }; });
    all('[data-kh]').forEach(x => { x.onchange = async () => { const j = await kunDo('kunset', { g: x.dataset.kh, h: +x.value }); say(j && j.ok ? 'Saqlandi' : kErr(j)); }; });
    all('[data-kon]').forEach(x => { x.onchange = () => {
      const r = G(x.dataset.kon), yes = x.checked;
      const go = async () => { const j = await kunDo('kunset', { g: r.g, on: yes }), z = j && j.ok && G(r.g); say(!z ? kErr(j) : !yes ? 'O‘chirildi' : z.next && KN.on && KN.page ? `Yoqildi. Birinchi savol: ${kDay(z.next.day)} ${pad(z.next.h)}:00` : 'Yoqildi'); };
      if (!yes) { go(); return; }
      x.checked = false;   // it is on only after his «Yoqish»
      ask(`<h3>${esc(r.g)}: har kuni bitta savol yozilsinmi?</h3><p class="muted" style="margin-top:6px">Telegram guruhi: ${esc(r.title)}. Har kuni soat ${pad(r.h)}:00 da. Istalgan payt o‘chirasiz.</p>`, 'Yoqish', go);
    }; });
    all('[data-kx]').forEach(b => { b.onclick = () => { const r = G(b.dataset.kx);
      ask(`<h3>${esc(r.g)}: Telegram guruhi uzilsinmi?</h3><p class="muted" style="margin-top:6px">Kun savoli bu guruhga yozilmay qo‘yadi. Keyin yana ulash mumkin.</p>`, 'Uzish', async () => {
        const j = await kunDo('kuncut', { g: r.g }); say(j && j.ok ? 'Uzildi' : kErr(j)); }); }; });
    all('.tbk-pic').forEach(i => { i.onerror = () => { const t = document.createElement('b'); t.textContent = i.alt; i.replaceWith(t, '\n'); }; });   // no picture there: its title
    all('[data-kt]').forEach(b => { b.onclick = async () => { const j = await kunDo('kuntest', { g: b.dataset.kt, q: (G(b.dataset.kt).q || {}).q }); say(j && j.ok ? (j.sent ? 'Namuna Telegram’ingizga yuborildi' : 'Yuborilmadi: ' + (WHY[j.why] || j.why)) : kErr(j)); }; });
    on('tbKStop', () => form()); on('tbKNo', () => form({ g: KL.g }));
    const e = $id('tbKLink'), W = window.Telegram && window.Telegram.WebApp, add = $id('tbKAdd');
    if (e) { e.oninput = () => { KL.link = e.value; }; e.onkeydown = k => { if (k.key === 'Enter') { k.preventDefault(); $id('tbKFind').click(); } }; }
    if (add && initData() && W && W.openTelegramLink) add.onclick = k => { k.preventDefault(); W.openTelegramLink(add.href); };   // inside Telegram: its own group list
    const link = async yes => {
      const g = KL.g, j = await kunDo('kunlink', yes ? { g, link: KL.link, yes: true } : { g, link: KL.link });
      if (KL.g !== g) return;
      if (j && j.ok && yes) { say('Ulandi. Endi soatini tanlab, yoqing'); form(); } else form({ g, link: KL.link, found: j && j.ok ? j.found : null, err: j && j.ok ? '' : kErr(j) });
    };
    on('tbKFind', () => link(false)); on('tbKYes', () => link(true));
  }

  /* ---------- Jurnal ---------- */
  function paneLog() {
    if (!S.log.length) return '<p class="muted">Hali xabar yo‘q.</p>';
    return '<div class="tb-list">' + S.log.map(l => `<div class="tb-li"><small class="tb-t">${when(l.at)}</small><span class="tb-n">${esc(KIND[l.kind] || l.kind)}` +
      `${l.name ? ' · ' + esc(l.name) : ''}</span><small class="${l.ok ? 'tb-g' : ''}">${l.ok ? '✓ yetkazildi' : l.err ? esc(WHY[l.err] || l.err) : '…'}</small></div>`).join('') + '</div>';
  }

  /* ---------- the teacher's own Telegram, and who the bot can reach ---------- */
  function writeAccess() {   // Telegram's own "may the bot message you?" (Bot API 6.9+): only when the bot could not write to him
    return new Promise(res => {
      const W = window.Telegram && window.Telegram.WebApp;
      try { if (W && W.isVersionAtLeast && W.isVersionAtLeast('6.9') && W.requestWriteAccess) W.requestWriteAccess(ok => res(!!ok)); else res(false); } catch (e) { res(false); }
      setTimeout(() => res(false), 60000);
    });
  }
  async function connect() {
    const init = initData();
    if (!init || busy) return;
    busy = true;
    const b = $id('tbConn');
    if (b) { b.disabled = true; b.textContent = 'Ulanmoqda…'; }
    let j = await post({ action: 'connect', init });
    if (j && j.ok && !j.sent && (j.why === 'no' || j.why === 'blocked') && (await writeAccess())) j = await post({ action: 'connect', init });
    busy = false;
    if (j && j.ok) { say(j.sent ? 'Ulandi! Telegram’ingizga xabar yuborildi' : 'Ulandi, lekin bot sizga yoza olmadi: @' + S.bot + ' da «Start» ni bosing'); load(); }
    else { say(err(j)); draw(); }
  }
  async function test() {
    if (busy) return;
    busy = true;
    const b = $id('tbTest');
    if (b) { b.disabled = true; b.textContent = 'Yuborilmoqda…'; }
    const j = await post({ action: 'test' });
    busy = false;
    if (j && j.ok) say(j.sent ? 'Sinov hisoboti yuborildi: Telegram’ingizni oching' : 'Yuborilmadi: ' + (WHY[j.why] || j.why));
    else say(err(j));
    load();
  }
  function off() {
    ask('<h3>Telegram’ingizni uzasizmi?</h3><p class="muted" style="margin-top:6px">Sizga keladigan hisobot va xabarlar kelmay qo‘yadi. Keyin yana ulash mumkin.</p>', 'Uzish', async () => {
      const j = await post({ action: 'disconnect' });
      if (j && j.ok) { say('Uzildi'); load(); } else say(err(j));
    });
  }
  async function probe(auto) {   // getChat for every linked student: the students see nothing
    if (probing) return;
    probing = true;
    if ($id('tbCard')) draw();
    const j = await post({ action: 'probe' }, 150000);
    probing = false;
    if (j && j.ok) { if (auto !== true) say(`Tekshirildi: ${j.probe.ok} ta o‘quvchiga yeta oladi, ${j.probe.no + j.probe.blocked} tasiga yo‘q`); load(); }
    else { if (auto !== true) say(err(j)); draw(); }
  }

  /* ---------- the Telegram pages (?tb=me | w | ai | q): over the platform, Telegram's launch data only ---------- */
  const PG = { kind: '', role: '', d: null, p: null, busy: false, show: false, q: 'today', qd: {}, sel: null, tone: 'gentle', fs: '', found: null, stu: null, gg: '' };
  const pgSet = h => { const b = $id('tbPgIn'); if (b) b.innerHTML = h; };
  const pgTop = () => { const b = $id('tbPgB'); if (b) b.scrollTop = 0; };
  function openPage(kind) {
    dropTb(); css();
    let el = $id('tbPg');
    if (!el) {
      el = document.createElement('div');
      el.id = 'tbPg'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true');
      el.innerHTML = '<div class="tbpg-bar"><b id="tbPgT"></b><button type="button" class="tbpg-x" id="tbPgX" aria-label="Yopish">✕</button></div>' +
        '<div class="tbpg-body" id="tbPgB"><div class="tbpg-in" id="tbPgIn"></div></div>';
      document.body.appendChild(el);
      on('tbPgX', closePage);
      document.addEventListener('keydown', e => { if (e.key === 'Escape' && $id('tbPg') && !document.querySelector('.modal-bg')) closePage(); });
    }
    document.documentElement.classList.add('tbpg-on');
    PG.kind = kind;
    $id('tbPgT').textContent = PAGES[kind];
    pgSet(LOADING);
    pgStart();
  }
  function closePage() {   // what is under it is the platform itself
    recStop(true);
    const el = $id('tbPg');
    if (el) el.remove();
    document.documentElement.classList.remove('tbpg-on');
    PG.kind = '';
  }
  function pgFail(j, again) {
    if (j && j.error === 'unlinked') return pgSet('<div class="tbpg-msg"><div class="tbpg-ic">🔗</div><p><b>Bu Telegram hali platformadagi o‘quvchiga ulanmagan.</b></p>' +
      '<p class="muted">@edunest_sefr_bot dagi <b>«Platforma»</b> tugmasi orqali platformaga bir marta kiring, keyin shu tugmani qayta bosing.</p></div>');
    pgSet(`<div class="tbpg-msg"><div class="tbpg-ic">⚠️</div><p>${esc(err(j))}</p><button type="button" class="btn ghost" id="tbPgRe">Qayta urinish</button></div>`);
    on('tbPgRe', () => { pgSet(LOADING); (again || pgStart)(); });
  }
  async function pgStart() {
    const j = await mini('who');
    if (!PG.kind) return;
    if (!j || !j.ok) return pgFail(j);
    PG.role = j.role;
    if ((PG.kind === 'ai' || PG.kind === 'q') && j.role !== 'teacher') return pgSet('<div class="tbpg-msg"><div class="tbpg-ic">🔒</div><p><b>Bu sahifa faqat ustoz uchun.</b></p></div>');
    if (PG.kind === 'me') return meLoad();
    if (PG.kind === 'w') return wLoad();
    if (PG.kind === 'ai') { if (wantP) { const p = wantP; wantP = ''; return AVP.open(p); } return AVP.list(); }
    return qGo('today');
  }
  function pgSwitch(kind) { PG.kind = kind; $id('tbPgT').textContent = PAGES[kind]; pgSet(LOADING); pgTop(); }

  /* ?tb=me: the student's own messages */
  const ME_AUTO = [['s1', 'Mock natijasi', 'to‘liq mockni tugatishingiz bilan'], ['s2', 'AI tekshiruvi natijasi', 'AI Writing va AI Speaking'],
    ['s6', 'Yutuqlar', 'seriya, yangi daraja, poyga o‘rni, rasm tasdiqlandi — kuniga ko‘pi bilan 1 ta'], ['s7', 'Yakshanba kartasi', 'haftangiz natijasi, rasm bilan']];
  async function meLoad() {
    const j = await mini('me');
    if (PG.kind !== 'me') return;
    if (!j || !j.ok) return pgFail(j, meLoad);
    PG.d = j; PG.p = JSON.parse(JSON.stringify(j.pref || {}));
    const p = PG.p;   // the server always sends every field; this only guards an old answer
    if (!Array.isArray(p.off)) p.off = [];
    if (!Array.isArray(p.days)) p.days = [1, 2, 3, 4, 5, 6, 7];
    if (!(p.h >= 8 && p.h <= 21)) p.h = 19;
    meDraw();
  }
  function meDraw() {
    const j = PG.d, p = PG.p, al = j.allow || {}, auto = ME_AUTO.filter(([k]) => al[k]), daily = p.rm || p.w || p.x, W = j.words || { learned: 0, total: 0 };
    const row = (attr, on_, ti, sub) => `<label class="tbm-ck"><input type="checkbox" ${attr}${on_ ? ' checked' : ''}><span><b>${ti}</b><small>${sub}</small></span></label>`;
    let h = (j.demo ? demoBanner('Namuna: o‘quvchi «⚙️ Xabarlarni sozlash» tugmasini bossa, shu sahifani ko‘radi. Bu yerda hech narsa saqlanmaydi.') : '') +
      `<h2 class="tbpg-h">Salom, ${esc(j.name)}!</h2><p class="muted">Bot sizga qaysi xabarlarni yuborsin — o‘zingiz tanlang.</p>`;
    h += '<div class="tbm-sec"><h4>Avtomatik xabarlar</h4>' + (auto.length ? auto.map(([k, ti, sub]) => row(`data-mo="${k}"`, !p.off.includes(k), ti, sub)).join('')
      : '<p class="muted">Ustoz hozircha avtomatik xabarlarni yoqmagan.</p>') + '</div>';
    if (al.day) h += '<div class="tbm-sec"><h4>Kunlik xabar</h4><p class="muted">Tanlagan vaqtingizda bitta xabar keladi. Unda nimalar bo‘lsin?</p>' +
      row('data-md="rm"', p.rm, 'Eslatma', 'bugun hali mashq qilmagan bo‘lsam') + row('data-md="w"', p.w, '📖 5 ta so‘z', 'har kuni: takrorlash va yangi so‘zlar') +
      row('data-md="x"', p.x, '🔁 Xatolarim', 'o‘z xatolarimni qayta ishlash') +
      `<div class="tbm-row${daily ? '' : ' off'}"><label for="tbmH">Soat</label><select id="tbmH" class="tb-sel">` +
      Array.from({ length: 14 }, (_, i) => i + 8).map(x => `<option value="${x}"${x === p.h ? ' selected' : ''}>${pad(x)}:00</option>`).join('') + '</select></div>' +
      `<div class="tbm-days${daily ? '' : ' off'}">` + DOW.map((d, i) => `<button type="button" class="gchip${p.days.includes(i + 1) ? ' on' : ''}" data-mday="${i + 1}" aria-pressed="${p.days.includes(i + 1)}">${d}</button>`).join('') + '</div></div>';
    h += `<div class="tbm-sec"><h4>📖 So‘zlar</h4><div class="tbw-bar"><i style="width:${W.total ? Math.round(W.learned / W.total * 100) : 0}%"></i></div>` +
      `<p class="muted">O‘rganildi: <b>${+W.learned}</b> / ${+W.total}</p><button type="button" class="btn ghost" id="tbmW">Bugungi so‘zlar</button></div>`;
    h += `<div class="tbpg-save"><button type="button" class="btn red" id="tbmSave"${PG.busy ? ' disabled' : ''}>${PG.busy ? 'Saqlanmoqda…' : 'Saqlash'}</button></div>`;
    pgSet(h);
    const all = s => document.querySelectorAll('#tbPgIn ' + s);
    all('[data-mo]').forEach(c => { c.onchange = () => { const k = c.dataset.mo; p.off = p.off.filter(x => x !== k); if (!c.checked) p.off.push(k); }; });
    all('[data-md]').forEach(c => { c.onchange = () => { p[c.dataset.md] = c.checked; meDraw(); }; });
    all('[data-mday]').forEach(b => { b.onclick = () => { const d = +b.dataset.mday; p.days = p.days.includes(d) ? p.days.filter(x => x !== d) : p.days.concat(d).sort((a, z) => a - z); meDraw(); }; });
    const hs = $id('tbmH');
    if (hs) hs.onchange = () => { p.h = +hs.value; };
    on('tbmW', () => { pgSwitch('w'); wLoad(); });
    on('tbmSave', meSave);
  }
  async function meSave() {
    const p = PG.p;
    if (PG.busy) return;
    if ((p.rm || p.w || p.x) && !p.days.length) { say('Kunlik xabar uchun kamida bitta kunni tanlang'); return; }
    PG.busy = true; meDraw();
    const j = await mini('mesave', { pref: p });
    PG.busy = false;
    if (j && j.ok) { if (j.pref) PG.p = j.pref; say(j.demo ? 'Namuna: saqlanmadi' : 'Saqlandi ✓'); } else say(err(j));
    if (PG.kind === 'me') meDraw();
  }

  /* ?tb=w: today's 5 words (new ones and the ones due again: 1, 3, 7, 14 days) */
  const hl = s => esc(s).replace(/\u0001/g, '<b>').replace(/\u0002/g, '</b>');
  async function wLoad() {
    const j = await mini('words');
    if (PG.kind !== 'w') return;
    if (!j || !j.ok) return pgFail(j, wLoad);
    PG.d = j; PG.show = false;
    wDraw();
  }
  function wDraw() {
    const j = PG.d, W = j.words || [], left = W.filter(w => w.mk == null);
    const top = (j.demo ? demoBanner('Namuna: o‘quvchi «📖 Bugungi so‘zlar» tugmasini bossa, shu sahifani ko‘radi. Belgilaganingiz saqlanmaydi.') : '') +
      `<div class="tbw-top"><span>O‘rganildi: <b>${+j.learned}</b> / ${+j.total}</span><div class="tbw-bar"><i style="width:${j.total ? Math.round(j.learned / j.total * 100) : 0}%"></i></div></div>`;
    if (!W.length) return pgSet(top + '<div class="tbpg-msg"><div class="tbpg-ic">🎉</div><p><b>Hamma so‘zlarni o‘rgandingiz!</b></p><p class="muted">Yangi so‘zlar qo‘shilsa, shu yerda chiqadi.</p></div>');
    if (!left.length) return pgSet(top + '<div class="tbpg-msg"><div class="tbpg-ic">✅</div><p><b>Bugungi so‘zlar tugadi!</b></p><p class="muted">Ertaga yangi so‘zlar va takrorlanadiganlari keladi.</p></div>' +
      '<div class="tbw-list">' + W.map(w => `<div class="tbw-li"><b>${esc(w.phrase)}</b><span>${esc(w.tr)}</span><small>${w.mk ? '✅ bilaman' : '🔁 yana keladi'}</small></div>`).join('') + '</div>');
    const w = left[0];
    let h = top + `<div class="tbw-card"><div class="tbw-meta"><span>${W.indexOf(w) + 1} / ${W.length}</span><span class="tag">${w.box ? 'Takrorlash' : 'Yangi so‘z'}</span></div>` +
      `<div class="tbw-ph">${esc(w.phrase)}</div>${w.type ? `<div class="tbw-ty">${esc(w.type)}</div>` : ''}`;
    if (!PG.show) h += '<button type="button" class="btn red tbw-show" id="tbwShow">Ma’nosini ko‘rish</button></div>';
    else h += `<div class="tbw-tr">${esc(w.tr)}</div>` + (w.df ? `<div class="tbw-df">${esc(w.df)}</div>` : '') +
      ((w.ex || []).length ? '<div class="tbw-sec"><h4>Misollar</h4>' + w.ex.map(e => `<p class="tbw-ex">${hl(e.en)}${e.uz ? `<small>${hl(e.uz)}</small>` : ''}</p>`).join('') + '</div>' : '') +
      (w.sp && w.sp.q ? `<div class="tbw-sec"><h4>Speaking${w.sp.part ? ' · ' + esc(w.sp.part) : ''}</h4><p class="tbw-q">${hl(w.sp.q)}</p>${w.sp.a ? `<p class="tbw-a">${hl(w.sp.a)}</p>` : ''}</div>` : '') +
      '</div><div class="tbw-btns"><button type="button" class="btn ghost" id="tbwAgain">🔁 Yana ko‘rsating</button><button type="button" class="btn red" id="tbwOk">✅ Bilaman</button></div>';
    h += '<p class="muted tbw-help">«Bilaman» — so‘z keyinroq takrorlanadi va oxiri «o‘rganildi» bo‘ladi. «Yana ko‘rsating» — ertaga yana keladi.</p>';
    pgSet(h);
    on('tbwShow', () => { PG.show = true; wDraw(); });
    on('tbwOk', () => wMark(w, true));
    on('tbwAgain', () => wMark(w, false));
  }
  async function wMark(w, ok) {
    if (PG.busy) return;
    PG.busy = true;
    ['tbwOk', 'tbwAgain'].forEach(id => { const b = $id(id); if (b) b.disabled = true; });
    const j = await mini('wmark', { wid: w.id, ok });
    PG.busy = false;
    if (PG.kind !== 'w') return;
    if (!j || !j.ok) { say(err(j)); wDraw(); return; }
    w.mk = ok ? 1 : 0;
    if (j.box === 5) PG.d.learned++;
    PG.show = false; wDraw(); pgTop();
  }

  /* ?tb=q: the teacher's quick view */
  const QT = [['today', 'Bugun'], ['away', 'Kelmaganlar'], ['find', 'Qidirish'], ['grp', 'Guruh']];
  const qGroups = () => { const t = PG.qd.today; return t && t.d ? t.d.groups.filter(g => g.n).map(g => g.g) : ML; };
  async function qGo(k) {
    PG.q = k;
    if (k === 'grp' && !PG.gg) PG.gg = qGroups()[0];
    qDraw();
    const id = k === 'grp' ? 'g:' + PG.gg : k;
    if ((k === 'today' || k === 'away' || k === 'grp') && !PG.qd[id]) {
      const j = await mini('quick', k === 'grp' ? { q: 'grp', g: PG.gg } : { q: k });
      PG.qd[id] = j && j.ok ? j : { fail: err(j) };
      if (k === 'away' && j && j.ok) PG.sel = new Set(j.list.filter(s => s.tg).map(s => s.id));
      if (PG.kind === 'q' && PG.q === k) qDraw();
    }
  }
  function qDraw() {
    pgSet('<div class="seg tbq-seg">' + QT.map(([k, t]) => `<button type="button" data-q="${k}" class="${k === PG.q ? 'on' : ''}">${t}</button>`).join('') + '</div>' +
      '<div id="tbqB">' + (PG.q === 'away' ? qAway() : PG.q === 'find' ? qFind() : PG.q === 'grp' ? qGrp() : qToday()) + '</div>');
    document.querySelectorAll('#tbPgIn [data-q]').forEach(b => { b.onclick = () => { if (PG.busy) return; if (b.dataset.q === 'away') { PG.qd.away = null; PG.qd.remOut = null; } qGo(b.dataset.q); }; });
    qBind();
  }
  const qFail = j => `<p class="lerr">${esc(j.fail)}</p>`;
  function qToday() {
    const j = PG.qd.today;
    if (!j) return LOADING;
    if (j.fail) return qFail(j);
    const d = j.d;
    return `<p class="muted">${dmy(j.day)} · hozirgacha</p>` + d.groups.filter(g => g.n).map(g => `<div class="tbq-card"><h4>${esc(g.g)} <small>${+g.n} o‘quvchi</small></h4>` +
      `<div class="tbq-kp"><div><b>${+g.practised}</b><small>bugun mashq qildi</small></div><div><b>${+g.opened}</b><small>kirdi</small></div>` +
      `<div><b>${+g.away3}</b><small>3+ kun kelmagan${g.away7 ? ` (7+: ${+g.away7})` : ''}</small></div><div><b>${+g.ai}</b><small>AI tekshiruvi</small></div></div>` +
      `<p>${g.mocks.n ? `Mock: <b>${+g.mocks.n}</b> ta, o‘rtacha ${g.mocks.of ? esc(g.mocks.avg) + '/' + esc(g.mocks.of) : esc(g.mocks.avg) + '%'}` +
        (g.mocks.best ? ` · eng yaxshi: ${esc(g.mocks.best.name)} — ${+g.mocks.best.ok}/${+g.mocks.best.of}` : '') : 'Mock: bugun yo‘q'}</p></div>`).join('') +
      (d.guests && d.guests.opened ? `<p class="muted">Mehmonlar: bugun ${+d.guests.opened} tasi kirdi.</p>` : '');
  }
  function qAway() {
    const j = PG.qd.away;
    if (!j) return LOADING;
    if (j.fail) return qFail(j);
    const L = j.list, tk = L.filter(s => PG.sel.has(s.id));
    if (!L.length) return '<p class="muted">Hamma 3 kun ichida kirgan 👍</p>' + (PG.qd.remOut ? outHtml(PG.qd.remOut) : '');
    return `<p class="muted">3 kun va undan ko‘p kirmaganlar: ${L.length}</p>` +
      '<div class="seg tb-tone">' + [['gentle', 'Yumshoq'], ['firm', 'Qat’iy']].map(([k, t]) => `<button type="button" data-qt="${k}" class="${k === PG.tone ? 'on' : ''}">${t}</button>`).join('') + '</div>' +
      '<div class="tb-list">' + L.map(s => `<label class="tb-li${s.tg ? '' : ' off'}"><input type="checkbox" data-qid="${esc(s.id)}"${PG.sel.has(s.id) ? ' checked' : ''}${s.tg ? '' : ' disabled'}>` +
        `<span class="tb-n">${esc(s.name)} <small>${esc(s.grp)}</small></span><small>${s.days == null ? 'hech kirmagan' : s.days + ' kun'}</small><small>${s.tg ? '' : '📵'}</small></label>`).join('') + '</div>' +
      `<div class="tb-row"><button type="button" class="btn red" id="tbqRem"${tk.length && !PG.busy ? '' : ' disabled'}>${PG.busy ? 'Yuborilmoqda…' : `🔔 Eslatma yuborish (${tk.length} ta)`}</button></div>` +
      (PG.qd.remOut ? outHtml(PG.qd.remOut) : '') + '<p class="muted">Eslatma matnlari: Ustoz paneli → Sozlamalar → Telegram xabarlar → Sozlash.</p>';
  }
  function qFind() {
    if (PG.stu) return stuHtml(PG.stu);
    const L = PG.found;
    return `<form class="tbq-find" id="tbqF"><input class="tb-in" id="tbqS" placeholder="Ism yoki ID" value="${esc(PG.fs)}" autocomplete="off" enterkeyhint="search">` +
      '<button type="submit" class="btn ghost">Qidirish</button></form>' +
      (L === 'wait' ? LOADING : L ? (L.length ? '<div class="tb-list">' + L.map(s => `<button type="button" class="tb-li tbq-st" data-qs="${esc(s.id)}"><span class="tb-n">${esc(s.name)} <small>${esc(s.grp)}</small></span><span>›</span></button>`).join('') + '</div>'
        : '<p class="muted">Topilmadi.</p>') : '<p class="muted">O‘quvchining ismi yoki ID raqamini yozing.</p>');
  }
  function stuHtml(j) {
    const s = j.s, km = j.km;
    const tgs = !s.tg ? '📵 ulanmagan' : s.reach === 'ok' ? '✅ ulangan' : s.reach === 'no' ? '⛔ botni ochmagan' : s.reach === 'blocked' ? '⛔ bloklagan' : '❔ ulangan, tekshirilmagan';
    let h = '<button type="button" class="lnk" id="tbqBack">← Qidiruv</button>' +
      `<div class="tbq-card"><h4>${esc(s.name)} <small>${esc(s.grp)}</small></h4>` +
      (s.phone ? `<p>📞 <a href="tel:${esc(s.phone.replace(/\s/g, ''))}">${esc(s.phone)}</a></p>` : '') +
      `<p class="muted">Qo‘shilgan: ${s.joined ? dmy(iso(s.joined).slice(0, 10)) : '—'} · Telegram: ${tgs}</p>` +
      `<div class="tbq-kp"><div><b>${j.last ? (j.last === today() ? 'bugun' : dm(j.last)) : '—'}</b><small>oxirgi kirish</small></div>` +
      `<div><b>${+j.streak.cur}</b><small>kun ketma-ket (eng uzuni ${+j.streak.best})</small></div><div><b>${+j.week}</b><small>shu hafta mashq kuni</small></div>` +
      (km ? `<div><b>${+km.T} km</b><small>${esc(km.rank)}${km.W != null ? ' · shu hafta ' + (+km.W) + ' km' : ''}</small></div>` : '') + '</div></div>' +
      '<div class="tbq-card"><h4>So‘nggi natijalar</h4>' + (j.res.length ? j.res.map(r => `<p class="tbq-r">${r.mock ? '🏁 ' : ''}${esc(r.title)} — <b>${esc(r.res)}</b> <small>${when(r.at)}</small></p>`).join('')
        : '<p class="muted">Hali natija yo‘q.</p>') + '</div>';
    if (j.ai.length) h += '<div class="tbq-card"><h4>AI tekshiruvlari</h4>' + j.ai.map(a => `<p class="tbq-r">${esc(a.tn)} — <b>${esc(a.sc)}</b> <small>${when(a.at)}</small></p>`).join('') + '</div>';
    h += '<div class="tbq-card"><h4>Eslatmalaringiz <small>faqat sizga ko‘rinadi</small></h4>' +
      j.notes.map(n => `<div class="tbq-note"><p>${esc(n.body)}</p><small>${when(n.at)} · <button type="button" class="lnk" data-qnd="${+n.id}">o‘chirish</button></small></div>`).join('') +
      '<textarea class="tb-ta" id="tbqN" maxlength="1000" placeholder="Yangi eslatma…"></textarea>' +
      `<div class="tb-row"><button type="button" class="btn ghost" id="tbqNS"${PG.busy ? ' disabled' : ''}>Saqlash</button></div></div>`;
    return h;
  }
  function qGrp() {
    const gs = qGroups(), j = PG.qd['g:' + PG.gg];
    let h = '<div class="gchips tb-ch">' + gs.map(g => `<button type="button" class="gchip ${g === PG.gg ? 'on' : ''}" data-qg="${esc(g)}">${esc(g)}</button>`).join('') + '</div>';
    if (!j) return h + LOADING;
    if (j.fail) return h + qFail(j);
    const x = j.x;
    return h + `<div class="tbq-card"><h4>${esc(x.g)} <small>hafta ${dm(x.wk)}–${dm(x.end)}</small></h4>` +
      `<div class="tbq-kp"><div><b>${+x.active} / ${+x.n}</b><small>shu hafta mashq qildi</small></div><div><b>${x.active ? esc(String(x.avg).replace('.', ',')) : '—'}</b><small>o‘rtacha kun</small></div>` +
      `<div><b>${+x.mocks}</b><small>to‘liq mock</small></div><div><b>${+j.tg} / ${+x.n}</b><small>Telegram ulagan</small></div></div>` +
      (x.top.length ? `<p><b>${x.by === 'km' ? 'Top 3 (hafta km)' : 'Eng faol 3 ta'}:</b> ${x.top.map((t, i) => `${i + 1}. ${esc(t.name)} — ${esc(t.v)}`).join(' · ')}</p>` : '') +
      (x.imp ? `<p><b>Eng katta o‘sish:</b> ${esc(x.imp.name)} — ${esc(x.imp.skill)} ${esc(x.imp.from)} → ${esc(x.imp.to)}</p>` : '') +
      (x.weak ? `<p><b>Guruhning eng ko‘p xatosi:</b> ${esc(x.weak)}</p>` : '') +
      `<p class="muted">Bugun mashq qildi: ${+j.today} · 3+ kun kelmagan: ${+j.away3}</p></div>`;
  }
  function qBind() {
    const all = s => document.querySelectorAll('#tbqB ' + s);
    if (PG.q === 'away') {
      all('[data-qt]').forEach(b => { b.onclick = () => { PG.tone = b.dataset.qt; qDraw(); }; });
      all('[data-qid]').forEach(c => {
        c.onchange = () => {
          if (c.checked) PG.sel.add(c.dataset.qid); else PG.sel.delete(c.dataset.qid);
          const b = $id('tbqRem'), n = PG.qd.away.list.filter(s => PG.sel.has(s.id)).length;
          if (b) { b.textContent = `🔔 Eslatma yuborish (${n} ta)`; b.disabled = !n; }
        };
      });
      on('tbqRem', qRemind);
    } else if (PG.q === 'find') {
      const f = $id('tbqF'), s = $id('tbqS');
      if (f) f.onsubmit = e => { e.preventDefault(); qSearch(s ? s.value : ''); };
      all('[data-qs]').forEach(b => { b.onclick = () => qStu(b.dataset.qs); });
      on('tbqBack', () => { PG.stu = null; qDraw(); });
      on('tbqNS', qNote);
      all('[data-qnd]').forEach(b => { b.onclick = () => qNoteDel(+b.dataset.qnd); });
    } else if (PG.q === 'grp') all('[data-qg]').forEach(b => { b.onclick = () => { PG.gg = b.dataset.qg; qGo('grp'); }; });
  }
  async function qSearch(v) {
    PG.fs = String(v || '').trim();
    if (!PG.fs) { PG.found = null; qDraw(); return; }
    PG.found = 'wait'; qDraw();
    const fs = PG.fs, j = await mini('quick', { q: 'find', s: fs });
    if (PG.fs !== fs) return;
    PG.found = j && j.ok ? j.list : [];
    if (!j || !j.ok) say(err(j));
    if (PG.kind === 'q' && PG.q === 'find') qDraw();
  }
  async function qStu(id) {
    pgSet(LOADING);
    const j = await mini('quick', { q: 'stu', id });
    if (j && j.ok) PG.stu = j; else say(err(j));
    if (PG.kind === 'q') { qDraw(); pgTop(); }
  }
  async function qNote() {
    const t = $id('tbqN'), body = t ? t.value.trim() : '';
    if (!body || !PG.stu || PG.busy) { if (!body) say('Avval eslatmani yozing'); return; }
    PG.busy = true;
    const j = await mini('quick', { q: 'note', id: PG.stu.s.id, body });
    PG.busy = false;
    if (j && j.ok) { PG.stu = j; say('Saqlandi'); } else say(err(j));
    if (PG.kind === 'q') qDraw();
  }
  function qNoteDel(nid) {
    ask('<h3>Eslatma o‘chirilsinmi?</h3>', 'O‘chirish', async () => {
      const j = await mini('quick', { q: 'notedel', nid });
      if (j && j.ok) PG.stu = j; else say(err(j));
      if (PG.kind === 'q') qDraw();
    });
  }
  function qRemind() {
    const ids = PG.qd.away.list.filter(s => PG.sel.has(s.id) && s.tg).map(s => s.id);
    if (!ids.length || PG.busy) return;
    ask(`<h3>${ids.length} ta o‘quvchiga eslatma yuborilsinmi?</h3><p class="muted" style="margin-top:6px">${PG.tone === 'firm' ? 'Qat’iy' : 'Yumshoq'} matn, ` +
      'Telegram orqali. Har bir xabarda «📚 Davom etish» tugmasi bo‘ladi.</p>', 'Yuborish', async () => {
      PG.busy = true; qDraw();
      const j = await mini('remind', { ids, tpl: PG.tone }, 150000);
      PG.busy = false;
      if (j && j.ok) { PG.qd.remOut = j; PG.sel = new Set(); say(`Yetkazildi: ${j.sent} / ${j.total}`); } else say(err(j));
      if (PG.kind === 'q') qDraw();
    });
  }

  /* ---------- voice notes: recorded here; Chrome's WebM → OGG (the same Opus packets in Ogg pages) ---------- */
  const RMIME = ['audio/ogg;codecs=opus', 'audio/webm;codecs=opus', 'audio/mp4', 'audio/webm'];
  const REC = { who: '', mr: null, stream: null, chunks: [], t0: 0, timer: 0, done: null, redraw: null, cancel: false };
  function recHtml(p, v, label) {
    if (REC.who === p) return `<div class="tb-rec on"><span class="tb-dot"></span><b id="${p}RecT">${mmss(REC.t0 ? (Date.now() - REC.t0) / 1000 : 0)}</b><span class="muted">/ 3:00</span>` +
      `<button type="button" class="btn red" id="${p}RecStop">■ To‘xtatish</button><button type="button" class="lnk" id="${p}RecX">Bekor qilish</button></div>`;
    if (v) return `<div class="tb-rec"><audio controls preload="metadata" src="${esc(v.url)}"></audio><small>${mmss(v.secs)}</small><button type="button" class="lnk" id="${p}RecDel">O‘chirish</button></div>`;
    return `<div class="tb-rec"><button type="button" class="btn ghost" id="${p}RecGo"${REC.who ? ' disabled' : ''}>🎤 ${label}</button><small class="muted">3 daqiqagacha</small></div>`;
  }
  function recBind(p, set, redraw) {
    on(p + 'RecGo', () => recStart(p, v => { set(v); redraw(); }, redraw));
    on(p + 'RecStop', () => recStop(false));
    on(p + 'RecX', () => recStop(true));
    on(p + 'RecDel', () => { set(null); redraw(); });
  }
  async function recStart(p, done, redraw) {
    if (REC.who) return;
    const md = navigator.mediaDevices;
    if (!md || !md.getUserMedia || typeof MediaRecorder !== 'function') { say('Bu brauzerda ovoz yozib bo‘lmaydi'); return; }
    const tok = REC.tok = (REC.tok || 0) + 1;   // a cancelled start that answers late is thrown away
    Object.assign(REC, { who: p, done, redraw, cancel: false, chunks: [], t0: 0 });
    redraw();
    let st;
    try { st = await md.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } }); }
    catch (e) { if (REC.tok === tok) { REC.who = ''; say(e && (e.name === 'NotAllowedError' || e.name === 'SecurityError') ? 'Mikrofonga ruxsat berilmadi' : 'Mikrofon topilmadi'); redraw(); } return; }
    if (REC.tok !== tok || REC.who !== p || REC.cancel) {   // cancelled while asking
      st.getTracks().forEach(t => t.stop());
      if (REC.tok === tok) { REC.who = ''; redraw(); }
      return;
    }
    const mime = RMIME.find(m => { try { return MediaRecorder.isTypeSupported(m); } catch (e) { return false; } }) || '';
    let mr;
    try { mr = new MediaRecorder(st, mime ? { mimeType: mime, audioBitsPerSecond: 32000 } : {}); }
    catch (e) { st.getTracks().forEach(t => t.stop()); REC.who = ''; say('Ovoz yozib bo‘lmadi'); redraw(); return; }
    REC.mr = mr; REC.stream = st; REC.t0 = Date.now();
    mr.ondataavailable = e => { if (e.data && e.data.size) REC.chunks.push(e.data); };
    mr.onstop = () => recEnd(mr.mimeType || mime);
    mr.start(1000);
    REC.timer = setInterval(() => {
      const s = (Date.now() - REC.t0) / 1000, t = $id(REC.who + 'RecT');
      if (t) t.textContent = mmss(s);
      if (s >= 180) recStop(false);
    }, 250);
    redraw();
  }
  function recStop(cancel) {
    if (!REC.who) return;
    if (!REC.mr) { REC.cancel = true; if (cancel) { const r = REC.redraw; REC.who = ''; if (r) r(); } return; }   // still asking for the microphone
    REC.cancel = !!cancel;
    clearInterval(REC.timer);
    try { if (REC.mr.state !== 'inactive') REC.mr.stop(); else recEnd(REC.mr.mimeType); } catch (e) { recEnd(''); }
  }
  async function recEnd(type) {
    const st = REC.stream, secs = (Date.now() - REC.t0) / 1000, chunks = REC.chunks, done = REC.done, redraw = REC.redraw, cancel = REC.cancel;
    clearInterval(REC.timer);
    if (st) st.getTracks().forEach(t => t.stop());   // the microphone is free again
    Object.assign(REC, { who: '', mr: null, stream: null, chunks: [], done: null, redraw: null, t0: 0 });
    const back = () => { if (redraw) redraw(); };
    if (cancel || !chunks.length) return back();
    if (secs < 1) { say('Juda qisqa: qayta yozing'); return back(); }
    type = String(type || chunks[0].type || 'audio/webm').toLowerCase();
    const raw = new Blob(chunks, { type });
    let file = raw, mime = type.split(';')[0];
    if (/webm/.test(type)) {
      try { const o = toOgg(new Uint8Array(await raw.arrayBuffer())); if (o) { file = new Blob([o], { type: 'audio/ogg' }); mime = 'audio/ogg'; } } catch (e) {}
    }
    const b64 = await new Promise(res => { const r = new FileReader(); r.onload = () => { const s = String(r.result || ''); res(s.slice(s.indexOf(',') + 1)); }; r.onerror = () => res(''); r.readAsDataURL(file); });
    if (!b64) { say('Ovozni o‘qib bo‘lmadi'); return back(); }
    if (b64.length > 4e6) { say('Ovoz juda uzun: qisqaroq yozing'); return back(); }
    done({ b64, mime, url: URL.createObjectURL(file), secs });   // he hears exactly the file the student will get
  }
  let CRCT = null;
  function crc32(b) {   // Ogg's CRC: polynomial 0x04C11DB7, start 0, not reflected
    if (!CRCT) {
      CRCT = new Uint32Array(256);
      for (let i = 0; i < 256; i++) { let r = i << 24; for (let k = 0; k < 8; k++) r = r & 0x80000000 ? (r << 1) ^ 0x04C11DB7 : r << 1; CRCT[i] = r >>> 0; }
    }
    let c = 0;
    for (let i = 0; i < b.length; i++) c = ((c << 8) ^ CRCT[((c >>> 24) ^ b[i]) & 255]) >>> 0;
    return c;
  }
  const opusLen = x => {   // the 48 kHz samples in one Opus packet (RFC 6716 §3.1)
    const c = x[0] >> 3, k = x[0] & 3, fs = c < 12 ? [480, 960, 1920, 2880][c & 3] : c < 16 ? (c & 1 ? 960 : 480) : [120, 240, 480, 960][c & 3];
    return fs * (k === 0 ? 1 : k === 3 ? (x.length > 1 ? x[1] & 63 : 0) : 2);
  };
  function toOgg(u) {   // WebM with one Opus track → Ogg Opus, packet for packet; null when the file is not like that
    const n = u.length, T = [], pk = [];
    const vint = (p, isId) => {   // an EBML number: the element ID (marker kept) or a size (all value bits 1 = unknown size)
      const b = u[p];
      if (!b) throw new Error('vint');
      let l = 1, m = 0x80;
      while (!(b & m)) { l++; m >>= 1; }
      if (p + l > n) throw new Error('end');
      let v = isId ? b : b & (m - 1), all = !isId && (b & (m - 1)) === m - 1;
      for (let i = 1; i < l; i++) { v = v * 256 + u[p + i]; if (u[p + i] !== 255) all = false; }
      return { v, l, all };
    };
    const uint = (a, b) => { let v = 0; for (let i = a; i < b; i++) v = v * 256 + u[i]; return v; };
    const MASTER = [0x18538067, 0x1F43B675, 0x1654AE6B, 0xAE, 0xE1, 0xA0];   // Segment, Cluster, Tracks, TrackEntry, Audio, BlockGroup: read inside
    let opus = null, p = 0;
    try {
      while (p < n) {
        let id, sz;
        try { id = vint(p, true); sz = vint(p + id.l, false); } catch (e) { break; }   // the end of the recording
        const d = p + id.l + sz.l;
        if (MASTER.includes(id.v)) { if (id.v === 0xAE) T.push({ num: 0, codec: '', priv: null, ch: 1 }); p = d; continue; }
        if (sz.all) return null;   // any other element of unknown size cannot be stepped over
        const e = d + sz.v, t = T[T.length - 1];
        if (e > n) break;          // cut short at the very end
        if (id.v === 0xD7 && t) t.num = uint(d, e);
        else if (id.v === 0x86 && t) t.codec = String.fromCharCode.apply(null, u.subarray(d, e));
        else if (id.v === 0x63A2 && t) t.priv = u.slice(d, e);
        else if (id.v === 0x9F && t) t.ch = uint(d, e);
        else if (id.v === 0xA3 || id.v === 0xA1) {   // SimpleBlock / Block: track, time (2 bytes), flags, the Opus packet
          if (!opus) opus = T.find(x => x.codec === 'A_OPUS') || null;
          if (!opus) return null;
          const tn = vint(d, false), h = d + tn.l;
          if (tn.v === opus.num && h + 3 <= e) {
            if ((u[h + 2] >> 1) & 3) return null;   // laced frames: Chrome does not write them for audio
            if (h + 3 < e) pk.push(u.subarray(h + 3, e));
          }
        }
        p = e;
      }
    } catch (e) { return null; }
    if (!opus || !pk.length) return null;
    const enc = s => new TextEncoder().encode(s);
    let head = opus.priv && opus.priv.length >= 19 && String.fromCharCode.apply(null, opus.priv.subarray(0, 8)) === 'OpusHead' ? opus.priv : null;
    if (!head) {   // no OpusHead in the file: the standard one (pre-skip 0, 48 kHz, no gain, mono or stereo)
      if (opus.ch < 1 || opus.ch > 2) return null;
      head = new Uint8Array(19); head.set(enc('OpusHead')); head[8] = 1; head[9] = opus.ch;
      new DataView(head.buffer).setUint32(12, 48000, true);
    }
    const ven = enc('EDUNEST'), tags = new Uint8Array(16 + ven.length);
    tags.set(enc('OpusTags')); new DataView(tags.buffer).setUint32(8, ven.length, true); tags.set(ven, 12);   // and no comments
    const out = [], serial = (Math.random() * 4294967295) >>> 0;
    let seq = 0;
    const page = (list, gran, flag) => {
      const lace = [];
      for (const x of list) { let l = x.length; while (l >= 255) { lace.push(255); l -= 255; } lace.push(l); }
      const size = list.reduce((s, x) => s + x.length, 0), g = new Uint8Array(27 + lace.length + size), dv = new DataView(g.buffer);
      g.set([79, 103, 103, 83]); g[5] = flag;   // "OggS", version 0, 2 = first page, 4 = last page
      dv.setUint32(6, gran % 4294967296, true); dv.setUint32(10, Math.floor(gran / 4294967296), true);
      dv.setUint32(14, serial, true); dv.setUint32(18, seq++, true);
      g[26] = lace.length; g.set(lace, 27);
      let o = 27 + lace.length;
      for (const x of list) { g.set(x, o); o += x.length; }
      dv.setUint32(22, crc32(g), true);
      out.push(g);
    };
    page([head], 0, 2);
    page([tags], 0, 0);
    let gran = 0, cur = [], lc = 0;
    for (const x of pk) {
      const nl = Math.floor(x.length / 255) + 1;
      if (cur.length && (lc + nl > 255 || cur.length >= 50)) { page(cur, gran, 0); cur = []; lc = 0; }
      cur.push(x); lc += nl; gran += opusLen(x);
    }
    page(cur, gran, 4);
    const all = new Uint8Array(out.reduce((s, g) => s + g.length, 0));
    let o = 0;
    for (const g of out) { all.set(g, o); o += g.length; }
    return all;
  }

  function css() {
    if ($id('tbCss')) return;
    const s = document.createElement('style');
    s.id = 'tbCss';
    s.textContent = [
      '#tbCard{grid-column:1/-1}#tbCard h3{flex-wrap:wrap;row-gap:4px}#tbCard h3 small{font-size:13px;font-weight:600;color:var(--mute)}#tbCard p{margin:6px 0}',
      '.tb-box{background:var(--paper);border:1px solid var(--line);border-radius:14px;padding:12px 14px;margin:12px 0}',
      '.tb-row{display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin:10px 0}.tb-row.tb-sm{gap:6px;font-size:14px}',
      '.tb-ol{margin:6px 0 4px 20px;padding:0}.tb-ol li{margin:4px 0}',
      '.tb-reach{font-size:14.5px;color:var(--head);display:grid;gap:4px;margin-top:6px}',
      '.tb-who{font-size:14px;margin:6px 0 4px}.tb-who p{margin:6px 0;color:var(--head)}',
      '.tb-seg{display:flex;flex-wrap:wrap;gap:4px;width:100%;margin:14px 0 12px;box-sizing:border-box}.tb-seg button{flex:1 1 12%;padding:9px 4px;min-width:0;white-space:nowrap}',
      '@media(max-width:600px){.tb-seg button{flex-basis:22%}}',
      '.tb-ch,.tb-tone{margin:8px 0}',
      '.tb-prev{background:var(--paper);border:1px solid var(--line);border-radius:12px;padding:10px 12px;font-size:14.5px;color:var(--head);white-space:pre-wrap;margin:8px 0;text-align:left;overflow-wrap:anywhere}',
      '.tb-fake{display:block;margin-top:8px;text-align:center;border-radius:8px;padding:7px;background:var(--card);border:1px solid var(--line);font-weight:700;font-size:13.5px;white-space:normal}',
      '.tb-prev blockquote{margin:8px 0;padding:4px 0 4px 10px;border-left:3px solid var(--line)}',
      '.tbk-h{display:flex;align-items:baseline;gap:8px;flex-wrap:wrap}.tbk-h b{font-size:16.5px;color:var(--head)}.tbk-h small{color:var(--mute);font-weight:600;font-size:13.5px}',
      '.tbk-s{margin-left:auto;font-size:13px;font-weight:700;color:var(--mute)}.tbk-s.on{color:var(--green)}.tbk .tb-ol a{color:var(--head)}.tbk .lnk{font-weight:600;color:var(--mute);text-decoration:underline;text-underline-offset:3px;min-height:40px}.tbk-in{flex:1 1 220px;min-width:0}.tbk-pic{display:block;width:100%;max-width:340px;height:auto;border-radius:10px;margin:0 0 8px}',
      '.tb-list{max-height:360px;overflow-y:auto;border:1px solid var(--line);border-radius:14px;background:var(--card)}',
      '.tb-li{display:flex;align-items:center;gap:10px;padding:10px 12px;border-bottom:1px solid var(--line);font-size:14.5px}.tb-li:last-child{border-bottom:0}',
      'label.tb-li{cursor:pointer}.tb-li.off{opacity:.55;cursor:default}',
      '.tb-li input{width:20px;height:20px;accent-color:var(--red);flex:none;margin:0}',
      '.tb-n{flex:1;min-width:0;font-weight:700;color:var(--head);overflow-wrap:anywhere}.tb-n small{font-weight:600}.tb-r{font-weight:600}',
      '.tb-li small{color:var(--mute);font-weight:600;white-space:nowrap}.tb-li .tb-n small{white-space:normal}.tb-g{color:var(--green)!important}.tb-t{min-width:44px}',
      '.tb-li .btn{min-height:40px;padding:6px 12px;font-size:14px;flex:none}',
      '.tb-big{font-size:20px;font-weight:800;color:var(--head)}.tb-ul{margin:4px 0 0 18px;padding:0;font-size:14px}',
      '.tb-ck{display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin:10px 0;color:var(--head);font-weight:600;font-size:15px}',
      '.tb-ck input[type=checkbox]{width:20px;height:20px;accent-color:var(--red);margin:0;flex:none}',
      '.tb-ck>span{flex:1;min-width:0}.tb-ck small{display:block;font-weight:500;color:var(--mute);font-size:13px;margin-top:1px}',
      '.tb-sub{margin-left:10px;padding-left:12px;border-left:3px solid var(--line)}.tb-sub2{margin-left:30px}.tb-sub2 .tb-ck{margin-top:-4px}',
      '.tb-sel{border:1.5px solid var(--line);border-radius:10px;padding:6px 8px;font:inherit;background:var(--card);color:var(--ink)}',
      '.tb-det{margin:10px 0}.tb-det summary{cursor:pointer;font-weight:700;color:var(--head);padding:6px 0}',
      '.tb-tl{display:block;font-weight:700;color:var(--head);margin:10px 0 4px;font-size:14px}',
      '.tb-det textarea{width:100%;box-sizing:border-box;min-height:72px;border:1.5px solid var(--line);border-radius:12px;padding:10px;font:inherit;font-size:15px;background:var(--card);color:var(--ink);resize:vertical}',
      '.tb-lbl{font-size:12.5px;letter-spacing:.05em;text-transform:uppercase;color:var(--mute);font-weight:700;margin:14px 0 4px}',
      '.tb-in{border:1.5px solid var(--line);border-radius:12px;padding:10px 12px;font:inherit;font-size:16px;background:var(--card);color:var(--ink);box-sizing:border-box;min-height:44px;max-width:100%}',
      '.tb-ta{display:block;width:100%;box-sizing:border-box;min-height:96px;border:1.5px solid var(--line);border-radius:12px;padding:10px 12px;font:inherit;font-size:16px;background:var(--card);color:var(--ink);resize:vertical;margin:8px 0 0}',
      '.tb-cnt{text-align:right;font-size:12.5px;color:var(--mute);margin-top:3px}.tb-cnt.bad{color:var(--red);font-weight:700}',
      '.tb-ph{margin:10px 0;display:flex;align-items:center;gap:10px;flex-wrap:wrap}.tb-ph img{max-width:100%;max-height:200px;border-radius:12px;border:1px solid var(--line)}',
      '.tb-pvi{display:block;max-width:100%;max-height:160px;border-radius:10px;margin-bottom:8px}.tb-pvv{font-weight:700;margin-bottom:6px}',
      '.tb-rec{display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin:10px 0}.tb-rec audio{max-width:100%;height:40px}',
      '.tb-rec.on b{font-variant-numeric:tabular-nums;font-size:18px;color:var(--head)}',
      '.tb-dot{width:12px;height:12px;border-radius:50%;background:var(--red);animation:tbBlink 1s infinite}@keyframes tbBlink{50%{opacity:.25}}',
      '.tb-demo{background:var(--card);border:1px solid var(--line);border-left:5px solid #F2B705;border-radius:12px;padding:10px 12px;font-weight:600;font-size:14px;color:var(--head);margin:4px 0 12px}',
      '.tbav-i{width:100%;background:none;border:0;border-bottom:1px solid var(--line);text-align:left;font:inherit;color:inherit;cursor:pointer}',
      '.tbav-i .ailv{width:46px;height:46px;font-size:14px}.tb-li .ailv small{color:#fff;font-size:10.5px}.tbav-i .tb-n small{display:block;color:var(--mute)}',
      '.tbav-h{margin:10px 0 4px}.tbav-h b{font-size:18px;color:var(--head)}.tbav-h small{display:block;color:var(--mute);font-weight:600;margin-top:2px}',
      '.tbav-f .tb-in{width:100%}',
      'html.tbpg-on,html.tbpg-on body{overflow:hidden!important}',
      '#tbPg{position:fixed;left:0;right:0;bottom:0;height:100%;z-index:89;display:flex;flex-direction:column;background:var(--paper);color:var(--ink);padding:var(--tga-top,0px) 0 var(--tga-bot,0px);box-sizing:border-box}',
      '.tbpg-bar{flex:none;display:flex;align-items:center;gap:10px;padding:8px 10px 8px 16px;background:var(--card);border-bottom:1px solid var(--line)}',
      '.tbpg-bar b{flex:1;min-width:0;font-size:17px;color:var(--head)}',
      '.tbpg-x{flex:none;width:44px;height:44px;border-radius:12px;border:1px solid var(--line);background:var(--paper);color:var(--head);font-size:18px;cursor:pointer}',
      '.tbpg-body{flex:1;min-height:0;overflow-y:auto;-webkit-overflow-scrolling:touch;overscroll-behavior:contain}',
      '.tbpg-in{max-width:640px;margin:0 auto;padding:14px 14px 28px;box-sizing:border-box}',
      '.tbpg-h{margin:4px 0 2px;font-size:22px;color:var(--head)}',
      '.tbpg-msg{text-align:center;padding:36px 10px}.tbpg-ic{font-size:44px;margin-bottom:8px}',
      '.tbpg-save{position:sticky;bottom:0;background:var(--paper);padding:10px 0 4px}.tbpg-save .btn{width:100%}',
      '.tbm-sec{background:var(--card);border:1px solid var(--line);border-radius:16px;padding:12px 14px;margin:12px 0}',
      '.tbm-sec h4,.tbw-sec h4{margin:0 0 6px;font-size:12.5px;letter-spacing:.05em;text-transform:uppercase;color:var(--mute)}',
      '.tbm-ck{display:flex;gap:12px;align-items:flex-start;padding:9px 0;border-bottom:1px solid var(--line);cursor:pointer}.tbm-ck:last-of-type{border-bottom:0}',
      '.tbm-ck input{width:22px;height:22px;accent-color:var(--red);flex:none;margin:1px 0 0}',
      '.tbm-ck span{display:block;min-width:0}.tbm-ck b{display:block;color:var(--head);font-size:15.5px}.tbm-ck small{display:block;color:var(--mute);font-size:13.5px;margin-top:2px}',
      '.tbm-row{display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin:10px 0 4px}.tbm-row label{font-weight:700;color:var(--head)}',
      '.tbm-days{display:flex;gap:6px;flex-wrap:wrap;margin:8px 0 2px}.tbm-days .gchip{min-width:44px}',
      '.tbm-row.off,.tbm-days.off{opacity:.45;pointer-events:none}',
      '.tbw-top{display:flex;align-items:center;gap:10px;font-size:14px;color:var(--mute);margin:2px 0 12px}.tbw-top .tbw-bar{flex:1}',
      '.tbw-bar{height:8px;border-radius:8px;background:var(--line);overflow:hidden;margin:4px 0}.tbw-bar i{display:block;height:100%;background:var(--green);border-radius:8px}',
      '.tbw-card{background:var(--card);border:1px solid var(--line);border-radius:18px;padding:16px;text-align:center}',
      '.tbw-meta{display:flex;justify-content:space-between;align-items:center;font-size:13px;color:var(--mute);margin-bottom:8px}',
      '.tbw-ph{font-size:28px;font-weight:800;color:var(--head);line-height:1.2;overflow-wrap:anywhere}.tbw-ty{color:var(--mute);font-size:14px;margin-top:4px}',
      '.tbw-show{margin-top:16px;width:100%}.tbw-tr{font-size:20px;font-weight:700;color:var(--red);margin-top:12px}.tbw-df{font-size:15px;margin-top:6px;line-height:1.45}',
      '.tbw-sec{text-align:left;margin-top:14px;border-top:1px solid var(--line);padding-top:10px}',
      '.tbw-ex{margin:8px 0;line-height:1.5}.tbw-ex small{display:block;color:var(--mute);font-size:13.5px}',
      '.tbw-q{margin:4px 0;font-weight:700;color:var(--head)}.tbw-a{margin:6px 0;line-height:1.55;background:var(--paper);border-radius:12px;padding:10px 12px}',
      '.tbw-ex b,.tbw-a b,.tbw-q b{color:var(--red)}',
      '.tbw-btns{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:12px}.tbw-help{font-size:13px;margin-top:12px}',
      '.tbw-list{background:var(--card);border:1px solid var(--line);border-radius:14px}',
      '.tbw-li{display:flex;gap:10px;align-items:center;padding:10px 12px;border-bottom:1px solid var(--line);font-size:14.5px}.tbw-li:last-child{border-bottom:0}',
      '.tbw-li b{color:var(--head)}.tbw-li span{flex:1;color:var(--mute)}.tbw-li small{white-space:nowrap}',
      '.tbq-seg{display:grid;grid-template-columns:repeat(4,1fr);gap:4px;width:100%;box-sizing:border-box;margin:0 0 12px}.tbq-seg button{padding:9px 2px;min-width:0;font-size:14px}',
      '.tbq-card{background:var(--card);border:1px solid var(--line);border-radius:16px;padding:12px 14px;margin:10px 0}',
      '.tbq-card h4{margin:0 0 8px;color:var(--head);font-size:16px}.tbq-card h4 small{font-weight:600;color:var(--mute);font-size:13px}',
      '.tbq-card p{margin:6px 0;font-size:14.5px;line-height:1.45}',
      '.tbq-kp{display:grid;grid-template-columns:repeat(auto-fit,minmax(120px,1fr));gap:8px;margin:6px 0}',
      '.tbq-kp div{background:var(--paper);border-radius:12px;padding:8px 10px}.tbq-kp b{display:block;font-size:19px;color:var(--head)}.tbq-kp small{display:block;font-size:12.5px;color:var(--mute)}',
      '.tbq-find{display:flex;gap:8px;margin:0 0 10px}.tbq-find .tb-in{flex:1;min-width:0}',
      '.tbq-st{width:100%;background:none;border:0;border-bottom:1px solid var(--line);text-align:left;font:inherit;color:inherit;cursor:pointer}',
      '.tbq-note{border-bottom:1px solid var(--line);padding:6px 0}.tbq-note p{margin:0;white-space:pre-wrap}.tbq-note small{color:var(--mute)}',
      '.tbq-r small{color:var(--mute)}',
    ].join('');
    document.head.appendChild(s);
  }

  addEventListener('hashchange', watch);
  watch();
  if (page) openPage(page);
})();
