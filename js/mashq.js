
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

/* ===== HL · text highlighter for tests and exercises (Multi-Level test player) =====
   v2 (27.11.2026 evening): works like the highlighter of the computer-delivered IELTS test, ONE colour (yellow). It replaces the
   first version (live 27.11.2026 16:51 UTC: three colours, a hint banner); highlights saved by that one are kept and turn yellow.
   - Computer: drag over the words (or double-click a word): they turn blue (selected) and a small menu with "Highlight"
     appears; a right-click on the selection opens it too. Click or right-click a highlight: "Clear" (this one) or "Clear all".
   - Phone / tablet: hold a word about 0.4 s (a short tick), slide the finger and lift it: the same menu. Tap a highlight:
     "Clear" / "Clear all". A finger that moves at once scrolls the page as always.
   - Whole words only. Dragging into the top or bottom edge scrolls the text. A highlight that touches or overlaps another
     joins it. A press anywhere else closes the menu and drops the selection (that press does nothing else).
   The page's protection is untouched: the browser's own text selection stays off and copy / the context menu stay blocked,
   so a phone never shows its Copy / Share menu. Never on inputs, dropdowns, numbers or answer buttons.
   Kept on this device per student, test and part (localStorage) and drawn again after every re-render (switching parts in a
   mock, checking answers, reloading the page). A text block whose words have changed loses its highlights.
   The page calls HL.init(options) once, HL.scan() after it re-draws something that is not a direct child of the root,
   and HL.clear() / HL.clear(prefix) when an attempt starts again. */
const HL=(()=>{
  const HOLD=380,EDGE=44;
  const SKIP0='.gapw,.pick,.fix,.num,.qm,select,option,input,textarea,button,sup,.nt,mark:not(.uh)>b',CONT0='#scr,.qs,.paper,.instr';
  let SKIP=SKIP0,CONT=CONT0;   // never inside a highlight / one text; a page can add its own with the options skip and cont (30.11.2026)
  const NOGO='input,select,textarea,button,a,label,.gapw,.pick,.fix';                                    // a press here never selects
  const isW=c=>!!c&&/[\p{L}\p{N}'’‘-]/u.test(c);
  const ls=k=>{try{return localStorage.getItem(k)}catch(e){return null}};
  const lset=(k,v)=>{try{if(v==null)localStorage.removeItem(k);else localStorage.setItem(k,v)}catch(e){}};
  const hash=s=>{let h=2166136261;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)}return (h>>>0).toString(36)};
  let O=null,K=null,D={},units=[],shown=[],drag=null,sel=null,menu=null,raf=0,ar=0,mr=0,eat=false,lastPT='mouse',W=0;

  /* ---- the text of a block: its text nodes in reading order, without inputs, dropdowns, numbers or answer chips ---- */
  function texts(u){const out=[],w=document.createTreeWalker(u,5,{acceptNode:n=>n.nodeType===1?(n!==u&&n.matches(SKIP)?2:3):1});let n;while((n=w.nextNode()))out.push(n);return out}
  const text=u=>texts(u).map(n=>n.data).join('');
  // places in a block's text where the words are visually apart although the texts touch: a <br>, the edge of a block
  // (e.g. the "Part 1" label above its instruction) or a skipped piece (gap, number badge). A word never runs over one.
  function breaks(u){const B=new Set();let off=0,brk=false;
    (function rec(e){for(let c=e.firstChild;c;c=c.nextSibling){
      if(c.nodeType===3){if(c.data.length){if(brk)B.add(off);brk=false;off+=c.data.length}}
      else if(c.nodeType===1){if(c.matches(SKIP)||c.tagName==='BR'){brk=true;continue}
        const d=getComputedStyle(c).display,b=d!=='inline'&&d!=='contents';if(b)brk=true;rec(c);if(b)brk=true}}})(u);
    return B}
  const cont=u=>u.closest(CONT)||u;   // one selection may run over several blocks of ONE text, never into another
  const sortR=R=>R.sort((a,b)=>a[0]-b[0]);
  function cut(R,s,e){const out=[];R.forEach(r=>{if(r[1]<=s||r[0]>=e){out.push(r);return}if(r[0]<s)out.push([r[0],s,r[2]]);if(r[1]>e)out.push([e,r[1],r[2]])});return out}
  // pieces of one block that overlap or touch become one piece (they belong to one highlight by then)
  function merge(R){sortR(R);const out=[];for(const r of R){const l=out[out.length-1];if(l&&r[0]<=l[1]){if(r[1]>l[1])l[1]=r[1]}else out.push(r.slice())}return out}

  /* ---- drawing: <mark class="uh" data-g="…"> = a highlight, <mark class="uh sel"> = the selection ---- */
  function unwrap(u){const ms=u.querySelectorAll('mark.uh');if(!ms.length)return;ms.forEach(m=>{const p=m.parentNode;while(m.firstChild)p.insertBefore(m.firstChild,m);p.removeChild(m)});u.normalize()}
  function paint(u,R){unwrap(u);
    for(const r of R){let off=0;
      for(const n of texts(u)){const L=n.data.length,a=Math.max(r[0],off),b=Math.min(r[1],off+L);
        if(a<b){let x=n;if(a>off)x=x.splitText(a-off);if(b<off+L)x.splitText(b-a);
          const m=document.createElement('mark');m.className=r[3]?'uh sel':'uh';if(r[2])m.dataset.g=r[2];x.parentNode.insertBefore(m,x);m.appendChild(x)}
        off+=L;if(off>=r[1])break}}}
  // a block with its highlights, and the selection on top of them while there is one
  function show(u,pv){const E=D[u.dataset.hu];let R=E?E.r.map(r=>r.slice()):[];if(pv){R=cut(R,pv[0],pv[1]);R.push([pv[0],pv[1],'',1])}paint(u,sortR(R))}

  /* ---- where a point falls in a block's text: an own hit test, so it works although the text cannot be selected ---- */
  const R0=document.createRange();
  function cbox(n,i){R0.setStart(n,i);R0.setEnd(n,i+1);for(const r of R0.getClientRects())if(r.width||r.height)return r;return null}
  // ch=false: the caret nearest to the point (between two letters); ch=true: the letter under the point
  // (or the next letter in reading order when the point is not on a letter)
  function inNode(n,L,x,y,lh,ch){let lo=0,hi=L;   // binary search in reading order (line by line, then left to right)
    while(lo<hi){const mid=(lo+hi)>>1;let k=mid,r=null;while(k<hi&&!(r=cbox(n,k)))k++;
      if(!r){hi=mid;continue}
      const g=lh>r.height?(lh-r.height)/2:0;   // half of the gap between two lines belongs to each line
      const v=r.bottom+g<=y?-1:r.top-g>y?1:r.right<=x?-1:r.left>x?1:0;
      if(v<0)lo=k+1;else if(v>0)hi=mid;else return !ch&&x>(r.left+r.right)/2?k+1:k}
    return lo}
  function hit(u,x,y,ch){let off=0;
    for(const n of texts(u)){const L=n.data.length;if(!L)continue;R0.selectNodeContents(n);if(!R0.getClientRects().length){off+=L;continue}
      const i=inNode(n,L,x,y,parseFloat(getComputedStyle(n.parentElement).lineHeight)||0,ch);if(i<L)return off+i;off+=L}
    return off}
  function unitFrom(t){if(t&&t.nodeType!==1)t=t.parentElement;if(!t||!t.closest||t.closest(NOGO))return null;const u=t.closest('[data-hu]');return u&&units.includes(u)?u:null}
  const unitAt=(x,y)=>unitFrom(document.elementFromPoint(x,y));

  /* ---- what a gesture covers: whole words, in one text ---- */
  // the word around letter p (a letter right after a word, like its comma, gives that word)
  function wordAt(t,p,B){if(!isW(t[p])){if(p>0&&isW(t[p-1])&&!B.has(p))p--;else return null}
    let a=p,b=p+1;while(a>0&&isW(t[a-1])&&!B.has(a))a--;while(b<t.length&&isW(t[b])&&!B.has(b))b++;return [a,b]}
  // from letter sc of block ua (where the gesture started; it is always inside the selection) to caret ec of block ub (where it is now)
  function segs(ua,sc,ub,ec){let ia=units.indexOf(ua),ib=units.indexOf(ub);if(ia<0||ib<0)return [];
    if(ia===ib&&(ec===sc||ec===sc+1)){const w=wordAt(text(ua),sc,breaks(ua));return w?[[ua,w[0],w[1]]]:[]}   // still on the first letter: its word
    let oa,ob;if(ia<ib||(ia===ib&&ec>sc)){oa=sc;ob=ec}else{[ua,ub,ia,ib]=[ub,ua,ib,ia];oa=ec;ob=sc+1}
    const C=cont(ua),out=[];
    for(let i=ia;i<=ib;i++){const u=units[i];if(cont(u)!==C)continue;const t=text(u);let s=i===ia?oa:0,e=i===ib?Math.min(ob,t.length):t.length;
      if(i===ia||i===ib){const B=breaks(u);   // whole words only
        if(i===ia)while(s>0&&isW(t[s])&&isW(t[s-1])&&!B.has(s))s--;
        if(i===ib)while(e>0&&e<t.length&&isW(t[e-1])&&isW(t[e])&&!B.has(e))e++}
      while(s<e&&/\s/.test(t[s]))s++;while(e>s&&/\s/.test(t[e-1]))e--;
      if(e>s)out.push([u,s,e])}
    return out}

  /* ---- saved highlights: {v:2,u:{<block id>:{h:<hash of its text>,r:[[start,end,highlight id],…]}}}
          (the first version saved {v:1,…,r:[[start,end,colour,highlight id],…]}: read as yellow, written as v:2 at the next change) ---- */
  function load(){D={};if(!K)return;try{const o=JSON.parse(ls(K)||'null');if(!o||!o.u||typeof o.u!=='object')return;
    if(o.v===2)D=o.u;
    else if(o.v===1){   // pieces of two marks of the first version could touch (they had colours); all yellow they look like one, so they join
      const P=Object.create(null),f=g=>{while(P[g]!==g)g=P[g]=P[P[g]];return g};
      for(const id in o.u){const E=o.u[id];if(!E||!Array.isArray(E.r))continue;
        const R=sortR(E.r.filter(r=>Array.isArray(r)).map(r=>[r[0],r[1],String(r[3]||'v1')]));let l=null;
        for(const r of R){if(!(r[2] in P))P[r[2]]=r[2];if(l&&r[0]<=l[1]){const a=f(l[2]),b=f(r[2]);if(a!==b)P[b]=a;if(r[1]>l[1])l=[l[0],r[1],l[2]]}else l=r}
        D[id]={h:E.h,r:R}}
      for(const id in D){D[id].r.forEach(r=>{r[2]=f(r[2])});D[id].r=merge(D[id].r)}}}catch(e){}}
  function save(){if(!K)return;const u={};let n=0;for(const id in D)if(D[id].r.length){u[id]=D[id];n++}lset(K,n?JSON.stringify({v:2,u}):null)}
  function repaint(ids){units.forEach(u=>{if(ids.includes(u.dataset.hu))show(u)})}
  // "Highlight": the selection turns yellow; old highlights it touches or overlaps join it (so "Clear" removes all of it)
  function commit(S){if(!S.length)return;const g=Date.now().toString(36)+Math.random().toString(36).slice(2,6),join=new Set(),ids=new Set();
    S.forEach(([u,s,e])=>{const E=D[u.dataset.hu];if(E&&E.h===hash(text(u)))E.r.forEach(r=>{if(r[0]<=e&&r[1]>=s)join.add(r[2])})});
    for(const id in D)D[id].r.forEach(r=>{if(join.has(r[2])){r[2]=g;ids.add(id)}});
    S.forEach(([u,s,e])=>{const id=u.dataset.hu,h=hash(text(u));let E=D[id];if(!E||E.h!==h)E=D[id]={h,r:[]};E.r.push([s,e,g]);ids.add(id)});
    ids.forEach(id=>{D[id].r=merge(D[id].r)});
    save();repaint([...ids])}
  function drop(g){const ids=[];for(const id in D){const E=D[id],n=E.r.length;E.r=E.r.filter(r=>r[2]!==g);if(E.r.length!==n)ids.push(id);if(!E.r.length)delete D[id]}save();repaint(ids)}
  function dropAll(){const ids=Object.keys(D);D={};save();repaint(ids)}

  /* ---- find the blocks of the page and draw their saved highlights (after every re-render) ---- */
  function scan(){if(!O||O.off)return;if(menu){menu.remove();menu=null}sel=null;if(drag)cancel();
    const k=O.key()||null;if(k!==K){K=k;load()}
    units=[];shown=[];const root=document.querySelector(O.root);
    if(K&&root){
      const c=[...root.querySelectorAll(O.units)].filter(u=>!u.closest(O.out)),set=new Set(c);
      units=c.filter(u=>{for(let p=u.parentElement;p&&p!==root;p=p.parentElement)if(set.has(p))return false;return text(u).trim()!==''});
      units.forEach((u,i)=>u.dataset.hu='m'+i);
      for(const z in O.sub||{})root.querySelectorAll(O.sub[z]).forEach((u,i)=>{u.dataset.hu=z+i;units.push(u)});
      let gone=false;
      units.forEach(u=>{const E=D[u.dataset.hu];if(!E){unwrap(u);return}const t=text(u);
        if(E.h!==hash(t)||!Array.isArray(E.r)||E.r.some(r=>!(r[0]>=0&&r[0]<r[1]&&r[1]<=t.length))){delete D[u.dataset.hu];unwrap(u);gone=true;return}
        show(u)});
      if(gone)save()}}

  /* ---- the selection (blue) and the small menu: "Highlight" on a selection, "Clear" / "Clear all" on a highlight ---- */
  function select(S){sel={S};S.forEach(([u,s,e])=>show(u,[s,e]))}
  function closeMenu(keep){if(menu){menu.remove();menu=null}if(!keep&&sel){const S=sel.S;sel=null;S.forEach(([u])=>show(u))}}
  const lim=()=>({t:(O.top?O.top():0)+6,b:innerHeight-(O.bottom?O.bottom():0)-6});   // the free screen between the bars
  // the line of the selection / highlight nearest to (x,y)
  function lineBox(ms,x,y){let best=null,bd=1e9;ms.forEach(m=>{for(const r of m.getClientRects()){if(!r.width)continue;
      const d=(y<r.top?r.top-y:y>r.bottom?y-r.bottom:0)*4+(x<r.left?r.left-x:x>r.right?x-r.right:0);if(d<bd){bd=d;best=r}}});return best}
  // computer: the menu opens at the pointer, like a right-click menu; touch: above the whole selection (below it when there is
  // no room), or above the tapped line of a highlight, where the finger does not cover it
  function openMenu(kind,x,y,touch,g){closeMenu(kind==='sel');if(kind==='sel'&&!sel)return;
    const ms=[...document.querySelectorAll(kind==='sel'?'mark.uh.sel':'mark.uh[data-g="'+g+'"]')];if(!ms.length)return;
    menu=document.createElement('div');menu.className='uhm';menu.setAttribute('role','menu');
    menu.innerHTML=kind==='sel'?'<button type="button" role="menuitem" data-a="hl"><span class="uhsw" aria-hidden="true"></span>Highlight</button>'
      :'<button type="button" role="menuitem" data-a="clr">Clear</button><button type="button" role="menuitem" data-a="all">Clear all</button>';
    menu.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;
      if(b.dataset.a==='hl'){const S=sel?sel.S:[];if(menu){menu.remove();menu=null}sel=null;commit(S)}
      else{closeMenu();if(b.dataset.a==='clr')drop(g);else dropAll()}});
    document.body.appendChild(menu);
    const L=lim(),mw=menu.offsetWidth,mh=menu.offsetHeight;let left,top;
    if(touch){left=x-mw/2;const near=()=>{const r=lineBox(ms,x,y)||{top:y,bottom:y};top=r.top-mh-12;if(top<L.t)top=r.bottom+12};
      if(kind==='sel'){const rs=ms.flatMap(m=>[...m.getClientRects()].filter(r=>r.width));
        top=Math.min(...rs.map(r=>r.top))-mh-12;if(top<L.t){top=Math.max(...rs.map(r=>r.bottom))+12;if(top+mh>L.b)near()}}
      else near()}
    else{left=x+2;top=y+2;if(left+mw>innerWidth-8)left=x-mw-2;if(top+mh>L.b)top=y-mh-2}
    left=Math.max(8,Math.min(innerWidth-mw-8,left));top=Math.max(L.t,Math.min(L.b-mh,top));
    menu.style.left=Math.round(left)+'px';menu.style.top=Math.round(top)+'px';
    menu._a=ms[0];menu._r=ms[0].getBoundingClientRect();menu._p=[left,top]}
  // the menu stays next to its text while the page or the passage scrolls (hidden while it would sit under the bars)
  function follow(){mr=0;if(!menu)return;const a=menu._a;if(!a||!a.isConnected){closeMenu();return}
    const r=a.getBoundingClientRect(),L=lim(),left=menu._p[0]+r.left-menu._r.left,top=menu._p[1]+r.top-menu._r.top;
    menu.style.left=Math.round(left)+'px';menu.style.top=Math.round(top)+'px';menu.classList.toggle('hid',top<L.t||top+menu.offsetHeight>L.b)}

  /* ---- gestures ---- */
  function scroller(u){for(let p=u.parentElement;p&&p!==document.body&&p!==document.documentElement;p=p.parentElement){
      const s=getComputedStyle(p).overflowY;if((s==='auto'||s==='scroll')&&p.scrollHeight>p.clientHeight+1)return p}return null}
  function view(sc){const L=lim();if(!sc)return L;const r=sc.getBoundingClientRect();return {t:Math.max(r.top,L.t),b:Math.min(r.bottom,L.b)}}
  function begin(){closeMenu();drag.on=true;drag.sc=scroller(drag.u0);drag.oa=hit(drag.u0,drag.x0,drag.y0,true);drag.ub=drag.u0;drag.ob=hit(drag.u0,drag.x0,drag.y0);document.body.classList.add('uh-on')}
  function step(){raf=0;if(!drag||!drag.on)return;const v=view(drag.sc),x=drag.x,y=Math.min(Math.max(drag.y,v.t+3),v.b-3);
    const u=unitAt(x,y);if(u&&cont(u)===cont(drag.u0)){drag.ub=u;drag.ob=hit(u,x,y)}
    const S=segs(drag.u0,drag.oa,drag.ub,drag.ob),nw=new Set(S.map(s=>s[0]));
    shown.forEach(u=>{if(!nw.has(u))show(u)});S.forEach(([u,s,e])=>show(u,[s,e]));shown=[...nw];drag.S=S}
  const later=()=>{if(!raf)raf=requestAnimationFrame(step);if(!ar)ar=requestAnimationFrame(roll)};
  // dragging into the top or bottom edge of the text scrolls it, faster the deeper the pointer goes
  function roll(){ar=0;if(!drag||!drag.on)return;const v=view(drag.sc),y=drag.y;let d=0;
    if(y<v.t+EDGE)d=y-(v.t+EDGE);else if(y>v.b-EDGE)d=y-(v.b-EDGE);if(!d)return;
    d=Math.sign(d)*Math.min(20,Math.ceil(Math.abs(d)/EDGE*16));
    const el=drag.sc||document.scrollingElement,t0=el.scrollTop;el.scrollTop=t0+d;if(el.scrollTop===t0)return;
    step();ar=requestAnimationFrame(roll)}
  function stop(){if(raf){cancelAnimationFrame(raf);raf=0}if(ar){cancelAnimationFrame(ar);ar=0}if(drag)clearTimeout(drag.tm);document.body.classList.remove('uh-on')}
  // the selection that stays is exactly what the student saw while dragging
  function finish(){if(raf){cancelAnimationFrame(raf);raf=0;step()}else if(!drag.S)step();const S=drag.S||[];stop();shown=[];drag=null;return S}
  function cancel(){stop();const s=shown;shown=[];drag=null;s.forEach(u=>show(u))}
  // mouse: press and drag (from 5 px on); a plain click selects nothing
  function mDown(e){if(e.pointerType!=='mouse'||e.button!==0||!K)return;if(drag)cancel();const u=unitFrom(e.target);if(!u)return;
    drag={u0:u,x0:e.clientX,y0:e.clientY,x:e.clientX,y:e.clientY,on:false};
    addEventListener('pointermove',mMove,true);addEventListener('pointerup',mUp,true);addEventListener('pointercancel',mUp,true)}
  function mMove(e){if(!drag||drag.touch)return;drag.x=e.clientX;drag.y=e.clientY;if(!drag.on){if(Math.hypot(drag.x-drag.x0,drag.y-drag.y0)<5)return;begin()}later()}
  function mUp(e){removeEventListener('pointermove',mMove,true);removeEventListener('pointerup',mUp,true);removeEventListener('pointercancel',mUp,true);
    if(!drag||drag.touch)return;if(!drag.on||e.type!=='pointerup'){cancel();return}
    drag.x=e.clientX;drag.y=e.clientY;const S=finish();eat=true;   // the click that ends a drag does nothing
    if(S.length){select(S);openMenu('sel',e.clientX,e.clientY,false)}}
  // touch: hold still for HOLD ms, then the finger selects instead of scrolling; a moving finger scrolls as always
  function tStart(e){if(!K)return;if(drag)cancel();if(e.touches.length!==1)return;const u=unitFrom(e.target);if(!u)return;const t=e.touches[0];
    drag={touch:true,u0:u,x0:t.clientX,y0:t.clientY,x:t.clientX,y:t.clientY,on:false};
    drag.tm=setTimeout(()=>{if(!drag||!drag.touch||drag.on)return;begin();step();if(typeof FEEL!=='undefined')try{FEEL.play('tick')}catch(x){}},HOLD)}
  function tMove(e){if(!drag||!drag.touch)return;const t=e.touches[0];if(!t)return;
    if(!drag.on){if(Math.hypot(t.clientX-drag.x0,t.clientY-drag.y0)>9){clearTimeout(drag.tm);drag=null}return}
    if(e.cancelable)e.preventDefault();drag.x=t.clientX;drag.y=t.clientY;later()}
  function tEnd(e){if(!drag||!drag.touch)return;clearTimeout(drag.tm);if(!drag.on){drag=null;return}if(e.cancelable)e.preventDefault();
    const x=drag.x,y=drag.y,S=finish();if(S.length){select(S);openMenu('sel',x,y,true)}}
  function tCancel(){if(drag&&drag.touch)cancel()}
  // any press outside the menu closes it and drops the selection; that press does nothing else (a press on a highlight opens its menu)
  function onDown(e){lastPT=e.pointerType||'mouse';eat=false;if(menu&&!menu.contains(e.target)&&e.button!==2){closeMenu();eat=!(e.target.closest&&e.target.closest('mark.uh[data-g]'))}}
  function onClickCap(e){if(menu&&menu.contains(e.target))return;if(eat){eat=false;e.preventDefault();e.stopPropagation()}}
  function onClick(e){if(!K)return;const t=e.target,m=t.closest&&t.closest('mark.uh[data-g]');if(!m||t.closest(NOGO))return;
    openMenu('mark',e.clientX,e.clientY,lastPT==='touch'||lastPT==='pen',m.dataset.g)}
  function onDbl(e){if(!K||e.button!==0)return;const t=e.target;if(t.closest&&t.closest('mark.uh[data-g]'))return;const u=unitFrom(t);if(!u)return;
    const c=hit(u,e.clientX,e.clientY,true),S=segs(u,c,u,c);if(!S.length)return;closeMenu();select(S);openMenu('sel',e.clientX,e.clientY,lastPT==='touch')}
  // right-click, as in the exam: on the selection → "Highlight"; on a highlight → "Clear" / "Clear all"
  function onCtx(e){if(!K)return;const t=e.target;if(t.closest&&t.closest('input,textarea'))return;e.preventDefault();if(drag)return;
    const touch=lastPT==='touch'||lastPT==='pen';
    if(sel&&t.closest&&t.closest('mark.uh.sel')){openMenu('sel',e.clientX,e.clientY,touch);return}
    const m=t.closest&&t.closest('mark.uh[data-g]');if(m&&!t.closest(NOGO)){openMenu('mark',e.clientX,e.clientY,touch,m.dataset.g);return}
    closeMenu()}

  function clear(p){if(!O||O.off)return;closeMenu();
    if(p==null){if(K){const ids=Object.keys(D);D={};lset(K,null);repaint(ids)}return}
    try{const ks=[];for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(k&&k.indexOf(p)===0)ks.push(k)}ks.forEach(k=>localStorage.removeItem(k))}catch(e){}
    if(K&&K.indexOf(p)===0){const ids=Object.keys(D);D={};repaint(ids)}}

  /* o: {ns, root, key()→storage key or null (null = no highlighting here), units (selector), sub {zone: selector},
         out (selector: blocks inside these are not used), skip (selector: more pieces never inside a highlight, like a gap),
         cont (selector: more boxes whose blocks are one text), top()→bottom edge of the bars at the top,
         bottom()→height of the bars at the bottom, off (true = engine not used on this page)} */
  function init(o){O=o;if(o.ns){lset(o.ns+'hlc',null);lset(o.ns+'hltip',null)}   // leftovers of the first version (pen colour, hint closed)
    SKIP=o.skip?SKIP0+','+o.skip:SKIP0;CONT=o.cont?CONT0+','+o.cont:CONT0;
    if(o.off)return;const root=document.querySelector(o.root);if(!root)return;W=innerWidth;
    new MutationObserver(()=>scan()).observe(root,{childList:true});
    root.addEventListener('pointerdown',mDown);
    root.addEventListener('touchstart',tStart,{passive:true});root.addEventListener('touchmove',tMove,{passive:false});
    root.addEventListener('touchend',tEnd,{passive:false});root.addEventListener('touchcancel',tCancel);
    root.addEventListener('click',onClick);root.addEventListener('dblclick',onDbl);root.addEventListener('contextmenu',onCtx);
    addEventListener('pointerdown',onDown,true);addEventListener('click',onClickCap,true);
    addEventListener('keydown',e=>{if(e.key==='Escape'){if(drag)cancel();closeMenu()}});
    addEventListener('scroll',()=>{if(menu&&!mr)mr=requestAnimationFrame(follow)},{capture:true,passive:true});
    // phones change the height while the address bar slides away: only a new width (turning the phone) closes things
    addEventListener('resize',()=>{if(innerWidth!==W){W=innerWidth;if(drag)cancel();closeMenu()}else if(menu&&!mr)mr=requestAnimationFrame(follow)});
    document.addEventListener('visibilitychange',()=>{if(document.hidden&&drag)cancel()});
    scan()}
  return {on:true,init,scan,clear};
})();

