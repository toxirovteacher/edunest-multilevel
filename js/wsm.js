
/* ---------- copied unchanged from mashq.html (29.11.2026) ---------- */
const ST='edunest_mlb:';
const $=s=>document.querySelector(s);
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const ls=k=>{try{return localStorage.getItem(k)}catch(e){return null}};
const lset=(k,v)=>{try{localStorage.setItem(k,v)}catch(e){}};
const H=Object.fromEntries(new URLSearchParams(location.hash.slice(1)));
const own=e=>/^(INPUT|TEXTAREA)$/.test((e&&e.tagName)||'');
document.addEventListener('contextmenu',e=>{if(!own(e.target))e.preventDefault()});
document.addEventListener('copy',e=>{if(!own(document.activeElement))e.preventDefault()});
document.addEventListener('keydown',e=>{if((e.ctrlKey||e.metaKey)&&/^[spu]$/i.test(e.key))e.preventDefault()});

let SESSION=null;try{SESSION=JSON.parse(ls(ST+'session')||'null')}catch(e){}
const UID=SESSION&&SESSION.id||'anon';
function who(){let p=null;try{p=JSON.parse(ls(ST+'p:'+UID)||'null')}catch(e){}const n=p&&p.student?p.student.name:'';return (n||'EDUNEST')+(p&&p.student&&p.student.id?' · '+p.student.id:'')}
function watermark(){const t=esc(who());const svg=`<svg xmlns='http://www.w3.org/2000/svg' width='340' height='210'><text x='10' y='120' transform='rotate(-22 170 105)' font-family='Arial' font-size='15' font-weight='700' fill='rgba(20,27,45,0.055)'>${t}</text></svg>`;
  document.documentElement.style.setProperty('--wm',`url("data:image/svg+xml;utf8,${encodeURIComponent(svg)}")`)}
function fail(h,p,link){$('#main').innerHTML=`<div class="msg"><h2>${esc(h)}</h2><p>${esc(p)}</p><a href="${link||'./#/login'}">${link?'Xaritaga qaytish':'Platformaga kirish'}</a></div>`;$('#foot').hidden=true}
async function sha8(s){const h=new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s)));return [...h.slice(0,4)].map(b=>b.toString(16).padStart(2,'0')).join('')}
async function decrypt(buf){
  const K=ls(ST+'k');if(!K)throw new Error('nokey');
  if(String.fromCharCode(...buf.slice(0,4))!=='EDN1')throw new Error('bad');
  const salt=buf.slice(4,20),sk=ST+'dk:'+(await sha8(K))+':'+btoa(String.fromCharCode(...salt));let key=null;
  try{const c=sessionStorage.getItem(sk);if(c)key=await crypto.subtle.importKey('raw',Uint8Array.from(atob(c),x=>x.charCodeAt(0)),'AES-GCM',false,['decrypt'])}catch(e){}
  if(!key){  /* the 150 000-round key derivation is slow on phones: do it once per tab session, then reuse */
    const base=await crypto.subtle.importKey('raw',new TextEncoder().encode(K),'PBKDF2',false,['deriveKey']);
    const k2=await crypto.subtle.deriveKey({name:'PBKDF2',salt,iterations:150000,hash:'SHA-256'},base,{name:'AES-GCM',length:256},true,['decrypt']);
    try{sessionStorage.setItem(sk,btoa(String.fromCharCode(...new Uint8Array(await crypto.subtle.exportKey('raw',k2)))))}catch(e){}
    key=k2}
  return new Uint8Array(await crypto.subtle.decrypt({name:'AES-GCM',iv:buf.slice(20,32)},key,buf.slice(32)));
}
async function load(name){const r=await fetch(name+'.bin',{cache:'no-cache'});if(!r.ok)throw new Error('net');return decrypt(new Uint8Array(await r.arrayBuffer()))}
function toast(m){let d=document.getElementById('mtoast');if(!d){d=document.createElement('div');d.id='mtoast';d.setAttribute('role','status');d.style.cssText='position:fixed;left:50%;bottom:96px;transform:translateX(-50%);max-width:min(92vw,460px);background:#141B2D;color:#fff;padding:12px 18px;border-radius:14px;font-weight:600;font-size:15px;z-index:9999;box-shadow:0 12px 30px rgba(0,0,0,.3);text-align:center;transition:opacity .2s';document.body.appendChild(d)}d.textContent=m;d.style.opacity=1;clearTimeout(d._t);d._t=setTimeout(()=>d.style.opacity=0,3200)}
const wcount=t=>(String(t||'').trim().match(/\S+/g)||[]).length;
const CLOUD_URL="https://tuffyskazbkbezsghgtk.supabase.co/functions/v1/api";
/* every checked exercise / mock goes to the teacher (25.11.2026): queued in this browser, re-sent until the server has it (the server stores each cid once) */
const RQ=ST+'rq:'+UID;let rqBusy=false;
const isStu=()=>!!(SESSION&&SESSION.t&&SESSION.id&&SESSION.role!=='teacher');
async function rqFlush(){if(!isStu()||rqBusy)return;let q=[];try{q=JSON.parse(ls(RQ)||'[]')}catch(e){}if(!q.length)return;rqBusy=true;const sent=[];
  for(const b of q){try{const ctl=new AbortController(),t=setTimeout(()=>ctl.abort(),20000);
    const r=await fetch(CLOUD_URL,{method:'POST',body:JSON.stringify(Object.assign({},b,{action:'res',id:SESSION.id,t:SESSION.t,v:'ml'})),signal:ctl.signal});clearTimeout(t);
    const j=await r.json();if(j&&(j.ok||j.error==='bad'))sent.push(b.cid)}catch(e){}}
  let now=[];try{now=JSON.parse(ls(RQ)||'[]')}catch(e){}const left=now.filter(b=>!sent.includes(b.cid));
  if(left.length)lset(RQ,JSON.stringify(left));else try{localStorage.removeItem(RQ)}catch(e){}rqBusy=false}
function sendRes(b){if(!isStu())return;let q=[];try{q=JSON.parse(ls(RQ)||'[]')}catch(e){}
  b.cid=Date.now().toString(36)+Math.random().toString(36).slice(2,8);q.push(b);lset(RQ,JSON.stringify(q.slice(-40)));rqFlush()}
addEventListener('online',rqFlush);setTimeout(rqFlush,1500);
const AI_ICON='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3l1.8 4.7 4.7 1.8-4.7 1.8L12 16l-1.8-4.7-4.7-1.8 4.7-1.8z"/><path d="M19 15l.8 2.2 2.2.8-2.2.8L19 21l-.8-2.2-2.2-.8 2.2-.8z"/></svg>';
function aiEnabled(){let p=null;try{p=JSON.parse(ls(ST+'p:'+UID)||'null')}catch(e){}return !!(p&&p.ai)}
const AI_T={'1.1':{n:'Task 1.1 · norasmiy xat',lo:40,hi:60,max:15,lv:'B1'},'1.2':{n:'Task 1.2 · rasmiy xat',lo:120,hi:150,max:20,lv:'B2'},'2':{n:'Part 2 · esse',lo:180,hi:200,max:40,lv:'C1'}};
// [key, full name, short name for the chart]; older results have only the first four
const AI_C=[['task','Topshiriqni bajarish','Topshiriq'],['grammar','Grammatika','Grammatika'],['vocabulary','Lug‘at boyligi','Lug‘at'],['organisation','Izchillik va bog‘lanish','Bog‘lanish'],['mechanics','Imlo va tinish belgilari','Imlo']];
const aiCrit=r=>AI_C.filter(c=>r&&r.scores&&c[0] in r.scores);
const aiPts=r=>r&&r.max?`${r.points}/${r.max}`:`${r&&r.score75||0}/75`;
const AI_MT={grammar:'Grammatika',vocabulary:'Lug‘at',spelling:'Imlo',punctuation:'Tinish belgisi',style:'Uslub',register:'Rasmiylik',organisation:'Tuzilish'};
const AI_ERR={off:'AI tekshiruvi hozircha yoqilmagan. Ustozga murojaat qiling.',busy:'AI hozir juda band (bepul limit tugadi). 1–2 daqiqadan keyin qayta urinib ko‘ring.',
  limit:'Bugungi tekshiruvlar soni tugadi. Ertaga yana urinib ko‘ring.',short:'Kamida 10 ta so‘z yozing — AI juda qisqa matnni baholay olmaydi.',
  long:'Matn juda uzun (600 so‘zdan ko‘p). Faqat bitta topshiriq javobini yuboring.',auth:'Kirish muddati tugagan. Platformaga qaytadan kiring.',
  type:'Topshiriq turini tanlang.',net:'Internet bilan muammo. Ulanishni tekshirib, qayta urinib ko‘ring.',fail:'Tekshirib bo‘lmadi. Birozdan keyin qayta urinib ko‘ring.'};
async function aiCheck(type,task,text,src){
  if(!SESSION||!SESSION.t)return {ok:false,error:'auth'};
  const ctl=new AbortController();const tm=setTimeout(()=>ctl.abort(),150000);
  try{const r=await fetch(CLOUD_URL,{method:'POST',body:JSON.stringify({action:'aicheck',id:SESSION.id,t:SESSION.t,type,task,text,src}),signal:ctl.signal});return await r.json()}
  catch(e){return {ok:false,error:'net'}}finally{clearTimeout(tm)}
}
const AI_STEPS=['Matn o‘qilmoqda…','Xatolar qidirilmoqda…','5 mezon bo‘yicha baholanmoqda…','Yaxshilangan variant yozilmoqda…','Deyarli tayyor…'];
function aiLoading(host){let i=0;host.innerHTML=`<div class="aiload" role="status" aria-live="polite"><div class="dots"><i></i><i></i><i></i></div><b>${AI_STEPS[0]}</b><span>Odatda 15–40 soniya. Sahifani yopmang.</span></div>`;
  const b=host.querySelector('b');const iv=setInterval(()=>{i=Math.min(AI_STEPS.length-1,i+1);b.textContent=AI_STEPS[i]},7000);return ()=>clearInterval(iv)}
