/* aitarix.js — «AI tarixim»: a student's own AI Writing and AI Speaking checks in one place (Multi-Level, Tahlil tab).
   ML - AI (session 7), 23.12.2026, BIG STEPS Part 6. Read only: one GET `aihist` {id,t} (the last 20 checks with their result JSON),
   only when the student taps «Ko‘rish». Nothing is written anywhere; no sound, no vibration (the AI pages' rule of 26.11).
   Shows, per skill: what to fix first, the mistakes that repeat (in how many checks), the criteria (last checks against the earlier
   ones, only with enough checks), and every result on its own scale (Writing points of the part, Speaking x/40), always «taxminiy».
   The 29.11 W+S mock is left out (its Writing rows have source wsm<digit>…, its Speaking rows only mock 6's four questions).
   Joined by ML - SITE & SERVER: platform\aitarix.js -> js/aitarix.js after js/app.js; Tahlil gets <div id="tlAiH"></div> and
   AITARIX.mount(el,{get:cget,id:U.id,t:U.t}). Every class starts with aih-. */
(function(){
'use strict';
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const MOCK6=['1. Do you have a large extended family?',
  '1. What do you see in these pictures? (Describe and compare two photos. Picture A: A girl taking an online lesson on a laptop at home.',
  '1. Describe a moment in your life when you felt genuinely happy.',
  '1. Discuss the statement: "Students should be allowed to choose their own subjects in school."'];
const isMock=c=>/^wsm[0-9]/.test(String(c.src||''))||(/^S/.test(String(c.type||''))&&MOCK6.some(p=>String(c.task||'').indexOf(p)===0));
const PARTS={W:[['1.1','Part 1.1'],['1.2','Part 1.2'],['2','Part 2']],S:[['S1.1','Part 1.1'],['S1.2','Part 1.2'],['S2','Part 2'],['S3','Part 3']]};
const MAXW={'1.1':15,'1.2':20,'2':40};
const CRIT={task:'Topshiriq',grammar:'Grammatika',vocabulary:'Lug‘at',organisation:'Tuzilish',mechanics:'Imlo va tinish belgilari',
  fluency:'Ravonlik',pronunciation:'Talaffuz',coherence:'Bog‘liqlik',range:'Lug‘at boyligi',accuracy:'Aniqlik'};
const MTY={grammar:'Grammatika',vocabulary:'Lug‘at',spelling:'Imlo',punctuation:'Tinish belgilari',style:'Uslub',register:'Rasmiy / norasmiy uslub',
  organisation:'Tuzilish',pronunciation:'Talaffuz',fluency:'Ravonlik'};
const NAME={W:'Writing',S:'Speaking'};
const UNIT={W:'matn',S:'javob'};
const MORE={W:'yangi matn yozib, uni ham tekshirtiring',S:'yangi savollarga ham javob bering'};
const COL={W:'#7C3AED',S:'#0E9F6E'};
const skOf=t=>/^S/.test(String(t||''))?'S':'W';
const dmy=ms=>{const d=new Date(ms);return ('0'+d.getDate()).slice(-2)+'.'+('0'+(d.getMonth()+1)).slice(-2)+'.'+d.getFullYear()};
const avg=a=>a.length?a.reduce((x,y)=>x+y,0)/a.length:0;
const r1=x=>Math.round(x*10)/10;
/* one check, on its own scale */
function own(c){const r=c.r||{},sk=skOf(c.type);
  if(sk==='S'){const tot=+r.total;return isFinite(tot)&&r.scores?{v:tot,max:40}:{v:+c.score||0,max:75}}
  const mx=+r.max||MAXW[c.type];if(r.points!=null&&mx)return {v:+r.points,max:mx};
  return {v:+c.score||0,max:75}}   /* old results (before 5 criteria): /75 */
function prep(list){
  const L=(list||[]).filter(c=>c&&!isMock(c)&&c.r&&typeof c.r==='object').map(c=>Object.assign({},c,{sk:skOf(c.type),at:+c.at||0}))
    .sort((a,b)=>a.at-b.at);
  return {W:L.filter(c=>c.sk==='W'),S:L.filter(c=>c.sk==='S')}}
/* the same text (or spoken answer) checked again is one piece of work: for the mistakes and the criteria only its newest check counts.
   A check without a stored text is never merged with another. */
const norm=s=>String(s==null?'':s).toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim();
const keyOf=(c,i)=>norm(c.text)||'#'+i;
function uniq(L){const last=new Map();L.forEach((c,i)=>last.set(keyOf(c,i),i));return L.filter((c,i)=>last.get(keyOf(c,i))===i)}
/* the mistakes that repeat (errors only, not tips): by type, in how many checks. Inside a type the exact same mistake (capitals and
   spaces aside) is one line with its own count: the most repeated first, then the newest. */
const same=m=>(m.original+' → '+m.correction).toLowerCase().replace(/\s+/g,' ').trim();
function repeats(L){const T={};
  L.forEach(c=>{const seen={};((c.r.mistakes)||[]).forEach(m=>{if(!m||m.kind==='tip')return;const t=MTY[m.type]?m.type:'grammar',x=T[t]||(T[t]={t,n:0,ex:{}});
    if(!seen[t]){seen[t]=1;x.n++}
    if(!m.original)return;const k=same(m),e=x.ex[k]||(x.ex[k]={n:0});if(!seen[k]){seen[k]=1;e.n++}
    e.o=m.original;e.c=m.correction;e.e=m.explain_uz;e.at=c.at})});
  return Object.values(T).map(x=>({t:x.t,n:x.n,ex:Object.values(x.ex).sort((a,b)=>b.n-a.n||b.at-a.at)})).sort((a,b)=>b.n-a.n||b.ex.length-a.ex.length)}
/* words whose pronunciation was flagged in 2 or more Speaking checks */
function pronRep(L){const W=Object.create(null);L.forEach(c=>{const seen=Object.create(null);((c.r.pronunciation)||[]).forEach(p=>{const w=String(p&&p.word||'').trim().toLowerCase();
  if(!w||seen[w])return;seen[w]=1;if(!W[w])W[w]={w:p.word,n:0,tip:p.tip_uz};W[w].n++})});
  return Object.values(W).filter(x=>x.n>=2).sort((a,b)=>b.n-a.n).slice(0,5)}
/* the criteria: average of the last (up to) 5 checks; against the 5 before only with at least 3 in each */
function crits(L){const keys=[];L.forEach(c=>Object.keys(c.r.scores||{}).forEach(k=>{if(keys.indexOf(k)<0)keys.push(k)}));
  return keys.map(k=>{const v=L.map(c=>(c.r.scores||{})[k]).map(Number).filter(x=>isFinite(x));if(!v.length)return null;
    const now=v.slice(-5),bef=v.slice(-10,-5),last=L.slice().reverse().find(c=>c.r.criteria_uz&&c.r.criteria_uz[k]);
    return {k,name:CRIT[k]||k,a:r1(avg(now)),n:now.length,d:now.length>=3&&bef.length>=3?r1(avg(now)-avg(bef)):null,tip:last?last.r.criteria_uz[k]:''}})
    .filter(Boolean)}
function spark(vals,max,col){if(vals.length<2)return '';const w=84,h=30,p=4,
  pts=vals.map((v,i)=>[p+i*(w-2*p)/(vals.length-1),h-p-(Math.max(0,Math.min(max,v))/max)*(h-2*p)]);
  return `<svg class="aih-sp" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" aria-hidden="true"><polyline fill="none" stroke="${col}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" points="${pts.map(x=>x.map(r1).join(',')).join(' ')}"/>${pts.map((x,i)=>i===pts.length-1?`<circle cx="${r1(x[0])}" cy="${r1(x[1])}" r="3" fill="${col}"/>`:'').join('')}</svg>`}
const bar=(pc,col)=>`<span class="aih-bar"><i style="width:${Math.max(3,Math.min(100,Math.round(pc)))}%;background:${col}"></i></span>`;

function skillHTML(k,L){const col=COL[k],link=`<a class="aih-go" href="mashq.html#${k==='W'?'ai':'speak'}">AI ${NAME[k]} yordamchini ochish <span aria-hidden="true">→</span></a>`;
  if(!L.length)return `<p class="aih-empty">Hali AI ${NAME[k]} tekshiruvi yo‘q. Birinchi tekshiruvdan keyin bu yerda tarixingiz chiqadi.</p>${link}`;
  const D=uniq(L),last5=D.slice(-5),R=repeats(D),R5=repeats(last5),C=crits(D),lo=C.slice().sort((a,b)=>a.a-b.a);
  const top=R5.find(x=>x.n>=2)||null,one=R5.reduce((a,x)=>a.concat(x.ex),[]).filter(e=>e.n>=2).sort((a,b)=>b.n-a.n||b.at-a.at)[0]||null;
  const weak=lo.length>1&&lo[0].a<lo[lo.length-1].a?lo[0]:null;   /* all equal: none is the lowest */
  const exHTML=x=>x&&x.o?`<p class="aih-ex"><s>${esc(x.o)}</s> → <ins>${esc(x.c)}</ins>${x.e?`<small>${esc(x.e)}</small>`:''}</p>`:'';
  let h='';
  /* 1. what to fix first */
  h+=`<div class="aih-first" style="--ac:${col}"><b class="aih-ft">Avval shuni tuzating</b>`;
  if(D.length<2)h+=`<p>Hozircha bitta ${UNIT[k]} tekshirilgan. Aniqroq maslahat uchun ${MORE[k]}.</p>`;
  if(one)h+=`<p>Aynan shu xato oxirgi ${last5.length} ta tekshiruvdan <b>${one.n}</b> tasida takrorlandi:</p>`+exHTML(one);
  if(top)h+=`<p><b>${esc(MTY[top.t])}</b> xatolari oxirgi ${last5.length} ta tekshiruvdan <b>${top.n}</b> tasida ${one?'uchradi':'takrorlandi'}.</p>`+(one?'':exHTML(top.ex[0]));
  if(weak&&D.length>=2)h+=`<p>Eng past mezon: <b>${esc(weak.name)}</b> — o‘rtacha <b>${weak.a}/10</b> (oxirgi ${weak.n} ta).${weak.tip?`<small>${esc(weak.tip)}</small>`:''}</p>`;
  if(D.length>=2&&!top&&!weak)h+=`<p>Takrorlanayotgan xato topilmadi. Shu tarzda davom eting.</p>`;
  h+=`</div>`;
  /* 2. results on their own scale, by part */
  const rows=PARTS[k].map(([ty,lb])=>{const a=L.filter(c=>c.type===ty);if(!a.length)return '';const o=a.map(own),z=o[o.length-1],mx=z.max;
    const best=Math.max(...o.filter(x=>x.max===mx).map(x=>x.v));
    return `<div class="aih-pr"><span class="aih-pl"><b>${lb}</b><small>${a.length} ta · eng yaxshi ${best}/${mx}</small></span>${spark(o.filter(x=>x.max===mx).map(x=>x.v),mx,col)}<em>${z.v}<i>/${mx}</i></em></div>`}).join('');
  h+=`<h3 class="aih-h">Natijalar <small>har bir qism o‘z ballida</small></h3><div class="aih-prs">${rows}</div>`;
  /* 3. the mistakes that repeat */
  const rep=R.filter(x=>x.n>=2);
  h+=`<h3 class="aih-h">Takrorlanayotgan xatolar <small>${D.length} ta tekshiruvdan</small></h3>`;
  if(D.length<L.length)h+=`<p class="aih-note">Qayta tekshirilgan bir xil ${UNIT[k]} bir marta hisoblanadi.</p>`;
  if(D.length<2)h+=`<p class="aih-empty">Kamida 2 ta har xil ${UNIT[k]} tekshirilgach ko‘rinadi.</p>`;
  else if(!rep.length)h+=`<p class="aih-empty">Hozircha bir xil turdagi xato 2 marta takrorlanmadi.</p>`;
  else h+=rep.slice(0,5).map(x=>`<details class="aih-rep"><summary><span><b>${esc(MTY[x.t])}</b><small>${x.n} ta tekshiruvda</small></span>${bar(x.n/D.length*100,col)}<em>${x.n}/${D.length}</em></summary>
      <ul>${x.ex.slice(0,3).map(e=>`<li><s>${esc(e.o)}</s> → <ins>${esc(e.c)}</ins>${e.e?`<small>${esc(e.e)}</small>`:''}<i>${e.n>=2?`<b>${e.n} ta tekshiruvda</b> · `:''}${dmy(e.at)}</i></li>`).join('')}</ul></details>`).join('');
  if(k==='S'){const P=pronRep(D);if(P.length)h+=`<h3 class="aih-h">Talaffuzida xato takrorlangan so‘zlar</h3><ul class="aih-pw">${P.map(p=>`<li><b>${esc(p.w)}</b> <small>${p.n} marta${p.tip?' · '+esc(p.tip):''}</small></li>`).join('')}</ul>`}
  /* 4. the criteria */
  if(C.length)h+=`<h3 class="aih-h">Mezonlar <small>oxirgi ${Math.min(5,D.length)} ta tekshiruv o‘rtachasi, 10 dan</small></h3><div class="aih-cr">${C.map(c=>
    `<div class="aih-c"><span>${esc(c.name)}</span>${bar(c.a*10,col)}<em>${c.a}${c.d!=null&&c.d!==0?` <b class="${c.d>0?'up':'dn'}">${c.d>0?'+':''}${c.d}</b>`:''}</em></div>`).join('')}</div>`+
    (C.some(c=>c.d!=null)?`<p class="aih-note">+ / − : oxirgi 5 ta tekshiruv undan oldingilariga nisbatan.</p>`:'');
  /* 5. every check, newest first */
  h+=`<details class="aih-all"><summary>Barcha tekshiruvlar (${L.length})</summary><ol>${L.slice().reverse().map(c=>{const o=own(c),lb=(PARTS[k].find(p=>p[0]===c.type)||[0,c.type])[1];
    return `<li><span>${dmy(c.at)}</span><b>${esc(lb)}</b><em>${o.v}/${o.max}${c.level?` · ${esc(c.level)}`:''}</em></li>`}).join('')}</ol></details>`;
  return h+link}

function cardHTML(st){
  const head=`<div class="aih-hd"><div><h2>AI tarixim</h2><small>Writing va Speaking tekshiruvlaringiz bir joyda</small></div></div>`;
  if(st.s==='idle')return head+`<p class="aih-intro">Ballaringiz qanday o‘zgargani, qaysi xatolar takrorlanayotgani va avval nimani tuzatish kerakligi.</p><button type="button" class="aih-btn" data-aih="open">Ko‘rish</button>`;
  if(st.s==='load')return head+`<p class="aih-empty" role="status">Yuklanmoqda…</p>`;
  if(st.s==='err')return head+`<p class="aih-empty" role="alert">Ma’lumot yuklanmadi. Internetni tekshirib, qayta urinib ko‘ring.</p><button type="button" class="aih-btn" data-aih="open">Qayta urinish</button>`;
  const D=st.d,k=st.k;
  return head+`<div class="aih-tabs" role="tablist">${['W','S'].map(x=>`<button type="button" role="tab" aria-selected="${x===k}" class="${x===k?'on':''}" data-aih="tab" data-k="${x}">${NAME[x]} <small>${D[x].length}</small></button>`).join('')}</div>
    <div class="aih-body" role="tabpanel">${skillHTML(k,D[k])}</div>
    <p class="aih-note">AI bahosi taxminiy: bu rasmiy imtihon natijasi emas.${st.full?' Faqat oxirgi tekshiruvlaringiz ko‘rsatilgan.':''}</p>`}

const CSS=`.aih{padding:16px 18px;margin-bottom:14px}
.aih-hd h2{margin:0;font-size:19px}.aih-hd small{color:var(--mute,#64748b);font-weight:600;font-size:12.5px}
.aih-intro{margin:10px 0 12px;font-size:14.5px;line-height:1.5;color:var(--ink,#0f172a)}
.aih-btn{min-height:44px;padding:0 22px;border-radius:12px;border:0;background:var(--ink,#0E141B);color:var(--card,#fff);font:inherit;font-weight:700;font-size:15px;cursor:pointer}
.aih-empty{margin:8px 0;font-size:14px;color:var(--mute,#64748b)}
.aih-tabs{display:flex;gap:6px;margin:12px 0 4px}
.aih-tabs button{flex:1;min-height:44px;border-radius:12px;border:1px solid var(--line,#e2e8f0);background:transparent;color:var(--ink,#0f172a);font:inherit;font-weight:700;font-size:15px;cursor:pointer}
.aih-tabs button small{font-weight:600;color:var(--mute,#64748b)}
.aih-tabs button.on{background:var(--ink,#0E141B);color:var(--card,#fff);border-color:transparent}.aih-tabs button.on small{color:inherit;opacity:.75}
.aih-first{margin:12px 0 4px;padding:12px 14px;border-radius:14px;border-left:4px solid var(--ac);background:color-mix(in srgb,var(--ac) 9%,transparent);font-size:14.5px;line-height:1.5}
.aih-first p{margin:6px 0}.aih-ft{font-size:15px}.aih-first small,.aih-rep small,.aih-ex small{display:block;color:var(--mute,#64748b);font-size:13px;margin-top:2px}
.aih s{color:#B42318;text-decoration-thickness:1.5px}.aih ins{color:#067647;text-decoration:none;font-weight:700}
/* a very long word breaks instead of widening the card */
.aih s,.aih ins,.aih-first small,.aih-rep li small,.aih-pw b{overflow-wrap:anywhere}
/* the arrow of every row that opens */
.aih summary::after{content:'';flex:none;width:8px;height:8px;margin:-4px 3px 0 5px;border:solid var(--mute,#64748b);border-width:0 2px 2px 0;transform:rotate(45deg)}
.aih details[open]>summary::after{margin-top:4px;transform:rotate(225deg)}
body.dark .aih s{color:#FF8A92}body.dark .aih ins{color:#4ADE80}
.aih-h{margin:16px 0 8px;font-size:15px}.aih-h small{color:var(--mute,#64748b);font-weight:600;font-size:12px;margin-left:4px}
.aih-pr,.aih-c,.aih-rep summary{display:flex;align-items:center;gap:10px;padding:7px 0;border-bottom:1px solid var(--line,#e2e8f0)}
.aih-pl,.aih-rep summary>span{flex:1;min-width:0}.aih-pl b,.aih-rep summary b{display:block;font-size:14.5px}.aih-pl small,.aih-rep summary small{color:var(--mute,#64748b);font-size:12.5px}
.aih-pr em,.aih-c em,.aih-rep summary em{font-style:normal;font-weight:800;min-width:52px;text-align:right;font-size:15px}.aih-pr em i{font-style:normal;font-weight:600;color:var(--mute,#64748b);font-size:12px}
.aih-sp{flex:none}
.aih-bar{flex:1;max-width:140px;height:8px;border-radius:9px;background:var(--line,#e2e8f0);overflow:hidden}.aih-bar i{display:block;height:100%;border-radius:9px}
.aih-c span{flex:1;font-size:14px}.aih-c b.up{color:#067647}.aih-c b.dn{color:#B42318}body.dark .aih-c b.up{color:#4ADE80}body.dark .aih-c b.dn{color:#FF8A92}
.aih-rep summary{cursor:pointer;list-style:none;min-height:44px}.aih-rep summary::-webkit-details-marker{display:none}
.aih-rep ul,.aih-pw{margin:6px 0 8px;padding-left:18px;font-size:14px;line-height:1.5}.aih-rep li{margin:6px 0}.aih-rep li i{display:block;font-style:normal;color:var(--mute,#64748b);font-size:12px}
.aih-all{margin-top:14px}.aih-all summary{cursor:pointer;font-weight:700;font-size:14.5px;min-height:44px;display:flex;align-items:center}
.aih-all ol{list-style:none;margin:0;padding:0}.aih-all li{display:flex;gap:10px;padding:7px 0;border-bottom:1px solid var(--line,#e2e8f0);font-size:14px}
.aih-all li span{color:var(--mute,#64748b);min-width:86px}.aih-all li b{flex:1}.aih-all li em{font-style:normal;font-weight:700}
.aih-note{font-size:12.5px;color:var(--mute,#64748b);margin:10px 0 0}
.aih-go{display:inline-block;margin-top:8px;padding:10px 0;font-size:14px;color:var(--red,#C8102E);font-weight:700;text-decoration:none}`;

function mount(el,ctx){if(!el||!ctx||typeof ctx.get!=='function')return;
  if(!document.getElementById('aih-css')){const s=document.createElement('style');s.id='aih-css';s.textContent=CSS;document.head.appendChild(s)}
  const st=mount.st&&mount.st.id===ctx.id?mount.st:{s:'idle',k:'W',id:ctx.id};mount.st=st;   /* kept while the page is open: the tab can be left and reopened */
  el.className='card aih';el.innerHTML=cardHTML(st);mount.el=el;mount.ctx=ctx;
  /* back from the AI page with the Back button: the phone brings the old page from its memory, so the list must be asked for again */
  if(!mount.on){mount.on=1;addEventListener('pageshow',e=>{if(!e.persisted)return;mount.st=null;if(mount.el.isConnected)mount(mount.el,mount.ctx)})}
  el.onclick=async e=>{const b=e.target.closest('[data-aih]');if(!b)return;
    if(b.dataset.aih==='tab'){st.k=b.dataset.k;el.innerHTML=cardHTML(st);return}
    if(b.dataset.aih==='open'){st.s='load';el.innerHTML=cardHTML(st);
      try{const j=await ctx.get({action:'aihist',id:ctx.id,t:ctx.t});if(!j||!j.ok)throw new Error('x');
        const list=j.checks||[];st.d=prep(list);st.full=list.length>=20;st.s='ok';if(!st.d.W.length&&st.d.S.length)st.k='S'}
      catch(x){st.s='err'}
      /* Tahlil may have been drawn again meanwhile: the answer goes into the box on screen now; after Back (a new st) an old answer is dropped */
      if(mount.st===st)mount.el.innerHTML=cardHTML(st)}}}
window.AITARIX={mount,_t:{prep,repeats,crits,own,isMock,pronRep,skillHTML}};   /* _t: for the tests only */
})();
