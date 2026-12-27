
'use strict';
/* ===================== FEEL: sound, vibration and press feedback (26.11.2026) =====================
   One engine for the Multi-Level pages (index, mashq, grammar). Source: platform/feel.js + platform/feel.css;
   build.py puts both into each page (placeholder FEEL_JS / FEEL_CSS).
   - Sounds are synthesized once, in code (no sound files, nothing downloaded), kept as audio buffers and played
     through one output: instant, the same every time, never piling up (the same sound within 50 ms plays once).
   - Vibration: Android = navigator.vibrate; iPhone (iOS 18+) = the system tick of a hidden switch (only inside a tap).
   - Press: a pressed button or card shrinks by a few pixels and springs back. On touch it waits 70 ms, so scrolling
     a list does not press its cards. Web Animations only: the page's own CSS (transform, transition) stays untouched.
   - Settings on this device: <ns>snd (sounds) and <ns>hap (vibration); both on unless switched off.
   - quiet(): the page says when sounds must wait (an audio track is playing, a mock exam is running); vibration still works.
   - off: no feedback at all on that page (AI Writing / AI Speaking keep exactly their own behaviour).
   ============================================================================================== */
const FEEL=(()=>{
  const TAU=Math.PI*2,nav=navigator,root=document.documentElement;
  let ns='edunest_mlb:',quiet=()=>false,off=false,amb=false,on=false,ctx=null,out=null,idle=0,sw=null,hLast=0,pt='mouse',pr=null,cand=null,tm=0,sx=0,sy=0,prep=false;
  const P={snd:true,hap:true},BUF={},LAST={};
  const rd=k=>{try{return localStorage.getItem(ns+k)}catch(e){return null}};
  const wr=(k,v)=>{try{localStorage.setItem(ns+k,v)}catch(e){}};
  const load=()=>{P.snd=rd('snd')!=='0';P.hap=rd('hap')!=='0'};
  const mm=q=>!!(window.matchMedia&&matchMedia(q).matches);
  const VIB=typeof nav.vibrate==='function';
  const IOS=!VIB&&(/iPhone|iPad|iPod/.test(nav.userAgent)||(nav.platform==='MacIntel'&&nav.maxTouchPoints>1));
  const later=window.requestIdleCallback?f=>requestIdleCallback(f,{timeout:500}):f=>setTimeout(f,60);
  const quietly=p=>{if(p&&p.catch)p.catch(()=>{})};
  /* nothing plays or vibrates before the first real tap on this page: the browser blocks it anyway (vibrate logs an error, and a sound
     would wait and then play late, on that first tap), e.g. a mock exam whose time ran out finishing as the page opens */
  const tapped=()=>!nav.userActivation||nav.userActivation.hasBeenActive;

  /* ---------- synthesis (fixed noise seeds: every sound is identical each time) ---------- */
  const rng=s=>()=>((s=(s*1664525+1013904223)>>>0)/2147483648-1);
  // a struck note. parts: [frequency ratio, level, decay factor]; tau: decay time of the main partial (s);
  // att: attack (s); gl: [end ratio, glide time s] bends the pitch
  function note(d,sr,t0,f,vol,tau,parts,att,gl){
    att=att||.003;const i0=Math.round(t0*sr),A=Math.max(1,att*sr);
    if(gl){const n=Math.min(d.length,i0+Math.ceil((att+tau*7*Math.max(...parts.map(p=>p[2])))*sr));   // a bending pitch: phase step by step
      const ph=parts.map(()=>0),lv=parts.map(p=>f*p[0]<sr*.45?p[1]:0),k=parts.map(p=>Math.exp(-1/(tau*p[2]*sr)));
      for(let i=i0;i<n;i++){const j=i-i0,fm=f*Math.pow(gl[0],Math.min(1,j/(gl[1]*sr)));let s=0;
        for(let q=0;q<parts.length;q++){ph[q]+=TAU*fm*parts[q][0]/sr;s+=lv[q]*Math.sin(ph[q]);lv[q]*=k[q]}
        d[i]+=vol*s*(j<A?j/A:1)}return}
    for(const p of parts){if(f*p[0]>=sr*.45)continue;   // a steady pitch: the sine by recurrence (no Math.sin per sample), each partial only as long as it sounds
      const w=TAU*f*p[0]/sr,c=2*Math.cos(w),k=Math.exp(-1/(tau*p[2]*sr)),n=Math.min(d.length,i0+Math.ceil((att+tau*p[2]*7)*sr));let y0=0,y1=Math.sin(w),e=vol*p[1];
      for(let i=i0;i<n;i++){const j=i-i0;d[i]+=e*y1*(j<A?j/A:1);const y2=c*y1-y0;y0=y1;y1=y2;e*=k}}}
  // filtered noise: low-pass lp Hz (gliding to lp2), high-pass hp Hz; attack att, then decay tau
  function hiss(d,sr,t0,vol,att,tau,lp,hp,lp2,seed){
    const i0=Math.round(t0*sr),n=Math.min(d.length,i0+Math.ceil((att+tau*7)*sr)),r=rng(seed),ch=Math.exp(-TAU*hp/sr),A=Math.max(1,att*sr);
    let l=0,x1=0,y=0;
    for(let i=i0;i<n;i++){const j=i-i0,fc=lp2?lp*Math.pow(lp2/lp,Math.min(1,j/((att+tau)*sr))):lp;
      l+=(1-Math.exp(-TAU*fc/sr))*(r()-l);y=ch*(y+l-x1);x1=l;
      d[i]+=vol*y*(j<A?j/A:Math.exp(-(j-A)/(tau*sr)))}}
  // a little room: a few quiet echoes (ms, level)
  function room(d,sr,taps){const o=Float32Array.from(d);taps.forEach(([ms,g])=>{const k=Math.round(ms*sr/1000);for(let i=k;i<d.length;i++)o[i]+=g*d[i-k]});return o}
  // the same loudness for every sound (peak), and a 15 ms fade at the end
  function level(d,sr,peak){let m=0;for(let i=0;i<d.length;i++){const a=Math.abs(d[i]);if(a>m)m=a}
    const g=m?peak/m:0,f=Math.min(d.length,Math.round(.015*sr));for(let i=0;i<d.length;i++)d[i]*=g;for(let i=1;i<=f;i++)d[d.length-i]*=(i-1)/f;return d}
  const GLASS=[[1,1,1],[2.76,.16,.32],[5.4,.05,.18]],WOOD=[[1,1,1],[3.93,.12,.22],[9.4,.03,.1]],SOFT=[[1,1,1],[2,.45,.5],[3,.18,.3]];
  const C5=523.25,E5=659.26,G5=783.99,C6=1046.5,E6=1318.51,G6=1567.98,A6=1760;
  // name: [length s, peak, how it is made, room echoes]
  const SND={
    tick:[.05,.2,(d,r)=>{hiss(d,r,0,1,.0003,.0011,7500,1800,0,3);note(d,r,0,1850,.4,.006,[[1,1,1]],.0004)}],                      // a chip, a switch, zoom
    pop:[.15,.26,(d,r)=>note(d,r,0,520,1,.03,[[1,1,1],[2,.12,.5]],.0015,[1.75,.03])],                                            // something switched on
    open:[.6,.28,(d,r)=>{hiss(d,r,0,.25,.07,.05,600,300,5000,11);note(d,r,.045,C6,.75,.13,GLASS);note(d,r,.11,G6,.62,.19,GLASS)},[[67,.12]]],  // a section or sheet opens
    deny:[.42,.3,(d,r)=>{[[0,293.66],[.1,246.94]].forEach(([t,f],i)=>{hiss(d,r,t,.6,.001,.006,1200,90,0,17+i);note(d,r,t,f,1,.075,SOFT,.002,[.96,.06])})}],  // locked / not yet
    wrong:[.36,.26,(d,r)=>{hiss(d,r,0,.5,.001,.006,1100,90,0,19);note(d,r,0,277.18,1,.09,SOFT,.002,[.94,.08])}],                 // a wrong answer
    warn:[.4,.24,(d,r)=>{note(d,r,0,440,1,.07,SOFT,.004);note(d,r,.13,440,.85,.08,SOFT,.004)}],                                   // look again (empty answers)
    correct:[.55,.28,(d,r)=>{note(d,r,0,E6,.8,.11,GLASS,.002);note(d,r,.065,A6,.75,.2,GLASS,.002)},[[61,.1]]],                     // a right answer
    success:[1.1,.32,(d,r)=>{note(d,r,0,C6,.7,.19,GLASS);note(d,r,.075,E6,.62,.19,GLASS);note(d,r,.15,G6,.6,.4,GLASS);note(d,r,.15,G6*2,.05,.1,[[1,1,1]],.002)},[[61,.14],[113,.07]]],  // done well
    complete:[.8,.3,(d,r)=>{note(d,r,0,G5,.8,.2,WOOD);note(d,r,.1,C6,.8,.32,WOOD)},[[67,.1]]],                                    // finished (a calm result)
    celebrate:[2.3,.45,(d,r)=>{[C5,E5,G5,C6,E6,G6].forEach((f,i)=>note(d,r,i*.065,f,.5,.26,GLASS));                              // the whole journey / a gift / 100%
      [C5,E5,G5,C6].forEach(f=>{note(d,r,.4,f,.16,.75,[[1,1,1],[2,.15,.5]],.09);note(d,r,.4,f*1.003,.12,.75,[[1,1,1]],.09)});
      const q=rng(29),sp=[2093,2637.02,3135.96,4186.01];for(let k=0;k<7;k++)note(d,r,.46+k*.11+q()*.03,sp[k%4],.07,.06,[[1,1,1]],.001)},[[73,.24],[127,.16],[181,.1],[241,.06]]]
  };
  // vibration: Android pattern (ms); iPhone [ticks, gap ms] (everything else = 1 tick)
  const VIBP={tap:10,tick:8,pop:8,open:12,deny:[16,60,16,60,16],wrong:[20,60,20],warn:[24,110,24],correct:[10,60,16],success:[12,70,22],complete:[14,90,14],celebrate:[14,80,14,80,40]};
  const IOSP={deny:[3,70],wrong:[2,70],warn:[2,120],correct:[2,80],success:[2,90],complete:[2,120],celebrate:[3,110]};
  const LIGHT={tap:1,tick:1,pop:1};

  /* ---------- sound ---------- */
  function ac(){if(ctx)return ctx;const A=window.AudioContext||window.webkitAudioContext;if(!A)return null;
    try{if(amb&&nav.audioSession)nav.audioSession.type='ambient'}catch(e){}   // iPhone: mixes with the student's music, silent switch = silent
    try{ctx=new A({latencyHint:'interactive'})}catch(e){try{ctx=new A()}catch(e2){return null}}
    out=ctx.createGain();out.gain.value=.9;out.connect(ctx.destination);return ctx}
  function buf(k){if(BUF[k])return BUF[k];const s=SND[k];if(!s||!ctx)return null;const sr=ctx.sampleRate;
    let d=new Float32Array(Math.ceil(s[0]*sr));s[2](d,sr);if(s[3])d=room(d,sr,s[3]);level(d,sr,s[1]);
    const b=ctx.createBuffer(1,d.length,sr);b.getChannelData(0).set(d);return BUF[k]=b}
  function prepAll(){const k=Object.keys(SND).find(x=>!BUF[x]);if(!k||!ctx)return;buf(k);later(prepAll)}
  // called on every tap: phones only start audio inside a tap
  function wake(){if(off||!P.snd)return;const c=ac();if(!c)return;
    if(c.state!=='running'){quietly(c.resume());try{const s=c.createBufferSource();s.buffer=c.createBuffer(1,1,c.sampleRate);s.connect(c.destination);s.start(0)}catch(e){}}
    if(!prep){prep=true;later(prepAll)}}
  function sound(k){if(off||!P.snd||document.hidden||!SND[k]||!tapped())return;try{if(quiet())return}catch(e){}
    const c=ac();if(!c)return;const now=performance.now();if(now-(LAST[k]||0)<50)return;LAST[k]=now;
    if(c.state!=='running')quietly(c.resume());const b=buf(k);if(!b)return;
    try{const s=c.createBufferSource();s.buffer=b;s.connect(out);s.start()}catch(e){}
    clearTimeout(idle);idle=setTimeout(()=>{if(ctx&&ctx.state==='running')quietly(ctx.suspend())},15000)}   // let the phone's audio sleep when nothing plays

  /* ---------- vibration ---------- */
  function tickIOS(){try{if(!sw){sw=document.createElement('label');sw.setAttribute('aria-hidden','true');sw.style.display='none';
      sw.innerHTML='<input type="checkbox" switch tabindex="-1">';sw.addEventListener('click',e=>e.stopPropagation());document.head.appendChild(sw)}
    sw.click()}catch(e){}}
  function haptic(k){if(off||!P.hap||document.hidden||!tapped())return;const now=performance.now(),near=now-hLast<70;
    if(VIB){if(near&&LIGHT[k])return;hLast=now;try{nav.vibrate(VIBP[k]||10)}catch(e){}return}
    if(!IOS)return;const p=IOSP[k]||[1,0];if(near&&p[0]===1)return;
    hLast=now;for(let j=near?1:0;j<p[0];j++)j?setTimeout(tickIOS,j*p[1]):tickIOS()}   // near: the tap's own tick already counts as the first

  /* ---------- press ---------- */
  const PRESS='button,a[href],[role="button"],[role="tab"],[role="switch"],[data-go],[data-press],summary';
  function pressable(t){if(!t||!t.closest||(sw&&sw.contains(t)))return null;let el=t.closest(PRESS);
    if(!el)for(let e=t,i=0;e&&e!==document.body&&i<5;e=e.parentElement,i++)if(typeof e.onclick==='function'&&getComputedStyle(e).cursor==='pointer'){el=e;break}   // a card or the brand with its own click
    if(!el||el.disabled||el.getAttribute('aria-disabled')==='true'||el.closest('[data-nopress]'))return null;return el}
  const MINE=new WeakMap();   // element -> its running press/release animation (so a new press starts from the element's own CSS)
  const run=(el,a)=>{const o=MINE.get(el);if(o&&o!==a)try{o.cancel()}catch(e){}MINE.set(el,a);return a};
  function down(el){if(pr)up();const r=el.getBoundingClientRect();if(!r.width||!el.animate)return;run(el,null);
    const cs=getComputedStyle(el),soft=cs.display==='inline'||mm('(prefers-reduced-motion: reduce)'),t0=cs.transform==='none'?'':cs.transform+' ',s=+(1-Math.min(.05,5/Math.max(r.width,r.height))).toFixed(4);
    try{pr={el,soft,t0,s,a:run(el,soft?el.animate({opacity:[1,.6]},{duration:90,fill:'forwards'}):el.animate({transform:[t0+'scale(1)',t0+'scale('+s+')']},{duration:110,easing:'cubic-bezier(.2,.8,.3,1)',fill:'forwards'}))}}catch(e){pr=null}}
  function up(){const p=pr;if(!p)return;pr=null;
    const back=()=>{if(MINE.get(p.el)!==p.a)return;   // pressed again meanwhile: that press owns the element now
      try{run(p.el,p.soft?p.el.animate({opacity:[.6,1]},{duration:220,easing:'ease-out'}):p.el.animate({transform:[p.t0+'scale('+p.s+')',p.t0+'scale(1)']},{duration:420,easing:'cubic-bezier(.34,1.56,.64,1)'}))}catch(e){}};
    if(p.a.playState==='running'&&p.a.finished)p.a.finished.then(back,()=>{});else back()}   // a quick tap still shows the whole press
  function cancel(){clearTimeout(tm);cand=null;up()}

  function init(o){o=o||{};if(o.ns)ns=o.ns;if(o.quiet)quiet=o.quiet;amb=!!o.ambient;load();if(o.off)setOff(true);
    if(on)return;on=true;if(!off)root.classList.add('fx');
    const opt={capture:true,passive:true};
    addEventListener('pointerdown',e=>{pt=e.pointerType||'mouse';if(off||e.button>0)return;if(pt==='mouse')wake();
      const el=pressable(e.target);clearTimeout(tm);cand=el;if(!el)return;sx=e.clientX;sy=e.clientY;
      if(pt==='mouse')down(el);else tm=setTimeout(()=>{if(cand===el)down(el)},70)},opt);
    addEventListener('pointermove',e=>{if(cand&&pt!=='mouse'&&(Math.abs(e.clientX-sx)>10||Math.abs(e.clientY-sy)>10))cancel()},opt);
    addEventListener('pointerup',e=>{clearTimeout(tm);if(off)return;if(e.pointerType!=='mouse')wake();const el=cand;cand=null;if(!el)return;
      if(!pr&&e.pointerType!=='mouse')down(el);up()},opt);
    addEventListener('pointercancel',cancel,opt);
    addEventListener('scroll',()=>{if(cand&&pt!=='mouse')cancel()},opt);
    addEventListener('click',e=>{if(off||!e.isTrusted||e.detail===0||pt==='mouse')return;if(pressable(e.target))haptic('tap')},true);   // touch: a light tick on every tap
    addEventListener('change',e=>{const t=e.target;if(!off&&e.isTrusted&&t&&t.matches&&t.matches('input[type="checkbox"],input[type="radio"],select'))haptic('tick')},true);
    addEventListener('keydown',e=>{if(off||e.repeat||(e.key!=='Enter'&&e.key!==' '))return;wake();const el=pressable(e.target);if(el&&el===document.activeElement)down(el)},true);
    addEventListener('keyup',e=>{if(e.key==='Enter'||e.key===' ')up()},true);
    document.addEventListener('visibilitychange',()=>{if(document.hidden&&ctx&&ctx.state==='running')quietly(ctx.suspend())});
    addEventListener('storage',e=>{if(e.key===ns+'snd'||e.key===ns+'hap')load()})}
  function setOff(v){off=!!v;root.classList.toggle('fx',on&&!off);if(off){cancel();if(ctx&&ctx.state==='running')quietly(ctx.suspend())}}

  return {init,sound,haptic,
    play(k){sound(k);haptic(k)},
    get:k=>P[k],
    set(k,v){P[k]=!!v;wr(k,v?'1':'0');if(k==='snd'&&v)wake()},
    canHaptic:()=>(VIB&&nav.maxTouchPoints>0)||IOS,   // phones and tablets only
    off:setOff,
    _render:k=>{if(!ac())return null;return buf(k)},names:()=>Object.keys(SND)};
})();