const lvShort=l=>l==='B1 dan past'?'B1−':l;
const lvColor=l=>l==='C1'?'#2ECC71':l==='B2'?'#4EA8FF':l==='B1'?'#F5B400':'#FF6B6B';
const critColor=v=>v>=9?'#0E8A4F':v>=7?'#2F80ED':v>=5?'#E0A800':'#C4121D';
function aiMarkText(text,ms){   // underline each mistake's fragment inside the student's own text
  const T=String(text||''),L=T.toLowerCase(),sp=[];
  ms.forEach((m,i)=>{const o=String(m.original||'').trim().toLowerCase();if(o.length<2)return;let from=0;
    for(;;){const k=L.indexOf(o,from);if(k<0)return;const e=k+o.length;if(!sp.some(s=>k<s.e&&e>s.s)){sp.push({s:k,e,i});return}from=k+1}});
  sp.sort((a,b)=>a.s-b.s);let out='',p=0;
  const nErr=ms.filter(x=>x.kind!=='tip').length;
  sp.forEach(s=>{const m=ms[s.i],tip=m.kind==='tip';out+=esc(T.slice(p,s.s))+`<mark data-mi="${s.i}" class="ty-${aiTy(m)}${tip?' tp':''}" tabindex="0" role="button">${esc(T.slice(s.s,s.e))}<sup>${tip?'T'+(s.i+1-nErr):s.i+1}</sup></mark>`;p=s.e});
  return out+esc(T.slice(p));
}
// colour group of a mistake: grammar / vocabulary / spelling / punctuation / other (style, register, organisation)
const aiTy=m=>['grammar','vocabulary','spelling','punctuation'].indexOf(m.type)>=0?m.type:'other';
const AI_TYN={grammar:'Grammatika',vocabulary:'Lug‘at',spelling:'Imlo',punctuation:'Tinish belgisi',other:'Uslub'};
function aiRadar(r,C0){   // small chart of the criteria (0–10)
  const C=C0||aiCrit(r),n=C.length,R=64,cx=95,cy=88;if(n<3)return '';
  const pt=(i,v)=>{const a=(-90+i*360/n)*Math.PI/180;return [cx+Math.cos(a)*R*v,cy+Math.sin(a)*R*v]};
  const ring=f=>C.map((_,i)=>pt(i,f).map(x=>x.toFixed(1)).join(',')).join(' ');
  const val=C.map(([k],i)=>pt(i,Math.max(.04,(r.scores[k]||0)/10)).map(x=>x.toFixed(1)).join(',')).join(' ');
  return `<svg class="radar" viewBox="-30 -4 250 186" role="img" aria-label="Mezonlar diagrammasi">
    ${[.25,.5,.75,1].map(f=>`<polygon points="${ring(f)}" class="rg"/>`).join('')}
    ${C.map((_,i)=>{const[x,y]=pt(i,1);return `<line x1="${cx}" y1="${cy}" x2="${x.toFixed(1)}" y2="${y.toFixed(1)}" class="rg"/>`}).join('')}
    <polygon points="${val}" class="rv"/>
    ${C.map((c,i)=>{const[x,y]=pt(i,1.28);return `<text x="${x.toFixed(1)}" y="${(y+3).toFixed(1)}" text-anchor="middle">${esc(c[2])}</text>`}).join('')}</svg>`;
}
/* shareable score card (PNG) — drawn on a canvas, then shared or downloaded */
async function aiShare(r,o){   // o (optional): {kind, title, big, unit, crit}
  o=o||{};const C=o.crit||aiCrit(r),big=String(o.big!=null?o.big:(r.max?r.points:r.score75)),unit=o.unit||'/'+(r.max||75);
  const W=1080,Hh=1080,cv=document.createElement('canvas');cv.width=W;cv.height=Hh;const x=cv.getContext('2d');
  try{await document.fonts.load('800 60px Onest')}catch(e){}
  const F=(w,s)=>`${w} ${s}px Onest, system-ui, sans-serif`;
  const g=x.createLinearGradient(0,0,W,Hh);g.addColorStop(0,'#141B2D');g.addColorStop(1,'#2B3A67');x.fillStyle=g;x.fillRect(0,0,W,Hh);
  x.fillStyle='#E3101F';x.fillRect(0,0,W,14);
  x.fillStyle='#fff';x.font=F(800,44);x.fillText('EDUNEST',80,120);x.fillStyle='rgba(255,255,255,.7)';x.font=F(600,32);x.fillText((o.kind||'AI Writing')+' · Multi-Level',80,168);
  const nm=(()=>{let p=null;try{p=JSON.parse(ls(ST+'p:'+UID)||'null')}catch(e){}return p&&p.student?p.student.name:''})();
  x.fillStyle='#fff';x.font=F(700,40);x.fillText(nm,80,270);x.fillStyle='rgba(255,255,255,.75)';x.font=F(500,32);x.fillText(o.title||(AI_T[r.type]||{}).n||'Writing',80,320);
  x.fillStyle='#fff';x.font=F(800,190);x.fillText(big,80,520);
  const wN=x.measureText(big).width;x.font=F(700,64);x.fillStyle='rgba(255,255,255,.7)';x.fillText(unit,90+wN,520);
  x.fillStyle=lvColor(r.level);x.beginPath();x.roundRect?x.roundRect(80,560,330,70,35):x.rect(80,560,330,70);x.fill();x.fillStyle='#141B2D';x.font=F(800,36);x.fillText('Daraja: '+lvShort(r.level),110,607);
  C.forEach(([k,n],i)=>{const y=700+i*62,v=(r.scores||{})[k]||0;x.fillStyle='rgba(255,255,255,.85)';x.font=F(600,30);x.fillText(n,80,y);
    x.fillStyle='rgba(255,255,255,.18)';x.fillRect(560,y-22,360,16);x.fillStyle=critColor(v);x.fillRect(560,y-22,36*v,16);x.fillStyle='#fff';x.font=F(700,30);x.fillText(v+'/10',940,y)});
  x.fillStyle='rgba(255,255,255,.55)';x.font=F(500,26);x.fillText('Taxminiy AI bahosi · toxirovteacher.github.io/edunest-multilevel',80,1030);
  const blob=await new Promise(res=>cv.toBlob(res,'image/png'));const file=new File([blob],o.kind?'EDUNEST-speaking-natija.png':'EDUNEST-writing-natija.png',{type:'image/png'});
  try{if(navigator.canShare&&navigator.canShare({files:[file]})){await navigator.share({files:[file],title:'EDUNEST '+(o.kind||'AI Writing')+' natijam'});return}}catch(e){if(e&&e.name==='AbortError')return}
  const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=file.name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),4000);
}
const miHTML=(m,i,n)=>`<div class="mi${m.kind==='tip'?' tip':''}" data-k="${i}"><div class="mt"><em>${m.kind==='tip'?'T'+n:n}</em>${esc(AI_MT[m.type]||m.type)}</div>
  <div class="fx"><del>${esc(m.original)}</del> → <ins>${esc(m.correction)}</ins></div><p>${esc(m.explain_uz)}</p></div>`;
