/* Multi-Level Lenta (18.12.2026, his «make the ielts and multi level platform to be equal»): the feed page /feed/ = the IELTS Lenta page
   (IELTS lenta.js of 16.12.2026) with Multi-Level's server (api: mfeed, mlike, mcoms, mcom, mvid) and sign-in (edunest_mlb:session).
   His videos from his own feed bot (Ustoz paneli → «Lenta boti»), newest first, 20 a page, more when the end comes into view. A video plays
   only while 60 % or more is visible, one at a time, muted until a tap; a double tap likes. ❤️ changes at once and goes back if the server
   says no. 💬 opens the comments. A guest reads and watches but cannot like or comment. No Kun savoli and no Mashq tab (IELTS has them):
   Multi-Level's tests are encrypted and checked in the page, so the server has no question to give. Made by make_feed_js.py. */
const CLOUD_URL = "https://tuffyskazbkbezsghgtk.supabase.co/functions/v1/api";
(function () {
  location.replace('../#/'); return;   // Lenta is hidden (body.html LENTA_ON)
  const app = document.getElementById('app');
  let S = null; try { S = JSON.parse(localStorage.getItem('edunest_mlb:session') || 'null'); } catch (e) {}
  if (!S || S.role !== 'student' || !S.id || !S.t) { app.innerHTML = '<div class="ln-box" id="lnOut"><h2>Avval kiring</h2><p>Lentani ko‘rish uchun saytga kiring.</p><a class="ln-btn" href="../#/login">Kirish</a></div>'; return; }
  const GUEST = !!S.guest;
  /* ---------- small helpers ---------- */
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const $ = (s, r) => (r || document).querySelector(s), $$ = (s, r) => [...(r || document).querySelectorAll(s)];
  const sign = o => Object.assign({ id: S.id, t: S.t }, o);
  const get = (action, o) => fetch(CLOUD_URL + '?' + new URLSearchParams(sign(Object.assign({ action }, o)))).then(r => r.json());
  const post = (action, o) => fetch(CLOUD_URL, { method: 'POST', body: JSON.stringify(sign(Object.assign({ action }, o))) }).then(r => r.json());
  const numPid = p => /^\d+$/.test(String(p));
  const ivid = pid => CLOUD_URL + '?' + new URLSearchParams({ action: 'mvid', p: pid, id: S.id, t: S.t });

  /* ---------- the page ---------- */
  app.innerHTML = '<div id="lnFeed" class="ln-feed"><p class="ln-load">Lenta yuklanmoqda…</p></div>'
    + '<div id="lnSheet" class="ln-sheet" role="dialog" aria-modal="true" aria-label="Izohlar" hidden><div class="ln-sh-box">'
    + '<div class="ln-sh-top"><b>Izohlar</b><button type="button" class="ln-sh-x" aria-label="Yopish">×</button></div>'
    + '<ul class="ln-sh-list"></ul><p class="ln-sh-err" role="alert"></p>'
    + '<div class="ln-sh-form"><textarea maxlength="200" rows="2" placeholder="Izoh yozing…" aria-label="Izoh"></textarea>'
    + '<span class="ln-sh-n">0/200</span><button type="button" class="ln-btn ln-sh-send">Yuborish</button></div></div></div>';
  const feed = $('#lnFeed'), sheet = $('#lnSheet');
  let more = false, busy = false, last = 0;
  const TAB = 'feed';
  const POSTS = {};

  /* ---------- the cards ---------- */
  const likeBtn = p => numPid(p.pid) ? `<button type="button" class="ln-like" aria-pressed="${p.liked ? 'true' : 'false'}" aria-label="Yoqdi"><span aria-hidden="true">❤️</span> <b>${+p.likes || 0}</b></button>` : '';
  const comBtn = p => p.kind === 'video' ? `<button type="button" class="ln-comb" aria-label="Izohlar"><span aria-hidden="true">💬</span> <b>${+p.ncom || 0}</b></button>` : '';
  const acts = p => (numPid(p.pid) && !GUEST ? `<div class="ln-acts">${likeBtn(p)}${comBtn(p)}</div>` : '');
  const cap = p => p.cap ? `<p class="ln-cap">${esc(p.cap)}</p>` : '';
  function cardHTML(p) {
    const k = p.kind, open = `<article class="ln-card ln-${esc(k)}" data-kind="${esc(k)}" data-pid="${esc(p.pid)}">`;
    if (k !== 'video') return '';
    {
      const ar = +p.w > 0 && +p.h > 0 ? ` style="aspect-ratio:${+p.w}/${+p.h}"` : '';
      return open + `<div class="ln-media"><video data-pid="${esc(p.pid)}" src="${esc(ivid(p.pid))}" muted playsinline loop preload="none"${ar}></video>`
        + `<button type="button" class="ln-mute" aria-pressed="false" aria-label="Ovozni yoqish"><span aria-hidden="true">🔇</span></button><span class="ln-heart" aria-hidden="true">❤️</span></div>`
        + cap(p) + acts(p) + '</article>';
    }
    return '';
  }

  /* ---------- videos: ≥ 60 % visible plays, one at a time; a tap = sound, a double tap = ❤️ ---------- */
  const SEEN = new Map(); let playing = null, sound = false;
  const vio = new IntersectionObserver(es => { for (const e of es) SEEN.set(e.target, e.intersectionRatio); pick(); }, { threshold: [0, 0.25, 0.5, 0.6, 0.75, 1] });
  function pick() {
    let best = null, br = 0;
    if (TAB === 'feed' && !document.hidden) for (const [v, r] of SEEN) if (v.isConnected && r >= 0.6 && r > br) { best = v; br = r; }
    if (best === playing) return;
    if (playing) try { playing.pause(); } catch (e) {}
    playing = best;
    if (best) { best.muted = !sound; markMute(best); try { const r = best.play(); if (r && r.catch) r.catch(() => {}); } catch (e) {} }
  }
  function markMute(v) { const b = $('.ln-mute', v.closest('.ln-card')); if (!b) return; b.setAttribute('aria-pressed', v.muted ? 'false' : 'true');
    b.setAttribute('aria-label', v.muted ? 'Ovozni yoqish' : 'Ovozni o‘chirish'); b.firstElementChild.textContent = v.muted ? '🔇' : '🔊'; }
  function toggleSound(v) { sound = v.muted; v.muted = !sound; markMute(v); if (v !== playing && !v.muted) { SEEN.set(v, 1); pick(); } }
  document.addEventListener('visibilitychange', pick);

  /* ---------- ❤️ ---------- */
  function setLike(card, on) {
    const p = POSTS[card.dataset.pid], b = $('.ln-like', card); if (!p || !b || !!p.liked === on) return;
    const was = { liked: !!p.liked, likes: +p.likes || 0 };
    p.liked = on; p.likes = Math.max(0, was.likes + (on ? 1 : -1)); drawLike(card);
    post('mlike', { post: p.pid, on }).then(r => { if (!r || !r.ok) throw 0; if (p.liked === on) { p.likes = +r.likes; drawLike(card); } })
      .catch(() => { if (p.liked === on) { p.liked = was.liked; p.likes = was.likes; drawLike(card); } });
  }
  function drawLike(card) { const p = POSTS[card.dataset.pid], b = $('.ln-like', card); if (!p || !b) return; b.setAttribute('aria-pressed', p.liked ? 'true' : 'false'); $('b', b).textContent = +p.likes || 0; }
  function burst(card) { const h = $('.ln-heart', card); if (!h) return; h.classList.remove('on'); void h.offsetWidth; h.classList.add('on'); }

  let tapT = 0;
  feed.addEventListener('click', e => {
    const card = e.target.closest('.ln-card'); if (!card) return;
    if (e.target.closest('.ln-like')) { const p = POSTS[card.dataset.pid]; if (p) setLike(card, !p.liked); return; }
    if (e.target.closest('.ln-comb')) { openSheet(card); return; }
    if (e.target.closest('.ln-mute')) { const v = $('video', card); if (v) toggleSound(v); return; }
    const v = e.target.closest('video');
    if (v) { clearTimeout(tapT); tapT = setTimeout(() => toggleSound(v), 260); }
  });
  feed.addEventListener('dblclick', e => {
    const v = e.target.closest('.ln-media'), card = v && v.closest('.ln-card'); if (!card) return;
    clearTimeout(tapT); e.preventDefault(); burst(card); setLike(card, true);
  });

  /* ---------- the comment sheet ---------- */
  let shCard = null, shOpener = null;
  const ERR = { words: 'Bu so‘z mumkin emas', limit: 'Bugun 10 ta izoh yozdingiz', long: '200 belgidan oshmasin', empty: 'Izoh bo‘sh', guest: 'Mehmonlar izoh yoza olmaydi' };
  const ta = $('textarea', sheet), shN = $('.ln-sh-n', sheet), shErr = $('.ln-sh-err', sheet), shList = $('.ln-sh-list', sheet), shSend = $('.ln-sh-send', sheet);
  const liHTML = c => `<li${c.me ? ' class="me"' : ''}><b>${esc(c.n)}</b> <span>${esc(c.text)}</span></li>`;
  function openSheet(card) {
    shCard = card; shOpener = document.activeElement; shList.innerHTML = '<li class="ln-load">Yuklanmoqda…</li>'; shErr.textContent = ''; ta.value = ''; shN.textContent = '0/200';
    sheet.hidden = false; document.body.classList.add('ln-sheet-open'); ta.focus({ preventScroll: true });
    const pid = card.dataset.pid;
    get('mcoms', { post: pid }).then(r => { if (shCard !== card) return; if (!r || !r.ok) throw 0;
      shList.innerHTML = r.list.length ? r.list.map(liHTML).join('') : '<li class="ln-none">Hali izoh yo‘q. Birinchi bo‘ling!</li>'; })
      .catch(() => { if (shCard === card) shList.innerHTML = '<li class="ln-none">Izohlar ochilmadi. Qayta urinib ko‘ring.</li>'; });
  }
  function closeSheet() { if (sheet.hidden) return; sheet.hidden = true; shCard = null; document.body.classList.remove('ln-sheet-open'); if (shOpener && shOpener.focus) try { shOpener.focus({ preventScroll: true }); } catch (e) {} }
  ta.addEventListener('input', () => { shN.textContent = ta.value.length + '/200'; shErr.textContent = ''; });
  shSend.addEventListener('click', () => {
    const card = shCard, text = ta.value; if (!card || shSend.disabled) return;
    if (!text.trim()) { shErr.textContent = ERR.empty; return; }
    if (text.length > 200) { shErr.textContent = ERR.long; return; }
    shSend.disabled = true;
    post('mcom', { post: card.dataset.pid, text }).then(r => {
      if (!r || !r.ok) { shErr.textContent = ERR[r && r.error] || 'Yuborilmadi. Qayta urinib ko‘ring.'; return; }
      if (shCard !== card) return;
      $$('.ln-none', shList).forEach(x => x.remove());
      shList.insertAdjacentHTML('beforeend', liHTML({ n: 'Siz', text: text.trim().replace(/\s+/g, ' '), me: true }));
      ta.value = ''; shN.textContent = '0/200'; shErr.textContent = '';
      const p = POSTS[card.dataset.pid]; if (p) { p.ncom = (+p.ncom || 0) + 1; const b = $('.ln-comb b', card); if (b) b.textContent = p.ncom; }
    }).catch(() => { shErr.textContent = 'Internet aloqasi yo‘q. Qayta urinib ko‘ring.'; }).finally(() => { shSend.disabled = false; });
  });
  sheet.addEventListener('click', e => { if (e.target === sheet || e.target.closest('.ln-sh-x')) closeSheet(); });


  /* ---------- the feed: pages of 20, more when the end shows ---------- */
  const end = document.createElement('div'); end.className = 'ln-more'; end.setAttribute('aria-hidden', 'true');
  const mio = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) page(); }, { rootMargin: '400px 0px' });
  async function page() {
    if (busy || (last && !more)) return; busy = true;
    try {
      const r = await get('mfeed', last ? { before: last } : {});
      if (!r || !r.ok) throw new Error(r && r.error || 'feed');
      const first = !last;
      if (first) feed.innerHTML = '';
      const add = (r.posts || []).filter(p => p && !POSTS[p.pid]);
      add.forEach(p => { POSTS[p.pid] = p; });
      feed.insertAdjacentHTML('beforeend', add.map(cardHTML).join(''));
      if (first && !add.length) feed.innerHTML = '<p class="ln-none ln-empty">Hozircha post yo‘q</p>';
      add.forEach(p => { const c = feed.querySelector(`.ln-card[data-pid="${CSS.escape(String(p.pid))}"]`); if (!c) return;
        const v = $('video', c); if (v) vio.observe(v);
      });
      const real = (r.posts || []).filter(p => numPid(p.pid));
      if (real.length) last = Math.min(...real.map(p => +p.at)); else if (first) last = -1;
      more = !!r.more && real.length > 0;
      feed.appendChild(end); if (more) { mio.unobserve(end); mio.observe(end); } else mio.unobserve(end);
    } catch (e) {
      if (!last) feed.innerHTML = e && e.message === 'auth' ? '<div class="ln-box"><h2>Qaytadan kiring</h2><a class="ln-btn" href="../#/login">Kirish</a></div>'
        : '<div class="ln-box"><p>Lenta ochilmadi. Internetni tekshirib, sahifani yangilang.</p></div>';
    } finally { busy = false; }
  }


  addEventListener('keydown', e => { if (e.key === 'Escape' && !sheet.hidden) closeSheet(); });

  page();
})();
