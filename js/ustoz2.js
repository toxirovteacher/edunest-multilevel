/* EDUNEST · Ustoz paneli 2.0 (Multi-Level). Owner: ML - TEACHER PANEL, 23.12.2026 (BIG-STEPS Part 2).
   platform/ustoz2.js -> js/ustoz2.js, loaded after js/app.js, js/murabbiy.js and js/tgbot.js. Read only: it changes no result, km or map.
   Two hooks in body.html (ML - SITE & SERVER):
     tAct():           if(window.U2&&U2.own(F.v))return U2.view(F,$('#gaBody'));
     teacherStudent(): if(window.U2&&!G3)U2.student(id,j);
   Three views in Faollik (added to GA_V by this file):
     🛑 To‘xtaganlar  who stopped coming or practising, since when, on which step; the last 7 days against the 7 before, by group;
                      the bot's own reminder, sent only when he presses it (its quiet hours and daily limit still hold)
     🗓 Xaritalar     students x maps by skill (all mocks of a skill are one column) and a 28-day activity map
     📌 Keyingi dars  the question types and the questions the group gets wrong most, with the question's text
   The student page: the student against the group by skill, weak question types, private notes, a one-page A4 report for parents.
   Rules shared with the rest of the site, so no page says something else:
   - the attempt that counts = the first one with at least half of the questions answered (fair.ts realTry); "xatolar ustida" never counts;
   - question types and their labels come from js/murabbiy.js (window.MB), the same as the student's own Tahlil;
   - the Writing + Speaking mock of 29.11 (kind exam, part W or S) is never shown: he promised the students not to reveal it.
   Data: api tjour (results without answers, steps, days) + TD; tgbot 'miss' (saved answers), 'quick' (notes), 'remind'. */