/* full result view. opts: {onRewrite, onAnother, anotherLabel} for the action buttons */
function aiResult(host,r,text,opts){
  opts=opts||{};
  // older results have no "kind": treat every item as an error; errors always come before tips
  const all=(r.mistakes||[]).map(m=>Object.assign({},m,{kind:m.kind==='tip'?'tip':'error'}));
  const er=all.filter(m=>m.kind==='error'),tp=all.filter(m=>m.kind==='tip'),ms=er.concat(tp),li=a=>(a||[]).map(x=>`<li>${esc(x)}</li>`).join('');
  const pct=r.pct!=null?r.pct:Math.round((r.score75||0)/75*100),tt=AI_T[r.type],tys=[...new Set(ms.map(aiTy))];
  const vu=(r.vocab_upgrades||[]).filter(v=>v&&v.word&&(v.options||[]).length),msn=r.model_sentence;
  host.innerHTML=`<div class="air">
    <div class="hd2" style="--lc:${lvColor(r.level)}"><div class="hdl">
        <small>${tt?esc(tt.n.toUpperCase()):'WRITING'} · TAXMINIY BAHO</small>
        <div class="big"><b>${r.max?r.points:r.score75}</b><span>/${r.max||75}</span></div>
        <span class="lvp">Daraja: ${esc(r.level)}</span>
        <div class="pbar"><i style="width:${pct}%"></i></div>
        <p>${pct}% · ${r.words} so‘z (maqsad ${r.lo}–${r.hi})${r.max?` · 75 ballik shkalada ${r.score75}`:''}</p></div>
      ${aiRadar(r)}</div>
    <div class="sec"><h4>Ekzaminator xulosasi</h4><p class="sum">${esc(r.summary_uz)}</p>${r.word_note_uz?`<p class="wnote">${esc(r.word_note_uz)}</p>`:''}</div>
    <div class="sec"><h4>${aiCrit(r).length} mezon bo‘yicha</h4><div class="cgrid">${aiCrit(r).map(([k,n])=>{const v=(r.scores||{})[k]||0;
      return `<div class="cc" style="--cc:${critColor(v)}"><div class="top"><span>${n}</span><b>${v}/10</b></div><div class="bar2"><i style="width:${v*10}%"></i></div><p>${esc((r.criteria_uz||{})[k]||'')}</p></div>`}).join('')}</div></div>
    ${(r.strengths_uz||[]).length?`<div class="sec good"><h4>Yaxshi tomonlar</h4><ul class="ok">${li(r.strengths_uz)}</ul></div>`:''}
    <div class="sec"><h4>Sizning matningiz · ${er.length} ta xato${tp.length?` · ${tp.length} ta tavsiya`:''}</h4>
      ${ms.length?`<p class="legend">${tys.map(t=>`<span class="lg ty-${t}">${AI_TYN[t]}</span>`).join('')}${tp.length?'<span class="lg tp">tavsiya</span>':''}<em>belgilangan joyni bosing — tuzatish chiqadi</em></p>`:''}
      <div class="yt">${aiMarkText(text,ms)}</div></div>
    ${er.length?`<div class="sec"><h4>Xatolar (${er.length})</h4><p class="sub2">Bular haqiqiy xatolar — albatta tuzating.</p><div class="ms">${er.map((m,i)=>miHTML(m,i,i+1)).join('')}</div></div>`
      :`<div class="sec"><h4>Xatolar</h4><p class="sum">Xato topilmadi — zo‘r! 👏</p></div>`}
    ${tp.length?`<div class="sec"><h4>Tavsiyalar (${tp.length})</h4><p class="sub2">Bu xato emas — matningiz to‘g‘ri. Lekin shunday yozsangiz, yanada kuchliroq bo‘ladi.</p><div class="ms">${tp.map((m,i)=>miHTML(m,er.length+i,i+1)).join('')}</div></div>`:''}
    ${vu.length?`<div class="sec"><h4>So‘z boyligini oshiring</h4><div class="vup">${vu.map(v=>`<div class="vr"><span class="vw">${esc(v.word)}</span><span class="va">→</span>${v.options.map(o=>`<span class="vo">${esc(o)}</span>`).join('')}</div>`).join('')}</div></div>`:''}
    ${msn&&msn.original?`<div class="sec"><h4>Namuna gap — bir daraja yuqori</h4><p class="sub2">Eng zaif gapingiz shunday yozilishi mumkin:</p><div class="msent"><p class="mo">${esc(msn.original)}</p><p class="mn">${esc(msn.improved)}</p></div></div>`:''}
    ${(r.useful_phrases||[]).length?`<div class="sec"><h4>Foydali iboralar</h4><div class="chips2">${r.useful_phrases.map(x=>`<span>${esc(x)}</span>`).join('')}</div></div>`:''}
    ${(r.next_steps_uz||[]).length?`<div class="sec"><h4>Keyingi safar nima qilish kerak</h4><ul class="nx">${li(r.next_steps_uz)}</ul></div>`:''}
    ${r.improved?`<div class="sec"><h4>Yaxshilangan variant</h4><button class="tgl" type="button">Yaxshilangan variantni ko‘rish · ${wcount(r.improved)} so‘z</button><div class="imp" hidden>${esc(r.improved)}</div></div>`:''}
    <div class="sec acts"><button type="button" class="ashare">Natijani ulashish</button>
      ${opts.onRewrite?'<button type="button" class="aredo">Qayta yozish</button>':''}${opts.onAnother?`<button type="button" class="anext">${esc(opts.anotherLabel||'Boshqa topshiriq')}</button>`:''}</div>
    <p class="note">Bu AI bahosi — taxminiy. Rasmiy imtihon natijasi farq qilishi mumkin. Xatolarni o‘zingiz tuzatib, qayta tekshiring.</p></div>`;
  // tap a marked fragment → small bubble with the correction right there
  const yt=host.querySelector('.yt');let pop=null;
  const close=()=>{if(pop){pop.remove();pop=null}};
  host.querySelectorAll('mark[data-mi]').forEach(mk=>{const open=e=>{e.stopPropagation();const m=ms[+mk.dataset.mi];if(!m)return;const same=pop&&pop.dataset.k===mk.dataset.mi;close();if(same)return;
    pop=document.createElement('div');pop.className='mpop'+(m.kind==='tip'?' tip':'');pop.dataset.k=mk.dataset.mi;
    pop.innerHTML=`<div class="fx"><del>${esc(m.original)}</del> → <ins>${esc(m.correction)}</ins></div><p>${esc(m.explain_uz)}</p><button type="button">Batafsil ↓</button>`;
    yt.appendChild(pop);const left=Math.max(0,Math.min(mk.offsetLeft,yt.clientWidth-pop.offsetWidth-4));pop.style.left=left+'px';pop.style.top=(mk.offsetTop+mk.offsetHeight+6)+'px';
    pop.querySelector('button').onclick=ev=>{ev.stopPropagation();close();const t=host.querySelector(`.mi[data-k="${mk.dataset.mi}"]`);
      if(t){t.scrollIntoView({behavior:'smooth',block:'center'});t.classList.remove('flash');void t.offsetWidth;t.classList.add('flash')}}};
    mk.onclick=open;mk.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();open(e)}}});
  host.querySelector('.air').addEventListener('click',close);
  const tg=host.querySelector('.tgl');if(tg)tg.onclick=()=>{tg.nextElementSibling.hidden=false;tg.remove()};
  const sb=host.querySelector('.ashare');sb.onclick=async()=>{sb.disabled=true;try{await aiShare(r)}finally{sb.disabled=false}};
  const rd=host.querySelector('.aredo');if(rd)rd.onclick=opts.onRewrite;const nx=host.querySelector('.anext');if(nx)nx.onclick=opts.onAnother;
}
const SP_C=[['fluency','Ravonlik va izchillik','Ravonlik'],['vocabulary','Lug‘at boyligi','Lug‘at'],['grammar','Grammatika','Grammatika'],['pronunciation','Talaffuz','Talaffuz']];
const SP_P={
  '1.1':{n:'Part 1.1 · Suhbat',lv:'A2',d:'3 ta shaxsiy savol',t:'3 × 30 soniya',tip:['Har bir savolga 30 soniya beriladi — 2–3 gap bilan javob bering.','Javobingizga shaxsiy misol yoki sabab qo‘shing.','Hozirgi va o‘tgan zamonni tabiiy ishlating.']},
  '1.2':{n:'Part 1.2 · Taqqoslash',lv:'B1',d:'Ikki holatni taqqoslang, so‘ng 2 ta savol',t:'45 s + 2 × 30 s',tip:['Avval ikkala holatni tasvirlang, keyin o‘xshash va farqli tomonlarini ayting.','“whereas”, “on the other hand”, “both… and…” kabi bog‘lovchilarni ishlating.','O‘z fikringizni sabab bilan bildiring.']},
  '2':{n:'Part 2 · Monolog',lv:'B2',d:'Bitta mavzu, 3 ta savol',t:'1 daq tayyorgarlik · 2 daq nutq',tip:['1 daqiqa ichida har bir savol uchun 2–3 ta kalit so‘z o‘ylab qo‘ying.','Uchala savolga ham tartib bilan javob bering.','2 daqiqa davomida to‘xtamasdan gapirishga harakat qiling.']},
  '3':{n:'Part 3 · Munozara',lv:'C1',d:'Fikrni ikki tomondan muhokama qiling',t:'1 daq tayyorgarlik · 2 daq nutq',tip:['Jadvaldagi “tarafdor” va “qarshi” fikrlardan kamida ikkitadan foydalaning.','O‘z fikringizni aniq ayting va asoslang.','Xulosa bilan yakunlang.']}};
function spPreload(set){if(set&&set.a&&set.b)[set.a[0],set.b[0]].forEach(u=>{const im=new Image();im.decoding='async';im.src=u})}
function spSteps(part,set){   // what is asked, what the student sees, preparation and speaking time (seconds)
  if(part==='1.1')return set.map(q=>({q,prep:5,rec:30,say:q}));
  if(part==='1.2'){const q1=set.q1||'Describe and compare the two pictures.';   // the AI cannot see the photos: the question carries what they show
    return [{q:`${q1} (Describe and compare two photos. Picture A: ${set.a[1]}. Picture B: ${set.b[1]}.)`,h:q1,prep:10,rec:45,say:q1}].concat(set.qs.map(q=>({q,prep:5,rec:30,say:q})))}
  if(part==='2')return [{q:set.t+' You should say: '+set.qs.map(x=>x.replace(/[.?!\s]+$/,'')).join('; ')+'.',prep:60,rec:120,say:'You have one minute to prepare. '+set.t}];
  return [{q:'Discuss the statement: "'+set.s+'" Arguments for: '+set.f.join('; ')+'. Arguments against: '+set.g.join('; ')+'. Discuss both sides and give your own opinion.',prep:60,rec:120,say:'You have one minute to prepare. Discuss both sides of the statement and give your opinion.'}];
}
function spCard(part,set){   // the prompt card shown on screen during the part
  if(part==='1.2')return `<div class="spics" onclick="this.classList.toggle('zoom')">${[set.a,set.b].map((p,i)=>`<figure class="spic"><img src="${esc(p[0])}" alt="${esc(p[1])}" decoding="async"><b>${'AB'[i]}</b></figure>`).join('')}</div>`;
  if(part==='2')return `<div class="sptopic"><b>${esc(set.t)}</b><p class="spsay">You should say:</p><ul>${set.qs.map(q=>`<li>${esc(q)}</li>`).join('')}</ul></div>`;
  if(part==='3')return `<div class="sptopic"><b>“${esc(set.s)}”</b><div class="spfg"><div><h5>Tarafdor (For)</h5><ul>${set.f.map(x=>`<li>${esc(x)}</li>`).join('')}</ul></div><div><h5>Qarshi (Against)</h5><ul>${set.g.map(x=>`<li>${esc(x)}</li>`).join('')}</ul></div></div></div>`;
  return '';
}
let SPS=null;
/* 02.12.2026 (his "same, the iphone users are not able to use the microphone"): iOS 27.0-27.3 brought back WebKit bug 218815 - a text
   read aloud (speechSynthesis) while the microphone is open mutes the microphone for good, so every answer was recorded silent. On an
   iPhone/iPad the microphone is now closed only while a text is read aloud (spSay) and opened again right after the question's
   reading (Safari asks again after ~1 minute without a microphone), and a muted microphone is never reused. Android and computers
   keep the old flow (one microphone for the whole part). */
function spIOS(){const ua=navigator.userAgent||'';return /iPhone|iPad|iPod/.test(ua)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1)}
async function spMic(){if(SPS&&SPS.active&&!(spIOS()&&SPS.getAudioTracks().some(t=>t.muted)))return SPS;if(SPS)spMicOff();
  if(spIOS())try{speechSynthesis.cancel()}catch(e){}
  SPS=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true,autoGainControl:true}});return SPS}
function spMicOff(){try{if(SPS)SPS.getTracks().forEach(t=>t.stop())}catch(e){}SPS=null}
addEventListener('pagehide',spMicOff);
/* 02.12.2026 (his iPhone report: "one of the common problems among my students who are using their iphone, ios 26"): an iPhone or
   iPad has no 🔒 button for a site's microphone, and iOS 26 can keep the microphone blocked after an audio-system reset until the
   browser is closed (WebKit bug 319706). There the red box gives the steps that work + the error code; elsewhere the old text. */