const PREVIEW=null;   /* a test copy (never on the site) reads the plain files from PREVIEW.base; null on the platform */
const ST=PREVIEW?'edunest_bildemo:':'edunest_mlb:';
const D={ic:{},people:{},maps:{city:{},c:{}},p:{}},T={},U=[];
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const app=$('#app'),act=$('#act'),toastEl=$('#toast'),player=$('#player'),ring=$('#ring'),kbar=$('#kbar');
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const ty=s=>String(s).replace(/(^|[\s(\[—])"/g,'$1“').replace(/"/g,'”').replace(/(^|[\s(\[])'(?=\w)/g,'$1‘').replace(/'/g,'’');
const uz=s=>esc(String(s).replace(/([oOgG])'/g,'$1ʻ').replace(/'/g,'’'));
const md=s=>esc(ty(s)).replace(/\*\*(.+?)\*\*/g,'<b>$1</b>').replace(/\*(.+?)\*/g,'<em>$1</em>').replace(/\n/g,'<br>').replace(/\d[\d:]*\s?–\s?\d[\d:]*/g,'<span class="nbr">$&</span>');
const plain=s=>String(s||'').replace(/\*+/g,'');
const I=(n,c)=>`<svg class="i${c?' '+c:''}" viewBox="0 0 256 256" aria-hidden="true">${D.ic[n]||''}</svg>`;
const clk=s=>{s=Math.max(0,Math.round(s));return Math.floor(s/60)+':'+String(s%60).padStart(2,'0')};
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const touch=matchMedia('(hover:none),(pointer:coarse)').matches;
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
const ls=k=>{try{return localStorage.getItem(k)}catch(e){return null}};
const lset=(k,v)=>{try{localStorage.setItem(k,v)}catch(e){}};
const own=e=>/^(INPUT|TEXTAREA)$/.test((e&&e.tagName)||'');
/* protection, as in mashq.html and lb.html */
document.addEventListener('contextmenu',e=>{if(!own(e.target))e.preventDefault()});
document.addEventListener('copy',e=>{if(!own(document.activeElement))e.preventDefault()});
document.addEventListener('keydown',e=>{if((e.ctrlKey||e.metaKey)&&/^[spu]$/i.test(e.key))e.preventDefault()});

let SESSION=null;try{SESSION=JSON.parse(ls(ST+'session')||'null')}catch(e){}
const UID=PREVIEW?'namuna':(SESSION&&SESSION.id||'anon');
function who(){let p=null;try{p=JSON.parse(ls(ST+'p:'+UID)||'null')}catch(e){}const n=p&&p.student?p.student.name:'';return (n||'EDUNEST')+(p&&p.student&&p.student.id?' · '+p.student.id:'')}
function watermark(){const t=esc(who());const svg=`<svg xmlns='http://www.w3.org/2000/svg' width='340' height='210'><text x='10' y='120' transform='rotate(-22 170 105)' font-family='Arial' font-size='15' font-weight='700' fill='rgba(20,27,45,0.05)'>${t}</text></svg>`;
  document.documentElement.style.setProperty('--wm',`url("data:image/svg+xml;utf8,${encodeURIComponent(svg)}")`)}

/* ---------- address: #d=<unit doc>&x=<exercise>  (+ &a=<map>&s=<step>&sx=<the step's exercise> when opened from a map), as in lb.html ---------- */
const hp=()=>Object.fromEntries(new URLSearchParams(location.hash.slice(1)));
let H=hp();
const DID=PREVIEW?(H.d||'bil1'):(H.d||'');
const STEP=!PREVIEW&&H.a&&H.s!=null&&H.s!==''?{a:H.a,s:+H.s,x:H.sx||H.x||''}:null;
const isStep=x=>!!STEP&&STEP.x===x;
function link(x){const p=new URLSearchParams();p.set('d',DID);if(x)p.set('x',x);if(STEP){p.set('a',STEP.a);p.set('s',String(STEP.s));if(STEP.x)p.set('sx',STEP.x)}return '#'+p.toString()}
function go(x){const h=link(x);if(location.hash===h){H=hp();route()}else location.hash=h}
function goDone(){location.href='./#/me/a/'+encodeURIComponent(STEP.a)+'/done/'+STEP.s}
const mapHref=()=>STEP?'./#/me/a/'+encodeURIComponent(STEP.a):'./#/me';
function setBack(h,l){const b=$('#back');b.href=h;b.setAttribute('aria-label',l||'Orqaga')}

/* the result of each part (its first check) goes to the teacher: queued in this browser, re-sent until the server has it (as lb.html) */
const CLOUD_URL="https://tuffyskazbkbezsghgtk.supabase.co/functions/v1/api";
const RQ=ST+'rq:'+UID;let rqBusy=false;
const isStu=()=>!PREVIEW&&!!(SESSION&&SESSION.t&&SESSION.id&&SESSION.role!=='teacher');
async function rqFlush(){if(!isStu()||rqBusy)return;let q=[];try{q=JSON.parse(ls(RQ)||'[]')}catch(e){}if(!q.length)return;rqBusy=true;const sent=[];
  for(const b of q){try{const ctl=new AbortController(),t=setTimeout(()=>ctl.abort(),20000);
    const r=await fetch(CLOUD_URL,{method:'POST',body:JSON.stringify(Object.assign({},b,{action:'res',id:SESSION.id,t:SESSION.t,v:'ml'})),signal:ctl.signal});clearTimeout(t);
    const j=await r.json();if(j&&(j.ok||j.error==='bad'))sent.push(b.cid)}catch(e){}}
  let now=[];try{now=JSON.parse(ls(RQ)||'[]')}catch(e){}const left=now.filter(b=>!sent.includes(b.cid));
  if(left.length)lset(RQ,JSON.stringify(left));else try{localStorage.removeItem(RQ)}catch(e){}rqBusy=false}
function sendRes(b){if(!isStu())return;let q=[];try{q=JSON.parse(ls(RQ)||'[]')}catch(e){}
  b.cid=Date.now().toString(36)+Math.random().toString(36).slice(2,8);q.push(b);lset(RQ,JSON.stringify(q.slice(-40)));rqFlush()}
addEventListener('online',rqFlush);setTimeout(rqFlush,1500);

/* ---------- content: the encrypted bilN.bin and bil-aNN.bin, as in lb.html / mashq.html (the derived key is shared with them) ---------- */
async function sha8(s){const h=new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s)));return [...h.slice(0,4)].map(b=>b.toString(16).padStart(2,'0')).join('')}
async function decrypt(buf){
  const K=ls(ST+'k');if(!K)throw new Error('nokey');
  if(String.fromCharCode(...buf.slice(0,4))!=='EDN1')throw new Error('bad');
  const salt=buf.slice(4,20),sk=ST+'dk:'+(await sha8(K))+':'+btoa(String.fromCharCode(...salt));let key=null;
  try{const c=sessionStorage.getItem(sk);if(c)key=await crypto.subtle.importKey('raw',Uint8Array.from(atob(c),x=>x.charCodeAt(0)),'AES-GCM',false,['decrypt'])}catch(e){}
  if(!key){
    const base=await crypto.subtle.importKey('raw',new TextEncoder().encode(K),'PBKDF2',false,['deriveKey']);
    const k2=await crypto.subtle.deriveKey({name:'PBKDF2',salt,iterations:150000,hash:'SHA-256'},base,{name:'AES-GCM',length:256},true,['decrypt']);
    try{sessionStorage.setItem(sk,btoa(String.fromCharCode(...new Uint8Array(await crypto.subtle.exportKey('raw',k2)))))}catch(e){}
    key=k2}
  return new Uint8Array(await crypto.subtle.decrypt({name:'AES-GCM',iv:buf.slice(20,32)},key,buf.slice(32)));
}
async function load(name){let r;try{r=await fetch(name+'.bin',{cache:'no-cache'})}catch(e){throw new Error('net')}if(!r.ok)throw new Error('net');let b;try{b=await r.arrayBuffer()}catch(e){throw new Error('net')}return decrypt(new Uint8Array(b))}   /* 27.12.2026: a download that breaks off half-way is 'net' too, not an ended sign-in */

/* ---------- the book (one unit per page) ---------- */
const EX=[],BY={},STEPS=[];
async function getBook(){
  let j;
  if(PREVIEW){let r;try{r=await fetch(PREVIEW.base+DID+'.json',{cache:'no-cache'})}catch(e){throw new Error('net')}if(!r.ok)throw new Error('net');j=await r.json()}
  else j=JSON.parse(new TextDecoder().decode(await load(DID)));
  if(!j||j.v!==1||!Array.isArray(j.unit)||!j.unit.length||!j.times)throw new Error('bad');
  const u=j.unit[0];u.parts.forEach(p=>{p.ex=[]});
  j.unit.slice(1).forEach(e=>{const p=u.parts[e.part];e.u=u;e.p=p;p.ex.push(e);EX.push(e);BY[e.id]=e;e.steps.forEach(s=>STEPS.push({e,s,k:e.id+'.'+s.id}))});U.push(u);
  Object.keys(j.times).forEach(id=>{T[id]=j.times[id]});Object.keys(j.waves||{}).forEach(tr=>{D.p[tr]=j.waves[tr]});
  (j.pictures||[]).forEach(([k,n,v])=>{if(k==='icon')D.ic[n]=v;else if(k==='person')D.people[n]=v;else if(k==='land')D.maps[n]=v;else if(k==='city')D.maps.city[n]=v;else D.maps.c[n]=v});
}
const exName=e=>e.no?`Exercise ${e.no}`:'Start here';
const key=(e,s)=>e.id+'.'+s.id;

/* ---------- saved work (this device; one object per student for all four units) ---------- */
const KEY=ST+'bil:'+UID;
let S={a:{},r:{},m:{},last:null,at:{},name:''};
/* 27.12.2026: the four units share one saved object, and more than one lesson page can be open. So a save writes only what THIS page changed
   (its own unit's keys that differ from SH = what was stored when it last looked) into what is stored now, and pull() takes in the rest */
let saveT=0,SH={};const GR=['a','r','m'],mine=k=>!!BY[k.split('.')[0]],js1=v=>v===undefined?undefined:JSON.stringify(v);
function stored(){let x=null;try{x=JSON.parse(ls(KEY)||'null')}catch(e){}return x&&typeof x==='object'&&x.a&&x.r?Object.assign({m:{},at:{},last:null,name:''},x):null}
function shadow(){SH={last:js1(S.last),name:js1(S.name)};GR.concat('at').forEach(g=>Object.keys(S[g]).forEach(k=>{if(mine(k))SH[g+':'+k]=js1(S[g][k])}))}
function flush(){if(!saveT)return;clearTimeout(saveT);saveT=0;const O=stored()||{a:{},r:{},m:{},last:null,at:{},name:''};
  GR.concat('at').forEach(g=>{const K=new Set(Object.keys(S[g]).filter(mine));Object.keys(SH).forEach(k=>{if(k.startsWith(g+':'))K.add(k.slice(g.length+1))});
    K.forEach(k=>{const v=S[g][k],j=js1(v),o=SH[g+':'+k];if(j===o||(o===undefined&&j==='{}'))return;if(j===undefined)delete O[g][k];else O[g][k]=v})});
  if(js1(S.last)!==SH.last)O.last=S.last;if(js1(S.name)!==SH.name)O.name=S.name;lset(KEY,JSON.stringify(O));shadow()}
function pull(){flush();const O=stored();if(O)S=O;shadow();if(V&&!V.mist)V.a=A(V.k)}
const save=()=>{clearTimeout(saveT);saveT=setTimeout(flush,200)};
/* seen again (another tab, Back): the newest saved work; the open part is drawn again only when it was changed elsewhere */
function back2(){if(!EX.length)return;const k=V&&!V.mist?V.k:'',w=()=>js1([S.a[k]||{},S.r[k]||{}]),b=w();pull();if(k){if(w()!==b)step(V.e,V.s);else tabs()}else if(!V&&at==='')unit()}
addEventListener('pagehide',flush);addEventListener('pageshow',e=>{if(e.persisted)back2()});document.addEventListener('visibilitychange',()=>{document.hidden?flush():back2()});
const A=k=>S.a[k]||(S.a[k]={});

/* ---------- questions and checking (the book app's, unchanged) ---------- */
const LOOSE=new Set(['rows','form','forms','qa','memos','plan','britain','countries']);
const spOf=(s,id)=>{
  if(s.type==='dict') return {a:[s.ans[+id]],k:s.kind==='w'?undefined:s.kind};
  if(s.type==='campus') return {a:[s.ans[id]],k:'C'};
  if(/^x\d+$/.test(id)) return {a:[''],none:1};
  return J.spec(s.ans[id]);
};
const SHOWN=new Set(['dlg','list','qa','text','sums','pics','campus','trip','mix']);
const blanks=s=>{if(s.type==='campus'||s.type==='pics')return s.rows.map(r=>String(r[0]));if(s.type==='pies')return s.pies.flatMap(p=>p.s.map(x=>x[2])).filter(Boolean);const b=[];(JSON.stringify([s.rows,s.text,s.forms,s.memos,s.days,s.parts,s.ask])||'').replace(/\{(\w+)\}/g,(m,i)=>{b.push(i)});return b};
function items(e,s){
  const t=T[e.id],q=t.q||{};
  const C=(id,c)=>{if(Array.isArray(c)){const x=q[c[0]],y=q[c[1]];return {p:[x[0],y[1]],a:x[2],b:y[3]}}const k=q[s.id+'.'+id]||q[c]||q[id];return k?{p:[k[0],k[1]],a:k[2],b:k[3]}:null};
  const LC=i=>{const x=((t.lists||{})[s.list]||[])[i];return x?{p:x,a:Math.max(0,x[0]-.15),b:x[1]+.3}:null};
  const shown=SHOWN.has(s.type)||s.plain,num=id=>shown?(/\d+/.exec(id)||[''])[0]:'';
  switch(s.type){
    case 'repeat':return [];
    case 'dict':return s.ans.map((a,i)=>({id:String(i),n:i+1,clip:LC(i),sp:spOf(s,i)}));
    case 'pick':return s.ans.map((a,i)=>({id:a,n:a,clip:LC(i),set:1}));
    case 'tick':return s.nums.map((x,i)=>({id:String(i),n:i+1,clip:LC(i),want:x===s.heard[i]?1:0}));
    case 'odd':return [{id:'1',n:'?',clip:LC(s.heard.findIndex(h=>!s.grid.includes(h))),sp:spOf(s,'1')}];
    case 'pairs':case 'mcq':return s.rows.map(r=>({id:String(r[0]),n:r[0],clip:C(String(r[0])),want:r[3]}));
    case 'tf':return s.rows.map(r=>({id:String(r[0]),n:r[0],clip:C(String(r[0])),want:r[2]?0:1}));
    case 'heads':return s.ans.map(a=>({id:String(a),n:'',clip:C(String(a)),set:1}));
    case 'diff':{const g=[];s.text.replace(/\[\[(\w):([^|\]]*)\|([^\]]*)\]\]/g,(m,id,was,is)=>{g.push({id,n:g.length+1,clip:C(id),dg:1,was,is})});return g}
    case 'menu':return s.ans.flatMap((l,w)=>l.map((x,i)=>({id:w+':'+x,n:'',clip:C((w?'h':'w')+i)||C('w4'),set:1})));
    case 'lodger':return s.rows.map((r,i)=>r[1]==='ex'?null:{id:String(i),n:i,clip:C('r'+i),lo:r}).filter(Boolean);
    case 'britain':case 'countries':return s.places.map(([n,id],i)=>id?{id,n:'',clip:C(id,spOf(s,id).c),sp:spOf(s,id)}:{id:'x'+i,n:'',clip:null,sp:spOf(s,'x'+i),none:1});
  }
  return blanks(s).map(id=>({id,n:num(id),clip:C(id,spOf(s,id).c),sp:spOf(s,id)}));
}
const diffWords=s=>{const w=[];let last=0;const push=(t,g)=>t.split(/(\s+)/).forEach(x=>{if(x)w.push(/^\s+$/.test(x)?{sp:1}:{x,g})});
  s.text.replace(/\[\[(\w):([^|\]]*)\|([^\]]*)\]\]/g,(m,id,was,is,at)=>{push(s.text.slice(last,at));push(was,id);last=at+m.length});push(s.text.slice(last));
  const o=[];w.forEach(x=>{const p=o[o.length-1];if(p&&!p.sp&&!x.sp)p.t=(p.t||'')+x.x;else o.push(x)});return o};