const ST='edunest_mlb:';
const FAIRXP=ST==='edunest_mlb:';   /* Multi-Level (30.11.2026): XP only for right answers (first attempt only), and a mock ends only when its time is up. The General English 3 build has its own ST and keeps the old rules */
const MLX=ST==='edunest_mlb:';   /* Multi-Level only (30.11.2026): "Xatolarim" (#xato), the mock's question map, flags and new result page, "Xatolarni qayta ishlash" */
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
async function load(name){let b;try{const r=await fetch(name+'.bin',{cache:'no-cache'});if(!r.ok)throw 0;b=await r.arrayBuffer()}catch(e){throw new Error('net')}return decrypt(new Uint8Array(b))}
/* new materials are plain JSON in d/ (fast: no decryption); older ones stay encrypted .bin */
const PLAIN=/^(lm|nm|ml|lp3|rm\d|rn\d|r1[pb]|dc)/;
async function loadDoc(id){
  if(PLAIN.test(id)){try{const r=await fetch('d/'+id+'.json?v=1');if(r.ok)return await r.json()}catch(e){throw new Error('net')}}
  return JSON.parse(new TextDecoder().decode(await load(id)))}

/* ---------- answer checking ---------- */
const norm=s=>String(s||'').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/[’‘`ʼʻ´′‛]/g,"'").replace(/[£$€]/g,'').replace(/[\s.,;:!?]+$/,'').replace(/\bcan't\b/g,'cannot').replace(/won't\b/g,'will not').replace(/n't\b/g,' not').replace(/'ve\b/g,' have').replace(/'re\b/g,' are').replace(/'m\b/g,' am').replace(/'ll\b/g,' will').replace(/\s+/g,' ').trim();
const isOk=(v,acc)=>!!norm(v)&&acc.some(a=>norm(a)===norm(v));

/* markers: \x01..\x02 bold, \x03..\x04 italic, \x05..\x06 highlight, \x0e..\x0f red text, \x10..\x11 strikethrough */
const rich=x=>esc(x).replace(/\x01/g,'<b>').replace(/\x02/g,'</b>').replace(/\x03/g,'<i>').replace(/\x04/g,'</i>').replace(/\x05/g,'<mark class="hl">').replace(/\x06/g,'</mark>').replace(/\x0e/g,'<span class="rd">').replace(/\x0f/g,'</span>').replace(/\x10/g,'<s>').replace(/\x11/g,'</s>');
let DOC=null,SEC=null,ANS={},DONE=null,armed=false,audioUrl=null,EX=null,WR={},RETRY=0;   /* RETRY: only the wrong answers are being redone (30.11.2026) */
const OPENED=Date.now();let T0=OPENED;  /* T0: start of this attempt (time spent goes to the teacher) */
function toast(m){let d=document.getElementById('mtoast');if(!d){d=document.createElement('div');d.id='mtoast';d.setAttribute('role','status');d.style.cssText='position:fixed;left:50%;bottom:96px;transform:translateX(-50%);max-width:min(92vw,460px);background:#141B2D;color:#fff;padding:12px 18px;border-radius:14px;font-weight:600;font-size:15px;z-index:9999;box-shadow:0 12px 30px rgba(0,0,0,.3);text-align:center;transition:opacity .2s';document.body.appendChild(d)}d.textContent=m;d.style.opacity=1;clearTimeout(d._t);d._t=setTimeout(()=>d.style.opacity=0,3200)}
const key=()=>ST+'mashq:'+UID+':'+H.d+':'+(EX?'exam':SEC.id);
function save(){if(EX){lset(key(),JSON.stringify({a:ANS,t0:EX.t0,part:EX.part,r:EX.r,m:EX.cfg.mins,f:EX.f||{}}));return}   /* m: the map shows the minutes left of a running mock; f: the questions the student flagged (30.11.2026) */lset(key(),JSON.stringify({a:ANS,r:DONE,w:WR,rt:RETRY}))}
function restore(){let s=null;try{s=JSON.parse(ls(key())||'null')}catch(e){}ANS=(s&&s.a)||{};DONE=(s&&s.r)||null;WR=(s&&s.w)||{};RETRY=(s&&s.rt)||0}

function gapHTML(n){return `<span class="gapw" data-q="${n}"><span class="num">${n}</span><input class="gap" data-n="${n}" aria-label="Savol ${n}" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="next"></span>`}
const fillGaps=x=>rich(x).replace(/\{\{(\d+)(?::([^}]+))?\}\}/g,(_,n,o)=>o?`<span class="gapw" data-q="${n}"><span class="num">${n}</span><span class="pick in"><select data-n="${n}" aria-label="Savol ${n}"><option value="">…</option>${o.split('|').map(v=>`<option>${v}</option>`).join('')}</select></span></span>`:gapHTML(n));
function sizeGaps(){document.querySelectorAll('input.gap').forEach(i=>{if(SEC.gapw){i.style.width=SEC.gapw+'em';return}const a=(SEC.ans[i.dataset.n]||[''])[0];const L=Math.max(5,Math.min(30,a.length+2));i.style.width=L*.62+'em'})}
function pickHTML(n){const o=SEC.sel[n];if(!o)return '';const side=(SEC.side&&SEC.side.items)||[];
  return `<span class="pick"><select data-n="${n}" aria-label="Savol ${n} uchun javob"><option value="">Tanlang</option>${o.map(L=>{const t=(side.find(s=>s[0]===L)||[])[1]||'';return `<option value="${L}">${L}${t?' — '+esc(t.length>58?t.slice(0,56)+'…':t):''}</option>`}).join('')}</select></span>`}

function blockHTML(b){
  if(b.t==='h')return `<h2>${rich(b.x)}</h2>`;
  if(b.t==='p')return `<p>${fillGaps(b.x)}</p>`;
  if(b.t==='rp')return `<p class="rp">${rich(b.x).replace(/\n/g,'<br>')}</p>`;
  if(b.t==='row'){const g=b.x.match(/\{\{(\d+)/g)||[];if(g.length===1){const n=g[0].slice(2);return `<div class="row one" data-q="${n}"><span class="num">${n}</span><span>${fillGaps(b.x).replace(/<span class="num">\d+<\/span>/,'')}</span></div>`}return `<div class="row">${fillGaps(b.x)}</div>`}
  if(b.t==='sub')return `<h3 class="sub">${rich(b.x)}</h3>`;
  if(b.t==='ex')return `<div class="row exm"><b>Namuna</b>${esc(b.x)}</div>`;
  if(b.t==='chips')return `<div class="chips">${b.x.map(w=>w[0]==='~'?`<s>${esc(w.slice(1))}</s>`:`<span>${esc(w)}</span>`).join('')}</div>`;
  if(b.t==='img')return `<figure class="mapfig"><img src="${esc(b.src)}" alt="${esc(b.alt||'')}" loading="lazy" onclick="this.parentNode.classList.toggle('zoom')"><figcaption>Kattalashtirish uchun bosing</figcaption></figure>`;
  if(b.t==='box')return `<div class="box" data-q="${b.n}"><div class="boxh"><span class="num">${b.n}</span><strong>${esc(b.title)}</strong>${pickHTML(b.n)}</div><div>${esc(b.x)}</div><div class="nt" data-nt="${b.n}" hidden></div></div>`;
  return '';
}
function qHTML(q){
  if(q.t==='note')return `<div class="note">${esc(q.x)}</div>`;
  if(q.t==='gap')return `<div class="q" data-q="${q.n}"><div class="qh"><span class="num">${q.n}</span><div>${fillGaps(q.q).replace(gapHTML(q.n),`<span class="gapw" data-q="${q.n}"><input class="gap" data-n="${q.n}" aria-label="Savol ${q.n}" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false"></span>`)}</div></div></div>`;
  const opts=q.t==='tfn'?[['TRUE','True'],['FALSE','False'],['NO INFORMATION','No info']]:q.o;
  return `<div class="q" data-q="${q.n}"><div class="qh"><span class="num">${q.n}</span><div>${esc(q.q)}</div></div><div class="${q.t==='tfn'?'tfn':'opts'}">${opts.map(o=>`<button type="button" class="opt" data-n="${q.n}" data-v="${esc(o[0])}" aria-pressed="false">${q.t==='tfn'?'':`<i>${o[0]}</i>`}<span>${esc(o[1])}</span></button>`).join('')}</div></div>`;
}

function nums(){return Object.keys(SEC.ans).map(Number).sort((a,b)=>a-b)}
function answered(){return nums().filter(n=>norm(ANS[n])).length}
/* api v13 (01.12.2026, Multi-Level; a student's 0 km after her first full mock, his "a fair and honest not harming rule"): an attempt
   with fewer than half of its questions answered does not count (the server skips it: fair.ts realTry), so the page never shows its
   right answers either: an exercise cannot be checked under half (not when redoing only the mistakes, not for the teacher) and a mock
   that ends under half starts again (examVoid). halfNeed = how many answers it needs in all before it can be checked, 0 = it can */
const halfOn=()=>FAIRXP&&!(SESSION&&SESSION.role==='teacher');
const halfNeed=(total,a)=>halfOn()&&!EX&&!RETRY&&total>0&&a*2<total?Math.ceil(total/2):0;

function render(){
  if(SEC.kind==='study'){renderStudy();return}
  if(SEC.kind==='write'){FEEL.off(true);renderWrite();return}   /* writing tasks hold the AI Writing checker: left exactly as before */
  if(SEC.kind==='note'){renderNote();return}
  const s=SEC,split=s.layout==='split';
  $('#ttl').textContent=DOC.short+' · '+s.label;$('#sub').textContent=s.title;document.title='EDUNEST · '+DOC.short+' · '+s.label;
  let left='',right='';
  const paper=!s.blocks.length?'':`<div class="paper">${s.blocks.map(blockHTML).join('')}${s.kind==='listen'?'<div id="scr"></div>':''}</div>`;
  if(s.side){const side=`<div class="paper side"><h3>${esc(s.side.title)}</h3><ol>${s.side.items.map(i=>`<li data-l="${i[0]}"><i>${i[0]}</i><span>${i[2]?`<b>${esc(i[1])}</b>${esc(i[2])}`:esc(i[1])}</span></li>`).join('')}</ol></div>`;if(s.sideAfter){left=paper;right=side}else{left=side;right=paper}}
  /* 27.11.2026: a listening section with questions only (Part 1, Part 5) keeps its script in a card under the questions (shown after checking) */
  else if(s.qs.length&&!paper){left=`<div class="qs">${s.qs.map(qHTML).join('')}</div>${s.kind==='listen'&&(s.script||[]).length?'<div class="paper scrp" hidden><div id="scr"></div></div>':''}`}
  else if(s.qs.length){left=paper;right=`<div class="qs">${s.qs.map(qHTML).join('')}</div>`}
  else{left=paper}
  $('#main').innerHTML=`<div id="res"></div>${s.kind==='listen'?'<div id="pl"></div>':''}<div class="instr"><b>${esc(s.label)}</b>${esc(s.instr)}</div>
    <div class="grid ${split&&right?'split':''}"><div class="col" id="cA">${left}</div>${right?`<div class="col" id="cB">${right}</div>`:''}</div><div id="aft"></div>`;
  watermark();sizeGaps();
  // restore answers
  document.querySelectorAll('.gap').forEach(i=>{i.value=ANS[i.dataset.n]||'';i.addEventListener('input',()=>{ANS[i.dataset.n]=i.value;armed=false;save();foot()});
    i.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();const all=[...document.querySelectorAll('.gap')];const nx=all[all.indexOf(i)+1];nx?nx.focus():i.blur()}})});
  document.querySelectorAll('select[data-n]').forEach(sl=>{sl.value=ANS[sl.dataset.n]||'';sl.classList.toggle('empty',!sl.value);sl.addEventListener('change',()=>{ANS[sl.dataset.n]=sl.value;sl.classList.toggle('empty',!sl.value);armed=false;save();used();foot()})});
  document.querySelectorAll('.opt').forEach(b=>{b.setAttribute('aria-pressed',ANS[b.dataset.n]===b.dataset.v);b.addEventListener('click',()=>{if(DONE)return;FEEL.play('tick');ANS[b.dataset.n]=b.dataset.v;armed=false;save();
    document.querySelectorAll(`.opt[data-n="${b.dataset.n}"]`).forEach(x=>x.setAttribute('aria-pressed',x===b));foot()})});
  used();
  if(s.kind==='listen')player();
  // mobile jump between text and questions
  const jb=$('#jump');const jl=s.qs.length?['Savollar ↓','Matn ↑']:s.sideAfter?['Matnlar ↓','Savollar ↑']:['Matn ↓','Sarlavhalar ↑'];
  if(right&&(s.qs.length||s.side)){jb.hidden=false;const upd=()=>{const B=$('#cB');if(!B)return;const below=B.getBoundingClientRect().top>innerHeight*.6;jb.textContent=below?jl[0]:jl[1];jb.onclick=()=>(below?B:$('#cA')).scrollIntoView({behavior:'smooth',block:'start'})};addEventListener('scroll',upd,{passive:true});upd()}else jb.hidden=true;
  if(EX)examChrome();
  if(DONE)showResult(false);
  foot();
  if(MLX&&H.q&&!EX&&!render.q){render.q=1;setTimeout(()=>qFlash(H.q),150)}   /* opened from "Xatolarim": show that question */
}
function used(){if(!SEC.side)return;const v=new Set(Object.values(ANS));document.querySelectorAll('.side li').forEach(li=>li.classList.toggle('used',v.has(li.dataset.l)))}

function goDone(){const canDone=H.a&&H.s!=null;location.href=canDone?'./#/me/a/'+encodeURIComponent(H.a)+'/done/'+(+H.s):'./#/me'}
function foot(){
  if(EX){examFoot();return}
  const f=$('#footin');$('#foot').hidden=false;
  if(SEC.kind==='study'||SEC.kind==='write'||SEC.kind==='note'){f.innerHTML=`<button id="dn">${H.a&&H.s!=null?'Bajardim':'Xaritaga qaytish'}</button>`;
    $('#dn').onclick=()=>{if(H.a&&H.s!=null){
      if(SEC.kind==='write'&&!Object.values(WR.t||{}).some(x=>typeof x==='string'&&x.trim().split(/\s+/).length>=30)){toast('Avval kamida bitta javobni yozing (30 so‘zdan ko‘p). Shundan keyin “Bajardim” ishlaydi.');return}
      if(SEC.kind==='study'||SEC.kind==='note'){if(Date.now()-OPENED<60000){toast(SEC.kind==='note'?'Avval materialni o‘qib chiqing. Kamida 1 daqiqa ishlang.':`Avval ${SEC.unit==='so‘z'?'so‘zlarni':SEC.unit==='fe’l'?'fe’llarni':'iboralarni'} o‘qib chiqing. Kamida 1 daqiqa ishlang.`);return}lset(key(),JSON.stringify({a:ANS,r:DONE,w:WR,v:Date.now()}))}}
      goDone()};return}
  const total=nums().length,a=answered();
  if(!DONE){
    const need=halfNeed(total,a);
    if(need){f.innerHTML=`<button id="chk" class="warn">Kamida ${need} ta savolga javob bering<span class="cnt">${a} / ${total} javob yozildi</span></button>`;
      $('#chk').onclick=()=>{FEEL.play('warn');toast(`Tekshirish uchun kamida ${need} ta savolga javob bering. Yarmidan kam javob berilgan urinish hisoblanmaydi va unda to‘g‘ri javoblar ko‘rsatilmaydi.`)};return}
    f.innerHTML=`<button id="chk" class="${armed?'warn':''}">${armed?`${total-a} ta savol bo‘sh — baribir tekshirish`:'Javoblarni tekshirish'}<span class="cnt">${a} / ${total} javob yozildi</span></button>`;
    $('#chk').onclick=()=>{if(a<total&&!armed){armed=true;FEEL.play('warn');foot();return}check()};
  }else{
    const canDone=H.a&&H.s!=null;
    f.innerHTML=`<button class="alt" id="again">Qayta ishlash</button>${canDone?`<button id="dn">Bajardim</button>`:`<button id="dn">Xaritaga qaytish</button>`}`;
    $('#again').onclick=()=>{HL.clear();DONE=null;ANS={};armed=false;T0=Date.now();RETRY=0;save();render();scrollTo(0,0)};
    $('#dn').onclick=()=>{location.href=canDone?'./#/me/a/'+encodeURIComponent(H.a)+'/done/'+(+H.s):'./#/me'};
  }
}

function check(){
  if(halfNeed(nums().length,answered())){foot();return}
  const res={};nums().forEach(n=>res[n]=isOk(ANS[n],SEC.ans[n]));
  DONE={ok:Object.values(res).filter(Boolean).length,of:nums().length,res};save();showResult(true);foot();
  const pc=DONE.of?Math.round(DONE.ok/DONE.of*100):0;FEEL.play(pc===100?'celebrate':pc>=67?'success':'complete');   /* same rule as the message in showResult(): Mukammal / Yaxshi natija / the rest */
  if(DONE.of)sendRes(Object.assign(resBase(),{kind:'ex',sec:String(SEC.id),title:(DOC.short||DOC.title||'')+' · '+(SEC.label||'')+(SEC.title?' · '+SEC.title:'')+(RETRY?' · xatolar ustida':''),
    ok:DONE.ok,of:DONE.of,secs:Math.round((Date.now()-T0)/1000),det:nums().map(n=>[String(n),ANS[n]||'',res[n]?1:0,SEC.ans[n][0]])}));
}
function showResult(scroll){
  const {ok,of,res}=DONE;const pc=Math.round(ok/of*100);
  const msg=pc===100?'Mukammal! Hammasi to‘g‘ri.':pc>=67?'Yaxshi natija. Xatolarni ko‘rib chiqing.':pc>=34?'Yomon emas. Qizil belgilangan joylarni qayta o‘qing.':'Matnga qaytib, javob joylarini topishga harakat qiling.';
  const wr=nums().filter(n=>!res[n]);   /* 30.11.2026 (Multi-Level): redo only the wrong ones (the right answers stay), or open all mistakes */
  $('#res').innerHTML=`<div class="score"><div class="big" style="--p:${pc}"><span>${ok}/${of}</span></div><p><b>${msg}</b>Yashil — to‘g‘ri, qizil — xato. To‘g‘ri javob yonida ko‘rsatilgan.${FAIRXP&&!EX&&H.a&&H.s!=null?'<small class="xpn">Kilometrlar faqat birinchi tekshiruv natijasiga qarab beriladi (kamida 50% to‘g‘ri bo‘lsa).</small>':''}${MLX&&!EX&&wr.length?`<span class="rw"><button type="button" id="rwb">Faqat xatolarni qayta ishlash (${wr.length})</button>${isStu()?'<a href="#xato">Xatolarim →</a>':''}</span>`:''}</p></div>`;
  const rwb=$('#rwb');if(rwb)rwb.onclick=()=>{wr.forEach(n=>delete ANS[n]);DONE=null;armed=false;T0=Date.now();RETRY=1;save();render();scrollTo(0,0);setTimeout(()=>qFlash(wr[0]),150)};
  document.querySelectorAll('input.gap,select[data-n]').forEach(e=>e.disabled=true);
  nums().forEach(n=>{
    const good=res[n];const acc=SEC.ans[n];   /* every accepted option turns green (26.11.2026: RT6 Q29 accepts B and C) */
    document.querySelectorAll(`[data-q="${n}"]`).forEach(el=>{el.classList.remove('ok','bad');el.classList.add(good?'ok':'bad')});
    const btns=document.querySelectorAll(`.opt[data-n="${n}"]`);
    if(btns.length){btns.forEach(b=>{b.disabled=true;if(acc.includes(b.dataset.v))b.classList.add('right');else if(b.dataset.v===ANS[n])b.classList.add('wrong')})}
    else if(!good){const host=document.querySelector(`.gapw[data-q="${n}"]`)||document.querySelector(`.box[data-q="${n}"] .boxh`);if(host&&!host.querySelector('.fix'))host.insertAdjacentHTML('beforeend',`<span class="fix">✓ ${esc(SEC.ans[n].join(' / '))}</span>`)}
  });
  if(SEC.kind==='listen'&&$('#scr')){const sp=$('#scr').closest('.scrp');if(sp)sp.hidden=false;$('#scr').innerHTML=`<button class="reveal" id="rv">Skriptni ochish — javoblar sariq rangda</button>`;$('#rv').onclick=script}
  if(SEC.notes){Object.keys(SEC.notes).forEach(n=>{if(document.querySelector(`[data-nt="${n}"]`))return;
      const g=document.querySelector(`.gapw[data-q="${n}"]`);const host=document.querySelector(`.q[data-q="${n}"],.row[data-q="${n}"]`)||(g&&g.closest('p,.row,.q'));
      if(host)host.insertAdjacentHTML('afterend',`<details class="nt nx" data-nt="${n}"><summary></summary><div></div></details>`)});
    document.querySelectorAll('[data-nt]').forEach(el=>{const n=el.dataset.nt;if(!SEC.notes[n])return;const h=`<span class="k">${n} · Javob: ${esc(SEC.ans[n][0])}</span>`,b=rich(SEC.notes[n]).replace(/\n/g,'<br>');
      if(el.tagName==='DETAILS'){el.querySelector('summary').innerHTML=h+'<em>Tahlil</em>';el.querySelector('div').innerHTML=b}else el.innerHTML=h+b;el.hidden=false})}
  if(SEC.after&&$('#aft')&&!$('#aft').innerHTML){$('#aft').innerHTML=`<button class="reveal" id="rva">${esc(SEC.afterLabel||'Tarjimani ochish')}</button>`;$('#rva').onclick=()=>{$('#aft').innerHTML=`<div class="paper after">${SEC.after.map(afterHTML).join('')}</div>`;watermark()}}
  if(scroll)scrollTo({top:0,behavior:'smooth'});
}
function afterHTML(b){
  if(b.t==='ah')return `<h3>${esc(b.x)}</h3>`;
  if(b.t==='at')return `<h4>${esc(b.x)}</h4>`;
  if(b.t==='ap')return `<p>${rich(b.x)}</p>`;
  if(b.t==='atr')return `<ol class="trl">${b.x.map(r=>`<li><i>${esc(r[0])}</i><span><b>${esc(r[1])}</b><em>${esc(r[2])}</em></span></li>`).join('')}</ol>`;
  if(b.t==='av')return `<div class="vl">${b.x.map(r=>`<div><b>${esc(r[0])}</b><span>${esc(r[1])}</span></div>`).join('')}</div>`;
  return '';
}

/* ---------- vocabulary: study cards ---------- */
function renderStudy(){
  const s=SEC;$('#ttl').textContent=DOC.short+' · '+s.label;$('#sub').textContent=s.title;document.title='EDUNEST · '+s.label+' · '+s.title;$('#jump').hidden=true;
  const card=it=>`<article class="paper vc"><header><span class="num">${it.n}</span><h3>${esc(it.w)}</h3>${it.ty?`<em>${esc(it.ty)}</em>`:''}</header><div class="vb">
    <p class="tr">${esc(it.tr)}</p>${it.df?`<p class="df"><b>Ta’rif:</b> ${esc(it.df)}</p>`:''}${it.sy?`<p class="df sy"><b>Sinonimlar:</b> ${esc(it.sy)}</p>`:''}
    ${it.ex&&it.ex.length?`<ol>${it.ex.map(e=>`<li>${rich(e[0])}<span class="uz">${esc(e[1])}</span></li>`).join('')}</ol>`:''}
    ${it.sp?`<div class="sp"><span class="spk">${esc(it.sp[0])}</span><p class="sq">Q: ${esc(it.sp[1])}</p><p>A: ${rich(it.sp[2])}</p><span class="uz">${esc(it.sp[3])}</span></div>`:''}</div></article>`;
  const cnt=s.items.length+' ta '+(s.unit||'ibora');
  $('#main').innerHTML=`<div class="instr"><b>${esc(s.label)} · ${esc(s.title)}</b>${esc(s.instr)}</div>
    <div class="vtools"><button id="hz" aria-pressed="false">Tarjimani yashirish</button><span id="hzt">${esc(cnt)}</span></div>
    <div class="vgrid" id="vg">${s.items.map(card).join('')}</div>`;
  watermark();
  $('#hz').onclick=()=>{const on=$('#vg').classList.toggle('hideuz');$('#hz').setAttribute('aria-pressed',on);$('#hz').textContent=on?'Tarjimani ko‘rsatish':'Tarjimani yashirish';$('#hzt').textContent=on?'O‘zingizni sinang: tarjimani ko‘rish uchun ustiga bosing':cnt;document.querySelectorAll('.uz.show,.tr.show').forEach(e=>e.classList.remove('show'))};
  $('#vg').onclick=e=>{const t=e.target.closest('.uz,.tr');if(t&&$('#vg').classList.contains('hideuz'))t.classList.toggle('show')};
  foot();
}

/* ---------- reading material: rule notes, templates, samples (text only, no questions) ---------- */
function renderNote(){
  const s=SEC;$('#ttl').textContent=DOC.short+' · '+s.label;$('#sub').textContent=s.title;document.title='EDUNEST · '+DOC.short+' · '+s.title;$('#jump').hidden=true;
  $('#main').innerHTML=`<div class="wwrap">${s.instr?`<div class="instr"><b>${esc(s.label)}</b>${esc(s.instr)}</div>`:''}<div class="paper nd">${s.blocks.map(blockHTML).join('')}</div></div>`;
  watermark();foot();
}

/* ---------- writing: task, own attempt, model answer ---------- */
const wcount=t=>(String(t||'').trim().match(/\S+/g)||[]).length;
function renderWrite(){
  const s=SEC;$('#ttl').textContent=DOC.short+' · '+s.label;$('#sub').textContent=s.title;document.title='EDUNEST · '+DOC.short+' · '+s.title;$('#jump').hidden=true;
  const paras=a=>a.map(p=>`<p>${esc(p)}</p>`).join('');
  const head=(s.sit||s.mail)?`<div class="paper"><h2>${esc(s.title)}</h2>${s.sit?`<p class="wsit">${esc(s.sit)}</p>`:''}${s.mail?`<div class="mail">${paras(s.mail)}</div>`:''}</div>`:'';
  const ai=aiEnabled();
  const task=(t,i)=>`<div class="paper wt" data-t="${i}"><div class="wh"><span class="tag">${esc(t.tag)}</span><div class="wq">${esc(t.q)}</div></div>
    <textarea data-w="${i}" placeholder="Javobingizni shu yerga yozib ko‘ring…" aria-label="${esc(t.tag)} uchun javobingiz" autocapitalize="sentences" spellcheck="false"></textarea>
    <div class="wbar"><span class="wc" data-c="${i}">0 so‘z</span><span>Maqsad: ${t.lo===t.hi?t.lo:t.lo+'–'+t.hi} so‘z</span></div>
    ${ai?`<button class="aib" type="button" data-ai="${i}">${AI_ICON} AI bilan tekshirish</button><div data-ar="${i}"></div>`:''}
    ${t.m?`<button class="reveal" data-m="${i}">Namuna javobni ko‘rish</button><div data-mb="${i}"></div>`:''}</div>`;
  $('#main').innerHTML=`<div class="wwrap"><div class="instr"><b>${esc(s.label)}</b>${esc(s.instr)}</div>${head}${s.tasks.map(task).join('')}<p class="whint">${ai?'Yozganingiz shu qurilmada saqlanadi. «AI bilan tekshirish»ni bossangiz, matn tekshiruvga yuboriladi (ismingiz emas) va natijani ustozingiz ham ko‘radi.':'Yozganingiz faqat shu qurilmada saqlanadi, ustozga yuborilmaydi.'}</p></div>`;
  watermark();
  const model=i=>{const t=s.tasks[i];document.querySelector(`[data-mb="${i}"]`).innerHTML=`<div class="model"><div class="mh"><span>${esc(t.mk)}</span><span>${t.mw} so‘z</span></div>${paras(t.m)}</div>`;const b=document.querySelector(`[data-m="${i}"]`);if(b)b.remove()};
  const upd=i=>{const t=s.tasks[i],n=wcount((WR.t||{})[i]);const c=document.querySelector(`[data-c="${i}"]`);c.textContent=n+' so‘z';c.classList.toggle('in',n>=t.lo&&n<=t.hi)};
  document.querySelectorAll('textarea[data-w]').forEach(a=>{const i=a.dataset.w;a.value=(WR.t||{})[i]||'';upd(i);a.addEventListener('input',()=>{WR.t=WR.t||{};WR.t[i]=a.value;save();upd(i)})});
  document.querySelectorAll('[data-m]').forEach(b=>{const i=b.dataset.m;b.onclick=()=>{WR.m=WR.m||{};WR.m[i]=1;save();model(i)};if((WR.m||{})[i])model(i)});
  // AI check per task: type from the target length (1.1 ≈ 50 words, 1.2 = 120–150, Part 2 = 180–200)
  const aiTask=i=>{const t=s.tasks[i];const type=t.lo<100?'1.1':t.lo<170?'1.2':'2';
    return {type,task:[s.sit,(s.mail||[]).join('\n'),type==='2'?s.instr:'',t.q].filter(Boolean).join('\n\n')}};
  const again=b=>{b.classList.add('again');b.innerHTML=AI_ICON+' Tuzatib, qayta tekshirish'};
  const aOpts=i=>({onRewrite:()=>{const a=document.querySelector(`textarea[data-w="${i}"]`);a.scrollIntoView({behavior:'smooth',block:'center'});setTimeout(()=>a.focus({preventScroll:true}),350)},
    onAnother:()=>{location.hash='#d='+H.d+(H.a?'&a='+encodeURIComponent(H.a):'')},anotherLabel:'Boshqa savol'});
  document.querySelectorAll('[data-ai]').forEach(b=>{const i=b.dataset.ai,host=document.querySelector(`[data-ar="${i}"]`);
    const prev=(WR.ai||{})[i];if(prev&&prev.r){aiResult(host,prev.r,prev.x,aOpts(i));again(b)}
    b.onclick=async()=>{const text=((WR.t||{})[i]||'').trim();
      if(wcount(text)<10){host.innerHTML=`<div class="aierr" role="alert">${AI_ERR.short}</div>`;return}
      const q=aiTask(i);b.disabled=true;const stop=aiLoading(host);
      const j=await aiCheck(q.type,q.task,text,H.d+':'+SEC.id+':'+i);stop();b.disabled=false;
      if(!j||!j.ok){host.innerHTML=`<div class="aierr" role="alert">${esc(AI_ERR[j&&j.error]||AI_ERR.fail)}</div>`;return}
      WR.ai=WR.ai||{};WR.ai[i]={r:j.r,x:text,at:Date.now()};save();aiResult(host,j.r,text,aOpts(i));again(b);
      host.firstElementChild.scrollIntoView({behavior:'smooth',block:'start'})}});
  foot();
}

/* ---------- AI writing checker (Google Gemini through the EDUNEST script) ---------- */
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
const resBase=()=>({doc:H.d,aid:H.a||'',step:H.s!=null&&H.s!==''&&isFinite(+H.s)?+H.s:null});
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
  x.fillStyle='rgba(255,255,255,.8)';x.font=F(700,28);x.fillText('Taxminiy AI bahosi · rasmiy imtihon natijasi emas',80,1010);x.fillStyle='rgba(255,255,255,.55)';x.font=F(500,26);x.fillText('toxirovteacher.github.io/edunest-multilevel',80,1050);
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
/* ================= AI SPEAKING (same Gemini key, through the EDUNEST script) =================
 * Each answer is recorded with MediaRecorder, decoded and resampled to 16 kHz mono WAV in the browser,
 * then all answers of one part go to the script in one request. The audio is not stored anywhere. */
const SP_C=[['fluency','Ravonlik va izchillik','Ravonlik'],['vocabulary','Lug‘at boyligi','Lug‘at'],['grammar','Grammatika','Grammatika'],['pronunciation','Talaffuz','Talaffuz']];
const SP_P={
  '1.1':{n:'Part 1.1 · Suhbat',lv:'A2',d:'3 ta shaxsiy savol',t:'3 × 30 soniya',tip:['Har bir savolga 30 soniya beriladi — 2–3 gap bilan javob bering.','Javobingizga shaxsiy misol yoki sabab qo‘shing.','Hozirgi va o‘tgan zamonni tabiiy ishlating.']},
  '1.2':{n:'Part 1.2 · Taqqoslash',lv:'B1',d:'Ikki holatni taqqoslang, so‘ng 2 ta savol',t:'45 s + 2 × 30 s',tip:['Avval ikkala holatni tasvirlang, keyin o‘xshash va farqli tomonlarini ayting.','“whereas”, “on the other hand”, “both… and…” kabi bog‘lovchilarni ishlating.','O‘z fikringizni sabab bilan bildiring.']},
  '2':{n:'Part 2 · Monolog',lv:'B2',d:'Bitta mavzu, 3 ta savol',t:'1 daq tayyorgarlik · 2 daq nutq',tip:['1 daqiqa ichida har bir savol uchun 2–3 ta kalit so‘z o‘ylab qo‘ying.','Uchala savolga ham tartib bilan javob bering.','2 daqiqa davomida to‘xtamasdan gapirishga harakat qiling.']},
  '3':{n:'Part 3 · Munozara',lv:'C1',d:'Fikrni ikki tomondan muhokama qiling',t:'1 daq tayyorgarlik · 2 daq nutq',tip:['Jadvaldagi “tarafdor” va “qarshi” fikrlardan kamida ikkitadan foydalaning.','O‘z fikringizni aniq ayting va asoslang.','Xulosa bilan yakunlang.']}};
/* question bank: sp/bank.json (Part 1.1 questions by topic, Part 1.2 pairs with real photos in sp/, Parts 2 and 3).
 * Built from speaking/ by platform/build.py. A set is not repeated until the student has seen every set of that part. */
let SP_BANK=null;
async function spLoad(){if(SP_BANK)return SP_BANK;const r=await fetch('sp/bank.json',{cache:'no-cache'});if(!r.ok)throw new Error('bank');SP_BANK=await r.json();return SP_BANK}
function spPick(part){
  const B=SP_BANK,key=ST+'sp:seen:'+part,rnd=a=>a[Math.floor(Math.random()*a.length)],shuf=a=>a.map(x=>[Math.random(),x]).sort((p,q)=>p[0]-q[0]).map(x=>x[1]);
  let seen=[];try{seen=JSON.parse(ls(key)||'[]')}catch(e){}if(!Array.isArray(seen))seen=[];
  if(part==='1.1'){   // 3 questions from 3 different topics
    const all=[];Object.keys(B.p11).forEach(t=>B.p11[t].forEach((q,i)=>all.push({id:t+':'+i,t,q})));
    let fresh=all.filter(x=>seen.indexOf(x.id)<0);if(new Set(fresh.map(x=>x.t)).size<3){seen=[];fresh=all}
    const out=shuf([...new Set(fresh.map(x=>x.t))]).slice(0,3).map(t=>rnd(fresh.filter(x=>x.t===t)));
    lset(key,JSON.stringify(seen.concat(out.map(x=>x.id))));return out.map(x=>x.q)}
  const L=part==='1.2'?B.p12:part==='2'?B.p2:B.p3;
  let fresh=L.map(x=>x.id).filter(id=>seen.indexOf(id)<0);if(!fresh.length){seen=[];fresh=L.map(x=>x.id)}
  const id=rnd(fresh),x=L.find(y=>y.id===id);lset(key,JSON.stringify(seen.concat([id])));
  return part==='1.2'?{a:[x.a.img,x.a.t],b:[x.b.img,x.b.t],q1:x.q1,qs:x.qs}:part==='2'?{t:x.t,qs:x.qs}:{s:x.s,f:x.f,g:x.g}}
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
/* 06.12.2026 (his "students are complaining that the speaking AI is not working properly"): a phone locks its screen after 30-60 s
   without a touch, and a locked or hidden page loses its microphone, so long answers (Part 2, Part 3, the full mock) came out silent.
   While a part runs the screen is kept on (Screen Wake Lock: Chrome 84+, Safari 16.4+; taken again when the page comes back), and an
   answer recorded while the page was hidden is named before it is sent. */
let SPW=null,SPWon=false,SPhid=false;
function spWake(on){SPWon=on;if(!on){const l=SPW;SPW=null;try{if(l)l.release().catch(()=>{})}catch(e){}return}
  if(SPW||!navigator.wakeLock||document.hidden)return;
  try{navigator.wakeLock.request('screen').then(l=>{if(!SPWon||SPW){l.release().catch(()=>{});return}SPW=l;l.addEventListener('release',()=>{if(SPW===l)SPW=null})}).catch(()=>{})}catch(e){}}
document.addEventListener('visibilitychange',()=>{if(document.hidden)SPhid=true;else if(SPWon)spWake(true)});
addEventListener('pagehide',()=>spWake(false));
/* 02.12.2026 (his iPhone report: "one of the common problems among my students who are using their iphone, ios 26"): an iPhone or
   iPad has no 🔒 button for a site's microphone, and iOS 26 can keep the microphone blocked after an audio-system reset until the
   browser is closed (WebKit bug 319706). There the red box gives the steps that work + the error code; elsewhere the old text. */
/* 19.12.2026 (his "go go"; the IELTS iPhone fix of 16.12): iPhone/iPad, once per phone: before the first "Allow?" the student learns
   to press «Allow», and in Safari how to stop it asking every time. «Tushunarli» starts as the Start button would. Android and
   computers: nothing changes. */
function spTip(b){if(!spIOS()||ls(ST+'mictip')==='1')return false;
  const ua=navigator.userAgent||'',saf=/Safari\//.test(ua)&&!/CriOS|FxiOS|EdgiOS/.test(ua);b.disabled=false;
  $('#smsg').innerHTML=`<div class="sptip" role="note"><b>🎙️ Mikrofon</b><p>Boshlaganingizda telefon mikrofonga ruxsat so‘raydi: <b>«Allow»</b>ni bosing.</p>${saf?'<p>Har safar so‘ramasligi uchun bir marta sozlang: Settings → Apps → Safari → Microphone → <b>«Allow»</b> (eski iOS’da: Settings → Safari → Microphone).</p>':''}<button class="aib" type="button" id="stipok">Tushunarli</button></div>`;
  $('#stipok').onclick=()=>{lset(ST+'mictip','1');$('#smsg').innerHTML='';b.click()};return true}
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
  catch(e){clearTimeout(tm);const f=await spSaved(part,items);return f?{ok:true,r:f}:{ok:false,error:'net'}}finally{clearTimeout(tm)}
}
/* 06.12.2026: a 2-5 MB upload on a phone network can lose the answer although the server marked and saved the part. Then the
   history is asked once for this very attempt (the same part, the same questions and the same seconds) and its result is shown. */
async function spSaved(part,items){
  try{const ctl=new AbortController(),t=setTimeout(()=>ctl.abort(),20000),n=s=>String(s||'').replace(/\s+/g,' ').trim().slice(0,600);
    const j=await (await fetch(CLOUD_URL+'?action=aihist&id='+encodeURIComponent(SESSION.id)+'&t='+encodeURIComponent(SESSION.t),{signal:ctl.signal})).json();clearTimeout(t);
    const want=items.map(it=>n(it.q)).join('\n'),secs=items.map(it=>Math.max(0,Math.min(300,Math.round(+it.sec||0)))).join(',');
    const c=j&&j.ok&&(j.checks||[]).find(c=>c.type==='S'+part&&c.r&&Array.isArray(c.r.qs)&&c.r.qs.map(n).join('\n')===want&&(c.r.secs||[]).join(',')===secs&&Math.abs(Date.now()-c.at)<6*3600000);
    return c?c.r:null}catch(e){return null}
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
    <p class="note">Bu AI bahosi — taxminiy, rasmiy imtihon natijasi emas. Ovozingiz EDUNEST’da saqlanmaydi; matn (transkript) va natija saqlanadi va ustozingizga ko‘rinadi.</p></div>`;
  host.querySelectorAll('mark[data-mi]').forEach(mk=>mk.onclick=()=>{});
  const tg=host.querySelector('.tgl');if(tg)tg.onclick=()=>{tg.nextElementSibling.hidden=false;tg.remove()};
  const sb=host.querySelector('.ashare');sb.onclick=async()=>{sb.disabled=true;try{await aiShare(r,{kind:'AI Speaking',title:P.n,big:r.pct,unit:'%',crit:SP_C})}finally{sb.disabled=false}};
  const a=host.querySelector('.aredo');if(a)a.onclick=opts.onAgain;const b=host.querySelector('.anext');if(b)b.onclick=opts.onOther;
}
const aiNormTxt=s=>String(s||'').toLowerCase().replace(/\s+/g,' ').trim();
function speakPage(){
  $('#ttl').textContent='AI Speaking yordamchi';$('#sub').textContent='Multi-Level · Speaking tekshiruvi';document.title='EDUNEST · AI Speaking yordamchi';
  $('#back').textContent='← Bosh sahifa';$('#back').href='./#/me';$('#jump').hidden=true;$('#foot').hidden=true;
  const M=$('#main');let run=null;   // run = {part, set, steps, i, ans[], rec, timer, stopped}
  const stopRun=()=>{spWake(false);if(!run)return;run.stopped=true;clearInterval(run.timer);try{speechSynthesis.cancel()}catch(e){}if(run.rec)run.rec.stop().catch(()=>{});spMicOff()};
  const pick=()=>{stopRun();run=null;
    M.innerHTML=`<div class="aip"><div class="aihero sp"><h1>AI Speaking yordamchi</h1><p>Imtihondagidek gapiring — AI ovozingizni tinglaydi, transkript qiladi, 4 mezon bo‘yicha baholaydi va har bir xatoni o‘zbekcha tushuntiradi.</p>
      <div class="feat"><span>Savollar ovozli o‘qiladi</span><span>Tayyorgarlik va javob taymeri</span><span>Transkript + xatolar</span><span>Namuna javoblar</span></div></div>
      <details class="namuna" id="snam"><summary>🎙️ Namuna: javobni rivojlantirish</summary><div class="nmb">
        <p class="nmk">Misol uchun yozilgan transkript (haqiqiy o‘quvchi javobi emas). Bu yerda hech narsa yozib olinmaydi va AI chaqirilmaydi.</p>
        <div class="nmr bad"><span class="nml">Qisqa</span><p lang="en">I prefer the bus. It is cheap.</p></div>
        <div class="nmr good"><span class="nml">Rivoj­langan</span><p lang="en">I prefer the bus <mark>because it is cheap and I can use the travel time well</mark>. <mark>For example, every morning I read my English notes on the bus, so the trip to school is never wasted.</mark></p></div>
        <p class="nmw">Birinchi belgilangan qism — <b>sabab</b> (<span lang="en">because…</span>), ikkinchisi — <b>shaxsiy misol</b> (<span lang="en">For example…</span>). Shunday qilib 2 ta qisqa gap to‘liq javobga aylanadi.</p>
        <p class="nmt"><b>Endi siz:</b> o‘zingizdan bitta misol qo‘shing — avtobusda nima qilasiz yoki boshqa transportni nega tanlaysiz?</p></div></details>
      <button type="button" class="spmock" id="smock"><span class="tyh"><i class="tyl">A2 → C1</i><em>≈ 12 daqiqa · 8 ta javob</em></span><b>🎓 To‘liq mock imtihon</b><small>4 qism ketma-ket, xuddi imtihondagidek: savollar ovozli o‘qiladi, tayyorgarlik va javob vaqti avtomatik. Oxirida umumiy ball va har bir qism tahlili.</small></button>
      <div class="spparts">${['1.1','1.2','2','3'].map(k=>`<button type="button" class="sppart" data-p="${k}"><span class="tyh"><i class="tyl">${SP_P[k].lv}</i><em>${SP_P[k].t}</em></span><b>${SP_P[k].n}</b><small>${SP_P[k].d}</small></button>`).join('')}</div>
      <div class="aistep" id="shs" hidden><h2>Mening natijalarim <small class="muted2">· taxminiy AI baholari</small></h2><div id="sres"></div><div class="aihist" id="smk"></div><div class="aihist" id="shl"></div></div>
      <p class="whint">Mikrofon kerak. Ovoz faqat javob paytida yozib olinadi. Ovozingiz EDUNEST’da saqlanmaydi — u faqat baholash uchun Google Gemini AI’ga yuboriladi. Matn (transkript) va natija saqlanadi va ustozingizga ko‘rinadi. Natija — taxminiy AI bahosi, rasmiy imtihon natijasi emas.</p></div>`;
    document.querySelectorAll('[data-p]').forEach(b=>b.onclick=()=>intro(b.dataset.p));$('#smock').onclick=mockIntro;mockList();hist()};
  const bankErr=()=>{M.innerHTML=`<div class="aip"><div class="aistep"><div class="aierr" role="alert">Savollar yuklanmadi. Internetni tekshirib, sahifani yangilang.</div><button class="spback" type="button" id="sbk">← Orqaga</button></div></div>`;$('#sbk').onclick=pick};
  const intro=async part=>{stopRun();try{await spLoad()}catch(e){bankErr();return}const set=spPick(part);spPreload(set);
    run={part,set,steps:spSteps(part,set),i:0,ans:[]};const P=SP_P[part];
    M.innerHTML=`<div class="aip"><div class="aistep"><h2>${esc(P.n)} <i class="tyl">${P.lv}</i></h2><div class="sptips">${P.tip.map(t=>`<p>› ${esc(t)}</p>`).join('')}</div>
      <p class="sub2">${esc(P.t)}. Savollar ovoz bilan o‘qiladi, so‘ng signal chalinadi va yozib olish boshlanadi. Tinch joyda bo‘ling. Javob paytida telefonni qulflamang va boshqa ilovaga o‘tmang — aks holda ovoz yozilmaydi.</p>
      <p class="aidisc">Ovoz faqat javob paytida yozib olinadi. Ovozingiz EDUNEST’da saqlanmaydi — u faqat baholash uchun Google Gemini AI’ga yuboriladi. Matn (transkript) va natija saqlanadi va ustozingizga ko‘rinadi. Natija — taxminiy AI bahosi, rasmiy imtihon natijasi emas.</p><button class="aib" type="button" id="sgo">🎙️ Boshlash</button><button class="spback" type="button" id="sbk">← Boshqa qismni tanlash</button><div id="smsg"></div></div></div>`;
    $('#sbk').onclick=pick;$('#sgo').onclick=async()=>{const b=$('#sgo');b.disabled=true;
      try{if(!navigator.mediaDevices||!window.MediaRecorder)throw new Error('nosupport');if(spTip(b))return;await spMic();step()}
      catch(e){b.disabled=false;$('#smsg').innerHTML=`<div class="aierr" role="alert">${e&&e.message==='nosupport'?'Bu brauzer ovoz yozishni qo‘llab-quvvatlamaydi. Chrome yoki Safari’ning yangi versiyasini oching.':spMicErr(e)}</div>`}}};
  const frame=(phase,big,sub,btn)=>{const s=run.steps[run.i];
    M.innerHTML=`<div class="aip"><div class="spbar">${run.steps.map((_,j)=>`<i class="${j<run.i?'ok':j===run.i?'on':''}"></i>`).join('')}</div>
      <div class="aistep"><small class="spk">${run.mock?'To‘liq mock · ':''}${esc(SP_P[run.part].n)} · ${run.steps.length>1?`savol ${run.i+1} / ${run.steps.length}`:'monolog'}</small>
        ${run.part==='1.1'||run.i>0?`<h2 class="spqq">${esc(run.part==='1.2'&&run.i===0?'':s.q)}</h2>`:''}${run.part!=='1.1'&&run.i===0?spCard(run.part,run.set):''}${run.part==='1.2'&&run.i===0?`<h2 class="spqq">${esc(s.h||s.q)}</h2>`:''}</div>
      <div class="spclock ${phase}"><div class="ring"><b>${big}</b></div><p>${sub}</p>${btn||''}</div>
      ${run.ans.length?`<div class="aistep sprec"><h2>Yozib olinganlar</h2>${run.ans.map((a,j)=>`<div class="sprow"><em>Q${j+1}</em><audio controls preload="none" src="${a.url}"></audio><span>${Math.round(a.sec)} s</span></div>`).join('')}</div>`:''}
      <button class="spback" type="button" id="scx">Bekor qilish</button></div>`;
    $('#scx').onclick=()=>{if(confirm('Bu qism bekor qilinsinmi? Yozilganlar o‘chadi.'))pick()}};
  const count=(sec,onTick,onEnd)=>new Promise(res=>{let t=sec;onTick(t);run.timer=setInterval(()=>{if(run.stopped){clearInterval(run.timer);return}t--;onTick(t);if(t<=0){clearInterval(run.timer);res()}},1000);run.skip=()=>{clearInterval(run.timer);res()}});
  const step=async()=>{if(!run||run.stopped)return;const s=run.steps[run.i],me=run;spWake(true);
    frame('say','🔊','Savol o‘qilmoqda…');await spSay(s.say);if(me.stopped)return;
  if(spIOS()){await spMic().catch(()=>{});if(me.stopped){if(!run||run.stopped)spMicOff();return}}   // iOS 27: the microphone again, see spMic
    const tick=u=>t=>{const b=document.querySelector('.spclock .ring b');if(b&&!me.stopped)b.textContent=t+u};
    frame('prep',s.prep,s.prep>=30?'Tayyorlaning — kalit so‘zlarni o‘ylang':'Tayyorlaning…',s.prep>=30?'<button type="button" class="spgo" id="sskip">Tayyorman — boshlash</button>':'');
    const pc=count(s.prep,tick(''));const k1=$('#sskip');if(k1)k1.onclick=()=>run.skip();await pc;if(me.stopped)return;
    spBeep();try{run.rec=spRec(await spMic());SPhid=document.hidden}catch(e){frame('err','!','Mikrofon ishlamayapti. Ruxsatni tekshiring.');return}
    frame('rec',s.rec+'s','<span class="dot"></span> Yozib olinmoqda…','<button type="button" class="spstop" id="sstop">Javobni tugatish</button>');
    const rc=count(s.rec,tick('s'));const k2=$('#sstop');if(k2)k2.onclick=()=>run.skip();await rc;if(me.stopped)return;
    const out=await run.rec.stop(),hid=SPhid;run.rec=null;frame('save','…','Saqlanmoqda…');
    let w=null;try{w=await spWav(out.blob)}catch(e){w=null}if(me.stopped)return;
    run.ans.push(w?{b64:w.b64,sec:w.sec,rms:w.rms,url:w.url,hid}:{b64:'',sec:0,rms:0,url:'',hid});run.i++;
    if(run.i<run.steps.length)step();else if(run.mock)mockNext();else review()};
  const review=()=>{spMicOff();spWake(false);const quiet=run.ans.map((a,j)=>(!a.b64||a.rms<.004||a.sec<2)?j+1:0).filter(Boolean),hid=run.ans.map((a,j)=>a.hid&&quiet.indexOf(j+1)<0?j+1:0).filter(Boolean);
    M.innerHTML=`<div class="aip"><div class="spbar">${run.steps.map(()=>'<i class="ok"></i>').join('')}</div><div class="aistep"><h2>✅ Hammasi yozib olindi</h2>
      ${run.ans.map((a,j)=>`<div class="sprow"><em>Q${j+1}</em>${a.url?`<audio controls preload="none" src="${a.url}"></audio>`:''}<span>${Math.round(a.sec)} s</span></div>`).join('')}
      ${quiet.length?`<div class="aierr" role="alert">${quiet.map(n=>'Q'+n).join(', ')} — ovozingiz deyarli eshitilmadi. Qayta yozib olishni tavsiya qilamiz.</div>`:''}
      ${hid.length?`<div class="aierr" role="alert">${hid.map(n=>'Q'+n).join(', ')} — yozib olish paytida ekran o‘chdi yoki boshqa ilovaga o‘tildi, javob to‘liq yozilmagan bo‘lishi mumkin. Yozuvni tinglab ko‘ring; kerak bo‘lsa, qayta yozib oling.</div>`:''}
      <button class="aib" type="button" id="sgr">${AI_ICON} AI bilan baholash</button><button class="spback" type="button" id="sre">↻ Qayta yozib olish</button><div id="sout"></div></div></div>`;
    $('#sre').onclick=()=>{const p=run.part,st=run.set;run={part:p,set:st,steps:spSteps(p,st),i:0,ans:[]};spMic().then(step).catch(()=>intro(p))};
    $('#sgr').onclick=async()=>{const b=$('#sgr'),host=$('#sout');b.disabled=true;$('#sre').hidden=true;
      const stop=aiLoading(host);host.querySelector('b').textContent='Ovozingiz tinglanmoqda…';
      const j=await aiSpeak(run.part,run.steps.map((s,k)=>({q:s.q,a:run.ans[k].b64,sec:Math.round(run.ans[k].sec)})));stop();
      if(!j||!j.ok){b.disabled=false;$('#sre').hidden=false;host.innerHTML=`<div class="aierr" role="alert">${esc(AI_ERR[j&&j.error]||AI_ERR.fail)}</div>`;return}
      const p=run.part,urls=run.ans.map(a=>a.url);M.innerHTML='<div class="aip"><div id="sfin"></div></div>';
      spResult($('#sfin'),j.r,{urls,onAgain:()=>intro(p),onOther:pick});scrollTo({top:0})}};
  async function hist(){
    try{const ctl=new AbortController();setTimeout(()=>ctl.abort(),20000);
      const j=await (await fetch(CLOUD_URL+'?action=aihist&id='+encodeURIComponent(SESSION.id)+'&t='+encodeURIComponent(SESSION.t),{signal:ctl.signal})).json();
      if(!j||!j.ok||!$('#shl'))return;
      if(!j.on)$('#sres').innerHTML=`<div class="aierr" role="alert">${AI_ERR.off}</div>`;
      const C=j.checks.filter(c=>/^S/.test(c.type)&&c.r);if(!C.length){if(!j.on)$('#shs').hidden=false;return}$('#shs').hidden=false;
      $('#shl').innerHTML=C.map((c,i)=>`<button type="button" data-h="${i}"><span class="hl" style="background:${lvColor(c.level)}">${esc(lvShort(c.level))}</span><span class="hx"><b>${esc((SP_P[c.type.slice(1)]||{n:c.type}).n)} · ${c.r.pct}%</b><small>${esc(new Date(c.at).toLocaleString())} · ${c.words} so‘z</small></span></button>`).join('');
      document.querySelectorAll('#shl [data-h]').forEach(b=>b.onclick=()=>{const c=C[+b.dataset.h];M.innerHTML='<div class="aip"><div id="sfin"></div></div>';spResult($('#sfin'),c.r,{onAgain:()=>intro(c.type.slice(1)),onOther:pick});scrollTo({top:0})});
    }catch(e){}
  }
  /* ---------- full mock: Part 1.1 → 1.2 → 2 → 3 in one go, like the real exam; graded part by part at the end ---------- */
  let mock=null;
  const mockIntro=async()=>{stopRun();try{await spLoad()}catch(e){bankErr();return}
    const parts=['1.1','1.2','2','3'].map(p=>({part:p,set:spPick(p)}));spPreload(parts[1].set);
    M.innerHTML=`<div class="aip"><div class="aistep"><h2>🎓 To‘liq mock imtihon</h2><div class="sptips">
      <p>› 4 qism ketma-ket: Part 1.1 → 1.2 → 2 → 3, xuddi haqiqiy imtihondagidek.</p><p>› Savollar ovoz bilan o‘qiladi, signaldan keyin javob yozib olinadi. Vaqt tugasa, keyingi savol avtomatik boshlanadi.</p>
      <p>› Imtihon orasida to‘xtab qolmang — tinch joyda, mikrofonni tekshirib boshlang. Telefonni qulflamang va boshqa ilovaga o‘tmang — aks holda ovoz yozilmaydi.</p><p>› Oxirida AI 4 qismni ham tekshiradi: umumiy ball (75 dan), daraja va har bir qism tahlili.</p></div>
      <p class="sub2">Taxminan 12 daqiqa · 8 ta javob · har safar yangi savollar</p>
      <p class="aidisc">Ovoz faqat javob paytida yozib olinadi. Ovozingiz EDUNEST’da saqlanmaydi — u faqat baholash uchun Google Gemini AI’ga yuboriladi. Matn (transkript) va natija saqlanadi va ustozingizga ko‘rinadi. Natija — taxminiy AI bahosi, rasmiy imtihon natijasi emas.</p><button class="aib" type="button" id="mgo">🎙️ Imtihonni boshlash</button><button class="spback" type="button" id="sbk">← Orqaga</button><div id="smsg"></div></div></div>`;
    $('#sbk').onclick=pick;$('#mgo').onclick=async()=>{const b=$('#mgo');b.disabled=true;
      try{if(!navigator.mediaDevices||!window.MediaRecorder)throw new Error('nosupport');if(spTip(b))return;await spMic();mock={parts,k:0,done:[],res:{}};mockPart()}
      catch(e){b.disabled=false;$('#smsg').innerHTML=`<div class="aierr" role="alert">${e&&e.message==='nosupport'?'Bu brauzer ovoz yozishni qo‘llab-quvvatlamaydi. Chrome yoki Safari’ning yangi versiyasini oching.':spMicErr(e)}</div>`}}};
  const mockBar=()=>`<div class="spbar">${mock.parts.map((_,j)=>`<i class="${j<mock.k?'ok':j===mock.k?'on':''}"></i>`).join('')}</div>`;
  const mockPart=async()=>{const p=mock.parts[mock.k],me={part:p.part,set:p.set,steps:spSteps(p.part,p.set),i:0,ans:[],mock:true};run=me;
    M.innerHTML=`<div class="aip">${mockBar()}<div class="aistep spnext"><small class="spk">To‘liq mock · ${mock.k+1} / 4</small><h2>${esc(SP_P[p.part].n)}</h2><p class="sub2">${esc(SP_P[p.part].t)}</p></div>
      <button class="spback" type="button" id="scx">Imtihonni bekor qilish</button></div>`;
    $('#scx').onclick=()=>{if(confirm('Mock imtihon bekor qilinsinmi? Yozilganlar o‘chadi.'))pick()};
    await spSay(['Part one point one.','Part one point two.','Part two.','Part three.'][mock.k]);await new Promise(r=>setTimeout(r,1200));
    if(me.stopped||run!==me)return;step()};
  const mockNext=()=>{mock.done.push({part:run.part,set:run.set,steps:run.steps,ans:run.ans});mock.k++;if(mock.k<mock.parts.length)mockPart();else mockReview()};
  const mockReview=()=>{spMicOff();spWake(false);
    const quiet=[],hid=[];mock.done.forEach(d=>d.ans.forEach((a,j)=>{if(!a.b64||a.rms<.004||a.sec<2)quiet.push(d.part+' Q'+(j+1));else if(a.hid)hid.push(d.part+' Q'+(j+1))}));
    M.innerHTML=`<div class="aip"><div class="spbar">${mock.parts.map(()=>'<i class="ok"></i>').join('')}</div><div class="aistep"><h2>✅ Imtihon tugadi — hammasi yozib olindi</h2>
      ${mock.done.map(d=>`<small class="spk" style="margin-top:12px">${esc(SP_P[d.part].n)}</small>${d.ans.map((a,j)=>`<div class="sprow"><em>Q${j+1}</em>${a.url?`<audio controls preload="none" src="${a.url}"></audio>`:''}<span>${Math.round(a.sec)} s</span></div>`).join('')}`).join('')}
      ${quiet.length?`<div class="aierr" role="alert">${quiet.join(', ')} — ovozingiz deyarli eshitilmadi. Shu qismlar past baholanishi mumkin.</div>`:''}
      ${hid.length?`<div class="aierr" role="alert">${hid.join(', ')} — yozib olish paytida ekran o‘chdi yoki boshqa ilovaga o‘tildi, javob to‘liq yozilmagan bo‘lishi mumkin.</div>`:''}
      <button class="aib" type="button" id="mgr">${AI_ICON} AI bilan baholash (4 qism)</button><button class="spback" type="button" id="mre">↻ Yangi savollar bilan qaytadan</button><div id="sout"></div></div></div>`;
    $('#mre').onclick=()=>{if(confirm('Yozilganlar o‘chadi. Yangi mock boshlansinmi?'))mockIntro()};$('#mgr').onclick=mockGrade};
  /* 06.12.2026 (his "students ... are not getting a full score, they are getting part by part"): since 30.11 about half of the full
     mocks stopped after 1-3 marked parts, because one busy part ended the grading with an error. Now one progress line for the whole
     mock; a part that fails with busy / net / fail is tried again by itself (after 10 s, then 25 s), the other parts go on; the result
     is one overall score when all 4 are in, and it is kept on this device ("Mening natijalarim"). */
  const SP_AGAIN=/^(busy|net|fail)$/;
  const mockGrade=async()=>{const b=$('#mgr'),host=$('#sout');b.disabled=true;$('#mre').hidden=true;
    const N=mock.done.length,ready=()=>mock.done.filter(d=>mock.res[d.part]).length;
    aiLoading(host)();const lb=host.querySelector('b'),sp=host.querySelector('span');
    const say=()=>{lb.textContent=`To‘liq mock tekshirilmoqda — ${ready()} / ${N} qism tayyor`};say();
    if(sp)sp.textContent='Umumiy ball 4 qism ham tekshirilganda bir marta chiqadi. Odatda 1–4 daqiqa. Sahifani yopmang.';
    let err=null,stopAll=false;
    for(const d of mock.done){if(mock.res[d.part])continue;if(stopAll)break;
      for(let k=0;k<3&&!mock.res[d.part];k++){
        if(k){const w=k===1?10:25;lb.textContent=`AI band — ${w} soniyadan keyin qayta urinamiz (${ready()} / ${N} qism tayyor)`;await new Promise(r=>setTimeout(r,w*1000));say()}
        const j=await aiSpeak(d.part,d.steps.map((s,q)=>({q:s.q,a:d.ans[q].b64,sec:Math.round(d.ans[q].sec)})));
        if(j&&j.ok){mock.res[d.part]=j.r;say()}else{err=(j&&j.error)||'fail';if(!SP_AGAIN.test(err)){stopAll=true;break}}}}
    if(ready()===N){mockSave();mockResult();return}
    b.disabled=false;b.innerHTML=AI_ICON+' Qolgan qismlarni tekshirish';
    host.innerHTML=`<div class="aierr" role="alert">${ready()} / ${N} qism tekshirildi. ${esc(AI_ERR[err]||AI_ERR.fail)} Umumiy ball 4 qism ham tekshirilganda chiqadi: tekshirilgan qismlar va yozuvlaringiz saqlanib qoldi — «Qolgan qismlarni tekshirish»ni bosing.</div>`};
  /* the overall result of a graded mock, kept on this device (the last 5): {at, parts:[{part, r}]} */
  const MKK=ST+'spmock:'+UID,mockSaved=()=>{try{const a=JSON.parse(ls(MKK)||'[]');return Array.isArray(a)?a.filter(m=>m&&Array.isArray(m.parts)&&m.parts.length===4&&m.parts.every(p=>p&&p.r)):[]}catch(e){return []}};
  const mockAvg=parts=>{const s=parts.reduce((a,p)=>a+(+p.r.score75||0),0);return Math.round(s/parts.length)};
  const mockLv=avg=>avg>=65?'C1':avg>=51?'B2':avg>=38?'B1':'B1 dan past';
  const mockSave=()=>{const rec={at:Date.now(),parts:mock.done.map(d=>({part:d.part,r:mock.res[d.part]}))};let a=[rec].concat(mockSaved()).slice(0,5);
    for(;a.length;a=a.slice(0,a.length-1)){try{lset(MKK,JSON.stringify(a));if(ls(MKK))return}catch(e){}}};
  const mockList=()=>{const host=$('#smk');if(!host)return;const A=mockSaved();if(!A.length){host.innerHTML='';return}$('#shs').hidden=false;
    host.innerHTML=A.map((m,i)=>{const avg=mockAvg(m.parts),lv=mockLv(avg);return `<button type="button" data-mk="${i}"><span class="hl" style="background:${lvColor(lv)}">${esc(lvShort(lv))}</span><span class="hx"><b>🎓 To‘liq mock · ${avg}/75</b><small>${esc(new Date(m.at).toLocaleString())} · 4 qism · shu qurilmada</small></span></button>`}).join('');
    host.querySelectorAll('[data-mk]').forEach(b=>b.onclick=()=>{const m=A[+b.dataset.mk];stopRun();
      mock={parts:m.parts.map(p=>({part:p.part})),k:4,done:m.parts.map(p=>({part:p.part,ans:[]})),res:Object.fromEntries(m.parts.map(p=>[p.part,p.r]))};mockResult()})};
  const mockResult=()=>{const R=mock.done.map(d=>mock.res[d.part]),n=R.length,sum=f=>R.reduce((s,r)=>s+(+f(r)||0),0);
    const avg=Math.round(sum(r=>r.score75)/n),lv=mockLv(avg),sc={};SP_C.forEach(([k])=>sc[k]=Math.round(sum(r=>(r.scores||{})[k])/n*10)/10);
    M.innerHTML=`<div class="aip"><div class="air sp"><div class="hd2" style="--lc:${lvColor(lv)}"><div class="hdl"><small>TO‘LIQ MOCK · TAXMINIY UMUMIY BAHO</small>
        <div class="big"><b>${avg}</b><span>/75</span></div><span class="lvp">Daraja: ${esc(lv)}</span><div class="pbar"><i style="width:${Math.round(avg/75*100)}%"></i></div>
        <p>4 qism o‘rtachasi · ${sum(r=>r.words)} so‘z aytildi</p></div>${aiRadar({scores:sc},SP_C)}</div>
      <div class="sec"><h4>Qismlar bo‘yicha</h4><div class="mkparts">${mock.done.map((d,i)=>`<button type="button" class="mkp" data-i="${i}"><span class="hl" style="background:${lvColor(R[i].level)}">${esc(lvShort(R[i].level))}</span><span><b>${esc(SP_P[d.part].n)}</b><small>${R[i].score75}/75 · ${R[i].pct}%</small></span><em>Batafsil →</em></button>`).join('')}</div></div>
      <div class="sec acts"><button type="button" class="aredo" id="mnew">Yangi mock</button><button type="button" class="anext" id="mback">Bosh menyu</button></div>
      <p class="note">Bu AI bahosi — taxminiy (4 qism ballarining o‘rtachasi), rasmiy imtihon natijasi emas. Ovozingiz EDUNEST’da saqlanmaydi; har bir qismning transkripti va natijasi saqlanadi va ustozingizga ko‘rinadi.</p></div></div>`;
    $('#mnew').onclick=mockIntro;$('#mback').onclick=pick;
    document.querySelectorAll('.mkp').forEach(b=>b.onclick=()=>{const d=mock.done[+b.dataset.i];
      M.innerHTML='<div class="aip"><button class="spback" type="button" id="mres" style="margin:0 0 10px">← Umumiy natija</button><div id="sfin"></div></div>';$('#mres').onclick=mockResult;
      spResult($('#sfin'),mock.res[d.part],{urls:d.ans.map(a=>a.url)});scrollTo({top:0})});
    scrollTo({top:0})};
  pick();
}
/* progress from the student's last checks: average level, weakest criterion, trend, most repeated error types */
function aiInsights(C){
  const ok=C.filter(c=>c.r&&c.r.scores);if(!ok.length)return '';
  const avg=Math.round(ok.reduce((s,c)=>s+(c.score||0),0)/ok.length);const lv=avg>=65?'C1':avg>=51?'B2':avg>=38?'B1':'B1 dan past';
  const crit=AI_C.map(([k,n])=>{const w=ok.filter(c=>k in c.r.scores);return [n,w.length?w.reduce((s,c)=>s+(c.r.scores[k]||0),0)/w.length:99]}).sort((a,b)=>a[1]-b[1])[0];
  const d=ok.length>1?ok[0].score-ok[1].score:null;
  const cnt={};ok.forEach(c=>(c.r.mistakes||[]).forEach(m=>{if(m.kind!=='tip')cnt[m.type]=(cnt[m.type]||0)+1}));
  const top=Object.entries(cnt).sort((a,b)=>b[1]-a[1]).slice(0,3);
  return `<div class="aiins"><div><small>O‘rtacha</small><b>${esc(lvShort(lv))} · ${avg}/75</b><em>${ok.length} ta tekshiruv</em></div>
    <div><small>Eng zaif mezon</small><b>${esc(crit[0])}</b><em>o‘rtacha ${crit[1].toFixed(1)}/10</em></div>
    <div><small>Oxirgi natija</small><b>${aiPts(ok[0].r)}</b><em>${d==null?'birinchi tekshiruv':d>0?'▲ +'+d+' oldingisidan':d<0?'▼ '+d+' oldingisidan':'oldingisi bilan teng'}</em></div></div>
    ${top.length?`<p class="sub2" style="margin:0 0 6px">Ko‘p takrorlanadigan xatolaringiz — shularga e’tibor bering:</p><ul class="aitop">${top.map(([t,n])=>`<li>${esc(AI_MT[t]||t)} × ${n}</li>`).join('')}</ul>`:''}`;
}
function aiPage(){
  $('#ttl').textContent='AI Writing yordamchi';$('#sub').textContent='Multi-Level · Writing tekshiruvi';document.title='EDUNEST · AI Writing yordamchi';
  $('#back').textContent='← Bosh sahifa';$('#back').href='./#/me';$('#jump').hidden=true;$('#foot').hidden=true;
  const K=ST+'ai:'+UID;let D={};try{D=JSON.parse(ls(K)||'{}')}catch(e){}if(!AI_T[D.type])D.type='1.2';
  // a draft that was already checked is not brought back: the student starts clean (the result stays in "Mening natijalarim")
  if(D.lc&&String(D.text||'').trim()===D.lc){D.task='';D.text='';D.lc=''}
  const sv=()=>lset(K,JSON.stringify({type:D.type,task:D.task||'',text:D.text||'',lc:D.lc||''}));
  const clearAll=()=>{tk.value=tx.value='';D.task=D.text=D.lc='';sv();upd();host.innerHTML='';go.classList.remove('again');go.innerHTML=AI_ICON+' AI bilan tekshirish';tk.focus()};
  const desc={'1.1':'Do‘stga norasmiy xat · ~50 so‘z','1.2':'Rasmiy xat · 120–150 so‘z','2':'Esse / fikr bildirish · 180–200 so‘z'};
  const opts={onRewrite:()=>{tx.scrollIntoView({behavior:'smooth',block:'center'});setTimeout(()=>tx.focus({preventScroll:true}),350)},
    onAnother:()=>{clearAll();scrollTo({top:0,behavior:'smooth'})},
    anotherLabel:'Yangi topshiriq'};
  $('#main').innerHTML=`<div class="aip">
    <div class="aihero"><h1>AI Writing yordamchi</h1><p>Xat yoki esseingizni yozing — AI uni Multi-Level mezonlari bo‘yicha tekshiradi, har bir xatoni o‘zbekcha tushuntiradi va yaxshilangan variantini ko‘rsatadi.</p>
      <div class="feat"><span>Imtihon ballari: 15 · 20 · 40</span><span>5 mezon</span><span>Taxminiy daraja: B1 · B2 · C1</span><span>Xatolar + tushuntirish</span><span>Yaxshilangan variant</span></div></div>
    <details class="namuna" id="anam"><summary>📝 Namuna: so‘rovni xushmuomala yozish</summary><div class="nmb">
      <p class="nmk">Tayyor misol — bu yerda hech narsa yuborilmaydi va AI chaqirilmaydi.</p>
      <div class="nmr bad"><span class="nml">Oldin</span><p lang="en"><del>I want that you send me the timetable.</del></p></div>
      <div class="nmr good"><span class="nml">Keyin</span><p lang="en"><ins>Could you send me the timetable?</ins></p></div>
      <p class="nmw">Nega yaxshiroq: <span lang="en">«I want that you…»</span> ingliz tilida noto‘g‘ri tuzilma va buyruqdek eshitiladi. <span lang="en">«Could you…?»</span> — xushmuomala so‘rov, rasmiy xatda ham, norasmiy xatda ham mos.</p>
      <p class="nmt"><b>Endi siz:</b> <span lang="en">«Send me the price list.»</span> so‘rovini xushmuomala qilib qayta yozing.</p></div></details>
    <div class="aistep"><h2><i>1</i>Topshiriq turi</h2><div class="aitypes">${['1.1','1.2','2'].map(k=>`<button type="button" data-ty="${k}" aria-pressed="${D.type===k}"><span class="tyh"><i class="tyl">${AI_T[k].lv}</i><em>${AI_T[k].max} ball</em></span><b>${k==='2'?'Part 2':'Task '+k}</b><small>${desc[k]}</small></button>`).join('')}</div></div>
    <div class="aistep"><h2><i>2</i>Topshiriq matni</h2><textarea class="tsk" id="atk" placeholder="Savolni yoki vaziyatni shu yerga yozing (masalan, kelgan xat va savol). AI javobingiz topshiriqqa mosligini shunga qarab tekshiradi."></textarea></div>
    <div class="aistep"><h2><i>3</i>Sizning javobingiz</h2><textarea class="ans" id="atx" placeholder="Javobingizni ingliz tilida yozing…" autocapitalize="sentences" spellcheck="false"></textarea>
      <div class="wbar"><span class="wc" id="awc">0 so‘z</span><span id="atg"></span><button type="button" class="aiclr" id="aclr">Tozalash</button></div>
      <button class="aib" type="button" id="ago">${AI_ICON} AI bilan tekshirish</button><div id="ares"></div></div>
    <div class="aistep" id="ahs" hidden><h2>Mening natijalarim <small class="muted2">· taxminiy AI baholari</small></h2><div id="ain"></div><div class="aihist" id="ahl"></div></div>
    <p class="whint">Tekshirish uchun faqat topshiriq va javobingiz Google Gemini AI’ga yuboriladi (ismingiz emas). Javobingiz va natija saqlanadi va ustozingizga ko‘rinadi. Natija — taxminiy AI bahosi, rasmiy imtihon natijasi emas.</p></div>`;
  const tk=$('#atk'),tx=$('#atx'),host=$('#ares'),go=$('#ago');tk.value=D.task||'';tx.value=D.text||'';
  const upd=()=>{const t=AI_T[D.type],n=wcount(tx.value);$('#awc').textContent=n+' so‘z';$('#awc').classList.toggle('in',n>=t.lo&&n<=t.hi);$('#atg').textContent='Maqsad: '+t.lo+'–'+t.hi+' so‘z'};
  document.querySelectorAll('[data-ty]').forEach(b=>b.onclick=()=>{D.type=b.dataset.ty;document.querySelectorAll('[data-ty]').forEach(x=>x.setAttribute('aria-pressed',x===b));sv();upd()});
  tk.oninput=()=>{D.task=tk.value;sv()};tx.oninput=()=>{D.text=tx.value;sv();upd()};upd();
  $('#aclr').onclick=()=>{if((tk.value.trim()||tx.value.trim())&&wcount(tx.value)>15&&D.lc!==tx.value.trim()&&!confirm('Yozganlaringiz o‘chiriladi. Tozalaysizmi?'))return;clearAll()};
  go.onclick=async()=>{const text=tx.value.trim();
    if(wcount(text)<10){host.innerHTML=`<div class="aierr" role="alert">${AI_ERR.short}</div>`;return}
    go.disabled=true;const stop=aiLoading(host);const j=await aiCheck(D.type,tk.value.trim(),text,'ai-page');stop();go.disabled=false;
    if(!j||!j.ok){host.innerHTML=`<div class="aierr" role="alert">${esc(AI_ERR[j&&j.error]||AI_ERR.fail)}</div>`;return}
    D.lc=text;sv();aiResult(host,j.r,text,opts);go.classList.add('again');go.innerHTML=AI_ICON+' Tuzatib, qayta tekshirish';host.firstElementChild.scrollIntoView({behavior:'smooth',block:'start'});hist()};
  async function hist(){
    try{const ctl=new AbortController();setTimeout(()=>ctl.abort(),20000);
      const j=await (await fetch(CLOUD_URL+'?action=aihist&id='+encodeURIComponent(SESSION.id)+'&t='+encodeURIComponent(SESSION.t),{signal:ctl.signal})).json();
      if(!j||!j.ok)return;
      if(!j.on){go.disabled=true;if(!host.firstElementChild)host.innerHTML=`<div class="aierr" role="alert">${AI_ERR.off}</div>`}
      j.checks=j.checks.filter(c=>!/^S/.test(c.type));   // speaking checks live on the speaking page
      if(!j.checks.length)return;$('#ahs').hidden=false;$('#ain').innerHTML=aiInsights(j.checks);
      $('#ahl').innerHTML=j.checks.map((c,i)=>`<button type="button" data-h="${i}"><span class="hl" style="background:${lvColor(c.level)}">${esc(lvShort(c.level))}</span><span class="hx"><b>${esc(AI_T[c.type]?AI_T[c.type].n:c.type)} · ${aiPts(c.r||{score75:c.score})}</b><small>${esc(new Date(c.at).toLocaleString())} · ${c.words} so‘z${c.task?' · '+esc(c.task.slice(0,60)):''}</small></span></button>`).join('');
      document.querySelectorAll('[data-h]').forEach(b=>b.onclick=()=>{const c=j.checks[+b.dataset.h];if(!c.r)return;aiResult(host,c.r,c.text,opts);host.firstElementChild.scrollIntoView({behavior:'smooth',block:'start'})});
    }catch(e){}
  }
  hist();
}