function spMicErr(e){
  const ua=navigator.userAgent||'',pad=/iPad/.test(ua)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
  if(!pad&&!/iPhone|iPod/.test(ua))return 'Mikrofonga ruxsat berilmadi. Manzil satridagi 🔒 belgisini bosib, mikrofonga ruxsat bering va qayta urinib ko‘ring.';
  const dev=pad?'iPad':'iPhone',inapp=!/Safari\//.test(ua),app=inapp?'Safari':/CriOS/.test(ua)?'Chrome':/FxiOS/.test(ua)?'Firefox':/EdgiOS/.test(ua)?'Edge':'Safari';
  const st=(inapp?['Bu sahifani Safari’da oching: ilova ichidagi brauzer mikrofonni bermasligi mumkin.']:[]).concat([
    `${app}’ni to‘liq yoping (ochiq ilovalar ro‘yxatida uni yuqoriga surib yuboring), keyin qayta ochib, yana urinib ko‘ring. Mikrofon so‘ralsa, «Allow»ni bosing.`,
    app==='Safari'?'Yana chiqsa: Settings → Apps → Safari → Microphone → «Ask»ni tanlang (eski iOS’da: Settings → Safari → Microphone).'
      :`Yana chiqsa: Settings → Apps → ${app} → Microphone tugmasini yoqing (eski iOS’da: Settings → ${app} → Microphone).`,
    `Baribir chiqsa: ${dev}’ni o‘chirib-yoqing va qayta urinib ko‘ring.`]);
  return `<b>${dev} mikrofonni ochmadi.</b> Shularni ketma-ket bajaring:${st.map((s,i)=>`<br>${i+1}) ${s}`).join('')}`+
    (e&&(e.name||e.message)?`<br><small style="opacity:.75">Xato kodi: ${esc(e.name)}${e.message?' · '+esc(e.message):''}</small>`:'');
}
function spRec(stream){
  const t=['audio/webm;codecs=opus','audio/webm','audio/mp4','audio/ogg;codecs=opus'].find(x=>window.MediaRecorder&&MediaRecorder.isTypeSupported&&MediaRecorder.isTypeSupported(x));
  const mr=new MediaRecorder(stream,t?{mimeType:t}:undefined),ch=[],t0=Date.now();mr.ondataavailable=e=>{if(e.data&&e.data.size)ch.push(e.data)};mr.start(250);
  return {stop:()=>new Promise(res=>{mr.onstop=()=>res({blob:new Blob(ch,{type:mr.mimeType||t||'audio/webm'}),sec:(Date.now()-t0)/1000});try{mr.stop()}catch(e){res({blob:new Blob(ch),sec:0})}})};
}
async function spWav(blob){   // any recorded format → 16 kHz mono 16-bit WAV (base64) + loudness
  const AC=window.AudioContext||window.webkitAudioContext,ac=new AC(),ab=await blob.arrayBuffer();
  const buf=await new Promise((ok,no)=>{const p=ac.decodeAudioData(ab,ok,no);if(p&&p.then)p.then(ok,no)});try{ac.close()}catch(e){}
  const OAC=window.OfflineAudioContext||window.webkitOfflineAudioContext,off=new OAC(1,Math.max(1,Math.ceil(buf.duration*16000)),16000);
  const src=off.createBufferSource();src.buffer=buf;src.connect(off.destination);src.start(0);const d=(await off.startRendering()).getChannelData(0);
  let sq=0,pk=0;for(let i=0;i<d.length;i++){sq+=d[i]*d[i];const a=Math.abs(d[i]);if(a>pk)pk=a}
  const rms=Math.sqrt(sq/Math.max(1,d.length)),gain=pk>0&&pk<.5?Math.min(4,.5/pk):1;
  const dv=new DataView(new ArrayBuffer(44+d.length*2)),w=(o,s)=>{for(let i=0;i<s.length;i++)dv.setUint8(o+i,s.charCodeAt(i))};
  w(0,'RIFF');dv.setUint32(4,36+d.length*2,true);w(8,'WAVE');w(12,'fmt ');dv.setUint32(16,16,true);dv.setUint16(20,1,true);dv.setUint16(22,1,true);
  dv.setUint32(24,16000,true);dv.setUint32(28,32000,true);dv.setUint16(32,2,true);dv.setUint16(34,16,true);w(36,'data');dv.setUint32(40,d.length*2,true);
  for(let i=0;i<d.length;i++){const v=Math.max(-1,Math.min(1,d[i]*gain));dv.setInt16(44+i*2,v<0?v*0x8000:v*0x7FFF,true)}
  const wav=new Blob([dv],{type:'audio/wav'});const b64=await new Promise(ok=>{const fr=new FileReader();fr.onload=()=>ok(String(fr.result).split(',')[1]||'');fr.readAsDataURL(wav)});
  return {b64,sec:buf.duration,rms,url:URL.createObjectURL(wav)};
}
function spSay(t){if(spIOS())spMicOff();return new Promise(res=>{let done=false;const fin=()=>{if(!done){done=true;res()}};try{if(!window.speechSynthesis)return fin();speechSynthesis.cancel();
  const u=new SpeechSynthesisUtterance(t),vs=speechSynthesis.getVoices();u.lang='en-GB';u.rate=.95;const v=vs.find(v=>/^en[-_]GB/i.test(v.lang))||vs.find(v=>/^en/i.test(v.lang));if(v)u.voice=v;
  u.onend=u.onerror=fin;speechSynthesis.speak(u);setTimeout(fin,Math.min(15000,1500+t.length*90))}catch(e){fin()}})}
function spBeep(){try{const c=new (window.AudioContext||window.webkitAudioContext)(),o=c.createOscillator(),g=c.createGain();o.frequency.value=880;g.gain.setValueAtTime(.18,c.currentTime);g.gain.exponentialRampToValueAtTime(.001,c.currentTime+.35);o.connect(g).connect(c.destination);o.start();o.stop(c.currentTime+.36);setTimeout(()=>c.close&&c.close(),600)}catch(e){}}
async function aiSpeak(part,items){
  if(!SESSION||!SESSION.t)return {ok:false,error:'auth'};
  const ctl=new AbortController(),tm=setTimeout(()=>ctl.abort(),240000);
  try{const r=await fetch(CLOUD_URL,{method:'POST',body:JSON.stringify({action:'aispeak',id:SESSION.id,t:SESSION.t,part,items}),signal:ctl.signal});return await r.json()}
  catch(e){return {ok:false,error:'net'}}finally{clearTimeout(tm)}
}
function spResult(host,r,opts){
  opts=opts||{};const P=SP_P[String(r.type||'').slice(1)]||{n:'Speaking'},li=a=>(a||[]).map(x=>`<li>${esc(x)}</li>`).join('');
  const ms=(r.mistakes||[]).map(m=>Object.assign({},m,{kind:'error'})),qs=r.qs||[],tr=r.transcripts||[];
  host.innerHTML=`<div class="air sp">
    <div class="hd2" style="--lc:${lvColor(r.level)}"><div class="hdl"><small>${esc(P.n.toUpperCase())} · TAXMINIY BAHO</small>
      <div class="big"><b>${r.pct}</b><span>%</span></div><span class="lvp">Daraja: ${esc(r.level)}</span>
      <div class="pbar"><i style="width:${r.pct}%"></i></div><p>${r.total}/40 · 75 ballik shkalada ${r.score75} · ${r.words} so‘z aytildi</p></div>${aiRadar(r,SP_C)}</div>
    <div class="sec"><h4>Ekzaminator xulosasi</h4><p class="sum">${esc(r.summary_uz)}</p></div>
    <div class="sec"><h4>4 mezon bo‘yicha</h4><div class="cgrid">${SP_C.map(([k,n])=>{const v=(r.scores||{})[k]||0;
      return `<div class="cc" style="--cc:${critColor(v)}"><div class="top"><span>${n}</span><b>${v}/10</b></div><div class="bar2"><i style="width:${v*10}%"></i></div><p>${esc((r.criteria_uz||{})[k]||'')}</p></div>`}).join('')}</div></div>
    ${(r.strengths_uz||[]).length?`<div class="sec good"><h4>Yaxshi tomonlar</h4><ul class="ok">${li(r.strengths_uz)}</ul></div>`:''}
    <div class="sec"><h4>Javoblaringiz (transkript)</h4><div class="spans">${qs.map((q,i)=>{const own=ms.filter(m=>aiNormTxt(tr[i]).indexOf(aiNormTxt(m.original))>=0);
      return `<div class="spa"><div class="spq"><em>Q${i+1}</em>${esc(q.length>220?q.slice(0,218)+'…':q)}</div>
        ${opts.urls&&opts.urls[i]?`<audio controls preload="none" src="${opts.urls[i]}"></audio>`:''}
        <div class="yt">${tr[i]?aiMarkText(tr[i],own):'<i class="muted2">Javob eshitilmadi</i>'}</div>${(r.notes_uz||[])[i]?`<p class="spn">${esc(r.notes_uz[i])}</p>`:''}</div>`}).join('')}</div></div>
    ${ms.length?`<div class="sec"><h4>Xatolar (${ms.length})</h4><div class="ms">${ms.map((m,i)=>miHTML(m,i,i+1)).join('')}</div></div>`:''}
    ${(r.pronunciation||[]).length?`<div class="sec"><h4>Talaffuz</h4><div class="vup">${r.pronunciation.map(p=>`<div class="vr"><span class="vw">${esc(p.word)}</span><span class="va">→</span><span class="spt">${esc(p.tip_uz)}</span></div>`).join('')}</div></div>`:''}
    ${(r.better||[]).length?`<div class="sec"><h4>Darajani oshiruvchi namunalar</h4><button class="tgl" type="button">Namuna javoblarni ko‘rish</button><div class="spb" hidden>${r.better.map(b=>`<div class="msent"><p class="mo">Q${b.q}: ${esc((qs[b.q-1]||'').slice(0,160))}</p><p class="mn">${esc(b.answer)}</p></div>`).join('')}</div></div>`:''}
    ${r.plan_uz?`<div class="sec"><h4>Mashq rejasi</h4><p class="sum">${esc(r.plan_uz)}</p></div>`:''}
    <div class="sec acts"><button type="button" class="ashare">Natijani ulashish</button>${opts.onAgain?'<button type="button" class="aredo">Qayta urinish</button>':''}${opts.onOther?'<button type="button" class="anext">Boshqa qism</button>':''}</div>
    <p class="note">Bu AI bahosi — taxminiy. Ovozingiz saqlanmaydi; matn (transkript) ustozingizga ko‘rinadi.</p></div>`;
  host.querySelectorAll('mark[data-mi]').forEach(mk=>mk.onclick=()=>{});
  const tg=host.querySelector('.tgl');if(tg)tg.onclick=()=>{tg.nextElementSibling.hidden=false;tg.remove()};
  const sb=host.querySelector('.ashare');sb.onclick=async()=>{sb.disabled=true;try{await aiShare(r,{kind:'AI Speaking',title:P.n,big:r.pct,unit:'%',crit:SP_C})}finally{sb.disabled=false}};
  const a=host.querySelector('.aredo');if(a)a.onclick=opts.onAgain;const b=host.querySelector('.anext');if(b)b.onclick=opts.onOther;
}
const aiNormTxt=s=>String(s||'').toLowerCase().replace(/\s+/g,' ').trim();
const mmss=t=>{t=Math.max(0,Math.round(t));return Math.floor(t/60)+':'+String(t%60).padStart(2,'0')};
function ask(h,p,no,yes,f){const d=document.createElement('div');d.className='ov';d.innerHTML=`<div class="md" role="dialog" aria-modal="true"><h3>${esc(h)}</h3><p>${esc(p)}</p><div class="row2"><button id="ovn">${esc(no)}</button><button class="red" id="ovy">${esc(yes)}</button></div></div>`;document.body.appendChild(d);
  d.querySelector('#ovn').onclick=()=>d.remove();d.querySelector('#ovy').onclick=()=>{d.remove();f()};d.querySelector('#ovy').focus()}