function grade(e,s,a){
  const res={},extra=[];let ok=0,total=0;
  for(const x of items(e,s)){
    let r;
    if(x.sp) r=J.judge(x.sp,a[x.id],{max:s.max,loose:LOOSE.has(s.type)});
    else if(x.set) r=(a.sel||[]).includes(x.id)?{r:'ok'}:{r:'empty'};
    else if(x.dg){const W=diffWords(s);r=(a.sel||[]).some(i=>W[i]&&W[i].g===x.id)?{r:'ok'}:{r:'empty'}}
    else if(x.lo){const c=a[x.id],[,w,,re,hint]=x.lo;
      r=!c?{r:'empty'}:c!==w?{r:'no'}:w==='no'?{r:'ok'}:new RegExp(re,'i').test(String(a[x.id+'t']||''))?{r:'ok'}:{r:a[x.id+'t']?'no':'near',m:a[x.id+'t']?hint:'Now write the condition. '+hint}}
    else r=a[x.id]==null?{r:'empty'}:a[x.id]===x.want?{r:'ok'}:{r:'no'};
    res[x.id]=r;
    if(x.none){if(r.r!=='ok')extra.push(x.id);continue}
    total++;if(r.r==='ok')ok++;
  }
  const sel=a.sel||[];
  if(s.type==='pick'||s.type==='heads'||s.type==='menu') sel.forEach(x=>{if(!res[x])extra.push(x)});
  if(s.type==='diff'){const W=diffWords(s);sel.forEach(i=>{if(W[i]&&!W[i].g)extra.push(i)})}
  return {res,extra,ok,total,score:Math.max(0,ok-extra.length),all:ok===total&&!extra.length};
}
const hasAny=(s,a)=>Object.entries(a).some(([k,v])=>k!=='x'&&(Array.isArray(v)?v.length:v!==''&&v!=null));

/* ---------- sound: one player for everything (the book app's) ---------- */
const P={el:$('#au'),tr:null,url:{},order:[],from:0,to:1,clip:null,back:null,want:false,ready:false,got:0,rate:1,btn:null,onend:null};
const el=P.el;
function quiet(){ // 0.1 s of silence, used once to let the phone allow sound
  const n=800,b=new Uint8Array(44+n),v=new DataView(b.buffer),w=(o,s)=>[...s].forEach((c,i)=>b[o+i]=c.charCodeAt(0));
  w(0,'RIFF');v.setUint32(4,36+n,true);w(8,'WAVEfmt ');v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,1,true);v.setUint32(24,8000,true);v.setUint32(28,8000,true);v.setUint16(32,1,true);v.setUint16(34,8,true);w(36,'data');v.setUint32(40,n,true);b.fill(128,44);
  return URL.createObjectURL(new Blob([b],{type:'audio/wav'}));
}
async function getTrack(tr){
  if(P.url[tr]) return P.url[tr];
  let blob;
  if(PREVIEW){const r=await fetch(PREVIEW.base+'audio/'+tr+'.mp3');if(!r.ok)throw new Error('net');blob=new Blob([await r.arrayBuffer()],{type:'audio/mpeg'})}
  else blob=new Blob([await load('bil-a'+tr)],{type:'audio/mpeg'});
  if(blob.size<2000) throw new Error('bad');
  const u=URL.createObjectURL(blob);
  if(!P.url[tr]){P.url[tr]=u;P.order.push(tr);
    while(P.order.length>5){const x=P.order.find(t=>t!==P.tr&&t!==tr);if(!x)break;P.order.splice(P.order.indexOf(x),1);URL.revokeObjectURL(P.url[x]);delete P.url[x]}}
  return P.url[tr];
}
function loadTrack(tr,from,to,at){
  const sameTrack=P.tr===tr&&P.ready;
  const keep=P.want&&P.tr===tr&&!P.ready;pause();P.want=keep;P.clip=null;P.back=null;P.from=from;P.to=to;P.at=at==null?from:at;
  if(sameTrack){seek(P.at);P.dirty=1;return Promise.resolve()}
  P.tr=tr;P.ready=false;P.bad=false;P.dirty=1;ui();
  return getTrack(tr).then(u=>new Promise(res=>{
    if(P.tr!==tr) return res();
    const on=()=>{el.removeEventListener('loadedmetadata',on);if(P.tr!==tr)return res();P.ready=true;el.playbackRate=P.rate;el.currentTime=P.clip?P.clip[0]:P.at;if(P.want)start();ui();P.dirty=1;res()};
    el.addEventListener('loadedmetadata',on);el.src=u;el.load();
  })).catch(()=>{if(P.tr!==tr)return;const w=P.want;P.bad=true;P.want=false;P.clip=null;ui();if(w)toast('The recording did not load. Check the internet and tap play again.')});
}
function unlock(){ if(P.un||P.ready) {P.un=true;return} P.un=true; try{el.src=quiet();const p=el.play();p&&p.catch(()=>{})}catch(e){} }
const now=()=>P.ready?el.currentTime:P.at||0;
function seek(t){P.at=t;if(P.ready)try{el.currentTime=t}catch(e){}P.dirty=1}
function start(){el.playbackRate=P.rate;el.preservesPitch=el.webkitPreservesPitch=true;const p=el.play();if(p)p.then(()=>{P.un=true;ui()}).catch(x=>{if(x&&x.name==='AbortError')return;P.want=false;P.clip=null;ui()})}
function play(){if(!P.tr)return;if(V)V.heard=1;if(P.bad){P.bad=false;P.want=true;loadTrack(P.tr,P.from,P.to,P.at);P.want=true;ui();return}if(P.clip){P.clip=null;seek(P.back??P.from);P.back=null}
  const t=now();if(t>=P.to-.2||t<P.from-.2)seek(P.from);P.want=true;unlock();if(P.ready)start();ui();loop();steps()}
function pause(){P.want=false;if(P.ready)el.pause();if(P.clip){P.clip=null;if(P.back!=null&&P.ready)seek(P.back);P.back=null}ui()}
function clip(a,b,btn){
  if(P.bad){loadTrack(P.tr,P.from,P.to,P.at);P.clip=[a,b];P.btn=btn||null;P.want=true;unlock();ui();loop();return}   /* 27.12.2026: the recording did not load before: get it again, then play this piece */
  if(P.clip&&P.btn===btn&&P.want){pause();return}
  if(P.back==null)P.back=now();P.clip=[a,b];P.btn=btn||null;P.want=true;unlock();P.at=a;
  if(P.ready){el.currentTime=a;start()}ui();loop();
}
function toggle(){P.want&&!P.clip?pause():play()}
function back5(){const p=P.want&&!P.clip;if(P.clip)pause();seek(clamp(now()-5,P.from,P.to));if(p)play();dirty()}
function fwd5(){if(P.clip)pause();seek(clamp(now()+5,P.from,P.to-.3));dirty()}
function onTime(){
  if(!P.want||!P.ready) return;
  const t=el.currentTime;
  if(P.clip){if(t>=P.clip[1]-.02||el.ended){el.pause();P.want=false;const b=P.back;P.clip=null;P.back=null;P.btn=null;seek(b??P.from);ui()}}
  else if(t>=P.to-.02||el.ended){el.pause();P.want=false;P.at=P.to;ui();P.onend&&P.onend()}
}
let raf=0;
function loop(){if(raf)return;const f=()=>{raf=0;onTime();frame();if(P.want||P.dirty)raf=requestAnimationFrame(f)};raf=requestAnimationFrame(f)}
el.addEventListener('error',()=>{if(!P.tr||!/^blob:/.test(el.currentSrc||el.src)||P.ready)return;const t=P.tr,w=P.want;P.bad=true;P.want=false;P.clip=null;if(P.url[t]){URL.revokeObjectURL(P.url[t]);delete P.url[t]}P.order=P.order.filter(x=>x!==t);ui();if(w)toast('The recording did not load. Check the internet and tap play again.')});
el.addEventListener('timeupdate',onTime);el.addEventListener('ended',onTime);
el.addEventListener('pause',()=>{if(P.want&&P.ready&&!el.ended&&!el.seeking){P.want=false;P.clip=null;P.back=null;ui()}});
el.addEventListener('seeked',()=>{P.dirty=1;loop()});
const dirty=()=>{P.dirty=1;loop()};
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause();else dirty()});

/* ---------- the sound wave in the player (dragging it moves through the recording) ---------- */
const AB='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_',PK={};
const peaks=tr=>PK[tr]||(PK[tr]=Uint8Array.from(D.p[tr]||'',c=>AB.indexOf(c)));
const MARK={ok:'#22A04B',no:'#A50C16'};
function fit(cv){const w=cv.clientWidth,h=cv.clientHeight,d=Math.min(window.devicePixelRatio||1,2.5);
  if(cv.width!==Math.round(w*d)||cv.height!==Math.round(h*d)){cv.width=Math.round(w*d);cv.height=Math.round(h*d)}
  const g=cv.getContext('2d');g.setTransform(d,0,0,d,0,0);g.clearRect(0,0,w,h);return [g,w,h]}
function pill(g,x,y,w,h){const r=Math.min(w,h)/2;g.beginPath();g.moveTo(x+r,y);g.arcTo(x+w,y,x+w,y+h,r);g.arcTo(x+w,y+h,x,y+h,r);g.arcTo(x,y+h,x,y,r);g.arcTo(x,y,x+w,y,r);g.closePath();g.fill()}
function wave(cv,tr,t,o){
  if(!cv||!cv.clientWidth||!cv.clientHeight) return;
  const [g,w,h]=fit(cv),pk=peaks(tr),cx=Math.round(w*(o.head||.4)),pps=o.pps||46,top=o.top||20,H=h-top-3,mid=top+H/2,bw=o.bw||3;
  const i0=Math.max(0,Math.floor((t-cx/pps)*10)),i1=Math.min(pk.length-1,Math.ceil((t+(w-cx)/pps)*10));
  for(let i=i0;i<=i1;i++){
    const ti=i/10,x=cx+(ti-t)*pps,bh=Math.max(bw,pk[i]/63*H),m=o.marks&&o.marks.find(m=>ti>=m.a-.06&&ti<=m.b+.04);
    const out=ti<o.from-.05||ti>o.to+.05;
    g.fillStyle=m?MARK[m.c]:x<=cx?'#E0101E':'#C9C9CF';g.globalAlpha=out?.2:1;
    pill(g,x-bw/2,mid-bh/2,bw,bh);
  }
  g.globalAlpha=1;
  if(o.marks){cv._flags=[];for(const m of o.marks){if(m.n===''||m.n==null)continue;const x=cx+(m.a-t)*pps;if(x<-20||x>w+20)continue;
    g.font='600 12px Onest,sans-serif';const tw=Math.max(20,g.measureText(m.n).width+10);g.fillStyle=MARK[m.c];pill(g,x-3,1,tw,17);g.fillStyle='#fff';g.textAlign='center';g.textBaseline='middle';g.fillText(m.n,x-3+tw/2,10);cv._flags.push({x0:x-8,x1:x+tw+4,m})}}
  g.fillStyle='#18181B';g.fillRect(cx-1,top-2,2,H+5);
}
let dragging=null;
function dragWave(cv,pps,getRange,tap){
  cv.addEventListener('pointerdown',ev=>{if(!P.tr)return;dragging={x:ev.clientX,t:now(),id:ev.pointerId,moved:0};try{cv.setPointerCapture(ev.pointerId)}catch(e){}});
  cv.addEventListener('pointermove',ev=>{const d=dragging;if(!d||d.id!==ev.pointerId)return;const dx=ev.clientX-d.x;if(!d.moved&&Math.abs(dx)<6)return;d.moved=1;if(P.clip){P.clip=null;P.back=null;P.want=false;el.pause()}
    const [a,b]=getRange();seek(clamp(d.t-dx/pps,a,b-.1));dirty()});
  const up=ev=>{const d=dragging;dragging=null;if(d&&!d.moved&&ev.type==='pointerup'&&tap)tap(ev)};
  cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',up);
}

let toastT;
function toast(m){toastEl.textContent=m;toastEl.hidden=false;clearTimeout(toastT);toastT=setTimeout(()=>{toastEl.hidden=true},2600)}

/* ---------- page state ---------- */
let V=null; // the open exercise: {e,s,k,a,mode:'edit'|'checked'|'done',g,it}
let frame=()=>{P.dirty=0};
let ui=()=>{};

/* ---------- answer boxes: one per line, the phone's own keyboard for each kind of answer ---------- */
const IM={n:'numeric',M:'numeric',d:'decimal',m:'decimal',t:'numeric',p:'tel',L:'none',C:'none'};
const XK={n:[','],M:['million'],d:['.','%'],m:['£','p','.'],t:[':','a.m.','p.m.'],p:['space']};
function field(s,id,o={}){
  const sp=spOf(s,id),a=V?V.a:{},k=sp.mil?'M':sp.k||'',num=o.num?(/^(\d+)a?$/.exec(id)||['',''])[1]:'';
  const lab=o.label||`Answer ${(/\d+/.exec(id)||[id])[0]}`;
  const cur=k==='m'&&/£/.test(sp.a[0])?'<span class="cur" aria-hidden="true">£</span>':'';
  return `<span class="f${o.wide?' wide':''}" data-f="${id}">${num?`<span class="num" aria-hidden="true">${num}</span>`:''}<span class="bx">${cur}<input id="i-${id}" data-i="${id}" data-k="${k}" type="text" value="${esc(a[id]||'')}" aria-label="${esc(lab)}" autocomplete="off" autocorrect="off" autocapitalize="${/^[LAC]$/.test(k)?'characters':'off'}" spellcheck="false" enterkeyhint="next"${IM[k]?` inputmode="${IM[k]}"`:''}></span></span>`;
}
// puts answer boxes where the book has its gaps
const gaps=(s,t,o)=>String(t).split(/(\{\w+\}[.,?!:;)]*)/).map(x=>{const m=/^\{(\w+)\}(.*)$/.exec(x);return m?(m[2]?`<span class="nb">${field(s,m[1],o)}<span class="pu">${esc(m[2])}</span></span>`:field(s,m[1],o)):md(x)}).join('');
const has=t=>/\{\w+\}/.test(t);
const N=n=>`<span class="n">${n}</span>`;
const opt=(id,v,html,o={})=>`<button class="opt" data-q="${id}" data-v="${v}" role="${o.role||'radio'}" ${o.role==='button'?'aria-pressed':'aria-checked'}="${String(V&&V.a[id]===v)}"${o.al?` aria-label="${esc(o.al)}"`:''}>${html}</button>`;
const selOpt=(v,html,c='')=>`<button class="opt ${c}" data-sel="${esc(v)}" aria-pressed="${String(!!(V&&(V.a.sel||[]).includes(v)))}">${html}</button>`;

/* ---------- maps (the book app's drawings) ---------- */
const PINS={Edinburgh:[1,-4],Newcastle:[1,2],Liverpool:[-1,4],Glasgow:[-1,4],Cardiff:[-1,6],London:[1,8],Manchester:[1,-4],Belfast:[-1,-4],Nottingham:[1,1],Cambridge:[-1,4]};
const SPOT={Edinburgh:[247,168],Glasgow:[150,170],Aberdeen:[275,108],Dundee:[254,138],Cardiff:[196,412],Swansea:[160,388],Newport:[204,354],Belfast:[102,230],Manchester:[214,266],Leeds:[290,256],Sheffield:[301,280],Leicester:[322,330],Liverpool:[184,302],Birmingham:[222,328],Nottingham:[314,305],Coventry:[290,352],Bristol:[238,412],Bradford:[240,244],London:[334,376],Brighton:[318,438]};
function britain(pl,num){
  const M=D.maps,pin=([nm,id,lab])=>{const [x,y]=M.city[nm];
    if(num){const [a,b]=SPOT[nm];return `<g class="pin ok" data-clip="${id}" role="button" aria-label="${nm}"><path class="ld" d="M${x} ${y}L${a} ${b}"/><circle cx="${x}" cy="${y}" r="3.2" class="dot"/><circle cx="${a}" cy="${b}" r="11.7"/><text x="${a}" y="${b+.5}" class="pn">${lab}</text></g>`}
    const [sd,dy]=PINS[nm];return `<g class="pin" data-pin="${id}"><circle cx="${x}" cy="${y}" r="16" class="hit"/><circle cx="${x}" cy="${y}" r="6.5"/><text x="${x+sd*12}" y="${y+dy+4}" text-anchor="${sd<0?'end':'start'}">${nm}<tspan class="nm" data-nm="${id}" x="${x+sd*12}" dy="16"></tspan></text></g>`};
  return `<div class="bmap"><svg viewBox="8 52 366 408" role="img" aria-label="Map of Britain"><path class="ie" d="${M.ie}"/><path class="uk" d="${M.uk}"/>${pl.map(pin).join('')}</svg></div>`;
}
const clockSVG=m=>{const h=(m/60%12)*30,mi=(m%60)*6,pt=(a,r)=>[50+r*Math.sin(a*Math.PI/180),50-r*Math.cos(a*Math.PI/180)].map(v=>v.toFixed(1)).join(' ');
  return `<svg class="clock" viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="46"/><path d="M50 50L${pt(h,23)}M50 50L${pt(mi,34)}"/></svg>`};
const PIE=['#E0101E','#A50C16','#F58A92','#6B6B73','#FAC9CD','#C9C9CF'];
function pieSVG(p){let a=0;const R=48,pt=x=>[50+R*Math.sin(x*2*Math.PI),50-R*Math.cos(x*2*Math.PI)].map(v=>v.toFixed(2)).join(' ');
  const sum=p.s.reduce((t,x)=>t+x[1],0);
  return `<svg viewBox="0 0 100 100" role="img" aria-label="Pie chart: ${esc(p.title)}">${p.s.map(([l,v],i)=>{const f=v/sum,s=a,e=a+f;a=e;
    return `<path d="M50 50L${pt(s)}A${R} ${R} 0 ${f>.5?1:0} 1 ${pt(e)}Z" fill="${PIE[i]}" stroke="#fff" stroke-width="1.4"/>`}).join('')}</svg>`}