/* ---------- mock exam: every part in one sitting ---------- */
const mmss=t=>{t=Math.max(0,Math.round(t));return Math.floor(t/60)+':'+String(t%60).padStart(2,'0')};
const allNums=()=>DOC.sections.flatMap(s=>Object.keys(s.ans).map(Number));
const partDone=s=>Object.keys(s.ans).filter(n=>norm(ANS[n])).length;
function ask(h,p,no,yes,f){const d=document.createElement('div');d.className='ov';d.innerHTML=`<div class="md" role="dialog" aria-modal="true"><h3>${esc(h)}</h3><p>${esc(p)}</p><div class="row2"><button id="ovn">${esc(no)}</button><button class="red" id="ovy">${esc(yes)}</button></div></div>`;document.body.appendChild(d);
  d.querySelector('#ovn').onclick=()=>d.remove();d.querySelector('#ovy').onclick=()=>{d.remove();f()};d.querySelector('#ovy').focus()}
function examBoot(){
  EX={t0:0,part:0,r:null,cfg:DOC.exam,tick:null,view:'intro',f:{},w:{}};document.body.classList.add('exam');
  let s=null;try{s=JSON.parse(ls(key())||'null')}catch(e){}
  if(s){ANS=s.a||{};EX.t0=s.t0||0;EX.part=Math.min(DOC.sections.length-1,s.part||0);EX.r=s.r||null;EX.f=(MLX&&s.f)||{}}
  if(EX.r){const p=MLX&&H.q?qPart(H.q):-1;if(p>=0){examGo(p);scrollTo(0,0);setTimeout(()=>qFlash(H.q),150);return}examResult();return}   /* q: opened from "Xatolarim" */
  if(EX.t0){if(Date.now()>=EX.t0+EX.cfg.mins*60000){examFinish(true);return}examGo(EX.part);return}
  examIntro();
}
function examIntro(){
  EX.view='intro';$('#ttl').textContent=DOC.short;$('#sub').textContent=DOC.title;document.title='EDUNEST · '+DOC.title;$('#foot').hidden=true;$('#jump').hidden=true;examBar();
  $('#main').innerHTML=`<div class="xin"><h2>${esc(DOC.title)}</h2><p class="sub">Haqiqiy imtihon formatida</p>
    <div class="facts"><div><b>${allNums().length}</b><span>savol</span></div><div><b>${DOC.sections.length}</b><span>qism</span></div><div><b>${EX.cfg.mins}</b><span>daqiqa</span></div></div>
    <ul><li>Barcha qismlar <b>bitta testda</b>: qismlar orasida xohlagancha o‘tishingiz mumkin.</li>${HL.on?'<li>Matnni <b>belgilash</b> (highlight) mumkin: so‘zlarni belgilang va «Highlight»ni bosing (telefonda so‘zni bosib turing, keyin suring).</li>':''}<li>Vaqt boshlangach <b>to‘xtamaydi</b>. Sahifani yopsangiz ham vaqt ketaveradi.</li>${FAIRXP?`<li>Haqiqiy imtihondagidek testni vaqt tugashidan oldin <b>yakunlab bo‘lmaydi</b>: qolgan vaqtda javoblaringizni qayta tekshiring. Vaqt tugaganda test o‘zi yakunlanadi.</li><li>Javoblar <b>vaqt tugaganda</b> tekshiriladi: to‘g‘ri javoblar soni, ball va daraja chiqadi. Sahifani yopib qo‘ysangiz, vaqt tugagach testni qayta oching: natija o‘shanda chiqadi.</li>${halfOn()?`<li>Savollarning <b>kamida yarmiga</b> (${Math.ceil(allNums().length/2)} ta) javob bering: yarmidan kam javob berilsa, urinish hisoblanmaydi — natija saqlanmaydi, to‘g‘ri javoblar ko‘rsatilmaydi va testni qaytadan boshlaysiz.</li>`:''}${H.a?'<li>Kilometrlar faqat <b>birinchi urinish</b> uchun, to‘g‘ri javoblar soniga qarab beriladi. Testni vaqtingiz bo‘lganda boshlang.</li>':''}`:'<li>Javoblar faqat <b>oxirida</b> tekshiriladi: to‘g‘ri javoblar soni, ball va daraja chiqadi.</li>'}${MLX?'<li>Ishonchingiz komil bo‘lmagan savolning <b>raqamini bosing</b>: u belgilanadi ⚑. Yuqoridagi <b>«Savollar»</b> tugmasi barcha savollarni ko‘rsatadi: qaysi biri bo‘sh, qaysi biri belgilangan.</li>':''}<li>Tugatgach xaritada <b>sertifikat</b> ochiladi.</li></ul>
    <button class="xbtn" id="xgo">Testni boshlash</button></div>`;
  $('#xgo').onclick=()=>{HL.clear(ST+'hl:'+UID+':'+H.d+':x:');EX.t0=Date.now();ANS={};EX.f={};EX.w={};save();examGo(0);scrollTo(0,0)};
}
/* ---------- 30.11.2026 (Multi-Level): the question map, flags (tap a question number), jumping to a question ---------- */
const GRID_SVG='<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="3.5" width="7" height="7" rx="1.6"/><rect x="13.5" y="3.5" width="7" height="7" rx="1.6"/><rect x="3.5" y="13.5" width="7" height="7" rx="1.6"/><rect x="13.5" y="13.5" width="7" height="7" rx="1.6"/></svg>';
const qPart=n=>DOC&&DOC.sections?DOC.sections.findIndex(s=>s.ans&&s.ans[n]!=null):-1;
function qEl(n){return document.querySelector(`#main .q[data-q="${n}"],#main .box[data-q="${n}"],#main .row.one[data-q="${n}"],#main .gapw[data-q="${n}"]`)}
function qFlash(n){const e=qEl(n);if(!e)return;e.scrollIntoView({block:'center',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});
  e.classList.remove('xflash');void e.offsetWidth;e.classList.add('xflash');setTimeout(()=>e.classList.remove('xflash'),1900);
  const f=e.querySelector('input,select');if(f&&!f.disabled&&matchMedia('(hover:hover)').matches)setTimeout(()=>f.focus({preventScroll:true}),400)}