let fs=+(ls(ST+'fs')||17);
function setFs(){document.documentElement.style.setProperty('--fs',fs+'px');lset(ST+'fs',fs)}
$('#fsp').onclick=()=>{fs=Math.min(24,fs+1);setFs()};$('#fsm').onclick=()=>{fs=Math.max(14,fs-1);setFs()};setFs();
/* ================= 29/11/2026 MOCK TEST · WRITING & SPEAKING (wsm.html, made 29.11.2026) =================
 * A single-use mock for the 20 students the teacher named (the same list is in platform/body.html: their home page shows a
 * card and a pop-up until their Speaking result is in). The Listening and Reading of this mock were taken on paper.
 * Writing, 60 minutes: Task 1.1 + Task 1.2 (his "December Practice" situation 8) and Part 2 (his Problem–Solution exercise),
 *   read from the encrypted wr1d.bin / wps1.bin like every exercise; the texts are kept on this device while they are written.
 * Speaking: Part 1.1 → 1.2 → 2 → 3 with the exam timings, the questions of mock 6 of his 40 speaking mocks (photos sp/m06-*).
 * Grading: the platform's own AI checkers (aicheck for each writing task, aispeak for each speaking part), one request at a
 *   time in the background, tried again while the AI is busy. The recordings wait in IndexedDB until their part is graded.
 * Scores: Writing = Task 1.1 + Task 1.2 + Part 2 points (15 + 20 + 40 = 75); Speaking = the average of the 4 parts (/75), as in
 *   AI Speaking's full mock; the levels use the platform's bands (C1 65+, B2 51+, B1 38+).
 * Two results go to the teacher (kind 'exam', doc wsm2911, sec W / S, fixed cids so each is stored once): his panel lists them
 *   with the other mocks, and every text, transcript and AI comment is in his "AI Writing" tab.
 * Single use: once the Speaking result is on the server, or both results are on this device, the page only shows the result.
 * Everything above this block is copied unchanged from mashq.html (AI Writing / AI Speaking); mashq.html itself is not changed. */
const MK={id:'wsm2911',title:'29/11/2026 Mock test',wmin:60,
  /* his list of 29.11.2026, in his order (Dilnoza, Ruxshona and Mushtariy: the FARMERS students) */
  ids:['50032','10509','63015','50035','95625','50013','63023','50061','63046','63041','63030','63040','57423','63042','63018','32322','95459','63028','50023','50070'],
  w1:['wr1d','q8'],w2:['wps1','w1'],
  sp:{"1.1":["Do you have a large extended family?","Do you have a lot of friends?","What type of things can you cook?"],"1.2":{"a":["sp/m06-a.jpg","A girl taking an online lesson on a laptop at home"],"b":["sp/m06-b.jpg","Children studying in a classroom"],"q1":"What do you see in these pictures?","qs":["Which do you think is more comfortable: studying online or in a traditional classroom?","What do you think are the biggest challenges of online learning?"]},"2":{"t":"Describe a moment in your life when you felt genuinely happy.","qs":["The moment you felt genuinely happy","What contributes most to your own happiness","Which factors affect people's happiness in society"]},"3":{"s":"Students should be allowed to choose their own subjects in school.","f":["Increases motivation and interest","Prepares students for their future careers","Teaches responsibility for their decisions"],"g":["Young students may make poor choices","Students may avoid difficult but key subjects","A broad education keeps options open"]}}};
const WT=['1.1','1.2','2'],PARTS=['1.1','1.2','2','3'],WTAG={'1.1':'Task 1.1','1.2':'Task 1.2','2':'Part 2'};
const lv75=s=>s>=65?'C1':s>=51?'B2':s>=38?'B1':'B1 dan past';   /* the platform's own bands (api pure.ts aiLevel_) */
const MKK=ST+'wsm:'+MK.id+':'+UID;
let MS=null,VIEW='',SRV={ok:false,W:null,S:null},WTICK=null,run=null,WI=0;
function mkLoad(){try{MS=JSON.parse(ls(MKK)||'null')}catch(e){MS=null}
  if(!MS||MS.v!==1)MS={v:1,w:{t0:0,end:0,auto:false,doc:null,txt:{},res:{},bad:{},sent:{},srv:null},s:{t0:0,end:0,on:'',rec:{},res:{},sent:{},rsp:{}},out:{}}}
function mkSave(){lset(MKK,JSON.stringify(MS))}

/* one open tab at a time (two tabs would send every answer to the AI twice) */
const TABK=ST+'wsm:tab:'+UID,TABID=Math.random().toString(36).slice(2);
function tabBusy(){let o=null;try{o=JSON.parse(ls(TABK)||'null')}catch(e){}return !!(o&&o.id!==TABID&&Date.now()-o.at<7000)}
function tabBeat(){lset(TABK,JSON.stringify({id:TABID,at:Date.now()}))}
addEventListener('pagehide',()=>{try{const o=JSON.parse(ls(TABK)||'null');if(o&&o.id===TABID)localStorage.removeItem(TABK)}catch(e){}});

/* the recordings of a part wait here until the AI has graded that part (then they are deleted) */
const MEM={};
const IDB={db:null,
  open(){if(this.db)return Promise.resolve(this.db);return new Promise((ok,no)=>{try{const r=indexedDB.open('edunest-wsm',1);r.onupgradeneeded=()=>{r.result.createObjectStore('a')};r.onsuccess=()=>{this.db=r.result;ok(this.db)};r.onerror=()=>no(r.error)}catch(e){no(e)}})},
  tx(mode,f){return this.open().then(db=>new Promise((ok,no)=>{const t=db.transaction('a',mode),q=f(t.objectStore('a'));t.oncomplete=()=>ok(q&&q.result);t.onerror=t.onabort=()=>no(t.error)}))},
  put(k,v){return this.tx('readwrite',s=>s.put(v,k))},get(k){return this.tx('readonly',s=>s.get(k))},del(k){return this.tx('readwrite',s=>s.delete(k))}};
const audKey=p=>MK.id+':'+UID+':'+p;
async function mkAudio(p){if(MEM[p])return MEM[p];try{const v=await IDB.get(audKey(p));if(Array.isArray(v)&&v.length)return MEM[p]=v}catch(e){}return null}
/* an answer that could not be recorded goes as half a second of silence (the AI then gives that answer no marks) */
let SIL='';
function silentWav(){if(SIL)return SIL;const n=8000,u=new Uint8Array(44+n*2),dv=new DataView(u.buffer),w=(o,s)=>{for(let i=0;i<s.length;i++)u[o+i]=s.charCodeAt(i)};
  w(0,'RIFF');dv.setUint32(4,36+n*2,true);w(8,'WAVE');w(12,'fmt ');dv.setUint32(16,16,true);dv.setUint16(20,1,true);dv.setUint16(22,1,true);
  dv.setUint32(24,16000,true);dv.setUint32(28,32000,true);dv.setUint16(32,2,true);dv.setUint16(34,16,true);w(36,'data');dv.setUint32(40,n*2,true);
  let b='';for(let i=0;i<u.length;i+=4096)b+=String.fromCharCode.apply(null,u.subarray(i,i+4096));return SIL=btoa(b)}

/* the writing tasks, from his encrypted docs; the AI type and task text exactly as AI Writing builds them on an exercise */
async function mkDocs(){
  const get=async id=>JSON.parse(new TextDecoder().decode(await load(id)));
  const [d1,d2]=await Promise.all([get(MK.w1[0]),get(MK.w2[0])]);
  const s1=d1.sections.find(s=>s.id===MK.w1[1]),s2=d2.sections.find(s=>s.id===MK.w2[1]);
  if(!s1||!s2||(s1.tasks||[]).length!==2||(s2.tasks||[]).length!==1)throw new Error('doc');
  const T=(s,t)=>{const type=t.lo<100?'1.1':t.lo<170?'1.2':'2';return {type,q:t.q,lo:t.lo,hi:t.hi,task:[s.sit,(s.mail||[]).join('\n'),type==='2'?s.instr:'',t.q].filter(Boolean).join('\n\n')}};
  const tasks=[T(s1,s1.tasks[0]),T(s1,s1.tasks[1]),T(s2,s2.tasks[0])];
  if(tasks.map(t=>t.type).join()!==WT.join())throw new Error('doc');
  return {p1:{sit:s1.sit||'',mail:s1.mail||[]},p2:{sit:s2.sit||'',mail:s2.mail||[],instr:s2.instr||''},tasks}}

/* the server: are this mock's results already there (another device, or this one earlier)? */
async function mkGet(action){const ctl=new AbortController(),tm=setTimeout(()=>ctl.abort(),20000);
  try{return await (await fetch(CLOUD_URL+'?action='+action+'&id='+encodeURIComponent(SESSION.id)+'&t='+encodeURIComponent(SESSION.t),{signal:ctl.signal,cache:'no-store'})).json()}
  catch(e){return null}finally{clearTimeout(tm)}}
async function mkServer(){const j=await mkGet('me');
  if(j&&j.ok){const R=(j.res||[]).filter(r=>r.d===MK.id);SRV={ok:true,W:R.find(r=>r.x==='W')||null,S:R.find(r=>r.x==='S')||null}}
  else if(j&&j.error==='auth')SRV={ok:false,auth:true,W:null,S:null}}
/* an AI answer that reached the server but not this page (closed or reloaded while waiting): take it from the student's own history */
async function mkAdopt(){const wl=WT.filter(t=>MS.w.sent[t]&&!MS.w.res[t]&&!MS.w.bad[t]),sl=PARTS.filter(p=>MS.s.sent[p]&&!MS.s.res[p]);
  if(!wl.length&&!sl.length)return;const j=await mkGet('aihist');if(!j||!j.ok)return;const C=j.checks||[];
  wl.forEach(t=>{const c=C.find(c=>c.src===MK.id+':W:'+t&&c.r);if(c)MS.w.res[t]=c.r});
  sl.forEach(p=>{const q1=String(spSteps(p,MK.sp[p])[0].q).replace(/\s+/g,' ').trim().slice(0,600);
    const c=C.find(c=>c.type==='S'+p&&c.r&&c.at>=(MS.s.t0||0)-36e5&&String(c.task||'').indexOf('1. '+q1)===0);
    if(c){MS.s.res[p]=c.r;delete MEM[p];IDB.del(audKey(p)).catch(()=>{})}});
  mkSave()}

