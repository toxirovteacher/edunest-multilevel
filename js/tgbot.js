/* EDUNEST Multi-Level · "Telegram xabarlar" card · Telegram bot features, phase 1 (09.12.2026) · owner: ML - TEACHER PANEL (session 3)
   Its own small file (site: js/tgbot.js; source: platform/tgbot.js), loaded after js/app.js on index.html only. It talks only to its
   own server function `tgbot` (supabase/functions/tgbot) and changes nothing else on the page.
   Ustoz paneli → Sozlamalar gets one full-width card at the end of the settings:
   - the teacher's own Telegram: connect it inside the Mini App (@edunest_sefr_bot → «Platforma» → Ustoz → Sozlamalar), a test
     report, disconnect; who the bot can reach per group, "Qayta tekshirish", and the list of students it cannot reach;
   - four parts: Eslatma (a reminder to the ticked students, then "Yetkazildi X / Y" and why the others failed), Mocklar (the last
     24 hours, "Tabriklash"), Sozlash (switches, report hour, quiet hours, daily limit, the texts), Jurnal (the last 40 messages).
   The teacher's Telegram buttons open a part with ?tb=rem|mocks|set (after he signs in it goes to Sozlamalar by itself).
   Cheap: it watches the page only while the address is a teacher page or such a link is waiting. */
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
  const say = m => { const t = $id('toast'); if (!t) return; t.textContent = m; t.classList.add('show'); clearTimeout(t._t); t._t = setTimeout(() => t.classList.remove('show'), 3200); };
  const ask = (html, yes, f) => {             // the panel's own window when it is there
    if (typeof window.modal === 'function') window.modal(html, [{ t: 'Bekor qilish' }, { t: yes, cls: 'red', f }]);
    else if (window.confirm(html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim())) f();
  };
  async function post(body) {
    const k = key();
    if (!k) return { ok: false, error: 'wrong teacher key' };
    try { return await (await fetch(API, { method: 'POST', body: JSON.stringify(Object.assign({ key: k }, body)) })).json(); } catch (e) { return null; }
  }
  const TZ = 5 * 3600e3, pad = n => String(n).padStart(2, '0');   // Tashkent time, as the server counts it
  const iso = ms => new Date(ms + TZ).toISOString();
  const when = ms => !Number.isFinite(ms) ? '' : (iso(ms).slice(0, 10) === iso(Date.now()).slice(0, 10) ? '' : iso(ms).slice(8, 10) + '.' + iso(ms).slice(5, 7) + ' ') + iso(ms).slice(11, 16);
  const first = n => String(n || '').trim().split(/\s+/)[0] || '';
  const fillT = (tpl, v) => String(tpl || '').replace(/\{(ism|kun|test|natija)\}/g, (m, k) => (v[k] != null ? v[k] : m));
  const WHY = { unlinked: 'Telegram ulanmagan', limit: 'bugungi limit tugagan', blocked: 'botni bloklagan', no: 'botni ochmagan («Start» bosmagan)',
    gone: 'Telegram akkaunti o‘chirilgan', busy: 'Telegram band edi', net: 'aloqa xatosi', err: 'Telegram xatosi', old: '12 soatdan eskirgan',
    off: 'o‘chirilgan', noteacher: 'Telegram’ingiz ulanmagan' };
  const KIND = { s1: 'Natija → o‘quvchiga', t2: 'Mock xabari → sizga', t1: 'Kechki hisobot → sizga', rem: 'Eslatma', cong: 'Tabrik',
    hello: 'Ulanish xabari → sizga', test: 'Sinov hisoboti → sizga' };
  const E = { 'wrong teacher key': 'Ustoz paroli o‘zgargan. Chiqib, qayta kiring.', quiet: 'Hozir tinch soat: o‘quvchilarga xabar yuborilmaydi.',
    none: 'Hech kim belgilanmagan', 'no bot': 'Mini App boti ulanmagan', noteacher: 'Avval Telegram’ingizni ulang',
    init: 'Telegram ma’lumotini tekshirib bo‘lmadi. Mini App’ni yopib, @edunest_sefr_bot dagi «Platforma» tugmasi bilan qayta oching.',
    done: 'Bu natija uchun tabrik allaqachon yuborilgan', bad: 'Natija topilmadi', server: 'Serverda xatolik. Birozdan keyin qayta urining.' };
  const err = j => (!j ? 'Internet yo‘q. Qayta urining.' : E[j.error] || WHY[j.error] || 'Bo‘lmadi. Qayta urining.');

  const TABS = [['rem', 'Eslatma'], ['mocks', 'Mocklar'], ['set', 'Sozlash'], ['log', 'Jurnal']];
  let want = '';                              // ?tb=: the part a Telegram button asked for, until it has been shown once
  try { const t = new URLSearchParams(location.search).get('tb') || ''; if (TABS.some(x => x[0] === t)) want = t; } catch (e) {}
  let S = null, at = 0, tab = 'rem', who = false, busy = false, probing = false, autoP = false, wantScroll = false;
  const R = { g: '', f: '3', tone: 'gentle', ticked: null, last: null };   // the reminder part

  /* ---------- when to draw the card ---------- */
  let mo = null, q = 0;
  const sched = () => { if (!q) { q = 1; setTimeout(() => { q = 0; check(); }, 0); } };   // once per change, after the panel has drawn
  function watch() {
    const on = location.hash.indexOf('#/teacher') === 0 || !!want;
    if (on && !mo) { mo = new MutationObserver(sched); mo.observe(VIEW, { childList: true, subtree: true }); }
    else if (!on && mo) { mo.disconnect(); mo = null; }
    if (on) sched();
  }
  function check() {
    if (!key()) return;
    const h = location.hash;
    if (want && /^#\/teacher(\/students)?\/?$/.test(h)) { location.hash = '#/teacher/settings'; return; }   // just signed in from a Telegram button
    if (h.indexOf('#/teacher/settings') === 0) mount();
  }
  function dropTb() {
    try { const u = new URL(location.href); if (!u.searchParams.has('tb')) return; u.searchParams.delete('tb'); history.replaceState(history.state, '', u.pathname + u.search + u.hash); } catch (e) {}
  }
  addEventListener('hashchange', watch);
  watch();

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
    if (S) draw(); else $id('tbBody').innerHTML = '<div class="loading"><div class="spin"></div>Yuklanmoqda…</div>';
    load();
  }
  async function load() {
    const j = await post({ action: 'status' });
    if (!$id('tbBody')) return;
    if (!j || !j.ok) {
      if (S) { say(err(j)); return; }
      $id('tbBody').innerHTML = '<p class="lerr">' + esc(err(j)) + '</p><div class="tb-row"><button class="btn ghost" id="tbRe">Qayta urinish</button></div>';
      $id('tbRe').onclick = () => { $id('tbBody').innerHTML = '<div class="loading"><div class="spin"></div>Yuklanmoqda…</div>'; load(); };
      return;
    }
    S = j; at = Date.now();
    const gs = S.groups.filter(g => g.n);
    if (!gs.some(g => g.g === R.g)) { R.g = gs.length ? gs[0].g : ''; R.ticked = null; }
    draw();
    if (wantScroll) { wantScroll = false; const c = $id('tbCard'); if (c) c.scrollIntoView({ block: 'start', behavior: 'smooth' }); }
    if (!autoP && S.ready && S.groups.some(g => g.unknown)) { autoP = true; probe(true); }   // once per tab: who has never been checked
  }

  /* ---------- drawing ---------- */
  function draw() {
    const b = $id('tbBody');
    if (!b || !S) return;
    const bn = $id('tbBot');
    if (bn) bn.textContent = S.bot ? '@' + S.bot + ' orqali' : '';
    b.innerHTML = head() + '<div class="seg tb-seg" role="tablist">' +
      TABS.map(([k, t]) => `<button role="tab" data-tbtab="${k}" class="${k === tab ? 'on' : ''}" aria-selected="${k === tab}">${t}</button>`).join('') +
      '</div><div id="tbPane">' + pane() + '</div>';
    const on = (id, f) => { const e = $id(id); if (e) e.onclick = f; };
    on('tbConn', connect); on('tbTest', test); on('tbOff', off); on('tbProbe', probe);
    on('tbWho', () => { who = !who; draw(); });
    document.querySelectorAll('#tbCard [data-tbtab]').forEach(x => { x.onclick = () => { tab = x.dataset.tbtab; draw(); if (Date.now() - at > 30000) load(); }; });
    bindPane();
  }
  const initData = () => { try { const L = JSON.parse(ss(TP) || 'null'); return L && typeof L.tgWebAppData === 'string' ? L.tgWebAppData : ''; } catch (e) { return ''; } };
  function head() {
    if (!S.ready) return '<p class="lerr">Mini App boti ulanmagan: avval «Telegram Mini App» kartasida botni ulang.</p>';
    const bot = esc(S.bot || 'edunest_sefr_bot'), T = S.teacher;
    let h = '<div class="tb-box">';
    if (T.on) h += `<p><b>✅ Telegram’ingiz ulangan${T.first ? ': ' + esc(T.first) : ''}.</b> Kechki hisobot va mock xabarlari shu yerga keladi.</p>` +
      '<div class="tb-row"><button class="btn ghost" id="tbTest">🧪 Sinov hisoboti</button><button class="btn ghost" id="tbOff">Uzish</button></div>';
    else if (initData()) h += '<p><b>Telegram’ingiz hali ulanmagan.</b> Kechki hisobot va mock xabarlari kelishi uchun shu Telegram’ni ulang.</p>' +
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
  const pane = () => (tab === 'mocks' ? paneMocks() : tab === 'set' ? paneSet() : tab === 'log' ? paneLog() : paneRem());
  function drawPane() { const p = $id('tbPane'); if (!p) return; p.innerHTML = pane(); bindPane(); }
  function bindPane() {
    const all = sel => document.querySelectorAll('#tbPane ' + sel);
    if (tab === 'rem') {
      all('[data-tbg]').forEach(b => { b.onclick = () => { R.g = b.dataset.tbg; R.ticked = null; R.last = null; drawPane(); }; });
      all('[data-tbf]').forEach(b => { b.onclick = () => { R.f = b.dataset.tbf; R.ticked = null; drawPane(); }; });
      all('[data-tbt]').forEach(b => { b.onclick = () => { R.tone = b.dataset.tbt; drawPane(); }; });
      all('[data-tbid]').forEach(c => { c.onchange = () => { if (c.checked) R.ticked.add(c.dataset.tbid); else R.ticked.delete(c.dataset.tbid); remCount(); }; });
      const a = $id('tbAll'), n = $id('tbNone'), s = $id('tbSend');
      if (a) a.onclick = () => { remList().filter(x => x.tg).forEach(x => R.ticked.add(x.id)); drawPane(); };
      if (n) n.onclick = () => { R.ticked = new Set(); drawPane(); };
      if (s) s.onclick = sendRem;
    } else if (tab === 'mocks') all('[data-tbcg]').forEach(b => { b.onclick = () => cong(b.dataset.tbcg); });
    else if (tab === 'set') { const s = $id('tbSave'); if (s) s.onclick = save; }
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
    return (S.quiet ? `<p class="lerr">🌙 Hozir tinch soat (${pad(S.cfg.quiet[0])}:00–${pad(S.cfg.quiet[1])}:00): o‘quvchilarga xabar yuborilmaydi.</p>` : '') +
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
      const j = await post({ action: 'remind', ids, tpl: R.tone });
      busy = false;
      if (j && j.ok) { R.last = j; R.ticked = new Set(); say(`Yetkazildi: ${j.sent} / ${j.total}`); drawPane(); load(); }
      else { say(err(j)); drawPane(); }
    });
  }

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
      if (j && j.ok) { m.cg = true; say('Tabrik yuborildi'); drawPane(); load(); } else say(err(j));
    });
  }

  /* ---------- Sozlash ---------- */
  function paneSet() {
    const c = S.cfg, hrs = v => Array.from({ length: 24 }, (_, h) => `<option value="${h}"${h === v ? ' selected' : ''}>${pad(h)}:00</option>`).join('');
    return '<div class="tb-set">' +
      `<label class="tb-ck"><input type="checkbox" id="tbOn"${c.on ? ' checked' : ''}><b>Avtomatik xabarlar</b></label><div class="tb-sub">` +
      `<label class="tb-ck"><input type="checkbox" id="tbS1"${c.s1 ? ' checked' : ''}>O‘quvchiga: mock natijasi (tugatishi bilan)</label>` +
      `<label class="tb-ck"><input type="checkbox" id="tbT2"${c.t2 ? ' checked' : ''}>Menga: o‘quvchi mockni tugatdi</label>` +
      `<label class="tb-ck"><input type="checkbox" id="tbRep"${c.report ? ' checked' : ''}>Menga: kechki hisobot, soat <select id="tbHour" class="tb-sel">${hrs(c.hour)}</select></label></div>` +
      `<label class="tb-ck">Tinch soatlar: <select id="tbQ1" class="tb-sel">${hrs(c.quiet[0])}</select> dan <select id="tbQ2" class="tb-sel">${hrs(c.quiet[1])}</select> gacha</label>` +
      '<p class="muted">Tinch soatlarda o‘quvchilarga hech narsa yuborilmaydi: mock natijasi ertalab boradi (12 soatdan eskisi bormaydi), eslatmani esa yuborib bo‘lmaydi. ' +
      'Sizga keladigan mock xabari bu vaqtda ovozsiz keladi.</p>' +
      `<label class="tb-ck">Bir o‘quvchiga kuniga ko‘pi bilan <select id="tbLim" class="tb-sel">${Array.from({ length: 10 }, (_, i) =>
        `<option value="${i + 1}"${i + 1 === c.limit ? ' selected' : ''}>${i + 1}</option>`).join('')}</select> ta xabar</label>` +
      '<details class="tb-det"><summary>Xabar matnlari</summary><p class="muted">{ism} — o‘quvchining ismi · {kun} — necha kun kirmagani · {test} — mock nomi · {natija} — natijasi</p>' +
      `<label class="tb-tl" for="tbGentle">Yumshoq eslatma</label><textarea id="tbGentle" maxlength="600">${esc(c.gentle)}</textarea>` +
      `<label class="tb-tl" for="tbFirm">Qat’iy eslatma</label><textarea id="tbFirm" maxlength="600">${esc(c.firm)}</textarea>` +
      `<label class="tb-tl" for="tbCong">Tabrik</label><textarea id="tbCong" maxlength="600">${esc(c.cong)}</textarea></details>` +
      '<div class="tb-row"><button class="btn red" id="tbSave">Saqlash</button></div></div>';
  }
  async function save() {
    if (busy) return;
    const v = id => $id(id), n = id => parseInt(v(id).value, 10);
    const cfg = { on: v('tbOn').checked, s1: v('tbS1').checked, t2: v('tbT2').checked, report: v('tbRep').checked, hour: n('tbHour'),
      quiet: [n('tbQ1'), n('tbQ2')], limit: n('tbLim'), gentle: v('tbGentle').value, firm: v('tbFirm').value, cong: v('tbCong').value };
    busy = true; v('tbSave').disabled = true;
    const j = await post({ action: 'save', cfg });
    busy = false;
    if ($id('tbSave')) $id('tbSave').disabled = false;
    if (j && j.ok) { S.cfg = j.cfg; say('Saqlandi'); load(); } else say(err(j));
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
    ask('<h3>Telegram’ingizni uzasizmi?</h3><p class="muted" style="margin-top:6px">Kechki hisobot va mock xabarlari kelmay qo‘yadi. Keyin yana ulash mumkin.</p>', 'Uzish', async () => {
      const j = await post({ action: 'disconnect' });
      if (j && j.ok) { say('Uzildi'); load(); } else say(err(j));
    });
  }
  async function probe(auto) {   // getChat for every linked student: the students see nothing
    if (probing) return;
    probing = true;
    if ($id('tbCard')) draw();
    const j = await post({ action: 'probe' });
    probing = false;
    if (j && j.ok) { if (auto !== true) say(`Tekshirildi: ${j.probe.ok} ta o‘quvchiga yeta oladi, ${j.probe.no + j.probe.blocked} tasiga yo‘q`); load(); }
    else { if (auto !== true) say(err(j)); draw(); }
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
      '.tb-seg{display:flex;width:100%;margin:14px 0 12px;box-sizing:border-box}.tb-seg button{flex:1;padding:9px 6px}',
      '.tb-ch,.tb-tone{margin:8px 0}',
      '.tb-prev{background:var(--paper);border:1px solid var(--line);border-radius:12px;padding:10px 12px;font-size:14.5px;color:var(--head);white-space:pre-wrap;margin:8px 0;text-align:left}',
      '.tb-fake{display:block;margin-top:8px;text-align:center;border-radius:8px;padding:7px;background:var(--card);border:1px solid var(--line);font-weight:700;font-size:13.5px;white-space:normal}',
      '.tb-list{max-height:360px;overflow-y:auto;border:1px solid var(--line);border-radius:14px;background:var(--card)}',
      '.tb-li{display:flex;align-items:center;gap:10px;padding:10px 12px;border-bottom:1px solid var(--line);font-size:14.5px}.tb-li:last-child{border-bottom:0}',
      'label.tb-li{cursor:pointer}.tb-li.off{opacity:.55;cursor:default}',
      '.tb-li input{width:20px;height:20px;accent-color:var(--red);flex:none;margin:0}',
      '.tb-n{flex:1;min-width:0;font-weight:700;color:var(--head);overflow-wrap:anywhere}.tb-n small{font-weight:600}.tb-r{font-weight:600}',
      '.tb-li small{color:var(--mute);font-weight:600;white-space:nowrap}.tb-li .tb-n small{white-space:normal}.tb-g{color:var(--green)!important}.tb-t{min-width:44px}',
      '.tb-li .btn{min-height:40px;padding:6px 12px;font-size:14px;flex:none}',
      '.tb-big{font-size:20px;font-weight:800;color:var(--head)}.tb-ul{margin:4px 0 0 18px;padding:0;font-size:14px}',
      '.tb-set .tb-ck{display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin:10px 0;color:var(--head);font-weight:600;font-size:15px}',
      '.tb-set .tb-ck input{width:20px;height:20px;accent-color:var(--red);margin:0}',
      '.tb-sub{margin-left:10px;padding-left:12px;border-left:3px solid var(--line)}',
      '.tb-sel{border:1.5px solid var(--line);border-radius:10px;padding:6px 8px;font:inherit;background:var(--card);color:var(--ink)}',
      '.tb-det{margin:10px 0}.tb-det summary{cursor:pointer;font-weight:700;color:var(--head);padding:6px 0}',
      '.tb-tl{display:block;font-weight:700;color:var(--head);margin:10px 0 4px;font-size:14px}',
      '.tb-det textarea{width:100%;box-sizing:border-box;min-height:72px;border:1.5px solid var(--line);border-radius:12px;padding:10px;font:inherit;font-size:15px;background:var(--card);color:var(--ink);resize:vertical}',
    ].join('');
    document.head.appendChild(s);
  }
})();