function examJump(n){const p=qPart(n);if(p<0)return;if(p!==EX.part){examGo(p);scrollTo(0,0)}setTimeout(()=>qFlash(n),p!==EX.part?120:30)}
function paintFlags(){if(!MLX||!EX)return;const live=EX.view==='part'&&!EX.r;
  document.querySelectorAll('#main [data-q] .num,#main .row.one[data-q]>.num').forEach(b=>{const h=b.closest('[data-q]');if(!h)return;const n=h.dataset.q,on=live&&!!EX.f[n];
    b.classList.toggle('fl',on);if(live){b.setAttribute('role','button');b.setAttribute('tabindex','0');b.setAttribute('aria-pressed',String(on));b.setAttribute('aria-label',n+'-savolni '+(on?'belgilashdan olish':'belgilash'))}
    else{b.removeAttribute('role');b.removeAttribute('tabindex');b.removeAttribute('aria-pressed');b.removeAttribute('aria-label')}});
  const c=$('#xmbn');if(c){const all=allNums();c.textContent=EX.r?'':all.filter(n=>norm(ANS[n])).length+'/'+all.length}}
function flagToggle(b){if(!MLX||!EX||EX.r||EX.view!=='part')return false;const h=b.closest('[data-q]');if(!h||!h.closest('#main'))return false;const n=h.dataset.q;
  if(EX.f[n])delete EX.f[n];else EX.f[n]=1;save();paintFlags();FEEL.play('tick');return true}
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('.num');if(b&&flagToggle(b)){e.preventDefault();e.stopPropagation()}},true);
document.addEventListener('keydown',e=>{if((e.key==='Enter'||e.key===' ')&&e.target.classList&&e.target.classList.contains('num')&&flagToggle(e.target))e.preventDefault()});
function examMap(){
  const rev=!!EX.r,all=allNums(),a=all.filter(n=>norm(ANS[n])).length,fl=Object.keys(EX.f||{}).length;
  const cell=n=>{let c=rev?(EX.r.res[n]?'ok':'bad'+(norm(ANS[n])?'':' e')):(norm(ANS[n])?'an':'');if(!rev&&EX.f[n])c+=' fl';
    return `<button type="button" class="qc ${c}" data-n="${n}" aria-label="${n}-savol: ${rev?(EX.r.res[n]?'to‘g‘ri':norm(ANS[n])?'xato':'javob berilmagan'):(norm(ANS[n])?'javob berilgan':'bo‘sh')+(EX.f[n]?', belgilangan':'')}">${n}</button>`};
  const parts=DOC.sections.map((s,i)=>{const ns=Object.keys(s.ans).map(Number).sort((x,y)=>x-y),d=rev?ns.filter(n=>EX.r.res[n]).length:ns.filter(n=>norm(ANS[n])).length;
    return `<div class="qm-p${i===EX.part?' on':''}"><b>${esc(s.label)}<small>${esc(s.title||'')}</small><em>${d}/${ns.length}</em></b><div class="qm-g">${ns.map(cell).join('')}</div></div>`}).join('');
  const d=document.createElement('div');d.className='ov qm';
  d.innerHTML=`<div class="md" role="dialog" aria-modal="true" aria-label="${rev?'Javoblar xaritasi':'Savollar xaritasi'}"><div class="qm-h"><h3>${rev?'Javoblar xaritasi':'Savollar xaritasi'}</h3><button type="button" class="qm-x" aria-label="Yopish">✕</button></div>
    <p class="qm-s">${rev?`✓ ${EX.r.ok} to‘g‘ri · ✗ ${EX.r.of-EX.r.ok} xato`:`${a} / ${all.length} javob · ${all.length-a} ta bo‘sh${fl?' · '+fl+' ta belgilangan':''}`}</p>
    <div class="qm-l">${rev?'<span><i class="qc ok"></i>to‘g‘ri</span><span><i class="qc bad"></i>xato</span><span><i class="qc bad e"></i>javob yo‘q</span>':'<span><i class="qc an"></i>javob berilgan</span><span><i class="qc"></i>bo‘sh</span><span><i class="qc fl"></i>belgilangan</span>'}</div>
    <div class="qm-b">${parts}</div><p class="qm-tip">${rev?'Raqamni bosing: o‘sha savol va to‘g‘ri javobi ochiladi.':'Raqamni bosing: o‘sha savolga o‘tasiz. Savolni belgilash uchun testdagi savol raqamini bosing.'}</p></div>`;
  document.body.appendChild(d);const prev=document.activeElement;
  const close=()=>{d.remove();removeEventListener('keydown',onKey,true);if(prev&&prev.focus)prev.focus({preventScroll:true})};
  const onKey=e=>{if(e.key==='Escape'){e.preventDefault();close()}};addEventListener('keydown',onKey,true);
  d.onclick=e=>{if(e.target===d)close()};d.querySelector('.qm-x').onclick=close;
  d.querySelectorAll('.qc[data-n]').forEach(b=>b.onclick=()=>{close();examJump(b.dataset.n)});
  const on=d.querySelector('.qm-p.on');if(on&&on.previousElementSibling)on.scrollIntoView({block:'start'});d.querySelector('.qm-x').focus({preventScroll:true});
}
function examBar(){
  let t=$('#xtabs');if(!t){t=document.createElement('div');t.id='xtabs';t.className='xtabs';$('.bar').after(t)}
  const live=EX.view==='part'||EX.view==='review';t.hidden=!live;
  if(!$('#xtm')){const m=document.createElement('span');m.id='xtm';m.className='xtm';$('.fs').before(m);$('.fs').classList.add('xhide')}
  $('#xtm').hidden=EX.view!=='part';
  if(MLX&&!$('#xmb')){const b=document.createElement('button');b.type='button';b.id='xmb';b.className='xmb';b.setAttribute('aria-label','Savollar xaritasi');b.innerHTML=GRID_SVG+'<span>Savollar</span><span id="xmbn"></span>';$('#xtm').after(b);b.onclick=examMap}
  if($('#xmb'))$('#xmb').hidden=!live;
  if(!live)return;
  t.innerHTML=DOC.sections.map((s,i)=>{const of=Object.keys(s.ans).length,d=EX.r?Object.keys(s.ans).filter(n=>EX.r.res[n]).length:partDone(s);
    return `<button data-p="${i}" class="${i===EX.part?'on':''} ${!EX.r&&d===of?'full':''}" aria-label="${esc(s.label)}">${esc(s.label)}<small>${d}/${of}</small></button>`}).join('')+(EX.r||FAIRXP?'':`<button class="xend" id="xend">Yakunlash</button>`);   /* 30.11.2026: Multi-Level has no "Yakunlash": a mock ends only when its time is up */
  t.querySelectorAll('[data-p]').forEach(b=>b.onclick=()=>{examGo(+b.dataset.p);scrollTo(0,0)});
  const e=$('#xend');if(e)e.onclick=examAsk;
  const on=t.querySelector('.on');if(on&&on.scrollIntoView)on.scrollIntoView({block:'nearest',inline:'center'});
}
function examGo(i){
  EX.part=i;EX.view=EX.r?'review':'part';SEC=DOC.sections[i];DONE=EX.r?{ok:Object.keys(SEC.ans).filter(n=>EX.r.res[n]).length,of:Object.keys(SEC.ans).length,res:EX.r.res}:null;armed=false;
  if(!EX.r)save();
  render();
  if(!EX.r&&!EX.tick)EX.tick=setInterval(examTick,500);examTick();
}
function examChrome(){$('#ttl').textContent=DOC.short;$('#sub').textContent=SEC.label+' · '+SEC.title;examBar();paintFlags()}
function examTick(){
  if(!EX||EX.r||!EX.t0)return;const left=(EX.t0+EX.cfg.mins*60000-Date.now())/1000;const m=$('#xtm');
  if(m){m.textContent=mmss(left);m.classList.toggle('low',left<300)}
  /* 30.11.2026 (Multi-Level): a quiet reminder at 10, 5 and 1 minute left (no sound: the listening audio may be playing) */
  if(MLX&&EX.view==='part')[[600,'10 daqiqa'],[300,'5 daqiqa'],[60,'1 daqiqa']].forEach(([s,t])=>{if(left<=s&&left>s-30&&!EX.w[s]){EX.w[s]=1;
    const all=allNums().length,bl=allNums().filter(n=>!norm(ANS[n])).length,fl=Object.keys(EX.f||{}).length;toast(`${t} qoldi.`+(bl?` ${bl} ta savol bo‘sh.`:'')+(fl?` ${fl} ta belgilangan savolni tekshiring.`:'')+(halfOn()&&(all-bl)*2<all?` Yarmidan kamiga javob berilsa, urinish hisoblanmaydi.`:''))}});
  if(left<=0)examFinish(true);
}
function examFit(){const g=document.querySelector('.grid.split');if(!g)return;if(innerWidth<960){g.style.removeProperty('--xh');return}
  g.style.setProperty('--xh',Math.max(280,innerHeight-(g.getBoundingClientRect().top+scrollY)-96)+'px')}