/* ---------- grading: one AI request at a time, in the background ---------- */
const GQ={on:false,msg:'',wait:0,stop:'',n:0,wake:null};
function mkJobs(){const J=[],d=MS.w.doc;
  if(MS.w.end&&d&&!MS.w.srv)WT.forEach((t,i)=>{if(!MS.w.res[t]&&!MS.w.bad[t])J.push({k:'W',t,task:d.tasks[i]})});
  PARTS.forEach(p=>{if(MS.s.rec[p]&&!MS.s.res[p])J.push({k:'S',p})});return J}
const mkSleep=s=>new Promise(r=>{const fin=()=>{clearTimeout(tm);GQ.wake=null;GQ.wait=0;r()},tm=setTimeout(fin,s*1000);GQ.wait=Date.now()+s*1000;GQ.wake=fin;mkTick()});
async function mkGrade(){if(!MS||GQ.on)return;GQ.on=true;GQ.stop='';
  try{for(;;){const J=mkJobs();if(!J.length)break;const j=J[0];let r=null;
      if(j.k==='W'){const text=String(MS.w.txt[j.t]||'').replace(/\r/g,'').trim(),n=wcount(text);
        if(n<10||n>600){MS.w.bad[j.t]=n<10?'short':'long';mkSave();mkTick();continue}   /* the AI cannot grade it: 0 points */
        GQ.msg=WTAG[j.t]+' tekshirilmoqda…';mkTick();MS.w.sent[j.t]=Date.now();mkSave();
        r=await aiCheck(j.t,j.task.task,text,MK.id+':W:'+j.t);
        if(r&&r.ok){MS.w.res[j.t]=r.r;GQ.n=0;mkSave();mkTick();continue}
        if(r&&(r.error==='short'||r.error==='long')){MS.w.bad[j.t]=r.error;mkSave();mkTick();continue}}
      else{const items=await mkAudio(j.p);
        if(!items){delete MS.s.rec[j.p];mkSave();mkTick();continue}   /* the recordings are gone (no IndexedDB, page reloaded): this part is recorded again */
        GQ.msg=SP_P[j.p].n+' tekshirilmoqda…';mkTick();MS.s.sent[j.p]=Date.now();mkSave();
        r=await aiSpeak(j.p,items);
        if(r&&r.ok){MS.s.res[j.p]=r.r;GQ.n=0;mkSave();delete MEM[j.p];IDB.del(audKey(j.p)).catch(()=>{});mkTick();continue}}
      const e=(r&&r.error)||'net';
      if(['auth','off','limit','type','short','long'].indexOf(e)>=0){GQ.stop=e;break}
      GQ.n++;GQ.msg='';await mkSleep(Math.min(120,15*GQ.n))}}   /* busy / net / fail: wait a little longer each time and try again */
  finally{GQ.on=false;GQ.msg='';mkOut();mkTick()}}
addEventListener('online',()=>{if(GQ.wake)GQ.wake();else mkGrade()});
const wFinal=()=>!!MS.w.srv||(!!MS.w.end&&WT.every(t=>MS.w.res[t]||MS.w.bad[t]));
const sFinal=()=>PARTS.every(p=>MS.s.res[p]);
const wTot=()=>WT.reduce((a,t)=>a+(MS.w.res[t]?(+MS.w.res[t].points||0):0),0);
const sTot=()=>Math.round(PARTS.reduce((a,p)=>a+(+(MS.s.res[p]||{}).score75||0),0)/PARTS.length);
/* the two results for the teacher: queued like every checked exercise (mashq's queue), each with its own fixed cid */
function mkSend(b){let q=[];try{q=JSON.parse(ls(RQ)||'[]')}catch(e){}if(!q.some(x=>x.cid===b.cid)){q.push(b);lset(RQ,JSON.stringify(q.slice(-40)))}rqFlush()}
function mkOut(){if(!MS)return;
  if(!MS.out.W&&!MS.w.srv&&wFinal()){const W=wTot();
    const per=WT.map(t=>{const r=MS.w.res[t];return {l:WTAG[t],t:AI_T[t].n.split(' · ')[1]+' · '+wcount(MS.w.txt[t])+' so‘z'+(r?'':' · baholanmadi'),ok:r?(+r.points||0):0,of:AI_T[t].max}});
    mkSend({kind:'exam',doc:MK.id,sec:'W',aid:'',step:null,title:'Writing · '+MK.title+(MS.w.auto?' · vaqt tugadi':''),ok:W,of:75,ball:W,lv:lv75(W),
      secs:Math.max(0,Math.round((MS.w.end-MS.w.t0)/1000)),per,det:[['AI','Matnlar va AI izohlari: o‘qituvchi panelidagi «AI Writing» bo‘limida',1,'']],cid:MK.id+'-W'});
    MS.out.W=1;mkSave()}
  if(!MS.out.S&&sFinal()){const S=sTot();
    const per=PARTS.map(p=>{const r=MS.s.res[p];return {l:'Part '+p,t:SP_P[p].n.split(' · ')[1]+' · '+(+r.words||0)+' so‘z aytildi'+(MS.s.rsp[p]?' · qayta boshlangan':''),ok:+r.score75||0,of:75}});
    mkSend({kind:'exam',doc:MK.id,sec:'S',aid:'',step:null,title:'Speaking · '+MK.title,ok:S,of:75,ball:S,lv:lv75(S),
      secs:Math.max(0,Math.min(6*3600,Math.round(((MS.s.end||Date.now())-MS.s.t0)/1000))),per,det:[['AI','Transkriptlar va AI izohlari: o‘qituvchi panelidagi «AI Writing» bo‘limida',1,'']],cid:MK.id+'-S'});
    MS.out.S=1;mkSave()}}
function mkStatus(){if(!mkJobs().length&&!GQ.on)return '';
  const wN=MS.w.srv?3:WT.filter(t=>MS.w.res[t]||MS.w.bad[t]).length,sN=PARTS.filter(p=>MS.s.res[p]).length;
  const h=`<b>AI tekshiruvi:</b> Writing ${wN}/3 · Speaking ${sN}/4`;
  if(GQ.stop)return h+`<div class="aierr">${esc(AI_ERR[GQ.stop]||AI_ERR.fail)}</div><button type="button" class="mknow" id="mkretry">Qayta urinish</button>`;
  if(GQ.wait)return h+` · AI hozir band: ${Math.max(1,Math.ceil((GQ.wait-Date.now())/1000))} soniyadan keyin yana uriniladi <button type="button" class="mknow" id="mknow">Hozir urinish</button>`;
  return h+(GQ.msg?' · '+esc(GQ.msg):'')}
function mkTick(){if(!MS)return;const st=$('#mkst');if(st)st.innerHTML=mkStatus();
  const n=$('#mknow');if(n)n.onclick=()=>{GQ.n=0;if(GQ.wake)GQ.wake()};
  const r=$('#mkretry');if(r)r.onclick=()=>{GQ.stop='';GQ.n=0;mkGrade();mkTick()};
  if(VIEW==='wait'){if(spNextPart()){sIntro(false);return}if(wFinal()&&sFinal()){mkOut();mkResult();return}mkRows()}}
setInterval(()=>{if(GQ.wait&&(VIEW==='sintro'||VIEW==='wait'))mkTick()},1000);

/* ---------- start ---------- */
function mkIntro(){VIEW='intro';$('#ttl').textContent=MK.title;$('#sub').textContent='Writing & Speaking';$('#foot').hidden=true;
  $('#main').innerHTML=`<div class="xin"><h2>${esc(MK.title)}</h2><p class="sub">Writing va Speaking · bir martalik</p>
    <div class="facts"><div><b>60</b><span>daqiqa Writing</span></div><div><b>≈12</b><span>daqiqa Speaking</span></div><div><b>1</b><span>marta topshiriladi</span></div></div>
    <ul><li>Avval <b>Writing</b>: Task 1.1, Task 1.2 va Part 2 — jami 60 daqiqa. Vaqt boshlangach <b>to‘xtamaydi</b>, sahifani yopsangiz ham vaqt ketaveradi.</li>
      <li>Keyin <b>Speaking</b>: Part 1.1 → 1.2 → 2 → 3, xuddi imtihondagidek. Mikrofon kerak — tinch joyda bo‘ling.</li>
      <li>Javoblaringizni platformaning <b>AI tekshiruvi</b> baholaydi. Natija, matnlaringiz va transkriptlar ustozingizga ko‘rinadi.</li>
      <li>Test <b>faqat bir marta</b> topshiriladi.</li></ul>
    <button class="xbtn" id="mgo">Writing’ni boshlash</button><button class="xbtn alt" id="mlater">Keyinroq</button><div id="imsg"></div></div>`;
  $('#mlater').onclick=()=>{location.href='./#/me'};
  $('#mgo').onclick=()=>ask('Writing boshlansinmi?','60 daqiqalik vaqt hoziroq boshlanadi va to‘xtamaydi.','Hozir emas','Boshlash',wStart)}
async function wStart(){const b=$('#mgo');if(b){b.disabled=true;b.textContent='Topshiriqlar ochilmoqda…'}
  try{MS.w.doc=await mkDocs()}
  catch(e){if(b){b.disabled=false;b.textContent='Writing’ni boshlash'}const m=$('#imsg');
    if(m)m.innerHTML=`<div class="aierr">${e&&e.message==='net'?esc(AI_ERR.net):'Topshiriqlar ochilmadi. Platformaga qaytadan kiring va bu sahifani qayta oching.'}</div>`;return}
  MS.w.t0=Date.now();MS.w.txt={};mkSave();wView(0);scrollTo(0,0)}