(function () {
  'use strict';
  if (window.U2 || (typeof G3 !== 'undefined' && G3)) return;
  const TB = 'https://tuffyskazbkbezsghgtk.supabase.co/functions/v1/tgbot', START = '2026-11-25';   // results are saved with answers since START
  const VIEWS = [['stop', '🛑 To‘xtaganlar'], ['gmap', '🗓 Xaritalar'], ['next', '📌 Keyingi dars']], OWN = new Set(VIEWS.map(v => v[0]));
  const E = esc, q = (s, r) => (r || document).querySelector(s), qa = (s, r) => [...(r || document).querySelectorAll(s)];
  const today = () => gaDay(new Date()), dayOf = t => gaDay(new Date(t)), back = (d, n) => dstr(dnum(d) - n);
  const dmy = d => d.split('-').reverse().join('.'), ddmm = d => dmy(d).slice(0, 5), from0 = (t, n) => (back(t, n - 1) > START ? back(t, n - 1) : START);
  const LOAD = '<div class="loading"><div class="spin"></div>Yuklanmoqda…</div>', OLD = 'Server hali yangilanmagan.';
  const LEAD = {   // the first line of a page: what it is for
    stop: ['Kim mashq qilmay qo‘yganini ko‘rsatadi: kimga yozish kerakligini shu yerdan bilasiz.', 'Who has stopped practising, so you know who to write to.'],
    gmap: ['Har bir o‘quvchi xaritalarda qayergacha borganini va qaysi kunlari mashq qilganini ko‘rsatadi.', 'How far each student has got on every map, and the days they practised.'],
    next: ['Guruh eng ko‘p xato qilgan savollarni ko‘rsatadi: keyingi darsda aynan shularni tushuntirasiz.', 'What your group got wrong most, so you know what to explain in the next lesson.'],
    stu: ['Bu o‘quvchi nimada kuchli, nimada zaif: guruhi bilan solishtirib ko‘ring.', 'What this student is good at and what is hard for them, next to the group.'] };
  const lead = k => `<p class="u2ld">${LEAD[k][0]}<small lang="en">${LEAD[k][1]}</small></p>`;
  const fail = (box, t) => { box.innerHTML = `<div class="card sec"><h3>Yuklanmadi</h3><p class="muted">${t || 'Internetni tekshiring, so‘ng “Yangilash”ni bosing.'}</p></div>`; };
  const real = r => r.of > 0 && !(r.k === 'exam' && /^[WS]$/.test(r.x));
  const firsts = res => { const S = new Set(); return res.slice().sort((a, b) => a.p - b.p).filter(r => { const k = r.id + '#' + gaKey(r);
    if (gaRedo(r) || (r.an != null && 2 * r.an < r.of) || S.has(k)) return false; S.add(k); return true; }); };

  /* ---------- data ---------- */
  async function tpost(body, ms) {   // the bot's server, with the teacher key; null = no answer
    const c = new AbortController(), t = setTimeout(() => c.abort(), ms || 45000);
    try { return await (await fetch(TB, { method: 'POST', body: JSON.stringify(Object.assign({ key: U.pass }, body)), signal: c.signal })).json(); }
    catch (e) { return null; } finally { clearTimeout(t); }
  }
  let JC = null;   // everything the server keeps for a teacher (at most 100 days), one request for all parts of this file, kept 2 minutes
  function jour() {
    const t = today();
    if (!JC || JC.td !== TD || JC.t !== t || Date.now() - JC.at > 120000) {
      const me = JC = { td: TD, t, at: Date.now() };
      me.p = cget({ action: 'tjour', key: U.pass, from: from0(t, 100), to: t }, 45000).catch(() => null).then(j => {
        if (j && j.ok && Array.isArray(j.res)) return Object.assign({}, j, { res: j.res.filter(real) });
        if (JC === me) JC = null; return null; });
    }
    return JC.p;
  }
  const who = s => `<button class="who" data-u2s="${E(s.id)}">${avHTML((TD.av || {})[s.id], s.name, frOf((TD.fr || {})[s.id], xpOf(s.id).T), 'xs', (TD.ph || {})[s.id])}<b>${E(s.name)}</b><small>${E(s.id)}</small></button>`;
  const lnk = s => `<button class="lnk" data-u2s="${E(s.id)}" title="${E(s.name)}">${E(s.name)}</button>`;
  const bindWho = box => qa('[data-u2s]', box).forEach(b => b.onclick = () => go('#/teacher/s/' + encodeURIComponent(b.dataset.u2s)));

  function facts(j, ids) {   // id → days and results of the last 7 days (…1) and of the 7 before (…0), the last activity, where they stopped
    const n = dnum(today()), F = {}, count = (a, k) => a.filter(d => { const x = n - dnum(d); return x >= (k ? 0 : 7) && x < (k ? 7 : 14); }).length;
    ids.forEach(id => { F[id] = { days: new Set(), res: [], prog: [], last: Math.max(actT(id).last || 0, rsT(id).last || 0) }; });
    const on = (id, at, f) => { const s = F[id]; if (s) { s.last = Math.max(s.last, at || 0); f(s); } };
    j.vis.forEach(v => on(v.id, v.l, s => s.days.add(v.d)));
    j.res.forEach(r => on(r.id, r.at, s => { s.days.add(dayOf(r.at)); s.res.push(r); }));
    j.prog.filter(p => p.at).forEach(p => on(p.id, p.at, s => s.prog.push(p)));
    ids.forEach(id => {
      const f = F[id], d = [...f.days], rd = f.res.map(r => dayOf(r.at)), done = f.prog.filter(p => p.st === 'done').map(p => dayOf(p.at));
      f.w1 = count(d, 1); f.w0 = count(d, 0); f.r1 = count(rd, 1); f.r0 = count(rd, 0);
      f.away = f.last ? Math.max(0, n - dnum(dayOf(f.last))) : null;
      f.st = !f.w1 ? (f.w0 ? 'stop' : 'long') : !f.r1 && !count(done, 1) ? 'idle' : f.w0 >= 2 && f.w1 * 2 <= f.w0 ? 'down' : 'ok';
      const new1 = a => a.reduce((m, x) => (!m || x.at > m.at ? x : m), null), p = new1(f.prog), r = new1(f.res), x = p && thStep(p.a);
      f.where = p && (!r || p.at >= r.at) ? `${dmY(p.at)} · ${p.st === 'done' ? '✔' : '📂'} ${x.m} · ${x.s}` : r ? `${dmY(r.at)} · 📝 ${gaBase(r.ti)} · ${gaPc(r)}` : '';
    });
    return F;
  }

  /* ---------- 🛑 To‘xtaganlar ---------- */
  const STA = { stop: ['🛑', 'To‘xtab qoldi', 'O‘tgan haftada faol edi, oxirgi 7 kunda umuman kirmagan.'],
    idle: ['👀', 'Kiradi, mashq qilmaydi', 'Oxirgi 7 kunda kirgan, lekin birorta natija yubormagan va bosqich tugatmagan.'],
    down: ['📉', 'Sekinlashdi', 'Faol kunlari undan oldingi 7 kundagidan kamida 2 barobar kam.'],
    long: ['💤', 'Anchadan beri yo‘q', '14 kundan beri kirmagan yoki hali hech kirmagan.'],
    ok: ['✅', 'Faol', 'Oxirgi 7 kunda mashq qilgan.'] };
  const ORDER = Object.keys(STA);
  const arrow = (a, b) => (a > b ? `<i class="u2up">▲ ${a - b}</i>` : a < b ? `<i class="u2dn">▼ ${b - a}</i>` : '<i class="u2eq">=</i>');
  const awayTx = f => (f.away == null ? 'Hali kirmagan' : f.away === 0 ? 'Bugun' : f.away === 1 ? 'Kecha' : f.away + ' kun oldin') + (f.last ? ' · ' + dmY(f.last) : '');
  async function stopView(F, box) {
    const my = box._u2 = {}; box.innerHTML = LOAD;
    const j = await jour();
    if (!box.isConnected || box._u2 !== my) return;
    if (!j) return fail(box);
    const FA = facts(j, TD.roster.map(s => s.id)), S0 = gaStud(F), V = F.u2st || 'need', t = j.to, sel = F.u2sel = new Set([...(F.u2sel || [])].filter(id => S0.some(s => s.id === id)));
    const line = g => { const L = TD.roster.filter(s => s.type !== 'guest' && s.group === g).map(s => FA[s.id]), sum = k => L.reduce((a, f) => a + f[k], 0), on = k => L.filter(f => f[k] > 0).length,
      cell = (a, b) => `<td><b>${a}</b> <small>(${b})</small> ${arrow(a, b)}</td>`, st = L.filter(f => f.st === 'stop').length;
      return `<tr class="${g === F.g ? 'on' : ''}"><th>${E(g)} <small>${L.length}</small></th><td>${st ? `<b class="u2dn u2big">${st}</b>` : 0}</td>${cell(on('w1'), on('w0'))}${cell(sum('w1'), sum('w0'))}${cell(sum('r1'), sum('r0'))}</tr>`; };
    const cnt = k => S0.filter(s => FA[s.id].st === k).length;
    const L = S0.filter(s => V === 'all' || (V === 'need' ? FA[s.id].st !== 'ok' : FA[s.id].st === V))
      .sort((a, b) => ORDER.indexOf(FA[a.id].st) - ORDER.indexOf(FA[b.id].st) || (FA[b.id].last || 0) - (FA[a.id].last || 0));
    const row = s => { const f = FA[s.id], [ic, lb] = STA[f.st], tg = !!s.tg && s.type !== 'guest';
      const no = tg ? '' : (s.type === 'guest' ? 'Mehmonlarga eslatma yuborilmaydi' : 'Telegram ulanmagan') + (s.phone && String(s.phone).length === 9 ? ` · <a href="${tel(s.phone)}">📞 ${E(phoneNice(s.phone))}</a>` : '');
      return `<div class="card u2r st-${f.st}">${tg ? `<label class="u2ck"><input type="checkbox" data-u2c="${E(s.id)}" ${sel.has(s.id) ? 'checked' : ''} aria-label="${E(s.name)}: eslatma uchun tanlash"></label>` : nTg ? '<span class="u2ck"></span>' : ''}
        <div class="u2m"><div class="u2h">${who(s)}<span class="u2st">${ic} ${lb}</span>${tg ? `<button class="btn ghost u2bell" data-u2b="${E(s.id)}" aria-label="${E(s.name)}: Telegram eslatmasi">🔔 Eslatma</button>` : ''}</div>
        <div class="u2f"><span><b>${awayTx(f)}</b><small>oxirgi faollik</small></span><span><b>${f.w1} <small>(${f.w0})</small></b><small>faol kun</small></span><span><b>${f.r1} <small>(${f.r0})</small></b><small>natija</small></span></div>
        ${f.where ? `<p class="u2w">Oxirgi qadam: ${E(f.where)}</p>` : ''}${no ? `<p class="u2w">${no}</p>` : ''}</div></div>`; };
    const nTg = L.filter(s => s.tg && s.type !== 'guest').length;
    box.innerHTML = lead('stop') + `<div class="card u2tw"><table class="u2gs"><thead><tr><th>Guruh</th><th>To‘xtab qolgan</th><th>Faol o‘quvchilar</th><th>Faol kunlar</th><th>Natijalar</th></tr></thead><tbody>${tGroups().map(line).join('')}</tbody></table>
        <p class="muted u2n0">Oxirgi 7 kun (${ddmm(back(t, 6))}–${ddmm(t)}), qavsda undan oldingi 7 kun (${ddmm(back(t, 13))}–${ddmm(back(t, 7))}). Faol kun: kirgan yoki natija yuborgan kun.</p></div>
      <div class="gast u2ch">${[['need', '❗ E’tibor kerak', S0.length - cnt('ok')], ...ORDER.map(k => [k, STA[k][0] + ' ' + STA[k][1], cnt(k)]), ['all', 'Hammasi', S0.length]]
        .map(([k, l, n]) => `<button class="gchip ${V === k ? 'on' : ''}" data-u2v="${k}">${l} <b>${n}</b></button>`).join('')}</div>
      ${STA[V] ? `<p class="muted gaper">${STA[V][2]}</p>` : ''}
      ${nTg > 1 ? `<div class="u2bar"><label><input type="checkbox" class="u2all"> Hammasini tanlash (${nTg})</label><button class="btn red u2rem"></button></div>` : ''}
      <div class="u2l">${L.map(row).join('') || '<div class="card sec"><p class="muted">Bu bo‘limda o‘quvchi yo‘q.</p></div>'}</div>`;
    qa('[data-u2v]', box).forEach(b => b.onclick = () => { F.u2st = b.dataset.u2v; stopView(F, box); });
    qa('[data-u2b]', box).forEach(b => b.onclick = () => remindBox(F, box, [b.dataset.u2b]));
    const rem = q('.u2rem', box), all = q('.u2all', box), cks = qa('[data-u2c]', box), upd = () => { if (!rem) return; const n = cks.filter(c => c.checked).length;
      rem.disabled = !n; rem.textContent = '🔔 Tanlanganlarga eslatma' + (n ? ` (${n})` : ''); all.checked = n > 0 && n === cks.length; };
    const put = c => { if (c.checked) sel.add(c.dataset.u2c); else sel.delete(c.dataset.u2c); };
    cks.forEach(c => c.onchange = () => { put(c); upd(); });
    if (all) all.onchange = () => { cks.forEach(c => { c.checked = all.checked; put(c); }); upd(); };
    if (rem) rem.onclick = () => remindBox(F, box, cks.filter(c => c.checked).map(c => c.dataset.u2c));
    upd(); bindWho(box);
  }
  const WHY = { unlinked: 'Telegram ulanmagan', today: 'oxirgi 24 soatda kirgan', limit: 'bugungi limit tugagan', blocked: 'botni bloklagan', no: 'botni ochmagan («Start» bosmagan)', gone: 'Telegram akkaunti o‘chirilgan', busy: 'Telegram band edi', net: 'aloqa xatosi' };
  function remindBox(F, box, ids) {
    const N = ids.map(id => (TD.roster.find(s => s.id === id) || {}).name || id);
    modal(`<h3>Telegram eslatmasi: ${ids.length === 1 ? E(N[0]) : ids.length + ' ta o‘quvchi'}</h3>${ids.length > 1 ? `<p class="muted u2nm">${N.map(E).join(', ')}</p>` : ''}
      <div class="u2tpl"><label><input type="radio" name="u2tpl" value="gentle" checked> Yumshoq matn</label><label><input type="radio" name="u2tpl" value="firm"> Qat’iy matn</label></div>
      <p class="muted">Matnni Sozlamalar → Telegram xabarlar bo‘limida o‘zgartirasiz. Tungi soatlar va kunlik chegara amal qiladi.</p>`,
    [{ t: 'Bekor qilish' }, { t: 'Yuborish', cls: 'red', keep: 1, f: async () => {
      const tpl = q('input[name="u2tpl"]:checked', bg).value, b = q('.btn.red', bg); let sent = 0, err = ''; const no = [];
      b.textContent = 'Yuborilmoqda…';
      for (let i = 0; i < ids.length && !err; i += 60) {   // the bot takes at most 60 at a time
        const r = await tpost({ action: 'remind', ids: ids.slice(i, i + 60), tpl }, 150000);
        if (r && r.ok) { sent += r.sent; no.push(...r.fails); }
        else err = r && r.error === 'quiet' ? 'Hozir tungi soatlar: eslatma yuborilmadi. Ertalab qayta bosing.' : r ? 'Yuborilmadi.' : 'Javob kelmadi. Qayta bosishdan oldin Sozlamalar → Telegram xabarlar jurnaliga qarang: xabar ketgan bo‘lishi mumkin.';
      }
      modal(`<h3>${sent || !err ? sent + ' ta eslatma yuborildi' : 'Eslatma'}</h3>${err ? `<p>${err}</p>` : ''}${no.length ? `<p class="muted">Yuborilmadi:</p><ul class="u2ul">${no.map(x => `<li>${E(x.name)}: ${WHY[x.why] || 'Telegram xatosi'}</li>`).join('')}</ul>` : ''}`, [{ t: 'Yaxshi' }]);
      if (sent) { F.u2sel = new Set(); if (box.isConnected) stopView(F, box); }
      return false;
    } }]);
    const bg = q('.modal-bg');
  }

  /* ---------- 🗓 Xaritalar ---------- */
  const skOf = a => skByText(a.title) || (/listening/i.test(a.title) ? 'L' : 'O'), SKALL = Object.assign({}, SKN, { O: 'Boshqa' });
  async function gmapView(F, box) {
    const my = box._u2 = {}; box.innerHTML = LOAD;
    const j = await jour();
    if (!box.isConnected || box._u2 !== my) return;
    if (!j) return fail(box);
    const S0 = gaStud(F).sort((a, b) => a.name.localeCompare(b.name)), maps = (TD.assignments || []).filter(a => !a.hidden && !isSoon(a) && a.steps.length && forGroup(a, F.g));
    const sks = Object.keys(SKALL).filter(k => maps.some(a => skOf(a) === k)), sk = sks.includes(F.u2sk) ? F.u2sk : sks[0], mine = maps.filter(a => skOf(a) === sk), mocks = mine.filter(a => /mock/i.test(a.title));
    const C = mine.filter(a => !mocks.includes(a)).map(a => ({ t: a.title.replace(/(Listening|Reading|Writing|Speaking|Grammatika|Lug‘at)( ·)? /, ''), full: a.title, L: [a] })).sort((a, b) => a.t.localeCompare(b.t, 'en', { numeric: true }));
    if (sk === 'R') C.unshift({ t: 'Part 1 Booster', full: 'Reading Part 1 Booster', boo: 1 });
    if (mocks.length) C.unshift({ t: 'Mocklar', full: SKALL[sk] + ' mocklar: ' + mocks.length + ' ta', L: mocks });
    const cell = (s, c) => { if (c.boo) { const b = (TD.booster || {})[s.id] || {}; return { n: 30, d: Math.min(30, +b.done || 0), o: 0 }; }
      const pr = (TD.progress || {})[s.id] || {}, r = { n: 0, d: 0, o: 0 }; c.L.forEach(a => a.steps.forEach((_, i) => { const v = pr[a.aid + ':' + i]; r.n++; if (v === 'done') r.d++; else if (v) r.o++; })); return r; };
    const M = S0.map(s => C.map(c => cell(s, c))), t = j.to, days = Array.from({ length: 28 }, (_, i) => back(t, 27 - i)), FA = facts(j, S0.map(s => s.id)), wd = d => new Date(d + 'T12:00:00Z').getUTCDay();
    const R = {}; j.res.forEach(r => { const k = r.id + '|' + dayOf(r.at); R[k] = (R[k] || 0) + 1; });
    const lv = (id, d) => { const n = R[id + '|' + d]; return n ? (n >= 3 ? 3 : 2) : FA[id].days.has(d) ? 1 : 0; };
    box.innerHTML = lead('gmap') + `<h3 class="sech">Bosqichlar</h3>
      ${sks.length ? `<div class="gast">${sks.map(k => `<button class="gchip ${k === sk ? 'on' : ''}" data-u2k="${k}">${SKALL[k]}</button>`).join('')}</div>
      <div class="card u2tw"><table class="u2mt"><thead><tr><th>O‘quvchi</th>${C.map((c, i) => `<th title="${E(c.full)}"><span>${E(c.t)}</span><small>${M.filter(m => m[i].d || m[i].o).length} / ${S0.length}</small></th>`).join('')}</tr></thead>
        <tbody>${S0.map((s, k) => `<tr><th>${lnk(s)}</th>${M[k].map((c, i) => `<td><div class="u2pc ${c.d === c.n ? 'full' : ''}" title="${E(C[i].full)}: ${c.d} / ${c.n}${c.o ? ', ochgan: ' + c.o : ''}"><b style="width:${Math.round(c.d / c.n * 100)}%"></b><span>${c.d || c.o ? `${c.d}/${c.n}` : '–'}</span></div></td>`).join('')}</tr>`).join('')}</tbody></table>
        <p class="muted u2n0">Katakda: bajarilgan / jami bosqichlar, yashil: hammasi bajarilgan, “–”: hali boshlamagan. Xarita nomi ostida: boshlaganlar / guruhdagi o‘quvchilar.</p></div>` : '<div class="card sec"><p class="muted">Bu guruh uchun xarita yo‘q.</p></div>'}
      <h3 class="sech">28 kunlik faollik <small class="muted">${ddmm(days[0])}–${ddmm(t)}</small></h3>
      <div class="card u2tw u2end"><table class="u2hm"><thead><tr><th></th>${days.map(d => `<th class="${wd(d) === 1 ? 'mon' : ''}" title="${dmy(d)}, ${WD[wd(d)]}">${+d.slice(8)}</th>`).join('')}<th>Kun</th></tr></thead>
        <tbody>${S0.map(s => `<tr><th>${lnk(s)}</th>${days.map(d => { const n = R[s.id + '|' + d], l = lv(s.id, d); return `<td><i class="h${l}" title="${dmy(d)}${n ? ': ' + n + ' natija' : l ? ': kirdi' : ''}"></i></td>`; }).join('')}<td><b>${days.filter(d => lv(s.id, d)).length}</b></td></tr>`).join('')}
        <tr class="u2tot"><th>Faol o‘quvchilar</th>${days.map(d => `<td>${S0.filter(s => lv(s.id, d)).length || ''}</td>`).join('')}<td></td></tr></tbody></table></div>
      <p class="muted u2leg">${['faollik yo‘q', 'faqat kirdi', '1–2 natija', '3 va undan ko‘p natija'].map((l, i) => `<span><i class="h${i}"></i>${l}</span>`).join('')}<span>Qizil raqam: dushanba</span></p>`;
    qa('[data-u2k]', box).forEach(b => b.onclick = () => { F.u2sk = b.dataset.u2k; const y = scrollY; gmapView(F, box).then(() => scrollTo(0, y)); });
    const w = q('.u2end', box); w.scrollLeft = w.scrollWidth;   // a phone shows the newest days first
    bindWho(box);
  }

  /* ---------- question types (js/murabbiy.js) ---------- */
  const tyInfo = t => { const y = ((window.MB && MB.tags && MB.tags()) || {}).types; return y && y[t]; };
  const tyName = t => { const y = tyInfo(t); return y ? (y[1] ? `${SKN[y[0]]} Part ${y[1]} · ` : '') + y[2] : ''; };
  const TORD = { weak: 0, maybe: 1, good: 2, few: 3 };
  const typesOf = A => (A && A.ok && window.MB && MB.types ? Object.values(MB.types(A.res, Date.now())).filter(o => tyInfo(o.t)).sort((a, b) => TORD[a.lab] - TORD[b.lab] || a.pc - b.pc) : []);

  /* ---------- 📌 Keyingi dars ---------- */
  async function nextView(F, box) {
    const my = box._u2 = {}, P = F.u2np || 14, t = today(), g = F.g;
    box.innerHTML = lead('next') + `<div class="gast">${[7, 14, 30].map(n => `<button class="gchip ${P === n ? 'on' : ''}" data-u2p="${n}">${n} kun</button>`).join('')}</div><div class="u2out">${LOAD}</div>`;
    qa('[data-u2p]', box).forEach(b => b.onclick = () => { F.u2np = +b.dataset.u2p; F.u2qall = 0; nextView(F, box); });
    const out = q('.u2out', box), [J, j] = await Promise.all([jour(), tpost({ action: 'miss', g, from: from0(t, P), to: t })]);
    if (!box.isConnected || box._u2 !== my) return;
    if (!J || !j || !j.ok) return fail(out, j && j.error === 'unknown action' ? OLD : '');
    const IN = {}, first = new Set(firsts(J.res).map(r => r.p)), Q = {}, Y = {}; gaStud(F).forEach(s => { IN[s.id] = s; });
    j.res.filter(r => IN[r.id] && first.has(r.p) && real(r)).forEach(r => (r.det || []).forEach(d => {
      if (!Array.isArray(d)) return;
      const tk = gaKey(r), k = tk + '#' + d[0], ok = !!+d[2], x = Q[k] = Q[k] || { tk, k, ti: gaBase(r.ti), n: String(d[0]), tot: 0, blank: 0, right: '', wr: {}, who: [], ty: ((window.MB && MB.tag && MB.tag(r.d, r.x, d[0])) || [])[0] };
      x.tot++; x.right = x.right || String(d[3] == null ? '' : d[3]);
      if (x.ty) { const y = Y[x.ty] = Y[x.ty] || { t: x.ty, ok: 0, of: 0, who: new Set() }; y.of++; y.who.add(r.id); if (ok) y.ok++; }
      if (!ok) { x.who.push(r.id); const a = String(d[1] == null ? '' : d[1]).trim(), w = x.wr['=' + a.toLowerCase()] = x.wr['=' + a.toLowerCase()] || { a, n: 0 }; w.n++; if (!a) x.blank++; } }));
    const QL = Object.values(Q).filter(x => x.tot >= 2 && x.who.length * 2 >= x.tot).sort((a, b) => b.who.length - a.who.length || a.tot - b.tot || a.ti.localeCompare(b.ti) || a.n - b.n);
    const YL = Object.values(Y).filter(y => y.of >= 8 && y.who.size >= 2 && tyInfo(y.t)).map(y => Object.assign(y, { pc: pctOf(y) })).filter(y => y.pc < 80).sort((a, b) => a.pc - b.pc);
    const nShow = F.u2qall ? QL.length : Math.min(12, QL.length);
    out.innerHTML = `<p class="muted gaper">${dmy(j.from)} – ${dmy(j.to)} · har o‘quvchining birinchi urinishi${j.full ? ' · <b>natija juda ko‘p: davrni qisqartiring</b>' : ''}</p>
      ${YL.length ? `<h3 class="sech">Qaysi turdagi savollar qiyin</h3><div class="card pfc skl">${YL.slice(0, 6).map(y => `<div class="skr u2ty"><span>${E(tyName(y.t))}<small>${y.ok} / ${y.of} to‘g‘ri · ${y.who.size} o‘quvchi</small></span><div class="skb"><b class="${pcCls(y.pc)}" style="width:${Math.max(3, y.pc)}%"></b></div><em>${y.pc}%</em></div>`).join('')}</div>` : ''}
      <h3 class="sech">Eng ko‘p xato qilingan savollar</h3><p class="muted gaper">Kamida 2 o‘quvchi ishlagan, yarmi yoki ko‘pi xato qilgan.</p>
      <div class="card gaq">${QL.slice(0, nShow).map((x, i) => { const w = Object.values(x.wr).filter(o => o.a).sort((a, b) => b.n - a.n).slice(0, 2), p = Math.round(x.who.length / x.tot * 100);
        return `<div class="gaqr u2q"><span class="gaqn">${i + 1}</span><div class="gaqt"><b>${x.who.length} / ${x.tot} o‘quvchi xato</b>${x.blank ? ` <small>(${x.blank} tasi bo‘sh)</small>` : ''}<br><small>${E(x.ti)} · ${E(x.n)}-savol${tyInfo(x.ty) ? ' · ' + E(tyInfo(x.ty)[2]) : ''}</small>
          <div class="gaqb"><b class="${pcCls(100 - p)}" style="width:${p}%"></b></div>
          <small>To‘g‘ri javob: <b>${E(x.right)}</b>${w.length ? ' · ko‘p berilgan xato: ' + w.map(o => `“${E(o.a)}” (${o.n})`).join(', ') : ''}</small>
          <div class="u2qa">${canText(x.tk) ? `<button class="btn ghost u2qb" data-u2q="${E(x.k)}" aria-expanded="false">📖 Savol matni</button>` : ''}<details><summary>Kim xato qildi</summary>${x.who.map(id => lnk(IN[id])).join(', ')}</details></div><div class="u2qt" hidden></div></div></div>`; }).join('') || '<p class="muted">Bu davrda bunday savol yo‘q.</p>'}
        ${QL.length > nShow ? `<button class="btn ghost block u2qall">Hammasi (${QL.length} ta savol)</button>` : ''}</div>
      <p class="muted u2n0">Savol matni faqat shu sahifada ochiladi.</p>`;
    const qb = q('.u2qall', out); if (qb) qb.onclick = () => { F.u2qall = 1; nextView(F, box); };
    qa('[data-u2q]', out).forEach(b => b.onclick = () => showText(b));
    bindWho(out);
  }

  /* the text of one question, from the material itself (the same rules as "Xatolarim" in mashq.html: xQm, xQgr, xQbx). The content key
     stays where the page keeps it; a material is opened only when he taps, and nothing is stored */
  const DOCS = {}, PLAIN = /^(lm|nm|ml|lp3|rm\d|rn\d|r1[pb]|dc)/;
  const canText = tk => { const [k, d] = tk.split('|'); return k === 'bx' || (['ex', 'exam', 'gr'].includes(k) && /^[a-z0-9-]+$/.test(d)); };
  async function openDoc(id) {
    if (PLAIN.test(id)) { const r = await fetch('d/' + id + '.json?v=1'); if (r.ok) return r.json(); }
    const K = store(ST + 'k'); if (!K) throw new Error('nokey');
    const r = await fetch(id + '.bin', { cache: 'no-cache' }); if (!r.ok) throw new Error('net');
    const b = new Uint8Array(await r.arrayBuffer()); if (String.fromCharCode(...b.slice(0, 4)) !== 'EDN1') throw new Error('bad');
    const m = await crypto.subtle.importKey('raw', new TextEncoder().encode(K), 'PBKDF2', false, ['deriveKey']);
    const key = await crypto.subtle.deriveKey({ name: 'PBKDF2', salt: b.slice(4, 20), iterations: 150000, hash: 'SHA-256' }, m, { name: 'AES-GCM', length: 256 }, false, ['decrypt']);
    return JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b.slice(20, 32) }, key, b.slice(32))));
  }
  const doc = id => (DOCS[id] = DOCS[id] || openDoc(id).catch(e => { delete DOCS[id]; throw e; }));
  const plain = x => String(x == null ? '' : x).replace(/[\x00-\x08\x0b-\x1f]/g, '');   // the bold / italic markers
  const GAP = '\ue000', html = x => E(plain(x)).split(GAP).join('<b class="u2gap">____</b>').replace(/\n/g, '<br>');
  function around(x, n) {   // the sentence with this gap (and the one before it when the text is long)
    const re = new RegExp('\\{\\{' + n + '(?::[^}]*)?\\}\\}'); let t = String(x || '').replace(re, GAP).replace(/\{\{\d+(?::[^}]*)?\}\}/g, '…');
    if (t.length > 320) { const ps = t.match(/[^.!?\n]+[.!?]*\s*/g) || [t], i = ps.findIndex(p => p.includes(GAP)); if (i >= 0) t = (i > 1 ? '… ' : '') + ps.slice(Math.max(0, i - 1), i + 1).join('').trim() + (i < ps.length - 1 ? ' …' : ''); }
    return t;
  }
  function qBoo(D, x, n) {   // the Listening and Reading Part 2–5 Boosters (lb.html): a file of tests, each with items, speakers, notes or questions
    const t = D.tests.find(t => String(t.id) === x); if (!t) return null;
    const part = 'Test ' + t.n + (t.topic || t.title ? ' · ' + (t.topic || t.title) : ''), at = (q, o) => ({ q, o: o || [], part }), one = L => (L || []).find(q => String(q.n) === n);
    const cut = L => { const v = L.join(' '); return v.length > 420 ? v.slice(0, 420).replace(/\s\S*$/, '') + ' …' : v; };
    if (t.notes) { const L = t.notes.map(l => l.flat(3)).find(l => l.some(c => String(c) === n)); return L ? at(L.map(c => (typeof c !== 'number' ? c : String(c) === n ? GAP : '…')).join('').replace(/:(?=\S)/, ': ')) : null; }
    if (t.sp) { const i = +n - 15; return t.sp[i] ? at(`Speaker ${i + 1}\n🎧 «${cut(t.sp[i].script)}»`, t.opts) : null; }
    if (t.map) { const q = t.qs.find(q => String(q[0]) === n); return q ? at('🗺 ' + q[1] + ': xaritada qaysi harf?') : null; }
    if (!t.qs) { const i = (t.items || [])[+n - 1]; return i ? at('🎧 «' + i.s + '»', i.o) : null; }
    const q = one(t.qs); if (!q) return null;
    const b = (t.B || [])[q.b] || (t.B || []).find(b => String(b.h) === n), c = (t.ex || [])[q.x];
    return at([c && c.ctx, String(q.q || '').replace(/_{3,}/g, GAP), b && cut(b.s)].filter(Boolean).join('\n'), q.o || (q.ty === 'tf' ? t.tfo : q.ty === 'pick' ? t.ops : []));
  }
  function qText(k, D, x, n) {   // → { q: text, o: [[letter, text]], part } or null
    if (Array.isArray(D.tests)) return qBoo(D, x, n);
    if (k === 'bx') { const t = (Array.isArray(D) ? D : []).find(t => String(t.id) === x); if (!t || (t.ans || [])[+n - 1] == null) return null;
      return { q: around(String(t.text || '').replace(/\{(\d)\}/g, '{{$1}}'), n), o: [], part: 'Test ' + t.id + (t.title ? ' · ' + t.title : '') }; }
    const S = D.sections || [];
    if (k === 'gr') {   // the grammar page numbers its items 1, 2, 3 … : rows with gaps, then the questions
      const s = S.find(s => String(s.id) === x); if (!s) return null;
      const has = t => /\{\{\d+\}\}/.test(String(t || '')), gaps = t => String(t).replace(/\{\{\d+\}\}/g, GAP), I = [];
      (s.blocks || []).forEach(b => { if (b.t === 'row' && has(b.x)) I.push({ q: (b.q ? b.q + '\n' : '') + gaps(b.x), o: [] }); });
      (s.qs || []).forEach(z => { if (z.t === 'mcq') I.push({ q: z.q || z.say || '', o: z.o || [] }); else if (['scr', 'tap', 'match'].includes(z.t)) I.push({ q: z.q || '', o: [] }); else if (z.t === 'gap' && has(z.x)) I.push({ q: (z.q ? z.q + '\n' : '') + gaps(z.x), o: [] }); });
      const it = I[+n - 1]; return it && plain(it.q) ? Object.assign(it, { part: s.title || '' }) : null;
    }
    const s = (k === 'exam' ? S : S.filter(s => String(s.id) === x)).find(s => s.ans && s.ans[n]); if (!s) return null;
    const part = [s.label, s.title].filter(Boolean).join(' · '), side = (s.side && s.side.items) || [], z = (s.qs || []).find(z => String(z.n) === n);
    const letters = () => { const L = s.sel && s.sel[n]; return (L || (side.length && s.ans[n].every(a => /^[A-Z]$/.test(a)) ? side.map(i => i[0]) : [])).map(l => [l, (side.find(i => i[0] === l) || [])[1] || '']); };
    if (z) return { q: z.t === 'gap' ? around(z.q, n) : z.q || '', o: Array.isArray(z.o) ? z.o : letters(), part };
    const b = (s.blocks || []).find(b => b.t === 'box' && String(b.n) === n); if (b) return { q: (b.title ? b.title + '\n' : '') + (b.x || ''), o: letters(), part };
    const re = new RegExp('\\{\\{' + n + '(?::([^}]*))?\\}\\}'), g = (s.blocks || []).find(b => typeof b.x === 'string' && re.test(b.x));
    if (g) { const m = re.exec(g.x); return { q: around(g.x, n), o: m[1] ? m[1].split('|').map(v => [v, (side.find(i => i[0] === v) || [])[1] || '']) : letters(), part }; }
    if (s.kind === 'listen' && Array.isArray(s.script)) { const r = new RegExp('^\\s*(?:speaker\\s+)?' + n + '[.):]\\s', 'i'), l = s.script.map(String).find(v => r.test(v)); if (l) return { q: '🎧 «' + l.replace(r, '').trim() + '»', o: letters(), part }; }
    return null;
  }
  async function showText(b) {
    const o = q('.u2qt', b.closest('.u2q')), open = o.hidden; o.hidden = !open; b.setAttribute('aria-expanded', open);
    if (!open || o.dataset.ok) return;
    o.innerHTML = '<p class="muted">Yuklanmoqda…</p>';
    const v = b.dataset.u2q, i = v.lastIndexOf('#'), [k, d, x] = v.slice(0, i).split('|');
    try {
      const Q = qText(k, k === 'bx' ? await bxTests() : await doc(d), x, v.slice(i + 1));
      o.dataset.ok = 1;
      o.innerHTML = Q ? `${Q.part ? `<small class="muted">${E(plain(Q.part))}</small>` : ''}<p>${html(Q.q) || '<span class="muted">Savol matni yo‘q, variantlar pastda.</span>'}</p>${Q.o.length ? `<ul>${Q.o.map(([l, t]) => `<li><b>${E(l)}</b>${t && t !== l ? ' — ' + html(t) : ''}</li>`).join('')}</ul>` : ''}`
        : '<p class="muted">Bu savol matnini bu yerda ko‘rsatib bo‘lmaydi.</p>';
    } catch (e) { o.innerHTML = '<p class="muted">Material ochilmadi. Qayta bosib ko‘ring.</p>'; }
  }

  /* ---------- the student page ---------- */
  function skills(F1, mates) {   // from first attempts: skill → { a: average %, n } of one student, or { a } of the group = the average of its students (3 or more)
    const S = {}; F1.forEach(r => { const k = skillOf(r, TD.assignments), o = S[k] = S[k] || {}; (o[r.id] = o[r.id] || []).push(pctOf(r)); });
    const out = {}; Object.keys(S).forEach(k => { const L = Object.values(S[k]); if (!mates) out[k] = { a: avgOf(L[0]), n: L[0].length }; else if (L.length >= 3) out[k] = { a: avgOf(L.map(avgOf)), n: L.length }; });
    return out;
  }
  const mine = (F1, id) => skills(F1.filter(r => r.id === id)), group = (F1, s) => { const G = new Set(TD.roster.filter(x => x.group === s.group && x.type === s.type).map(x => x.id)); return skills(F1.filter(r => G.has(r.id)), 1); };
  const byN = o => Object.keys(o).sort((a, b) => o[b].n - o[a].n);
  async function student(id, j) {
    const host = q('.wrap.st'); if (!host || q('#u2Stu', host)) return;
    const s = TD.roster.find(x => x.id === id) || Object.assign({ id }, j.student), el = document.createElement('section'), mem = { days: 30, com: '' };
    let A = null; const answers = async () => (A && (A.ok || A.error === 'unknown action') ? A : (A = await tpost({ action: 'miss', id })));   // a failed load is tried again
    el.id = 'u2Stu'; el.className = 'u2sg';
    el.innerHTML = lead('stu') + `<div class="card pfc" data-u2="cmp"><h3>Ko‘nikmalar <small>birinchi urinishlar, o‘rtacha</small></h3>${LOAD}</div>
      ${window.MB && MB.types ? `<div class="card pfc" data-u2="weak"><h3>Savol turlari <small>to‘g‘ri javoblar</small></h3>${LOAD}</div>` : ''}
      <div class="card pfc" data-u2="notes"><h3>Shaxsiy eslatmalar <small>faqat siz ko‘rasiz</small></h3>${LOAD}</div>`;
    const at = q('#thH', host); if (at) at.before(el); else host.append(el);
    const rep = document.createElement('button'); rep.className = 'btn ghost'; rep.id = 'u2Rep'; rep.innerHTML = '📄 <span>Ota-onalar uchun hisobot</span>'; rep.onclick = () => reportBox(s, answers, mem);
    (q('.st-hello', host) || el).append(rep);
    const part = k => q(`[data-u2="${k}"]`, el), put = (k, h) => { const b = part(k); if (b) { b.innerHTML = q('h3', b).outerHTML + h; } };
    notes(part('notes'), id);
    if (part('weak')) answers().then(a => { const L = typesOf(a), row = o => { const lb = MB.labels[o.lab]; return `<div class="u2wr"><span><b>${E(tyName(o.t))}</b><small>${o.show[0]} / ${o.show[1]} to‘g‘ri · ${o.show[2]} ta ${o.show[3] ? 'mock' : 'natija, oxirgi 60 kun'}${o.pm != null ? ` · 30 kunda ${trTxt(o.m - o.pm, '%')}` : ''}${o.lab === 'few' && lb ? ' · ' + lb.toLowerCase() : ''}</small></span>${lb && o.lab !== 'few' ? `<i class="u2lb ${o.lab}">${lb}</i>` : ''}<em>${o.pc}%</em></div>`; };
      put('weak', !a || !a.ok ? `<p class="muted">${a && a.error === 'unknown action' ? OLD : 'Yuklanmadi.'}</p>` : !L.length ? '<p class="muted">Hali yetarli natija yo‘q.</p>'
        : `<div class="u2wk">${L.slice(0, 6).map(row).join('')}</div>${L.length > 6 ? `<details class="u2more"><summary>Yana ${L.length - 6} ta tur</summary><div class="u2wk">${L.slice(6).map(row).join('')}</div></details>` : ''}
          <p class="muted u2n0">Zaif joy: kamida 2 mockda birga 60% dan past. Ehtimoliy: oxirgi 60 kunda kamida 2 natija 60% dan past.</p>`); });
    const J = await jour(); if (!el.isConnected) return;
    const F1 = firsts(J ? J.res : (j.res || []).filter(real)), me = mine(F1, id), gr = J ? group(F1, s) : {}, ks = byN(me);
    put('cmp', ks.length ? `<div class="u2cmp">${ks.map(k => { const g = gr[k]; return `<div class="u2cr"><span>${E(k)}<small>${me[k].n} ta mashq</small></span><div class="u2bb"><b class="${pcCls(me[k].a)}" style="width:${Math.max(3, me[k].a)}%"></b>${g ? `<i style="left:${g.a}%" title="Guruh: ${g.a}%"></i>` : ''}</div><em>${me[k].a}%${g ? `<small>guruh ${g.a}%</small>` : ''}</em></div>`; }).join('')}</div>
      <p class="muted u2n0">Tik chiziq: ${s.type === 'guest' ? 'mehmonlarning' : E(s.group) + ' guruhining'} o‘rtachasi (kamida 3 o‘quvchi ishlagan bo‘lsa). ${ddmm(J ? J.from : START)} dan beri.${J && J.full ? ' Natija juda ko‘p: eng eskilari hisobga kirmagan.' : ''}</p>` : '<p class="muted">Hali tekshirilgan mashq yo‘q.</p>');
    if (ks.length) qa('.card.pfc', host).filter(c => !el.contains(c) && /^Ko‘nikmalar/.test((q('h3', c) || {}).textContent || '')).forEach(c => c.remove());   // the older card of the same name: this one takes its place
  }
  async function notes(b, id) {
    const h = q('h3', b).outerHTML, draw = j => {
      if (!b.isConnected) return;
      if (!j || !j.ok) { b.innerHTML = h + '<p class="muted">Yuklanmadi.</p>'; return; }
      b.innerHTML = h + `<div class="u2nl">${(j.notes || []).map(n => `<div class="u2n"><p>${E(n.body)}</p><small>${dmY(n.at)} ${hm(n.at)}</small><button class="lnk" data-u2nd="${+n.id}" aria-label="Eslatmani o‘chirish">✕</button></div>`).join('')}</div>
        <textarea class="u2ta" maxlength="1000" rows="2" aria-label="Yangi eslatma" placeholder="Masalan: onasi bilan gaplashdim"></textarea><button class="btn ghost u2ns">Saqlash</button>`;
      const save = q('.u2ns', b), run = async (x, body, bad) => { x.disabled = true; const r = await tpost(Object.assign({ action: 'quick' }, body)); if (r && r.ok) draw(r); else { x.disabled = false; toast(bad); } };
      save.onclick = () => { const t = q('.u2ta', b).value.trim(); if (t) run(save, { q: 'note', id, body: t }, 'Saqlanmadi'); };
      qa('[data-u2nd]', b).forEach(x => x.onclick = () => { if (x.dataset.sure) return run(x, { q: 'notedel', nid: +x.dataset.u2nd }, 'O‘chirilmadi'); x.dataset.sure = 1; x.textContent = 'O‘chirilsinmi?'; });
    };
    draw(await tpost({ action: 'quick', q: 'stu', id }));
  }

  /* ---------- the A4 report for parents: a preview first, then the browser's print window (the method of platform/cards.js) ---------- */
  function reportBox(s, answers, mem) {
    modal(`<h3>Ota-onalar uchun hisobot</h3><p class="muted">${E(s.name)} · bitta A4 sahifa, o‘zbek tilida.</p>
      <div class="u2tpl">${[[14, '14 kun'], [30, '30 kun'], [100, '100 kungacha']].map(([n, l]) => `<label><input type="radio" name="u2rp" value="${n}" ${mem.days === n ? 'checked' : ''}> ${l}</label>`).join('')}</div>
      <label class="u2lab" for="u2Com">Ustoz izohi (ixtiyoriy)</label><textarea id="u2Com" rows="3" maxlength="600" class="u2ta" placeholder="Masalan: darsda faol, uyda Listening mashqlarini ko‘paytirish kerak.">${E(mem.com)}</textarea>`,
    [{ t: 'Bekor qilish' }, { t: 'Ko‘rish', cls: 'red', keep: 1, f: async () => {
      mem.days = +q('input[name="u2rp"]:checked', bg).value; mem.com = q('#u2Com', bg).value.replace(/\s*\n\s*/g, '\n').trim();
      const [J, A] = await Promise.all([jour(), window.MB && MB.types ? answers() : { ok: true, res: [] }]);
      if (!bg.isConnected) return false;
      if (!J || !A || (!A.ok && A.error !== 'unknown action')) toast('Ma’lumot yuklanmadi. Qayta bosing'); else preview(s, reportHTML(s, J, A, mem.days, mem.com));
      return false;
    } }]);
    const bg = q('.modal-bg');
  }
  function reportHTML(s, J, A, days, com) {
    const t = J.to, from = from0(t, days), inP = at => dayOf(at) >= from, F1 = firsts(J.res).filter(r => inP(r.at)), my = F1.filter(r => r.id === s.id), me = mine(F1, s.id), gr = group(F1, s), ks = byN(me);
    const on = new Set([...J.vis.filter(v => v.id === s.id && v.d >= from).map(v => v.d), ...J.res.filter(r => r.id === s.id && inP(r.at)).map(r => dayOf(r.at))]).size;
    const M = J.res.filter(r => r.id === s.id && inP(r.at) && r.k === 'exam' && r.b != null).sort((a, b) => b.at - a.at), lv = r => r.lv || 'B1 dan past';
    const W = typesOf(A).filter(o => o.lab === 'weak' || o.lab === 'maybe').slice(0, 3), good = ks.filter(k => me[k].n >= 3 && me[k].a >= 70), tile = (b, l) => `<div><b>${b}</b><span>${l}</span></div>`;
    return `<div class="u2a4"><div class="u2top"><b>EDUNEST · MULTI-LEVEL</b><span>${dmy(t)}</span></div>
      <h1>${E(s.name)}</h1><p class="u2sub">O‘quvchi hisoboti · ${E(s.type === 'guest' ? 'Mehmon' : s.group + ' guruhi')} · ${dmy(from)} – ${dmy(t)} (${dnum(t) - dnum(from) + 1} kun)</p>
      <div class="u2ti">${tile(on, 'platformada faol kun')}${tile(my.length, 'tekshirilgan mashq')}${tile(my.length ? avgOf(my.map(pctOf)) + '%' : '–', 'o‘rtacha natija, birinchi urinish')}${M.length ? tile(M[0].b + '/75', 'oxirgi mock · ' + E(lv(M[0]))) : tile('–', 'mock ishlanmagan')}</div>
      <h2>Ko‘nikmalar</h2>${ks.length ? `<table><thead><tr><th>Ko‘nikma</th><th>Mashqlar</th><th>O‘quvchi</th><th>${s.type === 'guest' ? 'Mehmonlar' : 'Guruh'} o‘rtachasi</th></tr></thead><tbody>${ks.map(k => `<tr><td>${E(k)}</td><td>${me[k].n}</td><td><b>${me[k].a}%</b></td><td>${gr[k] ? gr[k].a + '%' : '–'}</td></tr>`).join('')}</tbody></table>${ks.some(k => !gr[k]) ? '<p class="u2sub">“–”: hali kamida 3 o‘quvchi ishlamagan.</p>' : ''}` : '<p class="u2sub">Bu davrda tekshirilgan mashq yo‘q.</p>'}
      ${M.length ? `<h2>Mock testlar</h2><table><thead><tr><th>Sana</th><th>Test</th><th>To‘g‘ri javob</th><th>Ball</th></tr></thead><tbody>${M.slice(0, 5).map(r => `<tr><td>${dmY(r.at)}</td><td>${E(gaBase(r.ti))}</td><td>${r.ok}/${r.of}</td><td><b>${r.b}/75</b> · ${E(lv(r))}</td></tr>`).join('')}</tbody></table>${M.length > 5 ? `<p class="u2sub">Oxirgi 5 tasi. Jami: ${M.length} ta.</p>` : ''}` : ''}
      ${good.length || W.length ? `<h2>Xulosa</h2>${good.length ? `<p><b>Yaxshi natija:</b> ${good.map(k => `${E(k)} (${me[k].a}%)`).join(', ')}.</p>` : ''}${W.length ? `<p><b>Ko‘proq mashq kerak:</b></p><ul>${W.map(o => `<li>${E(tyName(o.t))}: ${o.show[1]} savoldan ${o.show[0]} tasi to‘g‘ri (${o.show[3] ? 'jami ' + o.show[2] + ' ta mock' : 'oxirgi 60 kun'})</li>`).join('')}</ul>` : ''}` : ''}
      ${com ? `<h2>Ustoz izohi</h2><p class="u2com">${E(com.split('\n').length > 8 ? com.replace(/\n/g, ' ') : com)}</p>` : ''}
      <div class="u2sig"><span>Ustoz: A’zamjon Toxirov</span><span>Ota-ona imzosi</span></div>
      <p class="u2ft">Natijalar EDUNEST Multi-Level platformasidagi mashqlardan olingan. Mock ballari platforma hisobi, rasmiy sertifikat emas.</p></div>`;
  }
  let unprint = () => {};
  function preview(s, page) {
    const tgApp = window.Telegram && Telegram.WebApp && Telegram.WebApp.initData;
    modal(`<h3>Hisobot tayyor</h3><div class="u2pv">${page}</div><p class="muted">${tgApp ? 'Telegram ichida chop etish ochilmasligi mumkin: saytni brauzerda oching yoki shu ekranni rasmga oling.' : 'PDF kerak bo‘lsa, chop etish oynasida «PDF sifatida saqlash»ni tanlang.'}</p>`,
      [{ t: 'Yopish' }, { t: '🖨️ Chop etish', cls: 'red', keep: 1, f: () => {
        unprint();
        const st = document.createElement('style'), t = document.title; st.textContent = '@page{size:A4 portrait;margin:0}'; document.head.append(st);
        document.body.classList.add('u2-print'); document.title = s.name + ' · hisobot';
        unprint = () => { removeEventListener('afterprint', unprint); st.remove(); document.body.classList.remove('u2-print'); document.title = t; unprint = () => {}; };
        addEventListener('afterprint', unprint); setTimeout(() => print(), 60);
        return false; } }]);
    const m = q('.modal-bg .modal'), pv = q('.u2pv', m), pg = q('.u2a4', pv); let k = 12.5, box = q('#u2PrintBox');
    m.classList.add('u2pm');
    while (pg.scrollHeight > pg.clientHeight + 1 && k > 8) pg.style.fontSize = (k -= .5) + 'px';   // always one page
    if (!box) { box = document.createElement('div'); box.id = 'u2PrintBox'; document.body.append(box); }
    box.innerHTML = pv.innerHTML;
    pg.style.zoom = pv.clientWidth / pg.offsetWidth;
  }

  /* ---------- wiring ---------- */
  function view(F, box) {
    if (!box) return;
    if (F.u2g !== F.g) { F.u2g = F.g; F.u2qall = 0; }
    qa('.gaf .gap,.gaf .gad').forEach(x => { x.hidden = true; });   // these views have their own period
    return { stop: stopView, gmap: gmapView, next: nextView }[F.v](F, box);
  }
  const st = document.createElement('style'); st.id = 'u2css';
  st.textContent = `
.gav:has([data-gv="stop"]){grid-template-columns:repeat(8,1fr)}
@media (max-width:999px){.gav:has([data-gv="stop"]){grid-template-columns:repeat(4,1fr)}}
@media (max-width:600px){.gav:has([data-gv="stop"]){grid-template-columns:repeat(3,minmax(0,1fr))}.gav:has([data-gv="stop"]) button{font-size:12.5px;padding:10px 0}}
.gap[hidden],.gad[hidden]{display:none!important}
.u2up,.u2dn,.u2eq{font-style:normal;font-size:12px;font-weight:700}.u2up{color:#159947}.u2dn{color:#E3101F}.u2eq{color:var(--mute)}body.dark .u2up{color:#4CC27B}body.dark .u2dn{color:#FF6B75}
.u2ld{grid-column:1/-1;margin:14px 0 10px;font-size:16px;line-height:1.45;color:var(--ink)}.u2ld small{display:block;margin-top:3px;font-size:14px;color:var(--mute)}.u2sg .u2ld{margin:4px 0 0}
.u2n0{font-size:12.5px;margin:8px 0 0}.u2tw{overflow-x:auto;padding:10px 14px 12px}.u2ch{margin-top:12px}
.u2gs,.u2mt,.u2hm{border-collapse:collapse;width:100%}.u2gs th,.u2gs td{padding:8px 10px 8px 0;text-align:left;border-bottom:1px solid var(--line);font-size:14px;white-space:nowrap}.u2gs thead th{white-space:normal;vertical-align:bottom;line-height:1.25}.u2big{font-size:16px}.u2gs small,.u2gs thead th{color:var(--mute)}.u2gs tr.on th{color:var(--red)}
.u2bar{display:flex;gap:10px;align-items:center;justify-content:space-between;flex-wrap:wrap;margin:10px 0}.u2bar label{display:flex;gap:8px;align-items:center;font-size:14px;font-weight:700}.u2bar input,.u2ck input{width:20px;height:20px}
.u2l{display:grid;gap:10px}.u2r{display:flex;gap:10px;align-items:flex-start;padding:12px 14px;border-left:4px solid var(--line)}.u2r.st-stop{border-left-color:#E3101F}.u2r.st-idle,.u2r.st-down{border-left-color:#D98A06}.u2r.st-ok{border-left-color:#159947}
.u2ck{padding-top:8px;flex:0 0 20px}.u2m{flex:1;min-width:0}.u2h{display:flex;flex-wrap:wrap;gap:4px 10px;align-items:center}.u2h .who{flex:0 1 auto}.u2st{font-size:13px;font-weight:700;flex:1 0 auto}.u2bell{min-height:38px;padding:6px 12px;font-size:13.5px}
.u2f{display:grid;grid-template-columns:1.4fr 1fr 1fr;gap:8px;margin-top:8px}.u2f span{display:flex;flex-direction:column}.u2f b{font-size:14px}.u2f small{font-size:11.5px;color:var(--mute)}.u2w{font-size:13px;margin:6px 0 0;color:var(--mute)}.u2w a{color:inherit;font-weight:700}
.u2ty{grid-template-columns:minmax(150px,46%) 1fr 46px}
@media (max-width:600px){.u2h{display:grid;grid-template-columns:minmax(0,1fr) auto}.u2h .who{min-width:0}.u2bell{grid-column:2;grid-row:1}.u2st{grid-column:1/-1}.u2f{grid-template-columns:1.9fr 1fr .8fr}.u2bar .btn{width:100%}.u2ty{grid-template-columns:1fr 46px}.u2ty .skb{grid-column:1/-1;grid-row:2}}
.u2tpl{display:flex;gap:8px 16px;flex-wrap:wrap;margin:12px 0}.u2tpl label{display:flex;gap:6px;align-items:center;min-height:32px}.u2ul{margin:6px 0 0 18px}.u2nm{max-height:120px;overflow:auto}
.u2mt th,.u2mt td{padding:6px 8px 6px 0;border-bottom:1px solid var(--line);font-size:13px;text-align:left}.u2mt thead th{vertical-align:bottom}.u2mt thead span{display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:3;max-width:108px;overflow:hidden;line-height:1.25}.u2mt thead small{color:var(--mute);font-weight:500;white-space:nowrap}
.u2mt tr>:first-child,.u2hm tr>:first-child{position:sticky;left:-14px;background:var(--card);z-index:1;padding-left:14px}.u2mt .lnk,.u2hm .lnk{display:block;width:max-content;max-width:200px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}@media (max-width:600px){.u2mt .lnk,.u2hm .lnk{max-width:118px}}
.u2pc{position:relative;height:22px;min-width:64px;border-radius:6px;background:var(--track);overflow:hidden}.u2pc b{position:absolute;inset:0 auto 0 0;background:#D98A06;opacity:.45}.u2pc.full b{background:#27AE60;opacity:.75}.u2pc span{position:relative;font-size:12px;font-weight:700;padding:0 6px;line-height:22px}
.u2hm th,.u2hm td{padding:2px;text-align:center;font-size:11px}.u2hm thead th{color:var(--mute)}.u2hm thead th.mon{color:#E3101F}.u2hm tbody th{text-align:left;padding-right:8px;font-size:13px}.u2tot th,.u2tot td{color:var(--mute);font-weight:700}
.u2hm i,.u2leg i{display:inline-block;width:16px;height:16px;border-radius:4px;background:var(--track);vertical-align:middle}.u2hm .h1,.u2leg .h1{background:#A9DDBE}.u2hm .h2,.u2leg .h2{background:#4CC27B}.u2hm .h3,.u2leg .h3{background:#15803D}.u2leg{font-size:12.5px;margin:10px 0 0;display:flex;flex-wrap:wrap;gap:6px 14px}.u2leg span{white-space:nowrap}.u2leg i{margin-right:5px}
.u2qa{display:flex;flex-wrap:wrap;gap:6px 14px;align-items:center;margin-top:6px}.u2qb{padding:5px 12px;min-height:38px;font-size:13px}.u2qa summary{cursor:pointer;font-size:13px;font-weight:700;color:var(--mute)}.u2qa details{font-size:13px}.u2qa .lnk{font-size:13px}
.u2qt{background:var(--track);border-radius:10px;padding:10px 12px;margin-top:8px;font-size:14px}.u2qt[hidden]{display:none}.u2qt p{margin:4px 0}.u2qt ul{margin:4px 0 0;padding:0;list-style:none}.u2gap{color:var(--red)}body.dark .u2gap{color:#FF6B75}
.u2sg{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,300px),1fr));gap:12px;margin:12px 0;align-items:start}.u2sg .pfc{margin:0}@media (min-width:700px){.u2sg [data-u2="weak"]{grid-row:span 2}}.u2cmp,.u2wk{display:grid;gap:10px}
.u2cr{display:grid;grid-template-columns:92px 1fr 72px;gap:10px;align-items:center}.u2cr span{display:flex;flex-direction:column;font-weight:700;font-size:14px}.u2cr small{font-size:11.5px;color:var(--mute);font-weight:600}.u2cr em{font-style:normal;font-weight:800;display:flex;flex-direction:column;text-align:right}
.u2bb{position:relative;height:12px;border-radius:99px;background:var(--track)}.u2bb b{position:absolute;inset:0 auto 0 0;border-radius:99px}.u2bb b.g{background:#159947}.u2bb b.y{background:#D98A06}.u2bb b.r{background:#E3101F}.u2bb i{position:absolute;top:-4px;bottom:-4px;width:3px;margin-left:-1px;background:var(--head);border-radius:2px}
.u2wr{display:grid;grid-template-columns:1fr auto 42px;gap:8px;align-items:center;font-size:13.5px}.u2wr span{display:flex;flex-direction:column;grid-column:1}.u2wr small{color:var(--mute)}.u2wr em{font-style:normal;font-weight:800;text-align:right;grid-column:3}
.u2lb{font-style:normal;font-size:11.5px;font-weight:700;padding:3px 8px;border-radius:99px;background:var(--track);color:var(--mute);grid-column:2;max-width:110px;text-align:center}.u2lb.weak{background:#FFE3E5;color:#B00D19}.u2lb.maybe{background:#FFF3D6;color:#7A4F00}.u2more{margin-top:10px}.u2more summary{cursor:pointer;font-weight:700;font-size:13.5px;margin-bottom:10px}
.u2nl{display:grid;gap:6px}.u2n{position:relative;background:var(--track);border-radius:10px;padding:8px 34px 8px 10px}.u2n p{margin:0;white-space:pre-wrap;overflow-wrap:anywhere;font-size:14px}.u2n small{color:var(--mute);font-size:11.5px}.u2n .lnk{position:absolute;right:4px;top:0;min-width:32px;min-height:32px;text-align:center}.u2n .lnk[data-sure]{position:static;color:var(--red);margin-left:10px;font-size:12.5px}
.u2ta{width:100%;box-sizing:border-box;border:1.5px solid var(--line);border-radius:10px;padding:8px 10px;font:inherit;margin:8px 0;background:transparent;color:inherit}.u2lab{display:block;margin-top:8px;font-weight:700;font-size:14px}
.modal.u2pm{max-width:640px;max-height:calc(100dvh - 36px);overflow:auto}.u2pv{overflow:hidden;border:1px solid var(--line);border-radius:6px;margin:10px 0}
.u2a4{width:210mm;height:296.5mm;overflow:hidden;box-sizing:border-box;padding:14mm;background:#fff;color:#141B2D;font:12.5px/1.45 Onest,Arial,sans-serif;text-align:left;-webkit-print-color-adjust:exact;print-color-adjust:exact}
.u2a4 *{box-sizing:border-box;color:inherit}.u2a4 p{margin:.5em 0 0;font-size:1em}.u2a4 .u2top{display:flex;justify-content:space-between;border-top:6px solid #141B2D;border-bottom:2px solid #E3101F;padding:.8em 0 .6em}.u2a4 .u2top b{color:#C20D1A;letter-spacing:.06em}
.u2a4 h1{font:700 2em/1.2 Onest,Arial,sans-serif;margin:.7em 0 0;letter-spacing:0}.u2a4 h2{font:700 1.15em/1.3 Onest,Arial,sans-serif;margin:1.5em 0 .5em;padding-bottom:.3em;border-bottom:1px solid #C9D0DC;letter-spacing:0}.u2a4 .u2sub,.u2a4 .u2ft,.u2a4 th,.u2a4 .u2ti span,.u2a4 .u2sig span{color:#4A5468}
.u2a4 .u2ti{display:grid;grid-template-columns:repeat(4,1fr);gap:.8em;margin-top:1.4em}.u2a4 .u2ti div{border:1px solid #C9D0DC;border-radius:.8em;padding:.8em}.u2a4 .u2ti b{display:block;font-size:1.8em;line-height:1.2}.u2a4 .u2ti span{font-size:.92em;line-height:1.3;display:block}
.u2a4 table{width:100%;border-collapse:collapse}.u2a4 td,.u2a4 th{text-align:left;padding:.45em .5em .45em 0;border-bottom:1px solid #E6EAF0;font-size:1em}.u2a4 th{font-weight:600;font-size:.92em}.u2a4 ul{margin:.3em 0 0 1.4em;padding:0}.u2a4 .u2com{white-space:pre-wrap;overflow-wrap:anywhere}
.u2a4 .u2sig{display:flex;justify-content:space-between;margin-top:3.4em}.u2a4 .u2sig span{width:44%;border-top:1px solid #141B2D;padding-top:.4em;font-size:.92em}.u2a4 .u2ft{margin-top:1.8em;font-size:.88em}
#u2PrintBox{display:none}@media print{body.u2-print>*:not(#u2PrintBox){display:none!important}body.u2-print #u2PrintBox{display:block}body.u2-print,html:has(body.u2-print){background:#fff!important;margin:0;padding:0}}
`;
  document.head.append(st);
  const i = GA_V.findIndex(v => v[0] === 'q'); GA_V.splice(i + 1 || GA_V.length, 0, ...VIEWS);
  window.U2 = { own: v => OWN.has(v), view, student, _q: qText };
  // the page was drawn before this file loaded (a slow line): once more, with the new parts
  if (q('.gav [data-gv="grp"]') && !q('.gav [data-gv="stop"]')) tAct(); else if (q('.wrap.st') && /^#\/teacher\/s\//.test(location.hash)) route();
})();