addEventListener('resize',()=>{if(EX)examFit()});
function examFoot(){
  examFit();
  const f=$('#footin');$('#foot').hidden=false;const i=EX.part,last=i===DOC.sections.length-1;
  if(EX.r){f.innerHTML=`<button class="alt" id="xr">Natija</button><button id="dn">${H.a&&H.s!=null?'Bajardim':'Xaritaga qaytish'}</button>`;$('#xr').onclick=()=>{examResult();scrollTo(0,0)};$('#dn').onclick=goDone;return}
  const tot=allNums().length,a=allNums().filter(n=>norm(ANS[n])).length;
  /* 30.11.2026: in Multi-Level the last part has no "Testni yakunlash" (the mock ends when the time is up): it goes back to Part 1 to check the answers */
  const fin=last&&!FAIRXP;
  f.innerHTML=`${i?'<button class="alt" id="xp">← Oldingi</button>':''}<button id="xn">${fin?'Testni yakunlash':last?'1-qismga qaytish':'Keyingi qism →'}<span class="cnt">${a} / ${tot} javob belgilandi${halfOn()&&a*2<tot?` · kamida ${Math.ceil(tot/2)} ta kerak`:last&&FAIRXP?' · test vaqt tugaganda yakunlanadi':''}</span></button>`;
  const p=$('#xp');if(p)p.onclick=()=>{examGo(i-1);scrollTo(0,0)};
  $('#xn').onclick=()=>{if(fin)examAsk();else{examGo(last?0:i+1);scrollTo(0,0)}};
  const t=$('#xtabs');if(t)t.querySelectorAll('[data-p]').forEach((b,k)=>{const s=DOC.sections[k],of=Object.keys(s.ans).length,d=partDone(s);b.querySelector('small').textContent=d+'/'+of;b.classList.toggle('full',d===of)});
  const c=$('#xmbn');if(c)c.textContent=a+'/'+tot;
}
function examAsk(){const tot=allNums().length,a=allNums().filter(n=>norm(ANS[n])).length;
  ask('Testni yakunlaysizmi?',a<tot?`${tot-a} ta savol javobsiz qoldi. Yakunlagach javoblarni o‘zgartirib bo‘lmaydi.`:'Barcha savollarga javob berdingiz. Yakunlagach javoblarni o‘zgartirib bo‘lmaydi.','Davom etish','Yakunlash',()=>examFinish(false))}