/* ---------- writing: one task on screen, the timer and the three tasks in the bar ---------- */
function wView(i){VIEW='w';WI=i;const d=MS.w.doc,T=d.tasks[i],p=i<2?d.p1:d.p2;document.body.classList.add('exam');
  $('#ttl').textContent=MK.title+' · Writing';$('#sub').textContent=WTAG[T.type]+' · '+(i+1)+' / 3';
  wBar();
  const paras=a=>a.map(x=>`<p>${esc(x)}</p>`).join('');
  $('#main').innerHTML=`<div class="wwrap">
    <div class="paper"><h2>${i<2?'Part 1':'Part 2'}</h2>${p.sit?`<p class="wsit">${esc(p.sit)}</p>`:''}${p.mail&&p.mail.length?`<div class="mail">${paras(p.mail)}</div>`:''}</div>
    <div class="paper wt"><div class="wh"><span class="tag">${esc(WTAG[T.type])}</span><div class="wq">${esc(T.q)}${i===2&&p.instr?' '+esc(p.instr):''}</div></div>
      <textarea id="wta" placeholder="Javobingizni shu yerga yozing…" aria-label="${esc(WTAG[T.type])} uchun javobingiz" autocapitalize="sentences" autocomplete="off" autocorrect="off" spellcheck="false"></textarea>
      <div class="wbar"><span class="wc" id="wwc">0 so‘z</span><span>Maqsad: ${T.lo}–${T.hi} so‘z</span></div></div>
    <p class="whint">Yozganingiz shu qurilmada avtomatik saqlanadi. Mock testda matnni boshqa joydan qo‘yib (paste) bo‘lmaydi — o‘zingiz yozing.</p></div>`;
  watermark();
  const a=$('#wta'),upd=()=>{const n=wcount(a.value),c=$('#wwc');c.textContent=n+' so‘z';c.classList.toggle('in',n>=T.lo&&n<=T.hi);wCounts()};
  a.value=MS.w.txt[T.type]||'';upd();
  a.addEventListener('input',()=>{if(MS.w.end)return;MS.w.txt[T.type]=a.value;mkSave();upd()});
  ['paste','drop'].forEach(ev=>a.addEventListener(ev,e=>{e.preventDefault();toast('Mock testda matnni qo‘yib (paste) bo‘lmaydi — o‘zingiz yozing.')}));
  wFoot();wTick()}
function wBar(){let t=$('#xtabs');if(!t){t=document.createElement('div');t.id='xtabs';t.className='xtabs';$('.bar').after(t)}t.hidden=false;
  let m=$('#xtm');if(!m){m=document.createElement('span');m.id='xtm';m.className='xtm';$('.fs').before(m)}m.hidden=false;$('.fs').classList.add('xhide');
  t.innerHTML=MS.w.doc.tasks.map((T,i)=>`<button data-p="${i}" class="${i===WI?'on':''}">${esc(WTAG[T.type])}<small data-wc="${T.type}">0 so‘z</small></button>`).join('')+'<button class="xend" id="xend">Yakunlash</button>';
  t.querySelectorAll('[data-p]').forEach(b=>b.onclick=()=>{if(+b.dataset.p!==WI){wView(+b.dataset.p);scrollTo(0,0)}});$('#xend').onclick=wAsk;
  wCounts();if(!WTICK)WTICK=setInterval(wTick,500)}
function wCounts(){MS.w.doc.tasks.forEach(T=>{const n=wcount(MS.w.txt[T.type]),s=document.querySelector(`#xtabs [data-wc="${T.type}"]`);if(s){s.textContent=n+' so‘z';s.parentNode.classList.toggle('full',n>=T.lo)}})}
function wTick(){if(VIEW!=='w'||!MS.w.t0||MS.w.end)return;const left=(MS.w.t0+MK.wmin*60000-Date.now())/1000,m=$('#xtm');
  if(m){m.textContent=mmss(left);m.classList.toggle('low',left<300)}
  if(left<=0)wFinish(true)}
function wFoot(){const f=$('#footin');$('#foot').hidden=false;const i=WI;
  f.innerHTML=`${i?'<button class="alt" id="xp">← Oldingi</button>':''}<button id="xn">${i===2?'Writing’ni yakunlash':'Keyingi →'}</button>`;
  const p=$('#xp');if(p)p.onclick=()=>{wView(i-1);scrollTo(0,0)};$('#xn').onclick=()=>{if(i===2)wAsk();else{wView(i+1);scrollTo(0,0)}}}
function wAsk(){const lack=MS.w.doc.tasks.filter(T=>wcount(MS.w.txt[T.type])<T.lo).map(T=>WTAG[T.type]+' ('+wcount(MS.w.txt[T.type])+' so‘z)');
  ask('Writing’ni yakunlaysizmi?',(lack.length?'Hali kam yozilgan: '+lack.join(', ')+'. ':'')+'Yakunlagach matnni o‘zgartirib bo‘lmaydi, keyin Speaking boshlanadi.','Davom etish','Yakunlash',()=>wFinish(false))}
function wFinish(auto){if(MS.w.end)return;MS.w.end=Math.min(Date.now(),MS.w.t0+MK.wmin*60000);MS.w.auto=!!auto;mkSave();
  if(WTICK){clearInterval(WTICK);WTICK=null}document.body.classList.remove('exam');
  const t=$('#xtabs');if(t)t.hidden=true;const m=$('#xtm');if(m)m.hidden=true;$('.fs').classList.remove('xhide');$('#foot').hidden=true;
  document.querySelectorAll('.ov').forEach(o=>o.remove());
  mkGrade();sIntro(auto);scrollTo(0,0)}

/* ---------- speaking: his AI Speaking full mock (same steps, timings and screens) with this mock's fixed questions ---------- */
const spNextPart=()=>PARTS.find(p=>!MS.s.rec[p]);
function sIntro(auto){VIEW='sintro';$('#ttl').textContent=MK.title+' · Speaking';$('#sub').textContent='Part 1.1 → 1.2 → 2 → 3';$('#foot').hidden=true;
  const left=PARTS.filter(p=>!MS.s.rec[p]),started=!!MS.s.t0;spPreload(MK.sp['1.2']);
  $('#main').innerHTML=`<div class="aip">${auto?'<div class="aierr" style="margin:0 0 12px">Writing vaqti tugadi — yozganlaringiz qabul qilindi.</div>':''}
    <div class="aistep"><h2>🎙️ Speaking${started?' · davom ettirish':''}</h2><div id="mkst"></div>
      <div class="sptips"><p>› 4 qism ketma-ket: Part 1.1 → 1.2 → 2 → 3, xuddi haqiqiy imtihondagidek.</p><p>› Savollar ovoz bilan o‘qiladi, signaldan keyin javob yozib olinadi. Vaqt tugasa, keyingi savol avtomatik boshlanadi.</p>
        <p>› Imtihon orasida to‘xtab qolmang — tinch joyda, mikrofonni tekshirib boshlang.</p><p>› Har bir qismni AI tekshiradi; oxirida Writing va Speaking natijasi chiqadi.</p></div>
      <p class="sub2">${started?'Qolgan qismlar: '+left.map(p=>'Part '+p).join(', '):'Taxminan 12 daqiqa · 8 ta javob'}</p>
      <button class="aib" type="button" id="sgo">🎙️ ${started?'Davom ettirish':'Speaking’ni boshlash'}</button><div id="smsg"></div></div></div>`;
  mkTick();
  $('#sgo').onclick=async()=>{const b=$('#sgo');b.disabled=true;
    try{if(!navigator.mediaDevices||!window.MediaRecorder)throw new Error('nosupport');await spMic();if(!MS.s.t0){MS.s.t0=Date.now();mkSave()}spPart(spNextPart())}
    catch(e){b.disabled=false;$('#smsg').innerHTML=`<div class="aierr">${e&&e.message==='nosupport'?'Bu brauzer ovoz yozishni qo‘llab-quvvatlamaydi. Chrome yoki Safari’ning yangi versiyasini oching.':spMicErr(e)}</div>`}}}
function spFrame(phase,big,sub,btn){const s=run.steps[run.i];
  $('#main').innerHTML=`<div class="aip"><div class="spbar">${run.steps.map((_,j)=>`<i class="${j<run.i?'ok':j===run.i?'on':''}"></i>`).join('')}</div>
    <div class="aistep"><small class="spk">Speaking · ${esc(SP_P[run.part].n)} · ${run.steps.length>1?`savol ${run.i+1} / ${run.steps.length}`:'monolog'}</small>
      ${run.part==='1.1'||run.i>0?`<h2 class="spqq">${esc(run.part==='1.2'&&run.i===0?'':s.q)}</h2>`:''}${run.part!=='1.1'&&run.i===0?spCard(run.part,run.set):''}${run.part==='1.2'&&run.i===0?`<h2 class="spqq">${esc(s.h||s.q)}</h2>`:''}</div>
    <div class="spclock ${phase}"><div class="ring"><b>${big}</b></div><p>${sub}</p>${btn||''}</div></div>`}
const spCount=(sec,onTick)=>new Promise(res=>{let t=sec;onTick(t);run.timer=setInterval(()=>{if(run.stopped){clearInterval(run.timer);return}t--;onTick(t);if(t<=0){clearInterval(run.timer);res()}},1000);run.skip=()=>{clearInterval(run.timer);res()}});
async function spPart(p){const me={part:p,set:MK.sp[p],steps:spSteps(p,MK.sp[p]),i:0,ans:[]};run=me;VIEW='spart';MS.s.on=p;mkSave();
  if(p==='1.2')spPreload(me.set);const k=PARTS.indexOf(p);
  $('#main').innerHTML=`<div class="aip"><div class="spbar">${PARTS.map((q,j)=>`<i class="${MS.s.rec[q]?'ok':j===k?'on':''}"></i>`).join('')}</div><div class="aistep spnext"><small class="spk">Speaking · ${k+1} / 4</small><h2>${esc(SP_P[p].n)}</h2><p class="sub2">${esc(SP_P[p].t)}</p></div></div>`;
  await spSay(['Part one point one.','Part one point two.','Part two.','Part three.'][k]);await new Promise(r=>setTimeout(r,1200));
  if(me.stopped||run!==me)return;spStep()}