// the campus map of Unit 3, drawn from the printed page
const CB={A:[193,463,251,574],B:[619,501,654,569],C:[610,417,648,488],D:[210,257,253,292],E:[210,300,253,330],F:[210,338,253,371],G:[307,258,365,305],H:[429,326,487,401],I:[208,201,279,236],J:[452,201,545,236],K:[587,215,663,283]};
function campus(){
  const Y=y=>Math.round(201+(y-201)*1.22),box=([x,y,X,Z],c='bl')=>`<rect class="${c}" x="${x}" y="${Y(y)}" width="${X-x}" height="${Y(Z)-Y(y)}" rx="4"/>`,t=(x,y,s,c='')=>s.split('\n').map((l,i,a)=>`<text class="${c}" x="${x}" y="${Y(y)+(i-(a.length-1)/2)*18}">${l}</text>`).join('');
  return `<div class="campus"><svg viewBox="186 194 496 486" role="group" aria-label="Map of the university campus">
  <path class="zone" d="M370 ${Y(589)}H192V201H676V${Y(589)}H407"/>
  ${box([304,201,434,236])}${t(369,219,'Library')}${box([587,313,663,404])}${t(625,359,'Cinema')}${box([313,433,435,476])}${t(374,455,'Gymnasium')}${box([314,520,460,557])}${t(387,539,'Students Union')}
  <path class="zone" d="M193 ${Y(252)}H293V${Y(428)}H193"/>${t(243,399,'Recreation\nCentre')}
  <path class="zone" d="M377 ${Y(415)}H299V${Y(251)}H510V${Y(415)}H415"/><ellipse class="zone" cx="450" cy="${Y(284)}" rx="40" ry="36"/><ellipse class="bl" cx="360" cy="${Y(350)}" rx="55" ry="37"/>${t(360,350,'Swimming\nPool')}${t(363,401,'Sports Centre')}${t(388,577,'Entrance')}
  ${Object.entries(CB).map(([l,r])=>{const x=(r[0]+r[2])/2,y=(Y(r[1])+Y(r[3]))/2;return `<g class="b" data-b="${l}" role="button" aria-label="Building ${l}"><rect x="${x-32}" y="${y-26}" width="64" height="52" fill="transparent"/>${box(r)}<text x="${x}" y="${y+1}">${l}</text></g>`}).join('')}
  </svg></div>`;
}

/* ---------- every kind of exercise in the book (the 29 layouts; one answer per line) ---------- */
const head1=(h,c)=>`<div class="cap">${md(h)}${c?' · '+md(c):''}</div>`;
function rowCards(s,rows,cols,head){
  if(cols.length===1&&rows.every(r=>r[0]&&!/[a-z]/i.test(String(r[1]).replace(/\{\w+\}/g,'')))) return head1(head,cols[0])+`<div class="rows">${rows.map(r=>`<div class="row one"><h3>${md(r[0])}</h3>${gaps(s,r[1],{label:r[0]})}</div>`).join('')}</div>`;
  return `<div class="rows">${rows.map(r=>{const ex=typeof r[r.length-1]==='object',c=r.slice(1,1+cols.length);
    return `<div class="row${ex?' ex':''}">${r[0]&&head?`<span class="lb">${md(head)}</span>`:''}${r[0]?`<h3>${md(r[0])}${ex?' <small>Example</small>':''}</h3>`:''}<div class="cols">${c.map((x,i)=>`<div><span class="lb">${md(cols[i])}</span>${has(x)?(/^\{\w+\}$/.test(x)?gaps(s,x,{label:r[0]+', '+cols[i]}):`<div class="li in">${gaps(s,x,{num:1})}</div>`):`<span class="given">${md(x)}</span>`}</div>`).join('')}</div></div>`}).join('')}</div>`;
}
const dl=(s,rows)=>`<dl>${rows.map(([q,a])=>`<div><dt>${md(q)}</dt><dd>${has(a)?gaps(s,a,{label:q}):`<span class="given">${md(a)}</span>`}</dd></div>`).join('')}</dl>`;
const R={
  repeat:s=>{const t=s.tiles,top=s.instr?'':' style="margin-top:16px"',ltr=t[0].s&&t[0].s.length===1,c=s.long?(t[0].s?1:2):ltr?4:t[0].s?3:4;
    return `<p class="tip"${top}>Tap one to hear it again.</p><div class="tiles${s.long&&t[0].s?' long':''}${ltr?' ltr':''}" style="--c:${c}">${t.map((x,i)=>`<button class="tile" data-tile="${i}"><span>${esc(x.d)}</span>${x.s?`<small>${esc(x.s)}</small>`:''}</button>`).join('')}</div>`},
  dict:s=>{const c=s.wide?1:s.kind==='L'?5:s.kind==='A'?2:3;
    return `<div class="dict c${c}">${s.ans.map((a,i)=>`<div class="cell" data-c="${i}"><span>${i+1}</span><div class="cb">${field(s,String(i),{wide:1,label:'Number '+(i+1)})}</div></div>`).join('')}</div>`},
  pick:s=>`<div class="pick" style="--c:${s.cols}">${s.grid.map(x=>selOpt(x,esc(x))).join('')}</div>`,
  tick:s=>`<div class="ticks">${s.nums.map((x,i)=>`<div class="tk" data-r="${i}"><b>${x}</b><div role="radiogroup" aria-label="${x}">${opt(i,1,I('_ok'),{al:'Correct'})}${opt(i,0,I('_no'),{al:'Wrong'})}</div></div>`).join('')}</div>`,
  odd:s=>`<div class="pick x" style="--c:4">${s.grid.map(x=>`<button class="opt" data-x="${x}" aria-pressed="${String((V.a.x||[]).includes(x))}">${x}</button>`).join('')}</div><div class="ask">${gaps(s,s.ask)}</div>`,
  dlg:s=>`<ul class="q">${s.rows.map(r=>`<li>${N(r.n)}<div>${r.l.map(([w,t])=>`<p class="${has(t)?'li':'ln0'}"><span class="who">${esc(w)}</span>${gaps(s,t)}</p>`).join('')}</div></li>`).join('')}</ul>`,
  list:s=>`<ul class="q">${s.rows.map(([n,t])=>`<li>${N(n)}<div class="li">${gaps(s,t)}</div></li>`).join('')}</ul>`,
  qa:s=>`<ul class="q">${s.rows.map(([n,q,a])=>`<li data-r="${n}">${N(n)}<div><p class="ln0">${md(q)}</p><div class="li">${gaps(s,a)}</div></div></li>`).join('')}</ul>`,
  rows:s=>rowCards(s,s.rows,s.cols,s.head||''),
  form:s=>`<div class="form"><div class="person">${D.people[s.who]||''}</div>${dl(s,s.rows)}</div>`,
  forms:s=>s.forms.map(f=>`<div class="form">${f.n||f.title?`<h3>${f.n?N(f.n):''}${md(f.title||'')}</h3>`:''}${dl(s,f.rows)}</div>`).join(''),
  memos:s=>s.memos.map(m=>`<div class="memo">${m.title?`<h3>${md(m.title)}</h3>`:''}${m.l.map(l=>`<p class="${has(l)?'':'pl'}">${gaps(s,l)}</p>`).join('')}</div>`).join(''),
  britain:s=>britain(s.places)+`<div class="rows">${s.places.map(([n,id])=>`<div class="row one"><h3>${esc(n)}</h3>${field(s,id,{label:'Who comes from '+n+'?'})}</div>`).join('')}</div>`,
  countries:s=>`<div class="lands">${s.places.map(([n,id],i)=>`<div class="land" data-land="${id||'x'+i}"><svg viewBox="0 0 160 120" aria-hidden="true"><path d="${D.maps.c[n]}"/></svg><b>${esc(n)}</b>${field(s,id||'x'+i,{wide:1,label:'Who comes from '+n+'?'})}</div>`).join('')}</div>`,
  pairs:s=>`<ul class="q">${s.rows.map(([n,t,o])=>`<li data-r="${n}">${N(n)}<div>${t?`<p class="sen">${md(t).replace(/\{\w+\}/,()=>`<span class="hole" data-h="${n}">${V.a[n]!=null?esc(o[V.a[n]]):'&nbsp;'}</span>`)}</p>`:''}<div class="pair" role="radiogroup" aria-label="Question ${n}">${o.map((x,i)=>opt(n,i,esc(x))).join('')}</div></div></li>`).join('')}</ul>`,
  mcq:s=>`<ul class="q">${s.rows.map(([n,t,o])=>`<li data-r="${n}">${N(n)}<div><p class="sen">${md(t).replace(/_{4,}\.?/,m=>'<span class="hole">&nbsp;</span>'+(m.endsWith('.')?'.':''))}</p><div class="opts" role="radiogroup" aria-label="Question ${n}">${o.map((x,i)=>opt(n,i,`<i>${'ABCD'[i]}</i><span>${md(x)}</span>`)).join('')}</div></div></li>`).join('')}</ul>`,
  tf:s=>`<ul class="q">${s.rows.map(([n,t])=>`<li data-r="${n}">${N(n)}<div><p class="sen">${md(t)}</p><div class="pair" role="radiogroup" aria-label="Question ${n}">${opt(n,0,'True')}${opt(n,1,'False')}</div></div></li>`).join('')}</ul>`,
  heads:s=>`<div class="cap">News Headlines</div><div class="opts">${s.rows.map((t,i)=>selOpt(String(i),`<i>${I('_ok')}</i><span>${'ABCDEFG'[i]}. ${md(t)}</span>`)).join('')}</div>`,
  sums:s=>(s.example?`<p class="eg"><i>Example</i>${esc(s.example)}</p>`:'')+`<ul class="q">${s.rows.map(([n,t])=>`<li>${N(n)}<div class="sum">${gaps(s,t)}</div></li>`).join('')}</ul>`,
  pies:s=>(s.lead?`<p class="lead">${md(s.lead)}</p>`:'')+s.pies.map(p=>`<div class="pie"><h3>${md(p.title)}</h3>${pieSVG(p)}<ul>${p.s.map(([l,v,id],i)=>`<li><i class="sw" style="background:${PIE[i]}"></i><span>${md(l)}</span>${id?field(s,id,{label:p.title+', '+l}):`<b class="given">${v}%</b>`}</li>`).join('')}</ul></div>`).join(''),
  pics:s=>`<div class="pics">${s.rows.map(([n,l,ic])=>`<div class="pic">${I(ic)}<b>${n}. ${esc(l)}</b><span class="lb">price:</span>${field(s,String(n),{wide:1,label:'Price of the '+l})}</div>`).join('')}</div>`,
  plan:s=>`<div class="plan">${s.rows.map(([a,b])=>`<div class="pr"><span class="lb">${md(s.cols[0])}</span><div class="pt">${has(a)?gaps(s,a):`<b class="given">${md(a)}</b>`}</div><span class="lb">${md(s.cols[1])}</span><div class="pa">${has(b)?gaps(s,b):`<span class="given">${md(b)}</span>`}</div></div>`).join('')}</div>`,
  text:s=>`<div class="li tall">${s.text.map(p=>`<p>${gaps(s,p,{num:1})}</p>`).join('')}</div>`,
  diff:s=>`<p class="tip">Tap the words that are different. Changes to find: <b>${s.need}</b></p><div class="diff"><h3>${md(s.title)}</h3><p>${diffWords(s).map((w,i)=>w.sp?' ':`<span class="w${(V.a.sel||[]).includes(i)?' s':''}" data-w="${i}"${w.g?` data-g="${w.g}"`:''} role="button" tabindex="0">${esc(ty(w.x))}</span>${w.t?esc(ty(w.t)):''}`).join('')}</p></div>`,
  menu:s=>`<div class="menu"><div class="mh"><span>Dinner Menu</span>${s.who.map(w=>`<span>${esc(w)}</span>`).join('')}</div>${s.groups.map(([g,l])=>`<h3>${md(g)}</h3>${l.map(x=>`<div class="mr"><span>${md(x)}</span>${s.who.map((w,i)=>selOpt(i+':'+x,I('_ok')+`<span class="sr">${esc(w)}: ${esc(x)}</span>`)).join('')}</div>`).join('')}`).join('')}</div>`,
  campus:s=>campus()+`<ul class="q slots">${s.rows.map(([n,l])=>`<li>${N(n)}<div class="sl"><span>${md(l)}</span>${field(s,String(n),{label:n+'. '+l})}</div></li>`).join('')}</ul>`,
  lodger:s=>`<div class="lodg">${s.rows.map((r,i)=>r[1]==='ex'?`<div class="row ex"><h3>${md(r[0])} <small>Example</small></h3><span class="lb">${s.cols[2]}</span><span class="given">${md(r[2])}</span></div>`:
    `<div class="row" data-r="${i}"><h3>${md(r[0])}</h3><div class="pair" role="radiogroup" aria-label="${esc(r[0])}">${opt(i,'no',`<span class="xx">${I('_no')}</span>${s.cols[1]}`)}${opt(i,'yes',s.cols[2])}</div><div class="cond" data-cond="${i}"${V.a[i]==='yes'?'':' hidden'}><span class="f wide" data-f="${i}"><span class="bx"><input id="i-${i}t" data-i="${i}t" data-k="" type="text" value="${esc(V.a[i+'t']||'')}" placeholder="Yes, but …" aria-label="Condition for ${esc(r[0])}" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" enterkeyhint="next"></span></span></div></div>`).join('')}</div>`,
  trip:s=>`<h2 class="tt">${md(s.title)}</h2><div class="rows trip">${s.days.map(([h,l])=>`<div class="row"><h3>${md(h)}</h3><dl>${l.map(([a,b])=>`<dt>${md(a)}</dt><dd class="${has(b)?'li':''}">${gaps(s,b,{num:1})}</dd>`).join('')}</dl></div>`).join('')}</div>`,
  mix:s=>s.parts.map(p=>p.p?`<div class="li mp">${gaps(s,p.p,{num:1})}</div>`:p.head?`<div class="rows stn">${p.rows.map(r=>`<div class="row"><span class="lb">${md(p.head)}</span><h3>${md(r[0])}</h3><span class="lb">${md(p.cols[0])}</span><div class="li in">${gaps(s,r[1],{num:1})}</div></div>`).join('')}</div>`:`<ul class="q">${p.list.map(([n,t])=>`<li>${N(n)}<div class="li">${gaps(s,t)}</div></li>`).join('')}</ul>`).join('')
};

/* ---------- script, notes, key words (the book app's) ---------- */
const listItems=(s,id)=>{const x=V.e.steps.find(z=>z.list===id);return x?(x.tiles?x.tiles.map(t=>t.d):x.type==='tick'||x.type==='odd'?x.heard:x.ans):[]};
function lineTime(l){if(!l.S)return null;const a=l.S.find(s=>s[0]!=null),b=[...l.S].reverse().find(s=>s[1]!=null);return a&&b?[a[0],b[1]]:null}
function script(e,s){
  const t=T[e.id],[a,b]=t.steps[s.id],who=[];let out='',wait='',lastH='';
  const last=e.steps.length>1&&!(t.steps[s.id][0]<=t.cs+1&&t.steps[s.id][1]>=t.dur-60);
  for(const l of t.sc){
    if(l.list){const L=t.lists[l.list],it=listItems(s,l.list);if(L[0][0]<a-1||L[0][0]>b)continue;out+=wait;wait='';
      out+=`<div class="sl1">${L.map((x,i)=>`<button data-play="${Math.max(0,x[0]-.12).toFixed(2)},${(x[1]+.25).toFixed(2)}" data-a="${x[0]}" data-b="${x[1]}">${esc(it[i]??'')}</button>`).join('')}</div>`;continue}
    const tm=lineTime(l);
    if(l.h){if(l.st&&l.st!==s.id)continue;wait=`<h3>${md(l.h)}</h3>`;if(!l.S){if(l.st){out+=wait;wait=''}continue}}
    if(l.S&&!tm){if(!last)out+=`<div class="ln t dim">${l.S.map(x=>x[2].map(r=>esc(typeof r==='string'?r:r[0])).join('')).join(' ')}</div>`;continue}
    if(!tm||(tm[0]+tm[1])/2<a-.4||(tm[0]+tm[1])/2>b+.4){if(l.h)wait='';continue}
    out+=wait;wait='';
    let cls='t',nm='';
    if(l.w){if(!who.includes(l.w))who.push(l.w);cls=who.indexOf(l.w)%2?'r':'';nm=l.w.length>1&&l.w!==lastH?`<small>${esc(l.w)}</small>`:''}lastH=l.w||'';
    if(l.n) out+=`<p class="sn">${N(l.n)}</p>`;
    const say=x=>{let h='',i=0;const R=x[2];while(i<R.length){const r=R[i];if(typeof r==='string'){h+=esc(r);i++;continue}
      const id=r[1];let t='';do{const q=R[i];t+=q[2]?`<u>${esc(q[0])}</u>`:esc(q[0]);i++}while(id&&i<R.length&&typeof R[i]!=='string'&&R[i][1]===id);
      const n=(/^(?:\w+\.)?(\d+)/.exec(String(id))||[])[1];
      h+=id?`<mark data-m="${esc(id)}">${t}${n&&(SHOWN.has(s.type)||s.plain||['pairs','mcq','tf'].includes(s.type))?`<sup>${n}</sup>`:''}</mark>`:t}return h};
    out+=`<div class="ln ${cls}">${nm}${l.S.map(x=>x[0]==null?`<span>${say(x)}</span>`:`<span class="s1" data-play="${x[0]},${x[1]}" data-a="${x[0]}" data-b="${x[1]}">${say(x)}</span>`).join(' ')}</div>`;
  }
  return `<p class="tip">${out.includes('class="s1"')?'Tap a sentence to hear it.'+(out.includes('<mark')?' Answers are in green.':''):'Tap one to hear it.'}</p><div class="sc">${out}</div>`;
}
const tbl=t=>!t?'':`<table class="nt">${t.map(([a,b])=>`<tr><td>${md(a)}</td><td>${md(b)}</td></tr>`).join('')}</table>`;
const body=(b,ol)=>!b?'':ol?`<ol>${b.map(x=>`<li>${md(x)}</li>`).join('')}</ol>`:b.map(x=>Array.isArray(x)?`<ul>${x.map(y=>`<li>${md(y)}</li>`).join('')}</ul>`:`<p>${md(x)}</p>`).join('');
function notes(e){const n=e.notes;if(!n)return '';const t=T[e.id].notes;
  return `<section class="sec notes prose"><h2>${I('note-pencil')}${md(n.title)}</h2>${n.groups?`<div class="gr">${n.groups.map(([h,l])=>`<div><h3>${md(h)}</h3>${l.map(x=>`<p>${md(x)}</p>`).join('')}</div>`).join('')}</div>`:''}${n.table&&!n.body2?tbl(n.table):''}${body(n.body,n.ol)}${n.table&&n.body2?tbl(n.table):''}${body(n.body2)}${n.table2?tbl(n.table2):''}${t?`<button class="btn2" data-play="${t[0]},${t[1]}">${I('_spk')}<span>Listen to the notes</span></button>`:''}</section>`}