function examFinish(auto){
  if(EX.tick){clearInterval(EX.tick);EX.tick=null}
  if(halfOn()){const of=allNums().length,a=allNums().filter(n=>norm(ANS[n])).length;if(of&&a*2<of){examVoid(a,of,auto);return}}   /* api v13 */
  const res={};let ok=0;const per=DOC.sections.map(s=>{let k=0;Object.keys(s.ans).forEach(n=>{res[n]=isOk(ANS[n],s.ans[n]);if(res[n])k++});ok+=k;return{l:s.label,t:s.title,ok:k,of:Object.keys(s.ans).length}});
  const of=allNums().length,ball=EX.cfg.conv[ok],lv=(EX.cfg.levels.find(x=>ball>=x[0])||[0,''])[1];
  EX.r={ok,of,per,ball,lv,res,auto:!!auto,secs:Math.min(EX.cfg.mins*60,Math.round((Date.now()-EX.t0)/1000)),at:Date.now()};save();examResult();scrollTo(0,0);FEEL.play(lv?'success':'complete');
  const det=[];DOC.sections.forEach(s=>Object.keys(s.ans).map(Number).sort((a,b)=>a-b).forEach(n=>det.push([String(n),ANS[n]||'',res[n]?1:0,s.ans[n][0]])));
  sendRes(Object.assign(resBase(),{kind:'exam',sec:'exam',title:(DOC.title||DOC.short||'Mock test')+(auto&&!FAIRXP?' · vaqt tugadi':''),ok,of,ball,lv,secs:EX.r.secs,per,det}));
}
/* api v13 (01.12.2026, Multi-Level): a mock that ended with fewer than half of its questions answered is not an attempt: nothing is
   saved or sent, no right answers are shown, and the mock starts again from its intro (her case: two mocks left empty until their
   time ran out had been her "first attempt") */
function examVoid(a,of,auto){
  ANS={};DONE=null;EX.t0=0;EX.part=0;EX.r=null;EX.f={};EX.w={};save();
  EX.view='void';$('#ttl').textContent=DOC.short;$('#sub').textContent='Urinish hisoblanmadi';$('#foot').hidden=true;$('#jump').hidden=true;examBar();
  const back=H.a?'./#/me/a/'+encodeURIComponent(H.a):'./#/me';
  $('#main').innerHTML=`<div class="xin xres xvoid"><h2>Bu urinish hisoblanmadi</h2><p class="sub">${esc(DOC.title)}</p>
    <p>${auto?'Vaqt tugadi, lekin':'Test yakunlandi, lekin'} savollarning yarmidan kamiga javob berilgan edi: <b>${a} / ${of}</b>. Bunday urinish saqlanmaydi: km bermaydi, birinchi urinish ham hisoblanmaydi va to‘g‘ri javoblar ko‘rsatilmaydi.</p>
    <p>Testni vaqtingiz bo‘lganda qaytadan boshlang: kamida <b>${Math.ceil(of/2)} ta</b> savolga javob bersangiz, natija chiqadi.</p>
    <button class="xbtn" id="xgo2">Testni qaytadan boshlash</button><a class="xbtn alt" href="${back}">Xaritaga qaytish</a></div>`;
  $('#xgo2').onclick=()=>{examIntro();scrollTo(0,0)};scrollTo(0,0);FEEL.play('warn')}
function examResult(){
  EX.view='result';const r=EX.r;$('#ttl').textContent=DOC.short;$('#sub').textContent='Natija';$('#foot').hidden=true;$('#jump').hidden=true;examBar();
  if(MLX){examResult2(r);return}
  $('#main').innerHTML=`<div class="xin xres"><h2>${r.auto?(FAIRXP?'Vaqt tugadi: test yakunlandi':'Vaqt tugadi'):'Test yakunlandi'}</h2><p class="sub">${esc(DOC.title)} · sarflangan vaqt ${mmss(r.secs)}</p>
    <div class="tiles"><div><b>${r.ok}/${r.of}</b><span>to‘g‘ri javob</span></div><div><b>${r.ball}</b><span>ball (75 dan)</span></div><div class="lv"><b>${r.lv||'—'}</b><span>${r.lv?'daraja':'B1 dan past'}</span></div></div>
    <table>${r.per.map(p=>`<tr><td>${esc(p.l)} · ${esc(p.t)}</td><td>${p.ok} / ${p.of}</td></tr>`).join('')}</table>
    <p class="lg">Ball jadvali: B1 38–50 · B2 51–64 · C1 65–75</p>${FAIRXP&&H.a?'<p class="lg">Kilometrlar faqat birinchi urinish uchun beriladi, to‘g‘ri javoblar soniga qarab. Qayta topshirsangiz kilometrlar o‘zgarmaydi.</p>':''}
    <button class="xbtn" id="dn">${H.a&&H.s!=null?'Bajardim — sertifikatni olish':'Xaritaga qaytish'}</button>
    <button class="xbtn alt" id="xrev">Javoblarni ko‘rib chiqish</button>
    <button class="xbtn txt" id="xre">Qayta topshirish</button></div>`;
  $('#dn').onclick=goDone;$('#xrev').onclick=()=>{examGo(0);scrollTo(0,0)};
  $('#xre').onclick=()=>ask('Qayta topshirasizmi?','Hozirgi javoblaringiz va natijangiz o‘chadi, vaqt boshidan boshlanadi.'+(FAIRXP&&H.a?' Kilometrlar o‘zgarmaydi: ular faqat birinchi urinish uchun beriladi.':''),'Bekor qilish','Qayta boshlash',()=>{HL.clear(ST+'hl:'+UID+':'+H.d+':x:');ANS={};DONE=null;EX.t0=0;EX.part=0;EX.r=null;save();examIntro();scrollTo(0,0)});
}
/* ---------- the new mock result (Multi-Level, 30.11.2026): score ring + level, the level scale, what the level means, the parts ---------- */
const LVC={C1:'#7CE3A9',B2:'#8EC5FF',B1:'#FFD34D'};
/* short CEFR descriptors (Council of Europe: overall listening / reading comprehension), in Uzbek */
const CEFR={L:{B1:'Kundalik hayot va ishga oid mavzulardagi oddiy, aniq ma’lumotni tushunasiz: umumiy fikrni ham, muhim tafsilotlarni ham ajrata olasiz (nutq aniq va odatdagi talaffuzda bo‘lsa).',
    B2:'Shaxsiy, ijtimoiy, o‘qish va ish hayotidagi tanish va notanish mavzularda jonli yoki yozib olingan adabiy nutqni tushunasiz.',
    C1:'O‘z sohangizdan tashqaridagi mavhum va murakkab mavzulardagi uzun nutqni ham kuzatib bora olasiz; notanish talaffuzda ba’zi tafsilotlarni aniqlashtirish kerak bo‘lishi mumkin.'},
  R:{B1:'O‘z sohangiz va qiziqishlaringizga oid oddiy, faktlarga asoslangan matnlarni yetarli darajada tushunasiz.',
    B2:'Turli matnlarni katta darajada mustaqil o‘qiysiz, o‘qish usuli va tezligini matn va maqsadga moslaysiz; so‘z boyligingiz keng, faqat kam uchraydigan iboralar qiyinroq bo‘lishi mumkin.',
    C1:'O‘z sohangizga oid bo‘lsin-bo‘lmasin, uzun va murakkab matnlarni batafsil tushunasiz (qiyin joylarini qayta o‘qish imkoni bo‘lsa).'}};
const mockSk=d=>/^(lm|ml|nm|lf|lc)/.test(d||'')?'L':/^(rm|rn|rt|rc)/.test(d||'')?'R':'';
function examSkill(){const t=(DOC.title||'')+' '+(DOC.short||'');return /listen/i.test(t)?'L':/read/i.test(t)?'R':mockSk(H.d)||'R'}
function examPrev(r){   /* the previous mock in the same skill, from the copy of the student's profile on this phone */
  let p=null;try{p=JSON.parse(ls(ST+'p:'+UID)||'null')}catch(e){}const k=examSkill();
  return ((p&&p.res)||[]).filter(x=>x&&x.k==='exam'&&x.x==='exam'&&x.b!=null&&mockSk(x.d)===k&&x.at&&x.at<r.at-6e4&&!(x.d===H.d&&Math.abs(x.at-r.at)<36e5)).sort((a,b)=>b.at-a.at)[0]||null}
function examResult2(r){
  const k=examSkill(),lvs=(EX.cfg.levels||[]).slice().sort((a,b)=>a[0]-b[0]),MX=75,lc=LVC[r.lv]||'#C9D0DE';
  const nx=lvs.find(x=>r.ball<x[0]),need=nx?(EX.cfg.conv||[]).findIndex(b=>b>=nx[0]):-1,pv=examPrev(r),dv=pv?r.ball-pv.b:0;
  const segs=[[0,lvs.length?lvs[0][0]:MX+1,'','#D5DAE4']].concat(lvs.map((x,i)=>[x[0],i<lvs.length-1?lvs[i+1][0]:MX+1,x[1],LVC[x[1]]||'#8EC5FF']));
  const W=s=>(s[1]-s[0])/(MX+1)*100;
  const scale=`<div class="x2-scw" role="img" aria-label="${r.ball} ball: ${esc(r.lv||'B1 dan past')}"><span class="x2-mk" style="left:${Math.min(97,Math.max(3,(r.ball+.5)/(MX+1)*100))}%">${r.ball}</span>
    <div class="x2-sc">${segs.map(s=>`<i style="width:${W(s)}%;background:${s[3]}"></i>`).join('')}</div>
    <div class="x2-tk">${segs.map(s=>`<span style="width:${W(s)}%">${s[2]?esc(s[2])+' '+s[0]+'+':'0–'+(s[1]-1)}</span>`).join('')}</div></div>`;
  const M=CEFR[k]||CEFR.R,first=lvs[0];
  const mean=r.lv&&M[r.lv]?`<p><b>${esc(r.lv)}:</b> ${M[r.lv]}</p>${nx&&M[nx[1]]?`<p><b>Keyingi maqsad, ${esc(nx[1])}:</b> ${M[nx[1]]}</p>`:''}`
    :`<p>Natijangiz B1 dan past${first?`: B1 uchun kamida <b>${first[0]} ball</b> kerak`:''}.</p>${M.B1?`<p><b>B1 darajasida:</b> ${M.B1}</p>`:''}`;
  const pr=(r.per||[]).map((p,i)=>{const pc=p.of?Math.round(p.ok/p.of*100):0,c=pc>=80?'var(--ok)':pc>=50?'#D99A00':'var(--bad)';
    return `<button type="button" class="x2-pr" data-p="${i}" aria-label="${esc(p.l)}: ${p.ok} / ${p.of}. Javoblarni ko‘rish"><span><b>${esc(p.l)}</b><small>${esc(p.t||'')}</small></span><span class="x2-pb"><i style="width:${Math.max(3,pc)}%;background:${c}"></i></span><em>${p.ok}/${p.of}<small>${pc}%</small></em></button>`}).join('');
  const wk=(r.per||[]).map((p,i)=>({p,i,pc:p.of?p.ok/p.of:1})).sort((a,b)=>a.pc-b.pc)[0];
  const wrong=r.of-r.ok;
  $('#main').innerHTML=`<div class="xin xres x2"><h2>${r.auto?'Vaqt tugadi: test yakunlandi':'Test yakunlandi'}</h2><p class="sub">${esc(DOC.title)} · sarflangan vaqt ${mmss(r.secs)}</p>
    <div class="x2-hero" style="--lc:${lc}"><div class="x2-ring" style="--p:${Math.round(r.ball/MX*100)}"><div><b>${r.ball}</b><small>75 dan ball</small></div></div>
      <div class="x2-lv"><span class="lvb">${esc(r.lv||'B1 dan past')}</span><b>${r.ok} / ${r.of}</b><small>to‘g‘ri javob</small>${pv?`<span class="pv ${dv>0?'up':dv<0?'dn':''}">${dv>0?'▲ +'+dv:dv<0?'▼ '+dv:'= 0'} ball oldingi mockdan (${pv.b})</span>`:''}</div></div>
    <section class="x2-box"><h3>Darajangiz</h3>${scale}<p class="x2-nx">${nx?`${esc(nx[1])} uchun yana <b>${nx[0]-r.ball} ball</b> kerak${need>r.ok?` (taxminan yana ${need-r.ok} ta to‘g‘ri javob)`:''}.`:'Bu testdagi eng yuqori daraja. Barakalla!'}</p></section>
    <section class="x2-box x2-m"><h3>Natijangiz nimani anglatadi?</h3>${mean}<small>Qisqa tavsif CEFR (Umumevropa til ko‘nikmalari ramkasi) asosida. Bu test natijasi rasmiy sertifikat emas.</small></section>
    <section class="x2-box"><h3>Qismlar bo‘yicha</h3>${pr}${wk&&wk.pc<.6?`<p class="x2-weak">Eng ko‘p xato: <b>${esc(wk.p.l)}</b> (${wk.p.ok} / ${wk.p.of}). Qatorni bosing: shu qismdagi javoblaringiz va to‘g‘ri javoblar ochiladi.</p>`:''}</section>
    ${FAIRXP&&H.a?'<p class="lg">Kilometrlar faqat birinchi urinish uchun beriladi, to‘g‘ri javoblar soniga qarab. Qayta topshirsangiz kilometrlar o‘zgarmaydi.</p>':''}
    <button class="xbtn" id="dn">${H.a&&H.s!=null?'Bajardim — sertifikatni olish':'Xaritaga qaytish'}</button>
    <button class="xbtn alt" id="xrev">Javoblarni ko‘rib chiqish</button>
    ${wrong&&isStu()?`<a class="xbtn alt" href="#xato&m=${encodeURIComponent(H.d)}">Xatolarim: shu testdagi ${wrong} ta xato</a>`:''}
    <button class="xbtn txt" id="xre">Qayta topshirish</button></div>`;
  $('#dn').onclick=goDone;$('#xrev').onclick=()=>{examGo(0);scrollTo(0,0)};
  document.querySelectorAll('.x2-pr').forEach(b=>b.onclick=()=>{examGo(+b.dataset.p);scrollTo(0,0)});
  $('#xre').onclick=()=>ask('Qayta topshirasizmi?','Hozirgi javoblaringiz va natijangiz o‘chadi, vaqt boshidan boshlanadi.'+(FAIRXP&&H.a?' Kilometrlar o‘zgarmaydi: ular faqat birinchi urinish uchun beriladi.':''),'Bekor qilish','Qayta boshlash',()=>{HL.clear(ST+'hl:'+UID+':'+H.d+':x:');ANS={};DONE=null;EX.t0=0;EX.part=0;EX.r=null;EX.f={};EX.w={};save();examIntro();scrollTo(0,0)});
}

/* ---------- Xatolarim (Multi-Level, 30.11.2026): mashq.html#xato ----------
   Every wrong answer from exercises, grammar sets, mocks and the Reading Booster, in one place and on any phone. The list comes from the
   server (action myans: only the signed-in student's own checked answers), plus results still waiting to be sent from this phone. The
   question itself comes from the material (the same encrypted .bin; the Booster from rb1.bin), loaded only when its group is opened.
   A mistake is "Tuzatildi" when a later check of the same question was right, or when it was answered right in the practice here (kept
   on this phone). A blank answer counts only in an attempt where at least half of the questions were answered. */
const XB={G:[],docs:{},sk:'all',st:'due',open:{},run:null,first:true,off:0};
const XLK=()=>ST+'xato:'+UID,XCK=()=>ST+'xato:c:'+UID,XSK=()=>ST+'xato:s:'+UID;
const XSKN={L:'Listening',R:'Reading',G:'Grammatika',V:'Lug‘at',O:'Boshqa'},XSKC={L:'#8B5CF6',R:'#0EA5A4',G:'#4C8DFF',V:'#D99A00',O:'#5A6378'};
const XPRE={lb:'L',lp:'L',lm:'L',ml:'L',nm:'L',lf:'L',rm:'R',rn:'R',rt:'R',rp:'R',gr:'G',iv:'G',vo:'V',ad:'V'};
function xSkill(r){if(r.k==='bx')return 'R';if(r.k==='gr')return 'G';const t=r.ti||'';
  if(/^\s*listening/i.test(t))return 'L';if(/^\s*reading/i.test(t))return 'R';if(/^\s*gramm/i.test(t))return 'G';if(/^\s*(lug|vocab)/i.test(t))return 'V';
  return XPRE[String(r.d||'').slice(0,2)]||'O'}
function xLocal(){try{return JSON.parse(ls(XLK())||'{}')||{}}catch(e){return {}}}
function xQueue(){let q=[];try{q=JSON.parse(ls(RQ)||'[]')||[]}catch(e){}   /* results not sent yet (no internet): they count too */
  const tm=c=>{const t=parseInt(String(c||'').slice(0,-6),36);return t>16e11&&t<Date.now()+864e5?t:Date.now()};   /* cid starts with the time it was made */
  return q.filter(b=>b&&Array.isArray(b.det)&&b.det.length&&['ex','gr','exam','bx'].includes(b.kind)).map(b=>({k:b.kind,d:String(b.doc||''),x:String(b.sec),ti:b.title||'',ok:+b.ok||0,of:+b.of||0,at:tm(b.cid),det:b.det}))}
function xBuild(rows){
  const all=rows.filter(r=>r&&r.d&&!/^g3/.test(r.d)&&Array.isArray(r.det)&&r.det.length&&!(r.k==='exam'&&/^[WS]$/.test(r.x))).sort((a,b)=>a.at-b.at);
  const L=xLocal(),M={};
  all.forEach(r=>{const half=r.det.filter(x=>norm(x&&x[1])).length*2>=r.det.length;
    r.det.forEach(x=>{if(!Array.isArray(x))return;const n=String(x[0]),key=r.k+'|'+r.d+'|'+r.x+'|'+n;let e=M[key];
      if(+x[2]){if(e)e.lastOk=true;return}
      if(!norm(x[1])&&!half)return;
      if(!e)e=M[key]={key,k:r.k,d:r.d,x:String(r.x),n,wrong:0};
      e.wrong++;e.lastOk=false;e.a=String(x[1]==null?'':x[1]);e.c=String(x[3]==null?'':x[3]);e.at=r.at;e.ti=r.ti;e.sk=xSkill(r)})});
  const E=Object.values(M);E.forEach(e=>{const l=L[e.key];e.fixed=e.lastOk||!!(l&&l.at>e.at)});
  const G={};E.forEach(e=>{const gk=e.k+'|'+e.d+'|'+e.x,g=G[gk]||(G[gk]={gk,k:e.k,d:e.d,x:e.x,ti:e.ti,sk:e.sk,at:0,E:[]});g.E.push(e);if(e.at>g.at){g.at=e.at;g.ti=e.ti}});
  Object.values(G).forEach(g=>g.E.sort((a,b)=>(b.wrong-a.wrong)||(+a.n-+b.n)||String(a.n).localeCompare(String(b.n))));
  XB.G=Object.values(G).sort((a,b)=>b.at-a.at);xSum()}
function xSum(){const E=XB.G.flatMap(g=>g.E),due=E.filter(e=>!e.fixed);lset(XSK(),JSON.stringify({t:Date.now(),due:due.length,rep:due.filter(e=>e.wrong>1).length,fixed:E.length-due.length}))}
const xTitle=g=>String(g.ti||g.d).replace(/( · (\d+-urinish|xatolar ustida|vaqt tugadi))+$/,'');
function xDate(t){if(!t)return '';const d=new Date(t),n=new Date(),k=Math.round((new Date(n.getFullYear(),n.getMonth(),n.getDate())-new Date(d.getFullYear(),d.getMonth(),d.getDate()))/864e5);
  return k===0?'bugun':k===1?'kecha':String(d.getDate()).padStart(2,'0')+'.'+String(d.getMonth()+1).padStart(2,'0')}