async function spStep(){if(!run||run.stopped)return;const s=run.steps[run.i],me=run;
  spFrame('say','🔊','Savol o‘qilmoqda…');await spSay(s.say);if(me.stopped)return;
  if(spIOS()){await spMic().catch(()=>{});if(me.stopped){if(!run||run.stopped)spMicOff();return}}   // iOS 27: the microphone again, see spMic
  const tick=u=>t=>{const b=document.querySelector('.spclock .ring b');if(b&&!me.stopped)b.textContent=t+u};
  spFrame('prep',s.prep,s.prep>=30?'Tayyorlaning — kalit so‘zlarni o‘ylang':'Tayyorlaning…',s.prep>=30?'<button type="button" class="spgo" id="sskip">Tayyorman — boshlash</button>':'');
  const pc=spCount(s.prep,tick(''));const k1=$('#sskip');if(k1)k1.onclick=()=>run.skip();await pc;if(me.stopped)return;
  spBeep();try{run.rec=spRec(await spMic())}catch(e){spFrame('err','!','Mikrofon ishlamayapti. Ruxsatni tekshiring.','<button type="button" class="spgo" id="sre">Qayta urinish</button>');$('#sre').onclick=()=>spStep();return}
  spFrame('rec',s.rec+'s','<span class="dot"></span> Yozib olinmoqda…','<button type="button" class="spstop" id="sstop">Javobni tugatish</button>');
  const rc=spCount(s.rec,tick('s'));const k2=$('#sstop');if(k2)k2.onclick=()=>run.skip();await rc;if(me.stopped)return;
  const out=await run.rec.stop();run.rec=null;spFrame('save','…','Saqlanmoqda…');
  let w=null;try{w=await spWav(out.blob)}catch(e){w=null}if(me.stopped)return;
  if(w&&w.url)try{URL.revokeObjectURL(w.url)}catch(e){}
  run.ans.push(w&&w.b64?{b64:w.b64,sec:w.sec}:{b64:'',sec:0});run.i++;
  if(run.i<run.steps.length)spStep();else spPartDone()}
async function spPartDone(){const p=run.part,items=run.steps.map((s,k)=>({q:s.q,a:run.ans[k].b64||silentWav(),sec:Math.round(run.ans[k].sec)}));
  MEM[p]=items;try{await IDB.put(audKey(p),items)}catch(e){}
  MS.s.rec[p]={n:items.length,at:Date.now()};MS.s.on='';mkSave();mkGrade();
  const nx=spNextPart();if(nx){spPart(nx);return}
  spMicOff();MS.s.end=Date.now();mkSave();mkFinish()}

/* ---------- the end: wait for the AI, then the result ---------- */
function mkFinish(){VIEW='wait';spMicOff();$('#ttl').textContent=MK.title;$('#sub').textContent='Natija';$('#foot').hidden=true;
  if(wFinal()&&sFinal()){mkOut();mkResult();return}
  $('#main').innerHTML=`<div class="aip"><div class="aistep"><h2>✅ Mock test topshirildi</h2>
    <p class="sub2">AI javoblaringizni tekshirmoqda — odatda bir necha daqiqa. Sahifani yopmang: natija shu yerda chiqadi. Yopib qo‘ysangiz, keyinroq shu sahifani qayta oching — tekshiruv davom etadi.</p>
    <div class="mkrows" id="mkrows"></div><div id="mkst"></div></div></div>`;
  mkTick();mkGrade()}
function mkRows(){const b=$('#mkrows');if(!b)return;
  b.innerHTML=WT.map(t=>{const r=MS.w.res[t];return `<div class="mkrow${r?' ok':''}"><b>Writing · ${esc(WTAG[t])}</b><span>${MS.w.srv?'qabul qilingan':r?'✓ '+r.points+'/'+r.max:MS.w.bad[t]?'baholanmadi':'tekshirilmoqda…'}</span></div>`}).join('')+
    PARTS.map(p=>{const r=MS.s.res[p];return `<div class="mkrow${r?' ok':''}"><b>Speaking · Part ${p}</b><span>${r?'✓ '+r.score75+'/75':'tekshirilmoqda…'}</span></div>`}).join('')}
function sumW(){if(MS.w.srv)return {b:MS.w.srv.b,lv:MS.w.srv.lv,per:MS.w.srv.per};
  if(wFinal())return {b:wTot(),lv:lv75(wTot()),rows:WT.map(t=>({t,r:MS.w.res[t]||null}))};
  return SRV.W?{b:SRV.W.b,lv:SRV.W.lv,per:SRV.W.per}:null}
function sumS(){if(sFinal())return {b:sTot(),lv:lv75(sTot()),rows:PARTS.map(p=>({p,r:MS.s.res[p]}))};
  return SRV.S?{b:SRV.S.b,lv:SRV.S.lv,per:SRV.S.per}:null}
function perRows(x,n){if(!x)return `<div class="mkp"><span><b>${n}</b><small>Natija hali yo‘q</small></span></div>`;
  return (x.per||[]).map(q=>`<div class="mkp"><span><b>${esc(q.l)}</b><small>${esc(q.t||'')}</small></span><em>${q.ok}/${q.of}</em></div>`).join('')}
function mkResult(){VIEW='res';spMicOff();document.body.classList.remove('exam');$('#foot').hidden=true;
  $('#ttl').textContent=MK.title;$('#sub').textContent='Natija';
  const w=sumW(),s=sumS(),tile=(n,x)=>`<div><small>${n}</small><b>${x?x.b:'—'}<i>/75</i></b><em style="background:${x?lvColor(x.lv||'B1 dan past'):'#fff'}">${x?esc(x.lv||'B1 dan past'):'—'}</em></div>`;
  const wRows=w&&w.rows?w.rows.map(o=>o.r?`<button type="button" class="mkp" data-w="${o.t}"><span class="hl" style="background:${lvColor(o.r.level)}">${esc(lvShort(o.r.level))}</span><span><b>${esc(AI_T[o.t].n)}</b><small>${o.r.points}/${o.r.max} ball · ${o.r.words} so‘z</small></span><em>Batafsil →</em></button>`
      :`<div class="mkp"><span class="hl" style="background:#9AA3B5">—</span><span><b>${esc(AI_T[o.t].n)}</b><small>0/${AI_T[o.t].max} · baholanmadi (${wcount(MS.w.txt[o.t])} so‘z)</small></span></div>`).join(''):perRows(w,'Writing');
  const sRows=s&&s.rows?s.rows.map(o=>`<button type="button" class="mkp" data-s="${o.p}"><span class="hl" style="background:${lvColor(o.r.level)}">${esc(lvShort(o.r.level))}</span><span><b>${esc(SP_P[o.p].n)}</b><small>${o.r.score75}/75 · ${o.r.pct}%</small></span><em>Batafsil →</em></button>`).join(''):perRows(s,'Speaking');
  $('#main').innerHTML=`<div class="xin xres mkres"><h2>${esc(MK.title)}</h2><p class="sub">Writing va Speaking · AI bahosi (taxminiy)</p>
    <div class="mkt">${tile('Writing',w)}${tile('Speaking',s)}</div>
    <h3 class="mkh">Writing</h3><div class="mkparts">${wRows}</div>
    <h3 class="mkh">Speaking</h3><div class="mkparts">${sRows}</div>
    <p class="lg">Writing = Task 1.1 (15) + Task 1.2 (20) + Part 2 (40) = 75 ball. Speaking = 4 qism ballarining o‘rtachasi (75 dan). Daraja: B1 38–50 · B2 51–64 · C1 65–75.</p>
    ${(w&&!w.rows)||(s&&!s.rows)?'<p class="lg">Batafsil izohlar: <a href="mashq.html#ai">AI Writing</a> va <a href="mashq.html#speak">AI Speaking</a> sahifalaridagi «Mening natijalarim» bo‘limida.</p>':''}
    <button class="xbtn" id="mhome">Platformaga qaytish</button>
    <p class="note">Bu AI bahosi — taxminiy. Natija, matnlaringiz va transkriptlar ustozingizga ko‘rinadi. Ovozingiz saqlanmaydi.</p></div>`;
  $('#mhome').onclick=()=>{location.href='./#/me'};
  document.querySelectorAll('[data-w]').forEach(b=>b.onclick=()=>mkDetail('w',b.dataset.w));
  document.querySelectorAll('[data-s]').forEach(b=>b.onclick=()=>mkDetail('s',b.dataset.s));
  scrollTo({top:0})}
function mkDetail(k,id){VIEW='det';$('#main').innerHTML='<div class="aip"><button class="spback" type="button" id="mres" style="margin:0 0 10px">← Umumiy natija</button><div id="sfin"></div></div>';
  $('#mres').onclick=mkResult;
  if(k==='w')aiResult($('#sfin'),MS.w.res[id],MS.w.txt[id]||'',{});else spResult($('#sfin'),MS.s.res[id],{});scrollTo({top:0})}

/* ---------- leaving in the middle ---------- */
$('#back').onclick=e=>{
  if(VIEW==='w'){e.preventDefault();ask('Platformaga qaytasizmi?','Writing vaqti to‘xtamaydi. Qaytib kelsangiz, qolgan vaqtda davom etasiz.','Qolish','Chiqish',()=>{location.href='./#/me'})}
  else if(VIEW==='spart'){e.preventDefault();ask('Speaking’dan chiqasizmi?','Shu qismning yozuvi o‘chadi: qaytib kelsangiz, bu qism boshidan boshlanadi.','Qolish','Chiqish',()=>{if(run){run.stopped=true;clearInterval(run.timer)}location.href='./#/me'})}};

async function mkBoot(){
  if(!isStu()){fail('Avval kiring','Mock testni topshirish uchun platformaga o‘quvchi sifatida kiring.');return}
  if(MK.ids.indexOf(String(SESSION.id))<0){fail('Bu test siz uchun emas','29/11/2026 Mock test faqat ustoz tanlagan o‘quvchilar uchun.','./#/me');return}
  if(tabBusy()){fail('Mock test boshqa oynada ochiq','Shu oynani yoping va o‘sha oynada davom eting.','./#/me');return}
  tabBeat();setInterval(tabBeat,3000);
  watermark();mkLoad();
  if(MS.s.on&&!MS.s.rec[MS.s.on]){MS.s.rsp[MS.s.on]=(MS.s.rsp[MS.s.on]||0)+1;MS.s.on='';mkSave()}   /* a speaking part was cut off: it starts again */
  await mkServer();
  if(SRV.auth){fail('Qayta kiring','Kirish muddati tugagan. Platformaga qaytadan kiring.');return}
  if(SRV.W&&!MS.w.end&&!MS.w.srv){MS.w.srv={b:SRV.W.b,lv:SRV.W.lv,per:SRV.W.per||[]};mkSave()}   /* Writing was taken on another device */
  await mkAdopt();
  if(SRV.S||(wFinal()&&sFinal())){mkOut();mkResult();return}
  if(MS.w.end||MS.w.srv){if(!spNextPart()){mkFinish();return}mkGrade();sIntro(false);return}
  if(MS.w.t0){if(!MS.w.doc){MS.w.t0=0;mkSave();mkIntro();return}if(Date.now()>=MS.w.t0+MK.wmin*60000){wFinish(true);return}wView(0);return}
  mkIntro()}
mkBoot();
