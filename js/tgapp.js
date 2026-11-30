/* EDUNEST Multi-Level · Telegram Mini App (bot @edunest_sefr_bot) · since 1 Dec 2026
   Its own small file (site: js/tgapp.js, loaded just before js/app.js; source: platform/tgapp.js). It talks only to its own
   server function `tgapp` (supabase/functions/tgapp) and never changes how the platform itself works.
   1. Ustoz paneli → Sozlamalar gets a "Telegram Mini App" card under the "Telegram bot" card. The teacher pastes the bot's token
      there HIMSELF: it goes straight to the server function and is kept only in the database, never in the site or a chat. */
(function () {
  'use strict';
  const API = 'https://tuffyskazbkbezsghgtk.supabase.co/functions/v1/tgapp';
  const TKEY = 'edunest_mlb:t';   // the teacher password js/app.js keeps for this tab (sessionStorage)
  const $id = id => document.getElementById(id);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const say = m => { const t = $id('toast'); if (!t) return; t.textContent = m; t.classList.add('show'); clearTimeout(t._t); t._t = setTimeout(() => t.classList.remove('show'), 2600); };
  const post = async body => (await fetch(API, { method: 'POST', body: JSON.stringify(body) })).json();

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
    let key = null;
    try { key = sessionStorage.getItem(TKEY); } catch (e) {}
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

  /* the settings tab is drawn by js/app.js; the card is added whenever it appears */
  let q = 0;
  new MutationObserver(() => { if (!q) { q = 1; requestAnimationFrame(() => { q = 0; card(); }); } }).observe(document.body, { childList: true, subtree: true });
})();