const xIn=e=>XB.st==='fixed'?e.fixed:XB.st==='rep'?!e.fixed&&e.wrong>1:!e.fixed;
const xSkOk=g=>XB.sk==='all'||g.sk===XB.sk,xDocOk=g=>!H.m||g.d===H.m;
const xHasExam=d=>{try{const s=JSON.parse(ls(ST+'mashq:'+UID+':'+d+':exam')||'null');return !!(s&&s.r)}catch(e){return false}};
/* the material: a promise per document (the Booster's tests are one file); the Listening Booster and Reading Part 2-5 Booster tests (lb.html: lb…, rb2-rb5) have their own format: their list shows the saved answers only */
function xDoc(g){const id=g.k==='bx'?'#rb1':g.d;
  if(!XB.docs[id])XB.docs[id]=(async()=>{if(g.k==='bx')return loadDoc('rb1');   /* the Booster's tests: encrypted rb1.bin since 01.12.2026 (before: a plain rb1.json) */
    if(/^[lr]b\d/.test(g.d)||!/^[a-z0-9-]+$/.test(g.d))return null;return loadDoc(g.d)})().catch(e=>{delete XB.docs[id];throw e});
  return XB.docs[id]}
/* one question, from the material: t = opt (buttons) / sel (a list) / gap (one box) / gaps (several boxes, grammar) / none (only shown) */
function xGapCtx(x,n){let t=String(x||'');const re=new RegExp('\\{\\{'+n+'(?::[^}]*)?\\}\\}');
  if(t.length>280){const ps=t.match(/[^.!?\n]+[.!?]*\s*/g)||[t],i=ps.findIndex(p=>re.test(p));if(i>=0)t=(i>0?'… ':'')+ps[i].trim()+(i<ps.length-1?' …':'')}
  return rich(t).replace(/\n/g,'<br>').replace(/\{\{(\d+)(?::[^}]*)?\}\}/g,(m,k)=>k===String(n)?'<span class="xc-gap" aria-label="bo‘sh joy">____</span>':'…')}
/* the whole text a question is about (30.11.2026 afternoon, his "some of the question's answer is not in the text"): Reading Part 1
   ("use a word which is somewhere in the rest of the text"), Parts 4–5 (questions about a passage), the texts A–H of the Part 2 B1
   pack, a word box, a Booster text. Read-only: every gap is a numbered blank, this question's gap is red. With ev (after checking,
   and in the list) the right answer is marked green where it stands in the text. A gap waits as one private-use letter meanwhile,
   so marking an answer such as "7" never touches a gap's number. */
const xGp=k=>'\uE000'+String.fromCharCode(0xE100+(+k)),xGb=(h,n)=>h.replace(/\uE000([\uE100-\uF8FF])/g,(m,c)=>{const k=c.charCodeAt(0)-0xE100;
  return `<span class="xpg${String(k)===String(n)?' me':''}"${String(k)===String(n)?' aria-label="shu savolning bo‘sh joyi"':''}><sup>${k}</sup>______</span>`});
function xEvH(h,ev){ev=(ev||[]).map(a=>String(a||'').trim()).filter(Boolean);if(!ev.length)return h;   /* outside tags only */
  const re=new RegExp('(^|[^\\p{L}\\p{N}’\'-])('+ev.map(a=>esc(a).replace(/[.*+?^${}()|[\]\\]/g,'\\$&')).join('|')+')(?![\\p{L}\\p{N}’\'-])','giu');
  return h.split(/(<[^>]*>)/).map((x,i)=>i%2?x:x.replace(re,'$1<mark class="xev">$2</mark>')).join('')}
function xTx(x,n,ev,r){return xGb(xEvH((r?rich:esc)(String(x==null?'':x)).replace(/\{\{(\d+)(?::[^}]*)?\}\}/g,(m,k)=>xGp(k)),ev),n).replace(/\n/g,'<br>')}
function xPasH(Q,ev){const P=Q&&Q.pb;if(!P)return '';ev=ev?Q.ev:null;
  if(P.side)return P.side.map(i=>`<div class="xpb"><b class="xpu">${esc(i[0])}${i[1]?'. '+esc(i[1]):''}</b>${i[2]?`<p class="xpu">${esc(i[2])}</p>`:''}</div>`).join('');
  if(P.bx)return `<h3 class="xpu">${esc(P.bx.title||'')}</h3>`+String(P.bx.text||'').split(/\n\s*\n/).map(p=>`<p class="xpu">${xGb(xEvH(esc(p).replace(/\{(\d)\}/g,(m,k)=>xGp(k)),ev),Q.pn)}</p>`).join('');
  return P.bl.map(b=>{
    if(b.t==='h')return `<h3 class="xpu">${xEvH(rich(b.x),ev)}</h3>`;
    if(b.t==='sub')return `<h4 class="xpu">${xEvH(rich(b.x),ev)}</h4>`;
    if(b.t==='p'||b.t==='rp')return `<p class="xpu">${xTx(b.x,Q.pn,ev,1)}</p>`;
    if(b.t==='box')return `<div class="xpb"><b class="xpu">${esc(b.n)}${b.title?'. '+esc(b.title):''}</b><p class="xpu">${xTx(b.x,Q.pn,ev,0)}</p></div>`;
    if(b.t==='chips'&&Array.isArray(b.x))return `<div class="chips">${b.x.map(w=>w[0]==='~'?`<s>${esc(w.slice(1))}</s>`:`<span${(ev||[]).some(a=>norm(a)===norm(w))?' class="xev"':''}>${esc(w)}</span>`).join('')}</div>`;
    return ''}).join('')}
const xPasBox=(Q,ev)=>{const h=xPasH(Q,ev);return h?`<section class="xpm" aria-label="Matn"><p class="xpm-h">📖 Matn: javobni shu yerdan toping</p>${h}</section>`:''};
function xQm(D,e,ex){const n=e.n,secs=ex?D.sections:D.sections.filter(s=>String(s.id)===e.x),s=(secs.length?secs:D.sections).find(s=>s.ans&&s.ans[n]);if(!s)return null;
  const Q={acc:s.ans[n],t:'gap',ctx:'',opts:null,note:s.notes&&s.notes[n]?rich(s.notes[n]).replace(/\n/g,'<br>'):'',part:ex?s.label+(s.title?' · '+s.title:''):'',listen:s.kind==='listen'};
  const q=(s.qs||[]).find(q=>String(q.n)===n);
  if(q){if(q.t==='tfn'){Q.t='opt';Q.ctx=esc(q.q);Q.opts=[['TRUE','True'],['FALSE','False'],['NO INFORMATION','No information']]}
    else if(q.t==='gap')Q.ctx=xGapCtx(q.q,n);
    else if(Array.isArray(q.o)){Q.t='opt';Q.ctx=esc(q.q);Q.opts=q.o.map(o=>[String(o[0]),esc(o[1])])}
    else Q.ctx=esc(q.q||'')}
  else{const b=(s.blocks||[]).find(b=>b.t==='box'&&String(b.n)===n);
    if(b)Q.ctx=`<b>${esc(b.title||'')}</b><span class="xc-para">${esc(b.x||'')}</span>`;
    else{const re=new RegExp('\\{\\{'+n+'(?::([^}]*))?\\}\\}'),bl=(s.blocks||[]).find(b=>re.test(b.x||''));if(!bl)return null;
      Q.ctx=xGapCtx(bl.x,n);const m=re.exec(bl.x);if(m&&m[1]){Q.t='sel';Q.opts=m[1].split('|').map(v=>[v,esc(v)])}}}
  const side=(s.side&&s.side.items)||[],sel=s.sel&&s.sel[n];
  if(Q.t==='gap'&&(sel||side.length&&Q.acc.every(a=>/^[A-Z]$/.test(a)))){Q.t='sel';Q.opts=(sel||side.map(i=>i[0])).map(L=>{const it=side.find(i=>i[0]===L);return [L,esc(L+(it&&it[1]?' — '+it[1]:''))]})}
  else if(Q.t==='sel'&&side.length)Q.opts=Q.opts.map(([v,h])=>{const it=side.find(i=>i[0]===v);return [v,it&&it[1]?esc(v+' — '+it[1]):h]});   /* "Speaker 1 {{15:A|B|…}}": the letters get their places */
  const im=(s.blocks||[]).find(b=>b.t==='img'&&b.src);if(im)Q.img={src:String(im.src),alt:String(im.alt||'')};   /* a map question needs its map */
  /* Listening Part 1 ("choose the correct reply"): the question is what the speaker says, line "1. …" or "Speaker 1. …" of the script (the reply, the answer, is not in it) */
  if(Q.listen&&!Q.ctx&&/^\d+$/.test(n)&&Array.isArray(s.script)){const re=new RegExp('^\\s*(?:speaker\\s+)?'+n+'[.):]\\s','i'),ln=s.script.map(String).find(x=>re.test(x));
    if(ln)Q.ctx=`<span class="xc-say">🎧 «${esc(ln.replace(/^\s*(?:speaker\s+)?\d+[.):]\s*/i,'').trim())}»</span>`}
  if(Q.listen&&s.marks&&Array.isArray(s.script)){const mk='['+n+']',sc=s.script.map(String),pi=sc.findIndex(x=>x.includes(mk));
    if(pi>=0){const sp=x=>x.match(/[^.!?]+[.!?]*\s*/g)||[x];let ss=sp(sc[pi]),i=ss.findIndex(x=>x.includes(mk));
      if(pi>0){const pv=sp(sc[pi-1]);pv[pv.length-1]=pv[pv.length-1].trimEnd()+'\n';ss=pv.concat(ss);i+=pv.length}   /* a dialogue: the line before can be what is answered */
      let t=(ss[i]||'').trim();
      for(let k=i-1;k>=0&&k>=i-4&&t.replace(/\[\d{1,2}\]/g,'').replace(/[^A-Za-z0-9]/g,'').length<40;k--)t=(ss[k]+t).trim();   /* a short sentence ("… buy it. [15]", "Oh, right. [27]"): the sentence(s) before it too */
      Q.scr=esc(t.split(mk).map(x=>x.replace(/\[\d{1,2}\]/g,'')).join('\u0001')).replace('\u0001','<mark>'+mk+'</mark>').replace(/\n/g,'<br>')}}
  /* 30.11.2026 afternoon: the task's instruction, the whole text (reading; a Part 2–3 box question already shows its own text, the B1
     pack's people also need the texts A–H behind the letters), the right answer to mark in it (a gap's answer), and the exercise's own
     audio (a mock has one file for the whole test, so none there) */
  Q.ins=String(s.instr||'');Q.sid=String(s.id);Q.pn=n;
  if(s.kind==='read'){const bl=s.blocks||[];
    if(bl.some(b=>b.t==='box'&&String(b.n)===n)){if(side.some(i=>i[2]))Q.pb={side}}
    else if(bl.some(b=>b.t==='p'||b.t==='rp'||b.t==='box'||b.t==='chips'))Q.pb={bl};
    if(Q.pb&&Q.t==='gap')Q.ev=Q.acc}
  if(Q.listen&&/\.mp3$/i.test(String(s.audio||''))&&!(D.exam&&D.exam.audio===s.audio))Q.au=String(s.audio);
  return Q}
const gNs=x=>[...String(x).matchAll(/\{\{(\d+)\}\}/g)].map(m=>m[1]);
function gItems(sec){const out=[],nt=sec.notes||{};   /* the grammar page's itemsOf(): the numbers in its saved answers are these items, 1, 2, 3 … */
  (sec.blocks||[]).forEach(b=>{if(b.t!=='row')return;const ns=gNs(b.x);if(ns.length)out.push({t:'gap',x:b.x,ns,q:b.q||'',say:b.say||'',note:nt[ns[0]]||''})});
  (sec.qs||[]).forEach(q=>{const n=String(q.n),c={q:q.q||'',say:q.say||'',n,note:nt[q.n]||''};
    if(q.t==='mcq')out.push({t:'mcq',...c,o:q.o});else if(q.t==='scr')out.push({t:'scr',...c});else if(q.t==='tap')out.push({t:'tap',...c});else if(q.t==='match')out.push({t:'match',...c});
    else if(q.t==='gap'){const ns=gNs(q.x);if(ns.length)out.push({t:'gap',...c,x:q.x,ns,note:nt[ns[0]]||''})}});
  return out}
function xQgr(D,e){const s=D.sections.find(s=>String(s.id)===e.x);if(!s)return null;const it=gItems(s)[+e.n-1];if(!it)return null;
  const Q={t:'none',ctx:'',note:it.note?rich(it.note).replace(/\n/g,'<br>'):'',part:'',say:it.say?esc(String(it.say).replace(/[\x00-\x1f]/g,'')):'',ins:String(s.instr||''),sid:String(s.id)};
  const lead=it.q&&it.t!=='mcq'?rich(it.q)+'<br>':'';
  if(it.t==='mcq'){Q.ctx=it.q?rich(it.q).replace(/_{3,}/g,'<span class="xc-gap">____</span>'):'';Q.opts=(it.o||[]).map(([L,t])=>[String(L),rich(t)]);Q.acc=s.ans[it.n]||[''];if(!it.say)Q.t='opt'}
  else if(it.t==='gap'){Q.ctx=lead+rich(it.x).replace(/\n/g,'<br>').replace(/\{\{(\d+)\}\}/g,'<span class="xc-gap">____</span>');Q.ns=it.ns;Q.accs=it.ns.map(k=>s.ans[k]||['']);if(!it.say)Q.t='gaps'}
  else Q.ctx=lead+(it.t==='scr'?'So‘zlardan gap tuzish':it.t==='tap'?'Kerakli so‘zlarni belgilash':'Juftliklarni topish');
  return Q}
function xQbx(T,e){const t=(Array.isArray(T)?T:[]).find(t=>String(t.id)===e.x),i=+e.n,a=t&&(t.ans||[])[i-1];if(a==null)return null;
  const g=String(t.text||'').replace(/\{(\d)\}/g,(m,k)=>+k===i?'\u0001':'…'),x=((g.replace(/\n+/g,' ').match(/[^.!?]+[.!?]+/g)||[g]).find(s=>s.includes('\u0001'))||'').trim();
  return {t:'gap',acc:[a],ctx:esc(x).replace('\u0001','<span class="xc-gap" aria-label="bo‘sh joy">____</span>'),note:'',part:'Test '+t.id+' · '+(t.title||''),
    ins:'Har bir bo‘sh joyga BITTA so‘z yozing. Kerakli so‘z matnning boshqa joyida albatta bor.',pb:{bx:t},pn:String(i),ev:[a],sid:String(t.id)}}   /* the whole text (30.11.2026 afternoon) */
function xQ(g,D,e){if(e.Q!==undefined)return e.Q;let Q=null;try{if(D)Q=g.k==='bx'?xQbx(D,e):g.k==='gr'?xQgr(D,e):xQm(D,e,g.k==='exam')}catch(x){Q=null}return e.Q=Q}
const xPick=(g,v)=>{v=String(v==null?'':v);if(g.k==='gr'){const m=/^([A-Za-z])\)\s/.exec(v);if(m)return m[1]}return v};   /* grammar saved "B) went": the option is B */
function xOpt(Q,v){const o=Q&&Q.opts&&Q.opts.find(o=>norm(o[0])===norm(v));if(!o)return '';return Q.t==='opt'&&o[0].length<3?`<i class="xl">${esc(o[0].toUpperCase())})</i> ${o[1]}`:o[1]}
function xLab(g,Q,v){const raw=String(v==null?'':v);if(!norm(raw))return '<i class="xc-em">javob yozilmagan</i>';return (g.k!=='gr'&&xOpt(Q,raw))||esc(raw)}
function xRight(g,Q,e){if(Q&&Q.t==='gap'&&Q.acc)return Q.acc.map(esc).join(' / ');if(Q&&(Q.t==='opt'||Q.t==='sel')&&Q.acc)return xOpt(Q,Q.acc[0])||esc(Q.acc[0]);return esc(e.c)}
function xLinks(g,e){const u=encodeURIComponent,L=[];
  if(g.k==='ex')L.push(/^[lr]b\d/.test(g.d)?`<a href="lb.html#d=${u(g.d)}&x=${u(g.x)}">Testni ochish →</a>`:`<a href="#d=${u(g.d)}&x=${u(g.x)}&q=${u(e.n)}">Mashqda ko‘rish →</a>`);
  if(g.k==='exam'&&xHasExam(g.d))L.push(`<a href="#d=${u(g.d)}&x=all&q=${u(e.n)}">Testda ko‘rish →</a>`);
  if(g.k==='gr')L.push(`<a href="grammar.html#d=${u(g.d)}&x=${u(g.x)}">Grammatika sahifasida ishlash →</a>`);
  if(g.k==='bx')L.push(`<a href="./#/me/b/${u(g.x)}">Booster testini ochish →</a>`);
  return `<div class="xc-l">${L.join('')}</div>`}
const xImg=im=>`<figure class="mapfig xc-img"><img src="${esc(im.src)}" alt="${esc(im.alt)}" loading="lazy" onclick="this.parentNode.classList.toggle('zoom')"><figcaption>Kattalashtirish uchun bosing</figcaption></figure>`;
function xCard(g,e,Q,im){let ops='';
  if(Q&&Q.t==='opt'&&Q.opts){const acc=(Q.acc||[]).map(norm),me=norm(xPick(g,e.a));
    ops=`<ul class="xc-op">${Q.opts.map(([v,h])=>{const r=acc.includes(norm(v)),w=!r&&norm(v)===me;return `<li class="${r?'r':w?'w':''}"><i>${esc(v.length<3?v.toUpperCase()+')':'')}</i><span>${h}${r?' ✓':w?' ✗':''}</span></li>`}).join('')}</ul>`}
  return `<article class="xc${e.fixed?' fx':''}"><div class="xc-h"><span class="num">${esc(e.n)}</span>${Q&&Q.part?`<span class="xc-p">${esc(Q.part)}</span>`:''}${e.wrong>1?`<em class="xc-r">${e.wrong} marta xato</em>`:''}${e.fixed?'<em class="xc-f">✓ Tuzatildi</em>':''}</div>
    ${im?xImg(im):''}${Q&&Q.ctx?`<div class="xc-q">${Q.say?'🎧 ':''}${Q.ctx}</div>`:''}${ops||`<div class="xc-a"><p class="w"><small>Sizning javobingiz</small><b>${xLab(g,Q,e.a)}</b></p><p class="r"><small>To‘g‘ri javob</small><b>${xRight(g,Q,e)}</b></p></div>`}
    ${ops&&!norm(e.a)?'<p class="xc-em2">Javob belgilanmagan edi.</p>':''}${Q&&Q.say?`<p class="xc-s">🎧 <i>${Q.say}</i></p>`:''}${Q&&Q.scr?`<p class="xc-s">🎧 Skriptdan: ${Q.scr}</p>`:''}${Q&&Q.note?`<div class="nt"><span class="k">Tahlil</span>${Q.note}</div>`:''}${Q&&Q.pb?`<details class="xpd"><summary>📖 Matnni ko‘rish</summary><div class="xpm in">${xPasH(Q,true)}</div></details>`:''}${xLinks(g,e)}</article>`}
function xBody(g,E){if(!g.Dst)return '<div class="xg-ld">Savollar yuklanmoqda…</div>';
  const seen={};   /* a picture (the map) once per group, on its first question */
  return (g.Dst==='err'?'<div class="xg-ld">Savol matni yuklanmadi (internet). Javoblaringiz quyida.</div>':'')+E.map(e=>{const Q=g.Dst==='ok'?xQ(g,g.D,e):null,im=Q&&Q.img&&!seen[Q.img.src]?(seen[Q.img.src]=1,Q.img):null;return xCard(g,e,Q,im)}).join('')}
function xGroup(g,E){const o=!!XB.open[g.gk],rp=E.filter(e=>!e.fixed&&e.wrong>1).length;
  return `<section class="xg" data-g="${esc(g.gk)}"><button type="button" class="xg-h" aria-expanded="${o}"><span class="xg-ic" style="--sc:${XSKC[g.sk]}" aria-hidden="true">${g.sk==='O'?'•':g.sk}</span>
    <span class="xg-t"><b>${esc(xTitle(g))}</b><small>${xDate(g.at)} · ${XSKN[g.sk]}${g.k==='exam'?' · mock':g.k==='bx'?' · Booster':''}${rp&&XB.st!=='rep'?` · ${rp} tasi takroriy`:''}</small></span>
    <span class="xg-n${XB.st==='fixed'?' z':''}">${E.length}</span></button><div class="xg-b"${o?'':' hidden'}>${o?xBody(g,E):''}</div></section>`}
/* 30.11.2026 evening: a second call while the material is still loading (the list opened it, or the practice fetched it ahead) waits for
   that same load; it returned at once before, so the practice skipped every question of a material that was still loading */
async function xLoad(g){if(g.Dst)return;if(g.busy)return g.busy;
  g.busy=(async()=>{try{g.D=await xDoc(g);g.Dst=g.D?'ok':'none'}catch(e){g.Dst='err'}})();await g.busy;g.busy=0;
  const el=document.querySelector(`.xg[data-g="${CSS.escape(g.gk)}"] .xg-b`);if(el&&!el.hidden){el.innerHTML=xBody(g,g.E.filter(xIn));watermark()}}
function xList(){
  XB.run=null;$('#foot').hidden=true;$('#ttl').textContent='Xatolarim';$('#sub').textContent='Multi-Level · xatolar ustida ishlash';
  const D=XB.G.filter(xDocOk),G=D.filter(xSkOk),cnt=(A,f)=>A.reduce((s,g)=>s+g.E.filter(f).length,0);
  const due=cnt(G,e=>!e.fixed),rep=cnt(G,e=>!e.fixed&&e.wrong>1),fx=cnt(G,e=>e.fixed),prac=XB.st==='fixed'?0:cnt(G,e=>!e.fixed&&(XB.st!=='rep'||e.wrong>1));
  const vis=G.map(g=>({g,E:g.E.filter(xIn)})).filter(o=>o.E.length);
  if(XB.first){XB.first=false;if(vis[0])XB.open[vis[0].g.gk]=1}
  const sks=['L','R','G','V','O'].filter(k=>D.some(g=>g.sk===k));
  const hero=`<section class="xb-hero"><h1>Xatolarim</h1><p>Mashq, grammatika va mocklardagi xatolaringiz bir joyda: savol, sizning javobingiz, to‘g‘ri javob va tahlil.</p>
    <div class="xb-st"><div><b>${due}</b><span>takrorlash kerak</span></div><div><b>${rep}</b><span>takroriy xato</span></div><div><b>${fx}</b><span>tuzatildi</span></div></div>
    ${prac?`<button type="button" class="xb-go" id="xgo">Xatolar ustida ishlash · ${prac} ta</button>`:''}</section>`;
  const chips=sks.length>1?`<nav class="xb-f" aria-label="Ko‘nikma">${['all',...sks].map(k=>`<button type="button" data-sk="${k}" aria-pressed="${XB.sk===k}">${k==='all'?'Hammasi':XSKN[k]} <small>${cnt(D.filter(g=>k==='all'||g.sk===k),e=>!e.fixed)}</small></button>`).join('')}</nav>`:'';
  const tabs=`<div class="xb-t" role="group" aria-label="Holat">${[['due','Takrorlash kerak',due],['rep','Takroriy',rep],['fixed','Tuzatildi',fx]].map(([k,l,c])=>`<button type="button" data-st="${k}" aria-pressed="${XB.st===k}">${l} (${c})</button>`).join('')}</div>`;
  const mf=H.m?`<p class="xb-m">Faqat: ${esc(D[0]?xTitle(D[0]):H.m)} · <a href="#xato">hammasini ko‘rish</a></p>`:'';
  const empty=!XB.G.length?`<div class="xb-e"><b>Hali xato yo‘q</b>Mashq, grammatika yoki mock ishlang: tekshirilgan har bir xatoingiz shu yerda chiqadi.<br><a href="./#/me">Bosh sahifaga</a></div>`
    :`<div class="xb-e"><b>${XB.st==='fixed'?'Hali tuzatilgan xato yo‘q':'Bu yerda xato yo‘q 👏'}</b>${XB.st==='fixed'?'Xatolar ustida ishlang: to‘g‘ri javob bergan savollaringiz shu yerga o‘tadi.':'Boshqa bo‘limni tanlang yoki yangi mashq ishlang.'}</div>`;
  $('#main').innerHTML=`<div class="xb">${hero}${XB.G.length?chips+tabs:''}${mf}<div id="xgl">${vis.length?vis.map(o=>xGroup(o.g,o.E)).join(''):empty}</div>
    <p class="xb-note">${XB.off?`Internet yo‘q: oxirgi nusxa ko‘rsatilmoqda (${xDate(XB.off)}). `:''}«Tuzatildi»: keyingi tekshiruvda yoki shu sahifada to‘g‘ri javob berilgan savol. Ro‘yxat oxirgi 400 ta tekshiruvdan tuziladi.</p></div>`;
  watermark();vis.forEach(o=>{if(XB.open[o.g.gk])xLoad(o.g)})}