function vocab(e){if(!e.vocab)return '';const v=T[e.id].voc||{},ks=Object.keys(v);
  const find=w=>{const l=w.toLowerCase();return ks.find(k=>k.toLowerCase()===l)||ks.find(k=>k.toLowerCase().startsWith(l.slice(0,Math.max(4,l.length-2))))};
  return `<details class="fold words"><summary>${I('book-open-text')}<span>Key words (${e.vocab.length})</span>${I('_down')}</summary><div>${e.vocab.map(([w,ph,pos,uzb])=>{const k=find(w),t=k&&v[k];
    return `<div class="vw"><div><p><b>${esc(ty(w))}</b>${ph?`<span class="ipa">/${esc(ph)}/</span>`:''}${pos?`<i>${esc(pos)}</i>`:''}</p><p lang="uz">${uz(uzb)}</p></div>${t?`<button data-play="${t[0]},${t[1]}" aria-label="Hear ${esc(w)}">${I('_spk')}</button>`:''}</div>`}).join('')}</div></details>`}

/* ---------- progress on the unit page ---------- */
const exDone=e=>e.steps.every(s=>S.r[key(e,s)]&&S.r[key(e,s)].d);
function exScore(e){let f=0,b=0,t=0,any=0;e.steps.forEach(s=>{const r=S.r[key(e,s)];if(r&&r.t){f+=r.f;b+=r.b;t+=r.t;any=1}});return any?{f,b,t}:null}
function uw(u){const l=EX.filter(e=>e.u===u),v=l.map((e,i)=>{const p=peaks(e.track);return .28+.72*(p[Math.floor(p.length*(.35+.3*((i*7)%5)/5))]||20)/63});
  const d=l.filter(exDone).length;
  return `<div class="prog"><div class="uw" role="img" aria-label="${d} of ${l.length} exercises done">${l.map((e,i)=>`<i class="${exDone(e)?'d':''}" style="height:${Math.round(v[i]*100)}%"></i>`).join('')}</div><span>${d} of ${l.length}</span></div>`}
function mini(e){const p=peaks(e.track),n=13,v=[];for(let i=0;i<n;i++){const a=Math.floor(p.length*(.16+.8*i/n)),b=a+Math.max(1,Math.floor(p.length*.8/n));let m=0,c=0;for(let j=a;j<b&&j<p.length;j++){m+=p[j];c++}v.push(c?m/c:0)}
  const lo=Math.min(...v),hi=Math.max(...v)||1;v.forEach((x,i)=>{v[i]=.16+.84*(x-lo)/Math.max(1,hi-lo)});
  const sc=exScore(e),dn=e.steps.filter(s=>S.r[key(e,s)]&&S.r[key(e,s)].d).length/e.steps.length,share=sc?Math.max(sc.b/sc.t*Math.max(dn,.01),dn*sc.b/sc.t):dn;
  return `<div class="mw"><svg viewBox="0 0 78 34" aria-hidden="true">${v.map((h,i)=>`<path class="${i<Math.round(share*n)?'a':'b'}" d="M${3+i*6} ${17-h*14}V${17+h*14}" stroke-width="3.6" stroke-linecap="round"/>`).join('')}</svg><em>${sc?`${sc.b}/${sc.t}`:dn===1?'Done':clk(T[e.id].dur)}</em></div>`}

/* ---------- the unit page (the platform's map is the way in; this page lists the unit, its notes and practise again) ---------- */
function noV(on){document.body.classList.toggle('nov',on);if(on){document.body.classList.remove('mini','both');$('#steps').hidden=true}}
function unit(){
  const u=U[0];V=null;ui=()=>{};frame=()=>{P.dirty=0};pause();P.tr=null;noV(true);act.innerHTML='';
  $('#where').textContent='Basic IELTS Listening';setBack(mapHref(),STEP?'Xarita':'Orqaga');
  const L=u.parts.length>1,n=STEPS.reduce((t,{e,s,k})=>t+(S.m[k]||[]).filter(id=>items(e,s).some(x=>x.id===id)).length,0);
  app.innerHTML=`<div class="wrap uh"><p class="kick">Unit ${u.n}</p><h1>${md(u.title)}</h1>${uw(u)}</div>
  <div class="wrap">${n?`<a class="mist" href="${link('mistakes')}">${I('ear')}<div><b>${n} ${n===1?'answer':'answers'} to practise again</b><span>Hear each one and fix it</span></div></a>`:''}
  <details class="fold"><summary>${I('lightbulb')}<span>About this unit</span>${I('_down')}</summary><div class="prose">${body(u.about)}</div></details>
  ${u.tips?`<details class="fold"><summary>${I('ear')}<span>${md(u.tips.title)}</span>${I('_down')}</summary><div class="prose">${body([u.tips.body])}</div></details>`:''}
  ${L&&u.parts.length>2?`<nav class="chips" aria-label="Parts">${u.parts.map((p,i)=>`<button data-part="${i}">${md(p.title)}</button>`).join('')}</nav>`:''}
  ${u.parts.map((p,i)=>`<section class="part" id="part-${i}">${p.title?`<h2><small>${md(p.label||'')}</small>${md(p.title)}</h2>`:''}${p.intro?`<details class="fold"><summary>${I('lightbulb')}<span>${md(p.intro.title)}</span>${I('_down')}</summary><div class="prose">${body(p.intro.body)}${tbl(p.intro.table)}${body(p.intro.body2)}${tbl(p.intro.table2)}${body(p.intro.body3)}${tbl(p.intro.table3)}</div></details>`:''}
    ${p.ex.map(e=>`<a class="exr${exDone(e)?' done':''}" href="${link(e.id)}"><span class="ic">${I(e.icon)}</span><span><small>${exName(e)}</small><b>${md(e.title)}</b></span>${mini(e)}</a>`).join('')}</section>`).join('')}
  <section class="send"><h3>Show your teacher</h3><p>Your results reach your teacher by themselves. You can also copy them and paste them in a message.</p><input id="nm" type="text" value="${esc(S.name||'')}" placeholder="Your name" aria-label="Your name" autocomplete="name"><button class="btn" id="cp">${I('_copy')}<span>Copy my results</span></button><textarea id="ta" readonly hidden rows="6" aria-label="Your results"></textarea></section></div>`;
  $$('[data-part]').forEach(b=>b.onclick=()=>$('#part-'+b.dataset.part).scrollIntoView({behavior:calm?'auto':'smooth'}));
  $('#nm').oninput=ev=>{S.name=ev.target.value.slice(0,60);save()};
  $('#cp').onclick=()=>{const t=results(u),ta=$('#ta'),show=()=>{ta.value=t;ta.hidden=false;ta.focus();ta.select()};
    if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(t).then(()=>{$('#cp span').textContent='Copied. Paste it in a message';toast('Copied')}).catch(show);else show()};
}
function results(u){
  const l=[`Basic IELTS Listening, Unit ${u.n}: ${u.title}`];if(S.name)l.push(`Name: ${S.name}`);
  let B=0,Tt=0,F=0;const out=[];
  u.parts.forEach(p=>{const r=[];p.ex.forEach(e=>{const s=exScore(e);if(s){r.push(`${e.no}. ${e.title}: first try ${s.f}/${s.t}, best ${s.b}/${s.t}`);B+=s.b;F+=s.f;Tt+=s.t}else if(exDone(e))r.push(`${e.no?e.no+'. ':''}${e.title}: done`)});if(r.length){if(p.title)out.push('',p.title);out.push(...r)}});
  l.push(`Done: ${EX.filter(e=>e.u===u&&exDone(e)).length} of ${EX.filter(e=>e.u===u).length} exercises`);if(Tt)l.push(`First try: ${F}/${Tt} (${Math.round(F/Tt*100)}%). Best: ${B}/${Tt} (${Math.round(B/Tt*100)}%)`);
  return l.concat(out).join('\n');
}

/* ---------- the player (docked at the bottom) ---------- */
const ICX={rew:'<path d="M11 7L6 12l5 5M18 7l-5 5 5 5"/>'};
function bindPlayer(){
  const cv=$('#wv'),pg=$('#pg'),tm=$('#tm'),sk=$('#sk'),rgp=$('#rgp'),pps=46;let lt='',lq=-1;
  ui=()=>{const on=P.want&&!P.clip,load=P.want&&!P.ready,ic=I(on?'_pause':'_play');
    const b=$('#pp');b.innerHTML=ic;b.classList.toggle('load',load);b.setAttribute('aria-label',on?'Pause':'Play');
    $('#rgi').innerHTML=ic;ring.classList.toggle('load',load);ring.setAttribute('aria-label',on?'Pause':'Play');
    const k=$('#kpp');if(k){k.innerHTML=ic;k.setAttribute('aria-label',on?'Pause':'Play')}
    $$('.play').forEach(x=>x.classList.remove('play'));if(P.clip&&P.btn&&P.btn.classList)P.btn.classList.add('play');$('#sl').setAttribute('aria-pressed',String(P.rate<1));dirty()};
  frame=()=>{P.dirty=0;if(!V||!P.tr)return;const t=now(),m=P.clip&&P.back!=null?P.back:t,d=Math.max(.1,P.to-P.from),q=clamp((m-P.from)/d,0,1);
    if(!document.body.classList.contains('mini')&&!document.body.classList.contains('typing'))wave(cv,P.tr,t,{from:P.from,to:P.to,marks:marks(),pps,top:20});
    if(Math.abs(q-lq)>.0005){lq=q;pg.style.width=(q*100).toFixed(2)+'%';rgp.setAttribute('stroke-dashoffset',(157.1*(1-q)).toFixed(1))}
    const s=`${clk(m-P.from)}<small> / ${clk(d)}</small>`;if(s!==lt){lt=s;tm.innerHTML=s}
    const cs=V?T[V.e.id].cs:0;sk.hidden=!(V&&!V.mist&&!P.clip&&cs>P.from+3&&cs<P.to-2&&m<cs-1.2);follow(P.want||P.clip?t:-1)};
  $('#pp').onclick=toggle;ring.onclick=toggle;$('#b5').onclick=back5;$('#f5').onclick=fwd5;
  $('#b5').innerHTML=I('_rew')+'<b>5</b>';$('#f5').innerHTML=I('_fwd')+'<b>5</b>';sk.innerHTML=I('_skip')+'Skip intro';
  $('#sl').onclick=()=>{P.rate=P.rate<1?1:.75;el.playbackRate=P.rate;ui()};sk.onclick=()=>{seek(T[V.e.id].cs-.35);if(!P.want)play();dirty()};
  const pl=$('#pl'),at=ev=>{const r=pl.getBoundingClientRect();if(P.clip)pause();seek(P.from+(P.to-P.from)*clamp((ev.clientX-r.left)/r.width,0,1));dirty()};
  pl.addEventListener('pointerdown',ev=>{if(!P.tr)return;try{pl.setPointerCapture(ev.pointerId)}catch(e){}pl._d=1;at(ev)});
  pl.addEventListener('pointermove',ev=>{if(pl._d)at(ev)});pl.addEventListener('pointerup',()=>{pl._d=0});pl.addEventListener('pointercancel',()=>{pl._d=0});
  dragWave(cv,pps,()=>[P.from,P.to],ev=>{const x=ev.clientX-cv.getBoundingClientRect().left,f=ev.clientY-cv.getBoundingClientRect().top<22&&(cv._flags||[]).find(f=>x>=f.x0&&x<=f.x1);if(f)clip(f.m.ca,f.m.cb,f.m)});
  ui();
}
let FL=[];
function follow(t){for(const f of FL){const on=t>=f.a-.05&&t<f.b+.12;if(on!==f.on){f.on=on;f.el.classList.toggle('now',on)}}}
function gather(){FL=[];$$('.s1[data-a],.sl1 [data-a]').forEach(x=>FL.push({el:x,a:+x.dataset.a,b:+x.dataset.b,on:false}));
  if(V&&V.s.type==='repeat'){const L=T[V.e.id].lists[V.s.list];$$('[data-tile]').forEach(x=>{const c=L[+x.dataset.tile];FL.push({el:x,a:c[0],b:c[1],on:false})})}}

/* the player slides away on scroll down (the ring button stays), comes back on a small scroll up; at the end the buttons show */
let lastY=0;
function setMini(on){const b=document.body;if(b.classList.contains('mini')!==on){b.classList.toggle('mini',on);dirty()}}
function place(){if(!V)return;const ph=player.offsetHeight,ah=act.offsetHeight;document.documentElement.style.setProperty('--ph',ph+'px');
  const short=document.documentElement.scrollHeight<=innerHeight+40;document.body.classList.toggle('both',short);
  ring.style.bottom=(ah+12)+'px'}
addEventListener('scroll',()=>{const y=scrollY,d=y-lastY;if(Math.abs(d)<8&&y>40)return;lastY=y;if(!V||document.body.classList.contains('typing'))return;
  const end=y+innerHeight>=document.documentElement.scrollHeight-60;
  if(y<40)setMini(false);else if(d>0||end)setMini(true);else setMini(false)},{passive:true});
addEventListener('resize',()=>{place();dirty()});

/* ---------- the exercise page ---------- */
const STAND={13:1,58:1};
function exercise(id,sid){
  const e=BY[id],s=e.steps.find(x=>x.id===(sid||S.at[id]))||e.steps.find(x=>!(S.r[key(e,x)]||{}).d)||e.steps[0];
  S.last=id;save();
  const p=e.p,cnt=p.ex.filter(x=>x.no).length;
  $('#where').textContent=`Unit ${e.u.n}${p.title?', '+plain(p.title):''}, ${e.no?`exercise ${e.no} of ${cnt}`:'start here'}`;
  setBack(isStep(id)?mapHref():link(''),isStep(id)?'Xarita':'Orqaga');
  app.innerHTML=`<div class="wrap"><h1 class="xt">${md(e.title)}</h1>${e.steps.length>1?`<div class="tabs" role="tablist" aria-label="Parts of this exercise"></div>`:''}<div id="body"></div></div>`;
  const tmp=$('#tmp');tmp.hidden=!STAND[+e.track];tmp.textContent='This recording was missing, so a computer voice reads the book’s script for now.';
  noV(false);document.body.classList.remove('mini');step(e,s);
}
function tabs(){const t=$('.tabs');if(!t)return;t.innerHTML=V.e.steps.map(s=>{const d=(S.r[key(V.e,s)]||{});return `<button role="tab" data-tab="${s.id}" aria-selected="${s===V.s}" class="${d.d&&(d.b===d.t||!d.t)?'ok':''}">${md(s.tab||s.id)}</button>`}).join('');
  const c=$('[aria-selected=true]',t);if(c&&t.scrollWidth>t.clientWidth)t.scrollLeft=c.offsetLeft-t.clientWidth/2+c.offsetWidth/2}
function steps(){const st=$('#steps');if(!V||V.mist||V.s.type==='repeat'){st.hidden=true;return}st.hidden=false;
  const on={l:!!V.heard||V.mode!=='edit'||hasAny(V.s,V.a),c:V.mode!=='edit',s:V.mode==='done'};$$('[data-st]',st).forEach(x=>x.classList.toggle('on',on[x.dataset.st]))}