function xClick(e){if(!('xato' in H))return;const t=e.target;
  const h=t.closest('.xg-h');if(h){const gk=h.parentNode.dataset.g,g=XB.G.find(x=>x.gk===gk);if(!g)return;XB.open[gk]=!XB.open[gk];
    const b=h.nextElementSibling;h.setAttribute('aria-expanded',String(!!XB.open[gk]));b.hidden=!XB.open[gk];if(XB.open[gk]){b.innerHTML=xBody(g,g.E.filter(xIn));watermark();xLoad(g)}return}
  const sk=t.closest('[data-sk]');if(sk){XB.sk=sk.dataset.sk;xList();return}
  const st=t.closest('[data-st]');if(st){XB.st=st.dataset.st;xList();return}
  if(t.closest('#xgo')){xPrac();return}
  const o=t.closest('.xp-c .opt');if(o&&XB.run&&!XB.run.K){xCheck(o.dataset.v);return}}
/* practice: the mistakes of the chosen part of the list, one by one, the answer hidden until checked (repeated mistakes first) */
function xPrac(){const L=[];XB.G.filter(g=>xSkOk(g)&&xDocOk(g)).forEach(g=>g.E.forEach(e=>{if(!e.fixed&&(XB.st!=='rep'||e.wrong>1))L.push([g,e])}));
  L.sort((a,b)=>(b[1].wrong-a[1].wrong)||(b[1].at-a[1].at));XB.run={L,pos:-1,ok:0,done:0,skip:0};scrollTo(0,0);xNext()}
async function xNext(){const R=XB.run;if(!R)return;
  for(let p=R.pos+1;p<R.L.length;p++){const[g,e]=R.L[p];
    if(!g.Dst){$('#main').innerHTML='<div class="xb"><div class="xp-c"><div class="xg-ld">Savol yuklanmoqda…</div></div></div>';await xLoad(g);if(XB.run!==R)return}
    const Q=g.Dst==='ok'?xQ(g,g.D,e):null;
    if(Q&&((Q.t==='opt'||Q.t==='sel')&&Q.opts&&Q.acc||Q.t==='gap'&&Q.acc||Q.t==='gaps'&&Q.accs)){R.pos=p;R.Q=Q;R.K=null;R.v=null;xDraw();
      const nx=R.L[p+1];if(nx&&!nx[0].Dst)xLoad(nx[0]);return}
    R.skip++}
  xEnd()}
function xDraw(){const R=XB.run,[g,e]=R.L[R.pos],Q=R.Q,k=R.K,last=!R.L.slice(R.pos+1).length;
  $('#ttl').textContent='Xatolar ustida ishlash';$('#sub').textContent=xTitle(g);
  let inp='';
  if(Q.t==='opt')inp=`<div class="opts">${Q.opts.map(([v,h])=>{const r=k&&(Q.acc||[]).map(norm).includes(norm(v)),w=k&&!r&&norm(v)===norm(R.v);
    return `<button type="button" class="opt${r?' right':w?' wrong':''}" data-v="${esc(v)}"${k?' disabled':''}><i>${esc(v.length<3?v.toUpperCase():'•')}</i><span>${h}</span></button>`}).join('')}</div>`;
  else if(Q.t==='sel')inp=`<div class="xp-in"><select id="xpv" aria-label="Javob"${k?' disabled':''}><option value="">Tanlang…</option>${Q.opts.map(([v,h])=>`<option value="${esc(v)}"${k&&v===R.v?' selected':''}>${h.replace(/<[^>]+>/g,'')}</option>`).join('')}</select></div>`;
  else if(Q.t==='gap')inp=`<div class="xp-in"><input id="xpv" value="${k?esc(R.v):''}" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="done" placeholder="Javobingiz" aria-label="Javob"${k?' disabled':''}></div>`;
  else inp=`<div class="xp-in">${Q.ns.map((n,i)=>`<input data-i="${i}" value="${k?esc((R.v||[])[i]||''):''}" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" placeholder="${Q.ns.length>1?(i+1)+'-bo‘sh joy':'Javobingiz'}" aria-label="${i+1}-bo‘sh joy"${k?' disabled':''}>`).join('')}</div>`;
  const right=Q.t==='gaps'?Q.accs.map(a=>esc(a[0])).join(' / '):xRight(g,Q,e);
  const fb=k?`<div class="xp-fb ${k.ok?'ok':'bad'}" role="status"><b>${k.ok?'✓ To‘g‘ri! Bu xato tuzatildi.':'✗ Xato'}</b>${k.ok?'':`<p>To‘g‘ri javob: <b>${right}</b></p>`}${Q.scr?`<p class="xc-s">🎧 Skriptdan: ${Q.scr}</p>`:''}${Q.note?`<div class="nt"><span class="k">Tahlil</span>${Q.note}</div>`:''}</div>`:'';
  /* 30.11.2026 afternoon: the instruction, an exercise's own audio, the script on request (listening) and the whole text under the card
     (reading); after checking, the right answer is marked in that text */
  const lis=Q.listen?(Q.au?`<p class="xp-src">🎧 Audioni qayta tinglashingiz mumkin:</p><audio class="xpau" controls preload="none" src="${esc(Q.au)}"></audio>`
    :`<p class="xp-src">🎧 Audio bu yerda yo‘q: savolni o‘qing va eslab javob bering${Q.scr?' yoki skriptdan toping':''}.</p>`):'';
  $('#main').innerHTML=`<div class="xb"><div class="xp-top"><b>${R.pos+1} / ${R.L.length}</b><span class="xp-bar"><i style="width:${Math.round((R.pos+(k?1:0))/R.L.length*100)}%"></i></span><b>✓ ${R.ok}</b></div>
    <article class="xp-c"><p class="xp-src">${esc(xTitle(g))}${Q.part?' · '+esc(Q.part):''} · ${esc(e.n)}-savol${e.wrong>1?` · ${e.wrong} marta xato qilingan`:''}</p>
    ${Q.ins?`<p class="xp-ins">${esc(Q.ins)}</p>`:''}${lis}${Q.img?xImg(Q.img):''}${Q.ctx?`<div class="xc-q">${Q.ctx}</div>`:''}${inp}${Q.scr&&!k?`<details class="xps"><summary>📜 Skriptdan topish</summary><p>${Q.scr}</p></details>`:''}<div id="xpfb">${fb}</div></article>${xPasBox(Q,!!k)}</div>`;
  watermark();
  const f=$('#footin');$('#foot').hidden=false;
  f.innerHTML=`<button class="alt" id="xpx">‹ Ro‘yxat</button><button id="xpn"${!k&&Q.t==='opt'?' disabled style="opacity:.55"':''}>${k?(last?'Natija':'Keyingi savol →'):Q.t==='opt'?'Javobni tanlang':'Tekshirish'}</button>`;
  $('#xpx').onclick=()=>{xSum();xList();scrollTo(0,0)};
  $('#xpn').onclick=()=>{if(k){xNext();scrollTo(0,0)}else xCheck()};
  document.querySelectorAll('.xp-in input').forEach((i,j,all)=>i.addEventListener('keydown',ev=>{if(ev.key!=='Enter')return;ev.preventDefault();if(all[j+1]&&!norm(all[j+1].value))all[j+1].focus();else xCheck()}));
  const fi=document.querySelector('.xp-in input:not([disabled])');if(fi&&matchMedia('(hover:hover)').matches)fi.focus({preventScroll:true});
  if(k)$('#xpfb').scrollIntoView({block:'nearest',behavior:'smooth'})}
function xCheck(v){const R=XB.run;if(!R||R.K)return;const Q=R.Q,[g,e]=R.L[R.pos];let ok=false;
  if(Q.t==='gaps'){const vs=[...document.querySelectorAll('.xp-in input')].map(i=>i.value);if(vs.some(x=>!norm(x))){FEEL.play('warn');toast('Avval bo‘sh joyni to‘ldiring.');return}R.v=vs;ok=Q.accs.every((a,i)=>isOk(vs[i],a))}
  else{if(v==null){const el=$('#xpv');v=el?el.value:''}if(!norm(v)){FEEL.play('warn');toast(Q.t==='sel'?'Avval javobni tanlang.':'Avval javobni yozing.');return}R.v=v;ok=isOk(v,Q.acc)}
  R.K={ok};R.done++;FEEL.play(ok?'correct':'wrong');
  if(ok){R.ok++;const L=xLocal();L[e.key]={at:Date.now()};lset(XLK(),JSON.stringify(L));e.fixed=true}
  xDraw()}
function xEnd(){const R=XB.run;xSum();const pc=R.done?Math.round(R.ok/R.done*100):0;
  $('#ttl').textContent='Xatolarim';$('#sub').textContent='Natija';
  $('#main').innerHTML=`<div class="xb"><div class="xp-end"><div class="ring" style="--p:${pc}"><span>${R.ok}/${R.done}</span></div>
    <h2>${!R.done?'Bu yerda ishlanadigan savol topilmadi':R.ok===R.done?'Barakalla! Hammasi tuzatildi':R.ok?R.ok+' ta xato tuzatildi':'Hali tuzatilmadi'}</h2>
    <p>${R.done?'Tuzatilgan xatolar «Tuzatildi» bo‘limiga o‘tdi. Qolganlari ustida keyinroq yana ishlang.':''}${R.skip?` ${R.skip} ta savolni bu yerda ishlab bo‘lmaydi (masalan, gap tuzish, juftlash yoki matni yuklanmagan savol): ularni o‘z sahifasida ishlang.`:''}</p></div></div>`;
  const f=$('#footin');$('#foot').hidden=false;f.innerHTML='<button id="xpb">Ro‘yxatga qaytish</button>';$('#xpb').onclick=()=>{xList();scrollTo(0,0)};
  FEEL.play(R.done&&R.ok===R.done?'celebrate':'complete')}
async function xatoPage(){
  document.title='EDUNEST · Xatolarim';$('#ttl').textContent='Xatolarim';$('#sub').textContent='Multi-Level · xatolar ustida ishlash';
  $('#back').textContent='← Bosh sahifa';$('#back').href='./#/me';$('#jump').hidden=true;$('#foot').hidden=true;
  if(!isStu()){fail('Avval kiring','Xatolarim sahifasi o‘quvchilar uchun. Platformaga kiring.');return}
  watermark();document.addEventListener('click',xClick);
  $('#main').innerHTML='<div class="msg"><div class="spin"></div><p>Xatolar yuklanmoqda…</p></div>';
  let rows=null;
  try{const ctl=new AbortController(),t=setTimeout(()=>ctl.abort(),20000);
    const j=await (await fetch(CLOUD_URL+'?action=myans&id='+encodeURIComponent(SESSION.id)+'&t='+encodeURIComponent(SESSION.t),{signal:ctl.signal,cache:'no-store'})).json();clearTimeout(t);
    if(j&&j.ok&&Array.isArray(j.r)){rows=j.r;const s=JSON.stringify({t:Date.now(),r:rows});if(s.length<4e5)lset(XCK(),s)}
    else if(j&&j.error==='auth'){fail('Qayta kiring','Kirish muddati tugagan. Platformaga qaytadan kiring.');return}}
  catch(e){}
  if(!rows){let c=null;try{c=JSON.parse(ls(XCK())||'null')}catch(e){}if(c&&Array.isArray(c.r)){rows=c.r;XB.off=c.t||1}}
  if(!rows){$('#main').innerHTML='<div class="xb"><div class="xb-e"><b>Yuklanmadi</b>Internetni tekshirib, qayta urinib ko‘ring.<br><button type="button" id="xrt">Qayta urinish</button></div></div>';$('#xrt').onclick=()=>location.reload();return}
  const q=xQueue().filter(a=>!rows.some(r=>r.d===a.d&&String(r.x)===a.x&&r.ok===a.ok&&r.of===a.of&&Math.abs(r.at-a.at)<9e5));
  xBuild(rows.concat(q));xList()}
/* boot() (below) is the AI pages' entry too and stays exactly as it was: the new page starts through this small wrapper */
if(MLX){const boot0=boot;boot=function(){return 'xato' in H?xatoPage():boot0()}}
function script(){
  let html=SEC.script.map(p=>esc(p)).join('</p><p>');
  if(SEC.marks){html=html.replace(/\[(\d{1,2})\]/g,'<mark class="qm"><b>$1</b></mark>');$('#scr').innerHTML=`<div class="script"><h2>Script</h2><p class="hint">Raqamli belgilar — javob aytilgan joy.</p><p>${html}</p></div>`;HL.scan();return}
  (SEC.hl||[]).forEach((h,i)=>{const e=esc(h);const at=html.indexOf(e);if(at>=0)html=html.slice(0,at)+`<mark><b>${9+i}</b>${e}</mark>`+html.slice(at+e.length)});
  $('#scr').innerHTML=`<div class="script"><h2>Script</h2><p>${html}</p></div>`;HL.scan();
}

/* ---------- audio ---------- */
/* iPhone (02.12.2026, his "the audio is playing but no sound"): the main page's sounds (FEEL, ambient) set the tab's audio type to
   'ambient', and WebKit keeps that type for the whole tab, so a phone in silent mode muted this audio as well. While it plays the tab
   is 'playback' (heard like a video, as grammar.html does); when it stops, the tab's own type comes back. No navigator.audioSession
   (Android, computers, older iPhones): nothing changes. */
const LSES={prev:null,
  on(){try{const s=navigator.audioSession;if(s&&s.type!=='playback'){this.prev=s.type;s.type='playback'}}catch(e){}},
  off(){try{const s=navigator.audioSession;if(s&&this.prev!=null){if(s.type==='playback')s.type=this.prev;this.prev=null}}catch(e){}}};
addEventListener('pagehide',()=>LSES.off());   /* left while it played: the next page gets the tab's own type back */
async function player(){
  const pl=$('#pl');pl.innerHTML=`<div class="player"><div class="spin" style="width:30px;height:30px;margin:0;border-color:rgba(255,255,255,.25);border-top-color:#fff"></div><span class="lbl">Audio yuklanmoqda…</span></div>`;
  const direct=/\.mp3$/i.test(SEC.audio||'');
  try{
    if(!audioUrl||(direct&&audioUrl!==SEC.audio)){if(direct)audioUrl=SEC.audio;else{const raw=await load(SEC.audio);audioUrl=URL.createObjectURL(new Blob([raw],{type:'audio/mpeg'}))}}
  }catch(e){pl.innerHTML=`<div class="player"><span class="lbl">Audio yuklanmadi. Internetni tekshirib, sahifani yangilang.</span></div>`;return}
  // one audio object for the whole page: switching parts in a mock does not stop or restart it
  if(!window.AU||AU._src!==audioUrl){if(window.AU)AU.pause();window.AU=new Audio(audioUrl);AU._src=audioUrl;AU.preload=direct?'metadata':'auto'}
  const au=AU;
  const P='<svg viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg>',Pa='<svg viewBox="0 0 24 24"><path d="M6 5h4v14H6zM14 5h4v14h-4z"/></svg>';
  pl.innerHTML=`<div class="player"><button class="pp" id="pp" aria-label="Ijro etish">${au.paused?P:Pa}</button><div class="pr"><input type="range" id="sb" min="0" max="1000" value="0" aria-label="Audio joyi"><div class="tm"><span id="t0">0:00</span><span id="t1">–:––</span></div></div><button class="sk" id="bk" aria-label="10 soniya orqaga">−10s</button></div>`;
  const f=t=>isFinite(t)?Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0'):'–:––';
  const tu=()=>{const a=$('#t0'),b=$('#sb');if(!a)return;a.textContent=f(au.currentTime);if(au.duration&&b)b.value=Math.round(au.currentTime/au.duration*1000)};
  au.onloadedmetadata=()=>{const t=$('#t1');if(t)t.textContent=f(au.duration)};au.ontimeupdate=tu;
  au.onplay=()=>{LSES.on();const b=$('#pp');if(b){b.innerHTML=Pa;b.setAttribute('aria-label','Pauza')}};
  au.onpause=()=>{if(au.paused)LSES.off();const b=$('#pp');if(b){b.innerHTML=P;b.setAttribute('aria-label','Ijro etish')}};   /* au.paused: not when it plays again already */
  au.onerror=()=>{const l=$('#t1');if(l)l.textContent='xato'};
  if(au.duration)$('#t1').textContent=f(au.duration);tu();
  $('#pp').onclick=()=>{if(au.paused){LSES.on();au.play()}else au.pause()};   /* 'playback' before the first sound */
  $('#bk').onclick=()=>{au.currentTime=Math.max(0,au.currentTime-10)};
  $('#sb').oninput=e=>{if(au.duration)au.currentTime=e.target.value/1000*au.duration};
}

/* ---------- menu ---------- */
function menu(){
  $('#ttl').textContent=DOC.short;$('#sub').textContent=DOC.title;
  $('#main').innerHTML=`<div class="menu">${DOC.sections.map(s=>{let r=null;try{r=JSON.parse(ls(ST+'mashq:'+UID+':'+H.d+':'+s.id)||'null')}catch(e){}const d=r&&r.r;
    return `<a href="#d=${esc(H.d)}&x=${s.id}"><span class="num">${esc(s.label.replace(/\D/g,'')||'•')}</span><span>${esc(s.label)} · ${esc(s.title)}<small>${Object.keys(s.ans||{}).length?Object.keys(s.ans).length+' ta savol':s.kind==='study'?s.items.length+' ta '+esc(s.unit||'ibora'):s.kind==='write'?s.tasks.length+' ta topshiriq':s.kind==='note'?'o‘quv material':''}</small></span>${d?`<em>${d.ok}/${d.of}</em>`:''}</a>`}).join('')}</div>`;
}

let fs=+(ls(ST+'fs')||17);
function setFs(){document.documentElement.style.setProperty('--fs',fs+'px');lset(ST+'fs',fs)}
$('#fsp').onclick=()=>{fs=Math.min(24,fs+1);setFs()};$('#fsm').onclick=()=>{fs=Math.max(14,fs-1);setFs()};setFs();

async function boot(){
  if('speak' in H){if(!SESSION||!SESSION.t||SESSION.role==='teacher'){fail('Avval kiring','AI Speaking yordamchidan foydalanish uchun platformaga o‘quvchi sifatida kiring.');return}watermark();speakPage();return}
  if('ai' in H){if(!SESSION||!SESSION.t||SESSION.role==='teacher'){fail('Avval kiring','AI Writing yordamchidan foydalanish uchun platformaga o‘quvchi sifatida kiring.');return}watermark();aiPage();return}
  if(!H.d||!/^[a-z0-9-]+$/.test(H.d)){fail('Mashq topilmadi','Havola noto‘g‘ri. Xaritadan qayta oching.','./#/me');return}
  if(/^gr\d/.test(H.d)){location.replace('grammar.html'+location.hash);return}  /* grammar topics have their own page since 20.11.2026 (old map links keep working) */
  if(H.a)$('#back').href='./#/me/a/'+encodeURIComponent(H.a);
  if(!ls(ST+'k')){fail('Avval kiring','Bu mashq faqat EDUNEST o‘quvchilari uchun. Platformaga kiring va xaritadan oching.');return}
  try{DOC=await loadDoc(H.d)}
  catch(e){e.message==='net'?fail('Yuklanmadi','Internetni tekshirib, sahifani yangilang.','./#/me'):fail('Qayta kiring','Kirish muddati tugagan. Platformaga qaytadan kiring.');return}
  if(H.x==='all'&&DOC.exam){examBoot();return}
  SEC=DOC.sections.find(s=>s.id===H.x);
  if(!SEC){menu();return}
  restore();render();
}
addEventListener('hashchange',()=>location.reload());
/* sound, vibration and press feedback (FEEL, top of this script; 26.11.2026). AI Speaking and AI Writing keep exactly their own
   behaviour: no feedback on those pages (writing tasks switch it off in render()). Sounds wait while the listening audio plays and
   during a mock exam until its result (vibration still works). */
FEEL.init({ns:ST,off:('speak' in H)||('ai' in H),quiet:()=>!!(window.AU&&!window.AU.paused)||!!(EX&&EX.view!=='result')});
/* text highlighter (HL, top of this script; v2 27.11.2026 evening, like the computer IELTS test: yellow only, select → "Highlight",
   a highlight → "Clear" / "Clear all"): the passages, questions, instructions and listening script of every test and exercise.
   Not on vocabulary cards, writing tasks (they hold the AI Writing checker), AI Writing or AI Speaking.
   Highlights are kept per student, test and part; "Qayta ishlash" and a new mock attempt start with a clean text.
   30.11.2026 afternoon (his "make all tests and exercises highlightable"): "Xatolar ustida ishlash" too: the instruction, the question
   and the whole text under it, kept per test part (zone p = the text, so its highlights stay while the questions of that part change). */
const xHK=()=>{const R=XB.run,x=R&&R.Q&&R.L[R.pos];return x?ST+'hl:'+UID+':xato:'+x[0].k+':'+x[0].d+':'+(R.Q.sid||x[0].x):null};
HL.init({ns:ST,root:'#main',off:('speak' in H)||('ai' in H),
  key:()=>'xato' in H?xHK():SEC&&H.d&&SEC.kind!=='study'&&SEC.kind!=='write'&&(!EX||EX.view==='part'||EX.view==='review')?ST+'hl:'+UID+':'+H.d+':'+(EX?'x:':'')+SEC.id:null,
  units:'.instr,.paper h2,.paper>p,.paper .row,.paper h3.sub,.box .boxh>strong,.box>div:not([class]),.side h3,.side li>span,.qs .note,.qs .qh>div,.xp-c .xp-ins,.xp-c .xc-q',
  sub:{s:'#scr .script>p:not(.hint)',p:'.xpm .xpu'},out:'#scr,#res,#aft,#pl,.nt',skip:'.xpg,.xc-gap',cont:'.xpm',
  top:()=>{let b=0;for(const s of ['.bar','#xtabs']){const e=document.querySelector(s);if(e&&!e.hidden)b=Math.max(b,e.getBoundingClientRect().bottom)}return b},
  bottom:()=>{const f=$('#foot');return f&&!f.hidden?Math.max(0,innerHeight-f.getBoundingClientRect().top):0}});
boot();