function step(e,s){
  pull();const k=key(e,s),r=S.r[k]||{};S.at[e.id]=s.id;
  V={e,s,k,a:A(k),mode:r.v||'edit',it:items(e,s),t0:Date.now()};V.g=V.mode!=='edit'?grade(e,s,V.a):null;
  tabs();
  const t=T[e.id].steps[s.id];
  $('#body').innerHTML=`${e.lead?`<p class="lead">${md(e.lead)}</p>`:''}${s.box?`<div class="box">${md(s.box)}</div>`:''}${s.instr?`<p class="instr">${md(s.instr)}</p>`:''}${s.hint?`<p class="hint">${md(s.hint)}</p>`:''}${vocab(e)}<div class="qs" id="qs">${R[s.type](s)}</div><div id="after"></div>${notes(e)}<section class="sec" id="script"></section>`;
  P.onend=()=>{if(V&&V.s.type==='repeat'){finish();bar()}else if(V&&V.mode==='edit'&&hasAny(s,V.a)){toast('Finished? Check your answers.')}};
  loadTrack(e.track,t[0],t[1]);
  paint();bar();showScript();liveNames();showBuild();save();
}
const marks=()=>{if(!V||!V.g)return null;if(V.mk)return V.mk;return V.mk=V.it.filter(x=>x.clip&&(V.g.res[x.id]||{}).r).map(x=>({a:x.clip.p[0],b:x.clip.p[1],ca:x.clip.a,cb:x.clip.b,n:V.s.type==='pick'||V.s.type==='tick'?'':x.n,c:V.g.res[x.id].r==='ok'?'ok':'no'}))};
function showScript(){
  const h=$('#script');if(!h)return;const open=V.mode==='done';
  if(V.s.type==='repeat'){h.hidden=true;gather();return}
  h.innerHTML=`<h2>${I('chat-text')}Script</h2>`+(open?script(V.e,V.s):`<p class="locked">${I('_lock')}${V.mode==='edit'?'Check your answers first. Then read and hear the script here.':'Fix the red answers, or tap “Show answers”. Then the script opens here.'}</p>`);
  gather();
}
const tick=d=>`<span class="bdg"${d||''}>${I('_ok')}</span>`;
const mark=(r,d)=>`<span class="mk ${r==='ok'?'ok':'no'}"${d||''}>${I(r==='ok'?'_ok':'_no')}</span>`;
const again=(id,empty)=>`<button class="again" data-clip="${esc(id)}">${I('_spk')}<span>${empty?'No answer yet. Listen':'Listen again'}</span></button>`;
const after=(f,h)=>{(f.closest('.nb')||f).insertAdjacentHTML('afterend',h)};
const answerOf=(s,x)=>x.sp?x.sp.a[0]:'';
// shows green, red and advice on the page
function paint(fresh){
  V.mk=null;const s=V.s,g=V.g,chk=V.mode!=='edit',show=V.mode==='done',B=$('#body');
  $$('.mk,.bdg,.fx,.rowrep,.tkr,.chg',B).forEach(x=>x.remove());
  $$('.f,.opt,.hole,.w,.slot,.land,.pin,.tk',B).forEach(x=>x.classList.remove('ok','no','near','empty','miss'));
  $$('.b',B).forEach(x=>x.classList.remove('ok','no'));
  $$('input[data-i]',B).forEach(x=>{const r=g&&g.res[x.dataset.i.replace(/t$/,'')];x.readOnly=show||!!(r&&r.r==='ok')});
  $('#after').innerHTML='';steps();if(!chk){dirty();return}
  let n=0;const dl=()=>fresh&&!calm?` style="--dl:${Math.min(1.4,.05*n++)}s"`:'';
  for(const x of V.it){
    const r=g.res[x.id];
    if(x.none){const f=$(`.f[data-f="${x.id}"]`);if(r.r!=='ok'){f.classList.add('no');after(f,`<div class="fx"><span class="say">${esc(r.m)}</span></div>`)}continue}
    if(x.sp||x.lo){
      const f=$(`.f[data-f="${x.id}"]`);if(!f)continue;f.classList.add(r.r);
      const right=x.lo?(x.lo[1]==='no'?'Not allowed':x.lo[2]):answerOf(s,x);
      const say=r.m&&!show&&r.r!=='ok'?`<span class="say">${esc(r.m)}</span>`:'',ans=show&&r.r!=='ok'?`<span class="ans">${md(right)}</span>`:'',pl=r.r!=='ok'&&x.clip?again(x.id,r.r==='empty'):'';
      if(x.lo){const row=f.closest('.row'),want=x.lo[1],c=V.a[x.id];$$('.opt',row).forEach(o=>{const v=o.dataset.v;if(v===c)o.classList.add(v===want?'ok':'no');else if(show&&v===want)o.classList.add('miss')});
        if(r.r==='ok')$('h3',row).insertAdjacentHTML('beforeend',tick(dl()).replace('bdg','bdg in'));else row.insertAdjacentHTML('beforeend',`<div class="fx">${say}${ans}${pl}</div>`);
        if(c!=='yes')f.classList.remove('ok','no','near','empty');else $('.bx',f).insertAdjacentHTML('beforeend',mark(r.r,dl()));continue}
      $('.bx',f).insertAdjacentHTML('beforeend',mark(r.r,dl()));
      let extra='';
      if(s.clocks&&(r.r==='ok'||show))extra+=clockSVG(J.clock(x.sp.a[0]).m);
      if(say||ans||pl||extra)after(f,`<div class="fx">${say}${ans}${pl}${extra}</div>`);
      if(s.more&&(r.r==='ok'||show)){const c=f.closest('.cell'),h=(c&&c.querySelector('.cb'))||f.parentElement;h.insertAdjacentHTML('beforeend',`<div class="fx"><span class="more">${md(s.more[+x.id])}</span></div>`)}   /* a "Practise again" card has no .cell and no .cb */
      if(s.figs&&(r.r==='ok'||show))(f.closest('.cb')||f.parentElement).insertAdjacentHTML('beforeend',`<div class="fx"><span class="more fig">${s.figs[+x.id]}</span></div>`);
      if(s.type==='campus'){const b=$(`[data-b="${String(V.a[x.id]||'').toUpperCase()}"]`);if(b)b.classList.add(r.r==='ok'?'ok':'no');if(show)$(`[data-b="${x.sp.a[0]}"]`).classList.add('ok')}
      const pin=$(`[data-pin="${x.id}"]`);if(pin)pin.classList.add(r.r==='ok'?'ok':'no');
      const ld=$(`[data-land="${x.id}"]`);if(ld&&r.r==='ok')ld.classList.add('ok');
    }else if(x.want!=null){
      const c=V.a[x.id],row=$(`[data-r="${x.id}"]`);$$(`.opt[data-q="${x.id}"]`,row).forEach(o=>{const v=+o.dataset.v;if(v===c)o.classList.add(v===x.want?'ok':'no');else if(show&&v===x.want)o.classList.add('miss')});
      const hl=$('.hole',row);if(hl&&c!=null)hl.classList.add(r.r==='ok'?'ok':'no');
      const pick=$('.opt.ok',row);if(r.r==='ok'&&pick)pick.insertAdjacentHTML('beforeend',tick(dl()));
      if(s.type==='tick'){const t=s.nums[+x.id]!==s.heard[+x.id]&&(r.r==='ok'||show)?`<p>${s.heard[+x.id]}</p>`:'';if(t||r.r!=='ok')row.insertAdjacentHTML('beforeend',`<div class="tkr">${r.r==='ok'||!x.clip?'':`<button class="rep no" data-clip="${x.id}" aria-label="Listen again">${I('_spk')}</button>`}${t}</div>`)}
      else if(r.r!=='ok')row.lastElementChild.insertAdjacentHTML('beforeend',`<div class="rowrep">${x.clip?again(x.id,r.r==='empty'):`<span>${r.r==='empty'?'No answer yet.':'Not right.'}</span>`}</div>`);
    }
  }
  if(['pick','heads','menu'].includes(s.type)){
    $$('[data-sel]').forEach(o=>{const v=o.dataset.sel,on=(V.a.sel||[]).includes(v),good=!!g.res[v];if(on)o.classList.add(good?'ok':'no');else if(good&&show)o.classList.add('miss')});
    const miss=V.it.filter(x=>g.res[x.id].r!=='ok').length;
    if(!g.all&&!show)$('#after').innerHTML=`<p class="say big">${[g.extra.length?`${g.extra.length} ${g.extra.length===1?'is':'are'} wrong`:'',miss?`${miss} still to find`:''].filter(Boolean).join(', ')}.</p>`;
  }
  if(s.type==='odd'&&(g.all||show)) $('#after').innerHTML=`<p class="hint" style="margin-top:14px">You hear ${esc(s.heard.filter(h=>!s.grid.includes(h)).join(', '))}, not ${esc(s.grid.filter(h=>!s.heard.includes(h)).join(', '))}.</p>`;
  if(s.type==='diff'){
    const W=diffWords(s),sel=V.a.sel||[];$$('[data-w]').forEach(o=>{const i=+o.dataset.w,gr=W[i].g;if(gr&&g.res[gr].r==='ok')o.classList.add('ok');else if(sel.includes(i))o.classList.add('no');else if(gr&&show)o.classList.add('miss')});
    const f=V.it.filter(x=>show||g.res[x.id].r==='ok');
    $('#after').innerHTML=`${!g.all&&!show?`<p class="say big">${g.ok} of ${g.total} changes found${g.extra.length?`, ${g.extra.length} ${g.extra.length===1?'word is':'words are'} not a change`:''}.</p>`:''}${f.length?`<ul class="chg">${f.map(x=>`<li><button class="rep${g.res[x.id].r==='ok'?'':' no'}" data-clip="${x.id}" aria-label="Hear this part">${I('_spk')}</button>${x.was?`<s>${md(x.was)}</s>`:''}${x.is?`<b>${md(x.is)}</b>`:'<em>not said</em>'}</li>`).join('')}</ul>`:''}`;
  }
  if(s.after==='britain'&&(g.all||show)) $('#after').innerHTML=`<h2 class="tt">Where they are</h2><p class="tip">Tap a number to hear the name.</p>${britain(s.ans.map((a,i)=>[a,String(i),i+1]),1)}`;
  dirty();
}
function finish(){const r=S.r[V.k]||(S.r[V.k]={});r.d=1;save();tabs()}
function check(){
  const s=V.s;if(document.activeElement&&document.activeElement.blur)document.activeElement.blur();
  if(!hasAny(s,V.a)){FEEL.play('warn');toast(s.type==='diff'?'Listen, then tap the words that are different.':'Listen and answer first. Then check.');return}
  {const q=V.it.filter(x=>!x.none&&!x.set&&!x.dg),n=q.filter(x=>String(V.a[x.id]==null?'':V.a[x.id]).trim()).length;   /* 27.12.2026, as in the other exercises: the first check counts for km, so it needs at least half answered */
    if(q.length&&(S.r[V.k]||{}).f==null&&2*n<q.length){FEEL.play('warn');toast(`Answer at least ${Math.ceil(q.length/2)} of the ${q.length} first. Then check.`);return}}
  pause();
  const g=V.g=grade(V.e,s,V.a),r=S.r[V.k]||(S.r[V.k]={});
  if(r.f==null){r.f=g.score;const bad=V.it.filter(x=>!x.none&&g.res[x.id].r!=='ok'&&canPractise(s)).map(x=>x.id);if(bad.length)S.m[V.k]=bad;
    if(g.total)sendRes({kind:'ex',doc:DID,sec:V.k,aid:isStep(V.e.id)?STEP.a:'',step:isStep(V.e.id)?STEP.s:null,
      title:`Basic IELTS Listening · Unit ${V.e.u.n} · ${exName(V.e)}${V.e.steps.length>1?' · '+plain(s.tab||s.id):''}`,ok:g.score,of:g.total,secs:Math.min(21600,Math.max(1,Math.round((Date.now()-V.t0)/1000))),
      det:V.it.filter(x=>!x.none).map(x=>[String(x.n||x.id),String(x.sp?V.a[x.id]||'':x.set||x.dg?(g.res[x.id].r==='ok'?'✓':''):V.a[x.id]==null?'':String(V.a[x.id])).slice(0,120),g.res[x.id].r==='ok'?1:0,x.sp?answerOf(s,x):''])})}
  r.b=Math.max(r.b||0,g.score);r.t=g.total;
  if(g.all){r.d=1;V.mode='done'}else V.mode='checked';r.v=V.mode;save();
  FEEL.play(g.all?'celebrate':g.ok?'success':'wrong');paint(1);bar();tabs();showScript();setMini(true);
  if(!g.all){const f=$('#qs .no,#qs .near,#qs .empty');if(f)reveal(f.closest('li,.row,.cell,.form dl>div,.memo p,.pic,.land,.tk')||f)}
}
function reveal(x){const r=x.getBoundingClientRect(),top=$('.bar').getBoundingClientRect().bottom+16,bot=innerHeight-act.offsetHeight-16;
  if(r.top<top||r.bottom>bot)scrollBy({top:r.top-top-Math.max(0,(bot-top-r.height)/3),behavior:calm?'auto':'smooth'})}
function showAnswers(){V.mode='done';const r=S.r[V.k]||(S.r[V.k]={});r.v='done';r.d=1;r.s=1;save();paint();bar();tabs();showScript()}
function again2(){S.a[V.k]={};V.a=S.a[V.k];V.mode='edit';V.g=null;V.mk=null;const r=S.r[V.k];if(r)delete r.v;save();$('#qs').innerHTML=R[V.s.type](V.s);paint();bar();showScript();liveNames();seek(P.from);scrollTo({top:0,behavior:calm?'auto':'smooth'});setMini(false)}
const nextOf=()=>{const i=V.e.steps.indexOf(V.s);if(i<V.e.steps.length-1)return {s:V.e.steps[i+1]};const n=EX[EX.indexOf(V.e)+1];return n?{e:n}:{u:V.e.u}};
function goNext(){if(V.s.type==='repeat')finish();const n=nextOf();pause();if(n.s){step(V.e,n.s);scrollTo({top:0});setMini(false)}else finCard(n)}

/* the finish card after the last part of an exercise: the score, then the next exercise (on the map: "Bajardim" → the step is done) */
function finCard(n){
  const e=V.e,sc=exScore(e),done=exDone(e),left=e.steps.filter(s=>!(S.r[key(e,s)]||{}).d),fin=$('#fin');
  $('#fic').className='fic'+(done?'':' part');$('#fic').innerHTML=I(done?'_ok':'_next');
  $('#fint').innerHTML=done?`${exName(e)} done`:'Some parts are still to do';
  $('#finp').innerHTML=done?md(e.title):`Parts left: ${left.map(s=>esc(plain(s.tab||s.id))).join(', ')}`;
  $('#fsc').innerHTML=sc?`<div><b>${sc.f}/${sc.t}</b><span>First try</span></div><div><b>${sc.b}/${sc.t}</b><span>Best</span></div>`:'';
  const B=[];
  if(!done)B.push(`<button class="btn" data-f="left">Go to part ${esc(plain(left[0].tab||left[0].id))}</button>`);
  else if(isStep(e.id))B.push(`<button class="btn" data-f="done">Bajardim ${I('_ok')}</button>`);
  else B.push(n.e?`<button class="btn" data-f="next"><span>Next exercise</span>${I('_next')}</button>`:`<button class="btn" data-f="unit">Back to the unit</button>`);
  B.push(`<button class="btn sub" data-f="stay">Stay here</button>`);
  $('#finb').innerHTML=B.join('');fin.hidden=false;if(done)FEEL.play('complete');
  fin.onclick=ev=>{const b=ev.target.closest('[data-f]');if(!b){if(ev.target===fin)fin.hidden=true;return}const f=b.dataset.f;fin.hidden=true;
    if(f==='done')goDone();else if(f==='next')go(n.e.id);else if(f==='unit')go('');else if(f==='left'){step(e,left[0]);scrollTo({top:0});setMini(false)}};
}

/* ---------- the buttons at the bottom ---------- */
function bar(){
  if(!V){act.innerHTML='';return}
  const s=V.s,g=V.g,n=nextOf(),nx=n.s?(s.type==='form'?'Next person':'Next part'):isStep(V.e.id)?'Finish':n.e?'Next exercise':'Back to the unit';
  act.className='act'+(V.mode==='done'&&g&&g.all?' win':'');
  const nk=`<button class="btn" data-act="next"><span>${nx}</span>${I('_next')}</button>`;
  if(s.type==='repeat') act.innerHTML=`<div class="in">${nk}</div>`;
  else if(V.mode==='edit') act.innerHTML=`<div class="in"><button class="btn" data-act="check">${I('_ok')}<span>Check answers</span></button></div>`;
  else if(V.mode==='checked') act.innerHTML=`<div class="in"><div class="res" role="status"><span class="sco">${g.score}<small>/${g.total}</small></span><p>${g.total-g.ok>1||g.extra.length?'Fix the red ones, then check again.':'Fix the red one, then check again.'}</p></div><div class="r"><button class="btn sub" data-act="show">Show answers</button><button class="btn" data-act="check">Check again</button></div></div>`;
  else act.innerHTML=`<div class="in"><div class="res" role="status"><span class="sco">${g.score}<small>/${g.total}</small></span><p>${g.all?'All correct. Well done!':'Tap any answer to hear it again.'}</p></div><div class="r"><button class="btn sub sq" data-act="again" aria-label="Start again">${I('_again')}</button>${nk}</div></div>`;
  requestAnimationFrame(place);
}
act.addEventListener('click',ev=>{const b=ev.target.closest('[data-act]');if(!b)return;({check,next:goNext,show:showAnswers,again:again2,mcheck:mistCheck,mnext:mistNext,mshow:mistShow})[b.dataset.act]()});

/* ---------- typing: the phone's own keyboard and the bar above it (play/pause, back 5 s, the extra keys, up/down) ---------- */
let cur=null;
const ARR={up:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 15l6-6 6 6"/></svg>',dn:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>'};
function showKbar(i){
  cur=i;const k=i.dataset.k,x=XK[k]||[],letters=k==='L'?'ABCDEFGHIJKLMNOPQRSTUVWXYZ':k==='C'?'ABCDEFGHIJK':'';
  kbar.innerHTML=`<div class="kr"><button class="kpp" id="kpp" data-kb="pp" aria-label="Play"></button><button class="kj" data-kb="b5" aria-label="Back 5 seconds">${I('_rew')}<b>5</b></button>${x.length?'<span class="sep"></span>'+x.map(v=>`<button class="k" data-kk="${esc(v)}">${v==='space'?'space':esc(v)}</button>`).join(''):''}<span class="ar"><button data-kb="up" aria-label="Previous answer">${ARR.up}</button><button data-kb="dn" aria-label="Next answer">${ARR.dn}</button></span></div>${letters?`<div class="lpad${k==='C'?' k11':''}">${[...letters].map(c=>`<button data-kl="${c}">${c}</button>`).join('')}<button class="del" data-kl="DEL" aria-label="Delete">⌫</button></div>`:''}`;
  kbar.hidden=false;ui();placeKbar();
}
function hideKbar(){cur=null;kbar.hidden=true;kbar.innerHTML=''}
function placeKbar(){if(kbar.hidden)return;const vv=window.visualViewport,h=vv?vv.height:innerHeight,off=vv?vv.offsetTop:0;kbar.style.top=Math.max(0,off+h-kbar.offsetHeight)+'px'}
if(window.visualViewport){visualViewport.addEventListener('resize',placeKbar);visualViewport.addEventListener('scroll',placeKbar)}
addEventListener('scroll',placeKbar,{passive:true});
function put(v){
  const i=cur;if(!i||i.readOnly)return;
  let a=i.selectionStart??i.value.length,b=i.selectionEnd??a,t=i.value;
  if(v==='DEL'){if(a===b&&a>0)a--;t=t.slice(0,a)+t.slice(b)}
  else{let c=v==='space'?' ':v==='million'?' million':v==='a.m.'||v==='p.m.'?' '+v:v;if(i.dataset.k==='L'||i.dataset.k==='C'){t='';a=b=0}if(/^ /.test(c)&&v!=='space'&&(!t.trim()||/[a-z]/i.test(t)))c=c.trim();t=t.slice(0,a)+c+t.slice(b);a+=c.length}
  i.value=t;try{i.setSelectionRange(a,a)}catch(e){}i.dispatchEvent(new Event('input',{bubbles:true}));
}
const boxes=()=>$$('input[data-i]').filter(x=>x.offsetParent&&!x.readOnly);
function nextField(i,back){const l=boxes(),at=l.indexOf(i),n=back?l.slice(0,Math.max(0,at)).reverse()[0]:l.slice(at+1).find(x=>!x.closest('.f').classList.contains('ok'));
  if(n){n.focus({preventScroll:true});try{n.setSelectionRange(n.value.length,n.value.length)}catch(e){}setTimeout(()=>reveal2(n),60)}
  else if(!back){i.blur();if(V&&V.mode!=='done'&&!V.mist)setTimeout(()=>setMini(true),120)}}
kbar.addEventListener('pointerdown',ev=>{if(ev.target.closest('button'))ev.preventDefault()});
kbar.addEventListener('mousedown',ev=>{if(ev.target.closest('button'))ev.preventDefault()});
kbar.addEventListener('click',ev=>{const b=ev.target.closest('button');if(!b)return;
  if(b.dataset.kk)put(b.dataset.kk);else if(b.dataset.kl)put(b.dataset.kl);
  else if(b.dataset.kb==='pp')toggle();else if(b.dataset.kb==='b5')back5();
  else if(b.dataset.kb==='up'&&cur)nextField(cur,true);else if(b.dataset.kb==='dn'&&cur)nextField(cur)});

/* ---------- what happens on the page when you tap and type ---------- */
app.addEventListener('focusin',ev=>{const i=ev.target;if(!i.matches||!i.matches('input[data-i]'))return;const f=i.closest('.f');$$('.f.on').forEach(x=>x.classList.remove('on'));f.classList.add('on');
  $$('.pin.on').forEach(x=>x.classList.remove('on'));const p=$(`[data-pin="${i.dataset.i}"]`);p&&p.classList.add('on');
  if(i.readOnly)return;
  if(touch){document.body.classList.add('typing');showKbar(i);setTimeout(()=>{if(document.activeElement===i){placeKbar();reveal2(i)}},320)}});
app.addEventListener('focusout',()=>setTimeout(()=>{const a=document.activeElement;if(a&&a.matches&&a.matches('input[data-i]'))return;$$('.f.on').forEach(x=>x.classList.remove('on'));document.body.classList.remove('typing');hideKbar();dirty()},60));
function reveal2(i){const vv=window.visualViewport,h=vv?vv.height:innerHeight,off=vv?vv.offsetTop:0,r=i.getBoundingClientRect(),top=off+$('.bar').offsetHeight+16,bot=off+h-(kbar.hidden?0:kbar.offsetHeight)-16;
  if(r.top<top||r.bottom>bot)scrollBy({top:r.top-top-Math.max(0,(bot-top-r.height)/2.4),behavior:calm?'auto':'smooth'})}
function liveNames(){if(!V)return;$$('[data-nm]').forEach(t=>{t.textContent=(V.a[t.dataset.nm]||'').slice(0,14)})}
function edited(id){ // an answer was changed after checking: clear its colour until the next check
  if(V.mode!=='checked'||V.mist)return;const f=$(`.f[data-f="${id}"]`);if(!f)return;f.classList.remove('ok','no','near','empty');$$('.mk',f).forEach(x=>x.remove());const w=f.closest('.nb')||f;if(w.nextElementSibling&&w.nextElementSibling.matches('.fx'))w.nextElementSibling.remove()}
app.addEventListener('input',ev=>{const i=ev.target;if(!i.matches('input[data-i]')||!V)return;const id=i.dataset.i;
  if(i.dataset.k==='L'||i.dataset.k==='C'){i.value=i.value.replace(/[^a-z]/gi,'').slice(-1).toUpperCase()}if(i.dataset.k==='A')i.value=i.value.toUpperCase();
  V.a[id]=i.value;save();if(!V.mist)edited(id.replace(/t$/,''));liveNames();showBuild();steps();
  if((i.dataset.k==='L'||i.dataset.k==='C')&&i.value)nextField(i)});
app.addEventListener('keydown',ev=>{if(ev.key==='Enter'&&ev.target.matches('input[data-i]')){ev.preventDefault();if(V&&V.mist)mistCheck();else nextField(ev.target)}
  if((ev.key==='Enter'||ev.key===' ')&&ev.target.matches('[data-w]')){ev.preventDefault();ev.target.click()}});
document.addEventListener('keydown',ev=>{if(ev.key===' '&&V&&!ev.target.closest('input,button,a,textarea,summary,[role=button]')){ev.preventDefault();toggle()}});
const setP=(x,on,attr)=>x.setAttribute(attr,String(on));
app.addEventListener('click',ev=>{
  const t=ev.target,q=s=>t.closest(s);let b;
  if(b=q('[data-play]')){const [x,y]=b.dataset.play.split(',').map(Number);clip(x,y,b);return}
  if(b=q('[data-clip]')){const x=V.it.find(x=>x.id===b.dataset.clip);if(x&&x.clip)clip(x.clip.a,x.clip.b,b);ev.stopPropagation();return}
  if(b=q('[data-tile]')){const c=T[V.e.id].lists[V.s.list][+b.dataset.tile];clip(Math.max(0,c[0]-.12),c[1]+.2,b);return}
  if(b=q('[data-tab]')){const s=V.e.steps.find(s=>s.id===b.dataset.tab);if(s!==V.s){step(V.e,s);setMini(false)}return}
  if(!V)return;const lock=V.mode==='done';
  if(b=q('.opt[data-q]')){if(lock){const x=V.it.find(x=>x.id===b.dataset.q);x&&x.clip&&clip(x.clip.a,x.clip.b,b);return}
    const id=b.dataset.q,v=/^-?\d+$/.test(b.dataset.v)?+b.dataset.v:b.dataset.v;V.a[id]=v;save();const row=b.parentElement;$$('.opt',row).forEach(o=>{setP(o,o===b,'aria-checked');o.classList.remove('ok','no','miss')});
    const li=b.closest('[data-r]'),h=li&&$('.hole',li);if(h&&V.s.type==='pairs'){h.textContent=V.s.rows.find(r=>String(r[0])===id)[2][v];h.classList.remove('ok','no')}
    const c=$(`[data-cond="${id}"]`);if(c){c.hidden=v!=='yes';if(v==='yes'&&!V.a[id+'t'])$('input',c).focus()}
    steps();if(V.mist)mistCheck();return}
  if(b=q('[data-sel]')){const v=b.dataset.sel;if(lock){const x=V.it.find(x=>x.id===v);x&&x.clip&&clip(x.clip.a,x.clip.b,b);return}
    const l=V.a.sel||(V.a.sel=[]),i=l.indexOf(v);if(i<0){if(V.s.need&&V.s.type==='heads'&&l.length>=V.s.need){toast(`Choose ${V.s.need} only. Tap one to take it away.`);return}l.push(v)}else l.splice(i,1);setP(b,i<0,'aria-pressed');b.classList.remove('ok','no','miss');save();steps();return}
  if(b=q('[data-x]')){const l=V.a.x||(V.a.x=[]),v=b.dataset.x,i=l.indexOf(v);i<0?l.push(v):l.splice(i,1);setP(b,i<0,'aria-pressed');save();return}
  if(b=q('[data-w]')){if(lock)return;const l=V.a.sel||(V.a.sel=[]),v=+b.dataset.w,i=l.indexOf(v);i<0?l.push(v):l.splice(i,1);b.classList.remove('ok','no');b.classList.toggle('s',i<0);save();steps();return}
  if(b=q('[data-b]')){if(lock)return;const l=$$('input[data-i]'),f=l.find(x=>x===document.activeElement||x===cur)||l.find(x=>!x.value)||l[0];f.value=b.dataset.b;f.dispatchEvent(new Event('input',{bubbles:true}));return}
  if((b=q('input[data-i]'))&&b.readOnly&&V){const x=V.it.find(x=>x.id===b.dataset.i.replace(/t$/,''));if(x&&x.clip)clip(x.clip.a,x.clip.b,b.closest('.f'));b.blur();return}
  if(b=q('[data-pin]')){const i=$(`#i-${b.dataset.pin}`);i&&i.focus();return}
});
const showBuild=()=>{if(V&&V.s.type==='campus')$$('.campus .b').forEach(x=>x.classList.toggle('sel',V.mode!=='done'&&$$('input[data-i]').some(i=>i.value===x.dataset.b)))};

/* ---------- practise the ones you got wrong (the book app's) ---------- */
const PRAC=new Set(['dict','dlg','list','qa','rows','form','forms','memos','britain','countries','text','sums','pies','pics','plan','trip','mix','pairs','mcq','tf']);
const canPractise=s=>PRAC.has(s.type);
const solo=(s,t,id,o)=>gaps(s,String(t).replace(/\{(\w+)\}/g,(m,i)=>i===id?m:`**${spOf(s,i).a[0]}**`),o);
function sentence(t,id){const at=t.indexOf('{'+id+'}');let a=0,b=t.length;const re=/[.!?]\s+(?=[A-Z{])/g;let m;while(m=re.exec(t)){if(m.index<at)a=m.index+m[0].length;else{b=m.index+1;break}}return t.slice(a,b)}
function ask(e,s,id){
  const tag='{'+id+'}',P1=(a,b)=>`<p class="ctx">${a}</p><div class="li">${b}</div>`,inn=l=>l.find(r=>JSON.stringify(r).includes(tag));
  switch(s.type){
    case 'dict':return P1(({L:'Which letter do you hear?',A:'Write the letters you hear.',n:'Write the number you hear.',w:'Write the name of the place.',o:'Write the number in words.'})[s.kind]||'',field(s,id,{wide:s.wide,label:'Your answer'}));
    case 'britain':case 'countries':{const p=s.places.find(p=>p[1]===id);return P1(`Who comes from ${esc(p[0])}?`,field(s,id))}
    case 'dlg':{const r=inn(s.rows),i=r.l.findIndex(l=>l[1].includes(tag));return P1(i?`${md(r.l[i-1][1]).replace(/\{\w+\}/g,m=>esc(spOf(s,m.slice(1,-1)).a[0]))}`:'',solo(s,r.l[i][1],id))}
    case 'list':case 'sums':return P1('',solo(s,inn(s.rows)[1],id));
    case 'qa':{const r=inn(s.rows);return P1(md(r[1]),solo(s,r[2],id))}
    case 'rows':{const r=inn(s.rows),i=r.findIndex(c=>String(c).includes(tag));return P1([r[0],s.cols[i-1]].filter(Boolean).map(md).join(', '),solo(s,r[i],id))}
    case 'form':return P1(md(s.rows.find(r=>r[1]===tag)[0]),field(s,id));
    case 'forms':{const f=inn(s.forms),r=f.rows.find(r=>r[1]===tag);return P1([f.title,r[0]].filter(Boolean).map(md).join(', '),field(s,id))}
    case 'memos':{const m=inn(s.memos);return P1('',solo(s,m.l.find(l=>l.includes(tag)),id))}
    case 'pies':{const q=s.pies.find(p=>p.s.some(x=>x[2]===id));return P1(md(q.title),md(q.s.find(x=>x[2]===id)[0])+': '+field(s,id))}
    case 'pics':return P1(esc(s.rows.find(r=>String(r[0])===id)[1]),field(s,id));
    case 'plan':{const r=inn(s.rows);return P1(r[0].includes(tag)?md(r[1]).replace(/\{\w+\}/g,'…'):'',solo(s,r[0].includes(tag)?r[0]:r[0]+': '+r[1],id))}
    case 'text':return P1('',solo(s,sentence(s.text.find(p=>p.includes(tag)),id),id));
    case 'trip':for(const d of s.days)for(const l of d[1])if(l[1].includes(tag))return P1(md(l[0]),solo(s,l[1],id));break;
    case 'mix':for(const p of s.parts){if(p.p&&p.p.includes(tag))return P1('',solo(s,sentence(p.p,id),id));for(const r of p.rows||p.list||[])if(r[1].includes(tag))return P1(p.rows?md(r[0]):'',solo(s,r[1],id))}break;
    case 'pairs':case 'mcq':case 'tf':return R[s.type]({...s,rows:s.rows.filter(r=>String(r[0])===id)}).replace(/<span class="n">\d+<\/span>/,'').replace('<li','<li style="display:block"');
  }
  return '';
}
function mistakes(){
  const L=[];STEPS.forEach(({e,s,k})=>(S.m[k]||[]).forEach(id=>{if(items(e,s).some(x=>x.id===id))L.push({e,s,k,id})}));
  setBack(link(''),'Orqaga');
  if(!L.length){V=null;ui=()=>{};frame=()=>{P.dirty=0};pause();P.tr=null;noV(true);act.innerHTML='';$('#where').textContent='Practise again';
    app.innerHTML=`<div class="wrap"><div class="none">${I('check-circle')}<b>Nothing to practise again</b><p>When you get an answer wrong, it waits for you here.</p><a class="btn" href="${link('')}">Go to the unit</a></div></div>`;return}
  bindUi();mistOne(L,0);
}
function mistOne(L,i){
  const {e,s,k,id}=L[i];const x=items(e,s).find(x=>x.id===id);
  $('#where').textContent=`${i+1} of ${L.length} to practise again`;
  app.innerHTML=`<div class="wrap"><h1 class="xt">${md(e.title)}</h1><div id="body"><div class="mcard" id="qs"></div><div id="after"></div></div></div>`;
  V={e,s,k,a:{},mode:'edit',it:[x],mist:{L,i,x},g:null};$('#qs').innerHTML=ask(e,s,id);
  $('#tmp').hidden=true;noV(false);steps();const c=x.clip;loadTrack(e.track,Math.max(0,c.a-.2),c.b+.3);P.onend=null;FL=[];mistBar();scrollTo(0,0);setMini(false);
}
function mistBar(){
  const g=V.g,st=g&&g.res[V.mist.x.id].r;act.className='act'+(st==='ok'?' win':'');
  act.innerHTML=st==='ok'?`<div class="in"><div class="res" role="status"><span class="sco" style="color:var(--ok)">${I('_ok')}</span><p>Right!</p></div><button class="btn" data-act="mnext"><span>Next</span>${I('_next')}</button></div>`:
   V.mode==='done'?`<div class="in"><button class="btn" data-act="mnext"><span>Next</span>${I('_next')}</button></div>`:`<div class="in"><div class="r"><button class="btn sub" data-act="mshow">Show answer</button><button class="btn" data-act="mcheck">Check</button></div></div>`;
  requestAnimationFrame(place);
}
function mistGrade(){const x=V.mist.x,s=V.s,r=x.sp?J.judge(x.sp,V.a[x.id],{max:s.max,loose:LOOSE.has(s.type)}):V.a[x.id]==null?{r:'empty'}:{r:V.a[x.id]===x.want?'ok':'no'};V.g={res:{[x.id]:r},extra:[],ok:r.r==='ok'?1:0,total:1,score:0,all:r.r==='ok'};return r}
function mistCheck(){if(document.activeElement)document.activeElement.blur();const r=mistGrade();if(r.r==='empty'){V.g=null;toast('Play it, then answer.');return}
  V.mode=r.r==='ok'?'done':'checked';if(r.r==='ok'){FEEL.play('success');const l=S.m[V.k]||[];S.m[V.k]=l.filter(i=>i!==V.mist.x.id);if(!S.m[V.k].length)delete S.m[V.k];save()}else FEEL.play('wrong');paint(1);mistBar();setMini(true)}
function mistShow(){mistGrade();V.mode='done';paint();mistBar()}
function mistNext(){const {L,i}=V.mist;pause();if(i+1<L.length)mistOne(L,i+1);else{mistakes();scrollTo(0,0)}}

/* ---------- moving between pages ---------- */
const POS={};let at='';
try{history.scrollRestoration='manual'}catch(e){}
let bound=false;function bindUi(){if(!bound){bound=true;bindPlayer()}}
function route(){
  const x=H.x||'';if(at!=null)POS[at]=scrollY;pause();FL=[];hideKbar();document.body.classList.remove('typing');$('#fin').hidden=true;
  const back=x===''&&at!=='';at=x;
  if(BY[x]){bindUi();exercise(x)}else if(x==='mistakes')mistakes();else{at='';unit()}
  scrollTo(0,back?POS['']||0:0);lastY=scrollY;
}
addEventListener('hashchange',()=>{const h=hp();if(h.d!==DID){location.reload();return}H=h;if(EX.length)route()});
if(document.fonts&&document.fonts.ready)document.fonts.ready.then(dirty);

/* ---------- start ---------- */
function fail(t,m,href,again){noV(true);app.innerHTML=`<div class="wrap"><div class="msg"><h2>${t}</h2><p>${m}</p>${again?'<button class="btn" id="tryag">Try again</button>':''}${href?`<a class="btn sub" href="${href}">Orqaga</a>`:''}</div></div>`;
  const b=$('#tryag');if(b)b.onclick=()=>{app.innerHTML='<div class="msg"><div class="bootline"><i></i></div><p>Getting the exercises ready</p></div>';boot()}}
async function boot(){
  if(!/^bil[1-4]$/.test(DID)){fail('Mashq topilmadi','Havola noto‘g‘ri. Xaritadan qayta oching.','./#/me');return}
  setBack(mapHref(),STEP?'Xarita':'Orqaga');
  if(!PREVIEW&&!ls(ST+'k')){fail('Avval kiring','Bu mashqlar faqat EDUNEST o‘quvchilari uchun. Platformaga kiring va xaritadan oching.','./#/me');return}
  try{await getBook()}
  catch(e){EX.length=STEPS.length=U.length=0;Object.keys(BY).forEach(k=>delete BY[k]);
    if(e&&e.message==='net')fail('The exercises did not load','Check the internet.','',true);else fail('Qayta kiring','Kirish muddati tugagan. Platformaga qaytadan kiring.','./#/me');return}
  pull();
  watermark();route();
}
FEEL.init({ns:ST,quiet:()=>P.want});   /* sound, vibration and press feedback (FEEL, top of this script); its sounds wait while the recording plays */
/* the answer checker of the book app (basic-ielts-listening/app/src/judge.js), unchanged */
// Checks one written answer. Returns {r:'ok'|'near'|'no'|'empty', m:'short advice'}.
const J=(()=>{
const ok={r:'ok'},empty={r:'empty'},no=m=>({r:'no',m}),near=m=>({r:'near',m});
const base=s=>String(s==null?'':s).replace(/½/g,' 1/2').normalize('NFKC').toLowerCase().replace(/[’‘`´ʻʼ′]/g,"'").replace(/[“”]/g,'"').replace(/\s+/g,' ').trim();
const nk=s=>base(s).replace(/&/g,' and ').replace(/'/g,'').replace(/(\d),(?=\d{3}\b)/g,'$1').replace(/[.,!?;:"()\[\]]/g,' ').replace(/[-–—_/]/g,' ').replace(/\s+/g,' ').trim().replace(/\b([a-z]) (?=[a-z]\b)/g,'$1');
const tight=s=>s.replace(/ /g,'');
const digits=s=>String(s).replace(/\D/g,'');
// number words -> number
const ONE={zero:0,naught:0,nought:0,one:1,two:2,three:3,four:4,five:5,six:6,seven:7,eight:8,nine:9,ten:10,eleven:11,twelve:12,thirteen:13,fourteen:14,fifteen:15,sixteen:16,seventeen:17,eighteen:18,nineteen:19,twenty:20,thirty:30,forty:40,fourty:40,fifty:50,sixty:60,seventy:70,eighty:80,ninety:90};
function wnum(s){
  const w=nk(s).split(' ').filter(x=>x&&x!=='and'&&x!=='a'); if(!w.length) return NaN;
  let tot=0,cur=0;
  for(const x of w){
    if(x in ONE) cur+=ONE[x];
    else if(x==='hundred') cur=(cur||1)*100;
    else if(x==='thousand'){tot+=(cur||1)*1e3;cur=0}
    else if(x==='million'){tot+=(cur||1)*1e6;cur=0}
    else return NaN;
  }
  return tot+cur;
}
const w2d=s=>s.split(' ').map(x=>x in ONE?String(ONE[x]):x).join(' ');
const same=(a,b)=>a===b||w2d(a)===w2d(b);
// typing slips: letters added, dropped, changed or swapped
function slips(a,b){
  const n=a.length,m=b.length; if(Math.abs(n-m)>2) return 9;
  const d=Array.from({length:n+1},(_,i)=>[i,...Array(m).fill(0)]); for(let j=1;j<=m;j++)d[0][j]=j;
  for(let i=1;i<=n;i++)for(let j=1;j<=m;j++){
    d[i][j]=Math.min(d[i-1][j]+1,d[i][j-1]+1,d[i-1][j-1]+(a[i-1]===b[j-1]?0:1));
    if(i>1&&j>1&&a[i-1]===b[j-2]&&a[i-2]===b[j-1]) d[i][j]=Math.min(d[i][j],d[i-2][j-2]+1);
  }
  return d[n][m];
}
const words=s=>String(s).trim().split(/\s+/).filter(Boolean).length;
const HARM=new Set('a an the to in at on he she is are it its his her they hes shes likes like goes go going from comes very much i im my'.split(' '));
const soft=s=>{const w=s.split(' ').filter(x=>!HARM.has(x));return w.length?w.join(' '):s};
const NUMW=['','one','two','three','four'];

function text(sp,v,o){
  const x=nk(v); if(!x) return empty;
  if(sp.sp){ const L=s=>base(s).replace(/[^a-z]/g,''); const g=L(v); if(sp.a.some(a=>L(a)===g)) return ok; return slips(L(sp.a[0]),g)<=1?near('Nearly. Listen to the letters again.'):no(); }
  if(o.max&&words(v)>o.max) return no(`Too many words. Write no more than ${NUMW[o.max]||o.max}.`);
  if(sp.re&&new RegExp(sp.re,'i').test(base(v))) return ok;
  const c=sp.a.map(nk);
  if(c.some(a=>same(a,x))) return ok;
  if(o.loose&&c.some(a=>same(soft(a),soft(x)))) return ok;
  if(c.some(a=>tight(a)===tight(x))) return near('Nearly. Check the space between the words.');
  if((sp.near||[]).some(a=>same(nk(a),x))){
    const shorter=words(c[0])>words(x);
    return near(sp.say?'Nearly. '+sp.say:sp.full||shorter?'Nearly. A word is missing.':'Nearly. Check this word again.');
  }
  if(sp.full&&c.some(a=>a.split(' ').includes(x))) return near('Nearly. Write the full name.');
  for(const a of c){ const A=tight(a),X=tight(x),k=slips(A,X); if(A.length>=3&&((k===1&&A.length<9)||(k<=2&&A.length>=9))) return near('Nearly. Check the spelling.'); }
  if(c.some(a=>a.length>3&&(' '+x+' ').includes(' '+a+' '))&&words(x)<=words(c[0])+3) return near('Nearly. You wrote too many words.');
  if(sp.say) return no(sp.say);
  return no();
}
const UNIT=/\s*(miles?|kms?|kilometres?|kilometers?|pounds?|years?( old)?|people|o'?clock|passengers?|students?|books?|minutes?|hours?|per ?cent|percent|%|°c|°)\.?$/;
function teen(a,b){ const p=s=>{const t=String(s).slice(-2);return t};
  const x=p(a),y=p(b); if(String(a).slice(0,-2)!==String(b).slice(0,-2)) return false;
  return (x[0]==='1'&&y[1]==='0'&&x[1]===y[0])||(y[0]==='1'&&x[1]==='0'&&y[1]===x[0]); }
function numHint(w,g){ w=String(w);g=String(g);
  if(teen(w,g)) return no('Is it -teen or -ty? Listen to the end of the word.');
  if(w.length===g.length&&w.length>1&&[...w].sort().join('')===[...g].sort().join('')) return no('Check the order of the figures.');
  return no(); }
function number(sp,v){
  let x=base(v); if(!x) return empty;
  x=x.replace(UNIT,'').replace(/^[£$#№]\s*/,'').replace(/^(room|no\.?|number)\s+/,'');
  const want=Number(digits(sp.a[0]));
  if(!/\d/.test(x)) return wnum(x)===want?near('Right number. Now write it in figures.'):no('Write the number in figures.');
  if(/^\d{1,3}([., ']\d{3})+$/.test(x)) x=digits(x); else x=x.replace(/[ ,]/g,'');
  if(!/^\d+$/.test(x)) return no();
  return Number(x)===want?ok:numHint(want,x);
}
function million(sp,v){
  let x=base(v); if(!x) return empty; if(x===base(sp.a[0])) return ok;
  x=x.replace(/\s*passengers?$/,'');
  const m=/^([\d.,]+)\s*(million|millions|mln|mil|m)\.?$/.exec(x);
  const n=m?parseFloat(m[1].replace(',','.'))*1e6:/^\d{1,3}([., ]\d{3})+$/.test(x)?Number(digits(x)):/^\d+$/.test(x)?Number(x):wnum(x);
  if(n===sp.mil*1e6) return ok;
  if(n===sp.mil) return near('Nearly. Add the word “million”.');
  return no();
}
function decimal(sp,v){
  let x=base(v); if(!x) return empty;
  x=x.replace(/(million|mln|per ?cent|percent|%)\.?/g,'').trim();
  const want=parseFloat(sp.a[0]);
  if(!/\d/.test(x)){
    const p=x.split(/\s*point\s*/); const n=p.length===2?parseFloat(wnum(p[0]||'zero')+'.'+p[1].split(' ').map(w=>w==='oh'?0:ONE[w]).join('')):wnum(x);
    return n===want?near('Right number. Now write it in figures.'):no('Write the number in figures.');
  }
  const y=x.replace(/\s/g,'').replace(/^[.,]/,'0.');
  if(/^\d+([.,]\d+)?$/.test(y)&&parseFloat(y.replace(',','.'))===want) return ok;
  if(sp.whole&&digits(x)===digits(sp.whole)) return ok;
  if(/\./.test(sp.a[0])&&digits(y)===digits(sp.a[0])) return near('Nearly. Where is the point?');
  return no();
}
function pence(s){ // -> {p:pence, u:'l'|'p'|null}
  let x=base(s).replace(/[–—]/g,'-');
  x=x.replace(/(\d)\s*(?:pounds?|gbp|£)\s*(?:and\s*)?(\d{1,2})\s*(?:p|pence)?\.?$/,'$1.$2 £');
  let u=/£|pounds?|gbp/.test(x)?'l':/(\bp\b|\dp\b|pence|penny)/.test(x)?'p':null;
  const dollar=/\$|dollar|€|euro/.test(x);
  x=x.replace(/£|\$|€|pounds?|gbp|pence|penny|dollars?|euros?|p\b/g,'').replace(/\s/g,'').replace(/\.$/,'');
  if(/^\d{1,3}(,\d{3})+(\.\d+)?$/.test(x)) x=x.replace(/,/g,'');
  x=x.replace(/^[.,]/,'0.').replace(',','.').replace(/^(\d+)-(\d\d)$/,'$1.$2');
  if(!/^\d+(\.\d{1,2})?$/.test(x)) return {p:NaN,u,dollar,w:x};
  const n=Math.round(parseFloat(x)*100);
  return {p:u==='p'&&!x.includes('.')?parseFloat(x):n,u,dollar,raw:x};
}
function money(sp,v){
  if(!base(v)) return empty;
  const w=pence(sp.a[0]),g=pence(v);
  if(isNaN(g.p)) return /\d/.test(v)?no():no('Write the price in figures.');
  if(g.p===w.p) return g.dollar?near('Nearly. In Britain the sign is £, not $.'):ok;
  if(w.u==='p'&&g.raw&&parseFloat(g.raw)===w.p) return g.u==='l'?no('Pounds or pence? Listen again.'):near('Nearly. Add “p” for pence.');
  if(w.u!=='p'&&g.u==='p'&&g.p*100===w.p) return no('Pounds or pence? Listen again.');
  if(/\./.test(sp.a[0])&&digits(v)===digits(sp.a[0])) return near('Nearly. Where is the point?');
  const a=String(Math.floor(w.p/100)),b=String(Math.floor(g.p/100));
  return w.p%100===g.p%100?numHint(a,b):no();
}
function clock(s){ // -> {m:minutes, ap, to:bool}
  let x=base(s).replace(/\(.*?\)/g,' '); let ap=null;
  if(/in the morning/.test(x)) ap='a'; if(/in the (evening|afternoon)|at night/.test(x)) ap='p';
  x=x.replace(/in the (morning|evening|afternoon)|at night/g,' ');
  x=x.replace(/(\d|\b)\s*([ap])\.?\s?m\b\.?/g,(m,d,a)=>{ap=a;return d+' '});
  x=x.replace(/^(about|around|before|at|exactly|by|from|until|till)\s+/,'').replace(/\bo'?\s?clock\b/g,'').replace(/[–—]/g,'-').replace(/\s+/g,' ').replace(/\.$/,'').trim();
  const H=w=>/^\d+$/.test(w)?+w:wnum(w); let m,r=NaN,to=false;
  if(m=/^half past (.+)$/.exec(x)) r=H(m[1])*60+30;
  else if(m=/^(?:a )?quarter past (.+)$/.exec(x)) r=H(m[1])*60+15;
  else if(m=/^(?:a )?quarter to (.+)$/.exec(x)){r=H(m[1])*60-15;to=true}
  else if(m=/^(.+?)(?: minutes?)? past (.+)$/.exec(x)) r=H(m[2])*60+H(m[1]);
  else if(m=/^(.+?)(?: minutes?)? to (.+)$/.exec(x)){r=H(m[2])*60-H(m[1]);to=true}
  else if(m=/^(\d{1,2})\s*[:.\-, ]\s*(\d{2})$/.exec(x)) r=+m[1]*60+ +m[2];
  else if(m=/^(\d{1,2})(\d{2})$/.exec(x)) r=+m[1]*60+ +m[2];
  else if(/^\d{1,2}$/.test(x)) r=+x*60;
  else { const w=nk(x).split(' '); for(let i=1;i<=Math.min(2,w.length);i++){const h=wnum(w.slice(0,i).join(' ')),n=i<w.length?wnum(w.slice(i).join(' ')):0; if(h<=24&&n<60&&!isNaN(h+n)){r=h*60+n}} }
  if(m&&/:/.test(x)&&+x.split(':')[1]>59) r=NaN;
  return {m:r,ap,to};
}
function time(sp,v){
  if(!base(v)) return empty;
  const w=clock(sp.a[0]),g=clock(v),D=720;
  const alt=sp.a.slice(1).some(a=>nk(a)===nk(v)); if(alt) return ok;
  if(isNaN(g.m)) return no(/\d/.test(v)?'Write the time like this: 3:15.':undefined);
  const W=w.ap?(w.m%D)+(w.ap==='p'?D:0):w.m, G=g.ap?(g.m%D)+(g.ap==='p'?D:0):g.m;
  if(W===G) return ok;
  if(w.ap){ if(g.ap) return G%D===W%D?near('Nearly. Is it a.m. or p.m.?'):no(); if(g.m<D+60&&g.m%D===W%D) return ok; return no(); }
  if(w.m>=D+60){ if(g.m%D===w.m%D) return near('Nearly. The speaker uses the 24-hour clock.'); }
  else if(g.m%D===w.m%D) return ok;
  if(/ to /.test(sp.a[0])&&(g.m%D)-(w.m%D)===60) return no('“To” means before the hour. Listen again.');
  if(/ to | past /.test(sp.a[0])){ const a=w.m%60,b=g.m%60; if(a&&b&&a+b===60) return no('Is it “past” or “to”? Listen again.'); }
  return no();
}
function phone(sp,v){
  if(!base(v)) return empty; const a=digits(sp.a[0]),b=digits(v); if(a===b) return ok;
  if(a.length!==b.length&&Math.abs(a.length-b.length)<3&&b.length>3) return no(b.length<a.length?'Some figures are missing.':'There are too many figures.');
  let k=0; for(let i=0;i<a.length;i++) if(a[i]!==b[i])k++; return a.length===b.length&&k<=2?near('Nearly. Check the figures again.'):no();
}
function ordinal(sp,v){
  const x=nk(v); if(!x) return empty; const a=nk(sp.a[0]);
  if(x===a||x===a.replace(/^one /,'')||x===a.replace(/^one /,'a ')) return ok;
  if(/\d/.test(x)) return near('Write it in words, please.');
  if(tight(a)===tight(x)) return near('Nearly. Check the space or the hyphen.');
  const k=slips(tight(a),tight(x));
  if(k===1||(k===2&&a.length>8)) return near('Nearly. Check the spelling.');
  if(w2d(a.replace(/th$/,''))===w2d(x)) return near('Nearly. Listen to the ending.');
  return no();
}
const spec=s=>typeof s==='string'?{a:[s]}:s;
function judge(s,v,o={}){
  const sp=spec(s); v=String(v==null?'':v);
  if(sp.none) return nk(v)?no('Nobody comes from here.'):ok;
  if(sp.mil) return million(sp,v);
  switch(sp.k){
    case 'n':return number(sp,v); case 'd':return decimal(sp,v); case 'm':return money(sp,v); case 't':return time(sp,v); case 'p':return phone(sp,v); case 'o':return ordinal(sp,v);
    case 'L':case 'C':return !base(v)?empty:base(v)===base(sp.a[0])?ok:no();
    case 'A':{const L=x=>base(x).replace(/[^a-z]/g,'');return !base(v)?empty:L(v)===L(sp.a[0])?ok:L(v).length===3&&slips(L(v),L(sp.a[0]))===1?near('Nearly. One letter is different.'):no();}
  }
  return text(sp,v,o);
}
return {judge,spec,clock,nk};
})();
boot();
