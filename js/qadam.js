/* EDUNEST Multi-Level · «one small step with AI» (ML - AI, 23.12.2026; source sessions\7-ml-ai\work\qadam). Loaded by mashq.html only on #ai and #speak.
   It adds one card and its own full-screen stage; the full checks and their code are not touched. Ice and ring: IELTS - AI's demo page. */
(function(){'use strict';
const CSS=`:host{--f:Onest,system-ui,-apple-system,"Segoe UI",sans-serif;--night:#0A0E14;--snow:#F4F8FB;--frost:#D6E2EC;--fog:#A3B3C2;--red:#E3101F;--ok:#2FBF71;--no:#F59E0B;--bar:56px}
*{box-sizing:border-box;margin:0}
button{font:inherit;color:inherit;cursor:pointer;-webkit-tap-highlight-color:transparent;touch-action:manipulation}
.scr{-webkit-user-select:none;user-select:none;-webkit-touch-callout:none}textarea{-webkit-user-select:text;user-select:text}
button:focus-visible,textarea:focus-visible{outline:3px solid #fff;outline-offset:3px}
[hidden]{display:none!important}
h1,h2,h3,h4{font-family:var(--f);font-weight:700;letter-spacing:-.01em;line-height:1.28;text-wrap:balance}
.scr{display:flex;flex-direction:column;min-height:calc(100vh - var(--bar));min-height:calc(100dvh - var(--bar));max-width:560px;margin:0 auto;padding:8px 16px 0}
#body{flex:1;display:flex;flex-direction:column}
.snow{--face:linear-gradient(174deg,#FBFEFF 0%,#EAF5FB 30%,#D3E8F3 66%,#AFD0E1 100%);--side:linear-gradient(180deg,#8FC0D8 0%,#4C86A5 50%,#235068 100%);--tx:#1A2632;--hd:#0A121A}
.nite{--face:linear-gradient(172deg,#2B4458 0%,#1E3141 36%,#152431 72%,#101C27 100%);--side:linear-gradient(180deg,#1A2E3E 0%,#0C1924 60%,#060D14 100%);--tx:#D9E6EF;--hd:#fff}
.ice{position:relative;display:block;text-align:left}
.ice>.side{position:absolute;inset:0;transform:translateY(var(--th,7px));background:var(--side)}
.ice>.face{position:relative;display:block;isolation:isolate;overflow:hidden;background:var(--face);color:var(--tx)}
.face>canvas{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}
.face>.in{position:relative;display:block}
.ic{flex:none;width:17px;height:17px;fill:none;stroke:currentColor;stroke-width:2.6;stroke-linecap:round;stroke-linejoin:round}
.voice{margin-top:14px}
.voice .in{display:grid;grid-template-columns:48px 1fr auto;align-items:center;gap:0 12px;padding:12px 18px 15px 13px}
.play{display:grid;place-items:center;width:48px;height:48px;padding:0;border:0;border-radius:50%;background:#17405A;color:#fff}
.play svg{width:22px;height:22px;fill:currentColor}.play .pa,.play.on .pl{display:none}.play.on .pa{display:block}
.play:active{background:#0F2F44}
.wave{display:flex;align-items:center;gap:2px;height:36px}
.wave i{flex:1;min-width:1px;border-radius:2px;background:rgba(23,64,90,.34)}.wave i.on{background:#17405A}
.dur{font:600 15px/1 var(--f);color:#2F536B}
.ask{grid-column:1/-1;padding:9px 3px 0;font:600 18px/1.35 var(--f);color:var(--hd)}
.chips{display:flex;justify-content:center;gap:9px;margin-top:20px}
.chip{--th:5px}.chip .in{display:flex;align-items:center;gap:7px;height:42px;padding:0 16px;font:600 16px/1 var(--f);white-space:nowrap}
.chip .ic{display:none;color:#0F6E3E}.chip.snow .ic{display:block}
.cw{position:relative}
.idea{position:absolute;left:50%;top:calc(100% + 13px);font:500 16px/1.25 var(--f);font-style:normal;color:#BFE1F2;white-space:nowrap;opacity:0;transform:translate(-50%,-6px);transition:opacity .35s,transform .45s cubic-bezier(.2,.9,.3,1);pointer-events:none}
.silent:not(.live) .idea{opacity:1;transform:translate(-50%,0)}.silent:not(.live) .cw:nth-child(2) .idea{transition-delay:.16s}.silent:not(.live) .cw:nth-child(3) .idea{transition-delay:.32s}
.mid{position:relative;flex:1 1 0;min-height:104px;margin:16px 0 8px;overflow:hidden}
.mid.cut{-webkit-mask-image:linear-gradient(transparent,#000 26px);mask-image:linear-gradient(transparent,#000 26px)}
.hd{position:absolute;inset:0;display:grid;place-content:center;gap:8px;text-align:center;transition:opacity .25s,transform .3s}
.hd h2{font-size:27px}.hd p{font-size:17px;color:var(--frost)}
.live .hd{opacity:0;transform:translateY(-10px)}
.said{position:relative;font:500 20px/1.42 var(--f);transition:transform .32s cubic-bezier(.2,.8,.3,1)}
.said span{display:inline-block;opacity:0;transform:translateY(7px);transition:opacity .22s,transform .28s cubic-bezier(.2,.9,.3,1)}
.said span.on{opacity:1;transform:none}
.mic{position:relative;width:var(--s);height:var(--s);margin:0 auto}
.mic canvas{position:absolute;pointer-events:none}
.drip{position:absolute;left:61%;top:97%;width:6px;height:8px;border-radius:50% 50% 50% 50%/62% 62% 40% 40%;background:radial-gradient(circle at 36% 60%,#fff,#BFE1F2 60%);opacity:0;pointer-events:none;animation:drip 3.4s 1.4s infinite}
@keyframes drip{0%,40%{transform:translateY(-3px) scale(.2);opacity:0}52%{opacity:1}72%{transform:none;opacity:1;animation-timing-function:cubic-bezier(.5,0,.9,.5)}92%,100%{transform:translateY(38px) scale(.9,1.25);opacity:0}}
.live .drip,.grown .drip{display:none}
.rec{position:absolute;left:22.5%;top:22.5%;display:grid;place-items:center;width:55%;height:55%;padding:0;border:0;border-radius:50%;background:radial-gradient(circle at 36% 26%,#FA3542 0%,#E3101F 48%,#BC0A17 100%);color:#fff;
box-shadow:inset 0 2px 1px rgba(255,255,255,.4),inset 0 -6px 14px rgba(90,0,8,.35),0 14px 30px -10px rgba(227,16,31,.75);transform:scale(var(--v,1));touch-action:none;-webkit-touch-callout:none;-webkit-user-select:none;user-select:none}
.rec svg{width:42%;height:42%;fill:none;stroke:currentColor;stroke-width:3.3;stroke-linecap:round;stroke-linejoin:round;pointer-events:none}.rec rect{fill:currentColor}
.rec:active,.live .rec{background:radial-gradient(circle at 40% 34%,#F02634 0%,#D50E1C 50%,#A80813 100%);box-shadow:inset 0 3px 10px rgba(90,0,8,.5),0 6px 18px -8px rgba(227,16,31,.8)}
.num{position:absolute;inset:0;display:grid;place-content:center;justify-items:center;gap:4px}
.num b{font:700 calc(var(--s)*.27)/1 var(--f);letter-spacing:-.04em;font-variant-numeric:tabular-nums}.num span{font:500 17px/1 var(--f);color:var(--frost)}
.under{position:relative;margin-top:16px;text-align:center;font:600 18px/1.3 var(--f)}.under b{font:700 21px/1 var(--f);font-variant-numeric:tabular-nums}
.note{min-height:46px;padding-top:4px;text-align:center;font-size:16px;color:#9BEBC0}
.sheet{margin-top:16px}.sheet .in{padding:16px 18px 18px}
.qs{display:block;margin-bottom:7px;font:600 15px/1.35 var(--f);color:#33566E}
.tr{display:block;font:500 17px/1.6 var(--f);color:var(--hd)}
mark{background:none;color:inherit}
mark.x{text-decoration-line:underline;text-decoration-style:wavy;text-decoration-color:#C26A00;text-decoration-thickness:1.8px;text-underline-offset:5px;-webkit-box-decoration-break:clone;box-decoration-break:clone}
mark.v{color:#0B5C34;font-weight:600;text-decoration-line:underline;text-decoration-color:#2FBF71;text-decoration-thickness:2.5px;text-underline-offset:5px}
.bit{margin-top:24px}.bit h3{display:flex;align-items:center;gap:9px;font-size:18.5px}
.bit p{margin-top:6px;color:var(--frost)}
.good h3 .ic{width:26px;height:26px;padding:5px;border-radius:50%;background:var(--ok);color:#06140C;stroke-width:2.8}
.pair{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin:13px 0 16px}
.one .in span{text-wrap:balance}
.one .in{display:flex;align-items:center;gap:9px;min-height:66px;padding:10px 13px;font:600 16.5px/1.3 var(--f);color:var(--hd)}
.one.bad .ic{color:#FFB53D}.one.right .ic{color:#0F6E3E}
.act{position:sticky;bottom:0;z-index:20;margin:auto -16px 0;padding:18px 16px calc(14px + env(safe-area-inset-bottom));background:linear-gradient(rgba(11,18,26,0),#0B131C 26%)}
.go{display:block;width:100%;min-height:58px;border:0;border-radius:12px;background:var(--red);color:#fff;font:700 17.5px/1.2 var(--f);box-shadow:0 16px 32px -14px rgba(227,16,31,.85);transition:background .15s,transform .09s}
.go:active{background:#C70D1A;transform:translateY(2px)}@media(hover:hover){.go:hover:not(:disabled){background:#C70D1A}}.go:disabled{background:#8E1019;color:#F6D9DB;cursor:default}
.grown .mic{--s:calc(var(--n)*.72)!important;margin-top:16px}.grown .mic canvas{transform:scale(.72);transform-origin:26px 26px}
.grew{margin:18px 0 0;text-align:center;font-size:18px;color:var(--frost)}.grew b{display:block;font:700 22px/1.3 var(--f);letter-spacing:-.01em;color:#fff}
.grown .sheet{margin-top:18px}.grown .bit{margin-top:20px}
.ask2{margin:15px 2px 13px;font-size:19px;white-space:nowrap}
.blocks{display:flex;gap:6px;position:relative;z-index:2}
.blk{--th:12px;flex:1 1 auto;padding:0;border:0;background:none;transition:transform .22s cubic-bezier(.2,.8,.3,1),opacity .3s}
.blk .in{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:7px;height:82px;padding:0 7px;color:var(--hd)}
.blk b{font:700 25px/1 var(--f)}.blk span span{font:600 14.5px/1 var(--f)}.blk .ic{display:none;position:absolute;right:8px;top:8px;width:15px;height:15px;color:#0F6E3E;stroke-width:3}
.blk:active,.blk.on{transform:translateY(4px)}
.blk.on{filter:drop-shadow(0 0 9px rgba(205,232,246,.85))}.blk.off{opacity:.5}
svg.bc{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}.bc path{fill:none;stroke-linejoin:round;stroke-linecap:round;stroke-dasharray:1 1}.bc .lt{stroke:#EAF6FC;stroke-width:1.6}.bc .dk{stroke:#04090E;stroke-width:2.2}
.blk.light{--th:5px;transform:translateY(-7px);opacity:1}.blk.light .ic{display:block}.blk.light.off{opacity:.62}
.essay{--th:10px;margin-top:13px}
.essay::before{content:"";position:absolute;left:3%;right:3%;bottom:-32px;height:60px;background:radial-gradient(closest-side,rgba(1,6,11,.8),rgba(1,6,11,0))}
.psg{position:relative;padding:18px 18px 19px}
.psg h4{position:relative;margin-bottom:8px;font-size:16.5px;color:var(--hd)}
.psg p,.shard p{font:400 16.5px/1.58 var(--f)}
.psg p{position:relative}
.veil{position:absolute;inset:0;z-index:2;opacity:0;pointer-events:none;background:linear-gradient(165deg,rgba(246,251,254,.82),rgba(224,236,245,.74) 48%,rgba(240,247,252,.84));-webkit-backdrop-filter:blur(1.7px);backdrop-filter:blur(1.7px);transition:opacity .42s}
.veil canvas{position:absolute;inset:0;width:100%;height:100%}
.frozen .veil{opacity:1}
.s.lit,.s.fixed{position:relative}.s.lit{z-index:4;color:var(--hd)}
.s.fixed::after{content:"";padding-left:24px;background:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16' fill='none' stroke='%230F8A4C' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M2.6 8.6 6.4 12.3 13.4 4.2'/%3E%3C/svg%3E") 5px center/15px 15px no-repeat}
svg.wn{position:absolute;inset:0;width:100%;height:100%;z-index:3;overflow:visible;pointer-events:none}
.wn path{stroke-linejoin:round}.wn .glow{fill:none;stroke:var(--ok);stroke-width:18;opacity:0}.wn .rim{fill:none;stroke:#7FA6BE;stroke-width:3.4}.wn .clear{fill:#fff}.wn.new .rim{stroke:#57C88B}
.fall{position:absolute;inset:0;z-index:12;pointer-events:none}
.shard{position:absolute;overflow:hidden;background:#6E9DB8;color:#0A121A;will-change:transform}.shard>div{position:absolute;inset:0;overflow:hidden;background:linear-gradient(172deg,#fff,#D9ECF5)}.shard p{position:absolute;margin:0}
.fall svg.cr{position:absolute;inset:0;width:100%;height:100%;overflow:visible}.cr path{fill:none;stroke-linejoin:round;stroke-linecap:round;stroke-dasharray:1 1}.cr .dark{stroke:rgba(18,58,83,.72)}.cr .lit{stroke:#fff}
.chipp{position:absolute;opacity:0;background:linear-gradient(135deg,#fff,#8FC0D8);clip-path:polygon(0 24%,66% 0,100% 74%,28% 100%)}
.low{position:relative;padding:23px 0 4px}
.low h3{font-size:19px}.low>p{margin-top:7px;color:var(--frost)}
.low .honest{font-size:16px;line-height:1.45;color:var(--fog)}
.low label{font:700 17px/1.3 var(--f);letter-spacing:-.01em}
textarea{display:block;width:100%;margin-top:11px;padding:12px 14px;border:2px solid #7FA6BE;border-radius:12px;background:var(--snow);color:#0E1923;font:500 17px/1.5 var(--f);resize:none}
textarea.miss{border-color:var(--no)}
.low .hint{margin-top:9px}.low .hint:empty:not([style]){display:none}.hint b{color:#FFC257}
.tight .voice .in{grid-template-columns:48px 1fr;padding:9px 14px 11px 11px}.tight .wave,.tight .dur{display:none}.tight .ask{grid-column:auto;padding:0;font-size:17px}.tight .voice{margin-top:10px}.tight .chips{margin-top:15px}.tight .mid{min-height:92px;margin:10px 0 4px}.tight .hd h2{font-size:23px}.tight .said{font-size:17.5px}.tight .under{margin-top:10px;font-size:17px}.tight .note{min-height:30px;padding-top:0}
.tight{padding-top:2px}.tight .ask2{margin:10px 2px 9px;font-size:18px}.tight .blk{--th:9px}.tight .blk .in{height:62px;gap:5px}.tight .blk b{font-size:21px}.tight .blk .ic{right:6px;top:6px}.tight .essay{--th:8px;margin-top:10px}.tight .psg{padding:13px 16px 12px}.tight .psg h4{margin-bottom:4px;font-size:15.5px}.tight .psg p,.tight .shard p{font-size:16px;line-height:1.5}.tight .low{padding-top:18px}.tight .low h3{font-size:17px}.tight .low>p{margin-top:5px;line-height:1.42}.tight .low .honest{line-height:1.36}.tight .low label{font-size:16px}.tight textarea{margin-top:8px;padding:9px 12px}.tight .low .hint{margin-top:7px}.tight.b .act{padding:13px 16px calc(12px + env(safe-area-inset-bottom))}
.tight.res .qs{display:none}.tight.res .bit{margin-top:16px}
@media(max-width:374px){.chips{gap:7px}.chip .in{padding:0 13px;font-size:15.5px}.ask2{font-size:17.5px}.blocks{gap:5px}.blk .in{padding:0 5px}.blk span span{font-size:14px}.pair{gap:8px}.one .in{padding:9px 10px;font-size:16px;gap:7px}.psg{padding-left:16px;padding-right:16px}.psg h4,.tight .psg h4{font-size:15px}.tight .ask2{font-size:17.5px}}
@media(max-width:345px){.ask2,.tight .ask2{font-size:16.5px;margin-left:0}}
@media(max-height:480px){.act,.tight.b .act{padding:6px 16px;background:none}}@media(max-height:330px){.act,.tight.b .act{position:static}}
@media(prefers-reduced-motion:reduce){*{transition:none!important}.drip{display:none}}
:host{position:fixed;inset:0 0 auto;height:100vh;height:100dvh;z-index:9000}
.stg{position:absolute;inset:0;display:flex;flex-direction:column;color:var(--snow);font:400 17px/1.5 var(--f);-webkit-font-smoothing:antialiased;color-scheme:dark;background:radial-gradient(130% 680px at 50% 130px,#1D4660 0%,#12293C 38%,rgba(10,14,20,0) 82%) no-repeat,var(--night)}
h2,h3,h4{font-family:var(--f);font-weight:800;letter-spacing:-.01em;line-height:1.28;text-wrap:balance}
.stg{--low:max(env(safe-area-inset-bottom,0px),var(--tga-bot,0px));padding-top:max(env(safe-area-inset-top,0px),var(--tga-top,0px))}.act,.tight.b .act{padding-bottom:calc(14px + var(--low))}@media(max-height:480px){.act,.tight.b .act{padding-bottom:calc(6px + var(--low))}}
.top{flex:none;display:flex;align-items:center;gap:12px;height:var(--bar);padding:0 max(8px,env(safe-area-inset-right,0px)) 0 max(18px,env(safe-area-inset-left,0px));border-bottom:1px solid rgba(214,226,236,.18);background:#0A0E14}
.top b{flex:1;font:800 17px/1 var(--f)}.top button{min-width:48px;min-height:48px;padding:0 14px;border:1px solid rgba(214,226,236,.5);border-radius:12px;background:rgba(214,226,236,.1);color:#fff;font:700 15px/1 var(--f)}
.stg:focus{outline:none}
.view{flex:1;overflow:hidden auto;overscroll-behavior:contain;scroll-padding:12px 0 100px}.scr{min-height:100%;overflow-y:clip}
.voice .in{grid-template-columns:48px 1fr}.voice.on .wave i{animation:say .7s ease-in-out infinite alternate}.voice.on .wave i:nth-child(3n){animation-delay:-.25s}.voice.on .wave i:nth-child(3n+1){animation-delay:-.5s}@keyframes say{from{transform:scaleY(.45)}to{transform:scaleY(1)}}
.a:not(.res) .chips{gap:14px}.a:not(.res) .cw{display:flex;flex-direction:column;align-items:center}.idea{position:static;margin-top:12px;transform:translateY(-6px)}.silent:not(.live) .idea{transform:none}
.a:not(.res) .cw{margin-inline:var(--sl,0);transition:margin .45s cubic-bezier(.2,.9,.3,1)}.a.silent:not(.live) .cw{margin-inline:0}
.chip.now{filter:drop-shadow(0 0 8px rgba(205,232,246,.9))}.res .chips{margin-top:18px}
.cue{position:absolute;inset:0;display:grid;place-content:center;text-align:center;font:700 27px/1.25 var(--f);color:#fff}
.mid{overflow:visible}.under{min-height:24px}.note{color:#BFE1F2}.a .priv{margin:6px 0 14px}
.priv,.left{font-size:15px;line-height:1.4;color:var(--fog);text-align:center}.low .left{text-align:left}.more{margin-top:auto;padding-top:14px}.more+.act{margin-top:0;padding-top:12px}:host(.short) .act{position:static}
.grown .grew,.grown .sheet,.grown .chips{margin-top:12px}.grown .bit{margin-top:14px}.fail .mic{opacity:.4}.fail .mid{min-height:0}.fail .cue{opacity:0}.fail .chip.now{filter:none}.wait .mic{animation:wait 1.5s ease-in-out infinite alternate}@keyframes wait{from{opacity:1}to{opacity:.55}}.rec:disabled{cursor:default}
.scr.wait .act,.scr.live .act{margin-top:0}.ask2.wrap{white-space:normal}.b .sheet .ask{display:block;padding:0}
.s.lit mark.x{color:#8A3F00}.psg p{overflow-wrap:anywhere}.one .in span,.tr,.ask{overflow-wrap:anywhere}.low>p+p{margin-top:9px}
.tight:not(.second) .mid{min-height:46px}.tight .priv{margin:4px 0 8px;font-size:14px}.tight .low{padding-top:12px}.tight .ask2{margin:8px 2px}.tight.b .act{padding-top:9px}
@media(max-height:480px) and (min-width:600px){.scr{max-width:840px}#body{display:grid;grid-template-columns:minmax(0,1fr) 230px;grid-template-rows:repeat(11,auto) 1fr;column-gap:26px}:where(#body>*){grid-column:1}
.act,.tight.b .act,:host(.short) .act{position:sticky;grid-column:2;grid-row:1/span 12;align-self:end;margin:0;padding:6px 0 calc(12px + var(--low))}.go{padding:10px 12px}.grown .mic{grid-column:2;grid-row:1/span 4}.tight .low{padding-top:9px}.tight .ask2{margin:4px 2px}.tight .blk .in{height:50px}.tight .essay{margin-top:6px}.tight textarea,.tight .low .hint{margin-top:5px}.grew,.grown .sheet,.res .chips{margin-top:9px}.tight.res .bit{margin-top:11px}.more{padding-top:2px}
.a:not(.res) #body{grid-template-rows:auto auto 1fr auto auto}.a:not(.res) .mid{min-height:46px}.a:not(.res) .mic{grid-column:2;grid-row:1/4;align-self:center}.a:not(.res) .under{grid-column:2;grid-row:4}.a:not(.res) .note{grid-column:2;grid-row:5}.a:not(.res) .priv,.a:not(.res) .act{grid-column:1;grid-row:4/6;align-self:center}}
@media(prefers-reduced-motion:reduce){.wait .mic,.voice.on .wave i{animation:none}}`,
CARDCSS=`#qsc{display:grid;grid-template-columns:minmax(0,1fr);gap:14px;margin:0 0 14px;padding:18px 18px 16px;border-radius:20px;color:#F4F8FB;background:radial-gradient(120% 170% at 85% 0%,#235472 0%,#12293C 46%,#0A0E14 100%)}
#qsc>div>h2{margin:0 0 6px;font-size:21px;font-weight:800;line-height:1.2;color:#fff}#qsc>div>p{margin:0;font-size:16px;line-height:1.45;color:#D6E2EC}#qsc>div>small{display:block;margin-top:8px;font-size:14.5px;color:#A9BAC9}
#qsc>button{min-height:54px;padding:0 26px;border:0;border-radius:12px;background:#E3101F;color:#fff;font-family:inherit;font-size:17.5px;font-weight:800;line-height:1.2;cursor:pointer}#qsc>button:active{background:#C70D1A}#qsc>button:disabled{opacity:.75;cursor:wait}#qsc>button:focus-visible{outline:3px solid #fff;outline-offset:3px}
#qsm:empty,#qsc #smsg:empty{display:none}#qsm .aierr,#qsc .sptip{margin:0}#qsm .aierr{color:var(--ink,#141B2D)}@media(min-width:700px){#qsc{grid-template-columns:minmax(0,1fr) auto;align-items:center}#qsm,#qsc #smsg{grid-column:1/-1}}`;
/* ---------- the kit's ice (test-copies/_kit/ice.js, 23.12.2026), taken over: helpers, the cut outline, what is inside the ice, frost, a rough line ---------- */
const NS='http://www.w3.org/2000/svg',cl=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),eo=x=>1-Math.pow(1-cl(x),3),f1=n=>n.toFixed(1);
function rng(s){let h=1779033703^s.length;for(const c of s){h=Math.imul(h^c.charCodeAt(0),3432918353);h=h<<13|h>>>19}
  return()=>{h=Math.imul(h^h>>>16,2246822507);h=Math.imul(h^h>>>13,3266489909);return((h^=h>>>16)>>>0)/4294967296}}
const D=P=>'M'+P.map(p=>f1(p[0])+' '+f1(p[1])).join('L');
const el=(n,a,p)=>{const e=document.createElementNS(NS,n);for(const k in a)e.setAttribute(k,a[k]);p&&p.appendChild(e);return e};

/* ---------- the slab: its cut outline and what is inside the ice ---------- */
function outline(W,H,r){const a=9+r()*6,b=14+r()*9,c=12+r()*9,d=9+r()*7,x=W*(.6+r()*.22),y=H*(.5+r()*.22),z=H*(.24+r()*.2);
  return[[a,0],[x-10,0],[x-3,3.4],[x+8,0],[W-b,0],[W,b*.75],[W,y-9],[W-3.4,y],[W,y+11],[W,H-c],[W-c*1.15,H],[d*1.3,H],[0,H-d],[0,z+9],[3,z],[0,z-10],[0,a*1.1]]}
function ice(cv,W,H,P,seed,night,n=11){
  const q=Math.min(2,devicePixelRatio||1),g=cv.getContext('2d'),r=rng('ice'+seed),lt=night?'186,220,240':'255,255,255',dk=night?'2,9,16':'66,106,136';
  cv.width=Math.round(W*q);cv.height=Math.round(H*q);g.scale(q,q);g.lineJoin='round';
  // planes that start at the edges, so the words in the middle stay calm
  for(let i=0;i<n;i++){const s=i%4,k=.06+r()*.88,a=s===0?[k*W,0]:s===1?[W,k*H]:s===2?[k*W,H]:[0,k*H],t=Math.atan2(H/2-a[1],W/2-a[0])+(r()-.5)*1.7,l=55+r()*130,w=.18+r()*.42,
      b=[a[0]+Math.cos(t-w)*l,a[1]+Math.sin(t-w)*l],m=l*(.55+r()*.7),c=[a[0]+Math.cos(t+w)*m,a[1]+Math.sin(t+w)*m],G=g.createLinearGradient(a[0],a[1],(b[0]+c[0])/2,(b[1]+c[1])/2),on=i%3!==1;
    G.addColorStop(0,`rgba(${on?lt:dk},${on?(night?.2:.95):(night?.42:.17)})`);G.addColorStop(1,`rgba(${on?lt:dk},0)`);
    g.fillStyle=G;g.beginPath();g.moveTo(a[0],a[1]);g.lineTo(b[0],b[1]);g.lineTo(c[0],c[1]);g.closePath();g.fill();
    const L=g.createLinearGradient(a[0],a[1],b[0],b[1]);L.addColorStop(0,`rgba(${dk},${night?.7:.3})`);L.addColorStop(1,`rgba(${dk},0)`);
    g.strokeStyle=L;g.lineWidth=1;g.beginPath();g.moveTo(a[0]+1,a[1]+1);g.lineTo(b[0]+1,b[1]+1);g.stroke();
    const M=g.createLinearGradient(a[0],a[1],b[0],b[1]);M.addColorStop(0,`rgba(${lt},${night?.45:1})`);M.addColorStop(1,`rgba(${lt},0)`);
    g.strokeStyle=M;g.beginPath();g.moveTo(a[0],a[1]);g.lineTo(b[0],b[1]);g.stroke()}
  // chains of bubbles, as in lake ice
  for(let k=0;k<Math.min(4,n>>1);k++){let x=k%2?W-7-r()*12:7+r()*12,y=H*(.16+r()*.7);for(let i=0,n=2+r()*4|0;i<n;i++){const R=.6+r()*r()*2.6;g.beginPath();g.arc(x,y,R,0,7);g.fillStyle=`rgba(${lt},${night?.3:.95})`;g.fill();
      g.strokeStyle=`rgba(${dk},${night?.6:.38})`;g.lineWidth=.6;g.stroke();x+=(r()-.5)*11;y+=4+r()*13}}
  // the cut edge: bright where light falls, blue where it does not
  for(let i=0;i<P.length;i++){const a=P[i],b=P[(i+1)%P.length],dx=b[0]-a[0],dy=b[1]-a[1],n=Math.hypot(dx,dy)||1,k=(dy/n)*-.5+(-dx/n)*-.86;
    g.strokeStyle=k>0?`rgba(${lt},${night?.35+.5*k:1})`:`rgba(${dk},${night?.75:.2+.3*-k})`;g.lineWidth=k>0?4:3.4;g.beginPath();g.moveTo(a[0],a[1]);g.lineTo(b[0],b[1]);g.stroke()}
  const I=P.map(p=>[W/2+(p[0]-W/2)*(1-13/W),H/2+(p[1]-H/2)*(1-13/H)]);
  g.strokeStyle=`rgba(${dk},${night?.35:.13})`;g.lineWidth=1;g.beginPath();I.forEach((p,i)=>i?g.lineTo(p[0]+.8,p[1]+.8):g.moveTo(p[0]+.8,p[1]+.8));g.closePath();g.stroke();
  g.strokeStyle=`rgba(${lt},${night?.16:.9})`;g.beginPath();I.forEach((p,i)=>i?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1]));g.closePath();g.stroke()}
function frost(cv,W,H,night){           // small six-armed needles, drawn once
  const q=Math.min(2,devicePixelRatio||1),g=cv.getContext('2d'),r=rng('frost');cv.width=Math.round(W*q);cv.height=Math.round(H*q);g.scale(q,q);g.lineCap='round';
  for(let i=0,n=W*H/560;i<n;i++){const x=r()*W,y=r()*H,a0=r()*6.3,l=3+r()*r()*15,arms=2+(r()*4|0);g.strokeStyle=`rgba(${night?'190,220,238':'255,255,255'},${(night?.07:.5)+r()*(night?.17:.5)})`;g.lineWidth=.5+r()*.7;g.beginPath();
    for(let j=0;j<arms;j++){const a=a0+j*Math.PI/3,c=Math.cos(a),s=Math.sin(a);g.moveTo(x,y);g.lineTo(x+c*l,y+s*l);if(l>7)for(const z of[-1,1]){g.moveTo(x+c*l*.55,y+s*l*.55);g.lineTo(x+c*l*.55+Math.cos(a+z*1.05)*l*.35,y+s*l*.55+Math.sin(a+z*1.05)*l*.35)}}g.stroke()}}
function rough(P,r,step=11,amp=1.7){const Q=[P[0]];for(let i=1;i<P.length;i++){const[a,b]=P[i-1],[c,e]=P[i],L=Math.hypot(c-a,e-b)||1,n=Math.max(1,Math.round(L/step));
    for(let k=1;k<=n;k++){const f=k/n,o=k===n?0:(r()-.5)*2*amp;Q.push([a+(c-a)*f-(e-b)/L*o,b+(e-b)*f+(c-a)/L*o])}}return Q}
/* ---------- any box as a piece of ice ---------- */
const $ = i => ROOT.getElementById(i), calm = matchMedia('(prefers-reduced-motion: reduce)');
/* box: <… class="ice snow|nite"><i class="side"></i><… class="face"><canvas></canvas>words</…></…>. Small pieces get smaller corners. */
function cut(box, seed) {
  const face = box.querySelector('.face'), side = box.querySelector('.side'), W = face.offsetWidth, H = face.offsetHeight; if (!W || !H) return null;
  const k = Math.min(1, Math.max(.34, H / 120)), P = outline(W / k, H / k, rng('cut' + seed)).map(p => [p[0] * k, p[1] * k]), cp = 'polygon(' + P.map(p => f1(p[0]) + 'px ' + f1(p[1]) + 'px').join(',') + ')';
  face.style.clipPath = cp; if (side) side.style.clipPath = cp; const cv = face.querySelector('canvas'); if (cv) ice(cv, W, H, P, seed, box.classList.contains('nite'), H < 50 ? 2 : H < 95 ? 5 : 11); return P;
}
const piece = (tag, cls, inner, attr = '') => `<${tag} class="ice ${cls}" ${attr}><i class="side"></i><span class="face"><canvas></canvas><span class="in">${inner}</span></span></${tag}>`;
const SVG = {
  ok: '<svg class="ic" viewBox="0 0 16 16" aria-hidden="true"><path d="M2.6 8.6 6.4 12.3 13.4 4.2"/></svg>', no: '<svg class="ic" viewBox="0 0 16 16" aria-hidden="true"><path d="M3.8 3.8l8.4 8.4M12.2 3.8l-8.4 8.4"/></svg>',
  mic: '<svg viewBox="0 0 48 48" aria-hidden="true"><rect x="17.5" y="6" width="13" height="23" rx="6.5"/><path d="M11 23.5c0 7.4 5.8 12.7 13 12.7s13-5.3 13-12.7M24 36.2V43M17.5 43h13"/></svg>',
  play: '<svg viewBox="0 0 20 20" aria-hidden="true"><path class="pl" d="M6.2 3.6v12.8L16.6 10z"/><path class="pa" d="M5.4 3.8h3.2v12.4H5.4zM11.4 3.8h3.2v12.4h-3.2z"/></svg>'
};
let free = 0; /* a second tap right after a change of the screen presses nothing */
const hush = ms => { free = performance.now() + ms; }, tapped = f => e => { if (performance.now() < free) return; f(e); };
const rise = (e, d = 0, y = 16) => { if (e && !calm.matches) e.animate([{ opacity: 0, transform: `translateY(${y}px)` }, { opacity: 1, transform: 'none' }], { duration: 420, delay: d, easing: 'cubic-bezier(.16,1,.3,1)', fill: 'backwards' }); };
/* ---------- the ring of ice round the red button: it melts while somebody speaks ---------- */
/* S = width in px, o.mark = the share of the ring where the last time ended (0..1), o.name = the number that stands beside that mark */
function Ring(cv, S, o = {}) {
  const T = Math.PI * 2, up = -Math.PI / 2, q = Math.min(2, devicePixelRatio || 1), Z = 26, H = S + 66, g = cv.getContext('2d'), c = S / 2, A = S * .468, B = S * .356, M = (A + B) / 2, h = (A - B) / 2, dp = Math.round(S * .036);
  cv.width = Math.round((S + 2 * Z) * q); cv.height = Math.round((H + 2 * Z) * q); cv.style.cssText = `left:${-Z}px;top:${-Z}px;width:${S + 2 * Z}px;height:${H + 2 * Z}px`;
  const r = rng('ring' + (o.seed || 'a')), xy = (a, R) => [c + Math.cos(a) * R, c + Math.sin(a) * R], N = 38, out = [], inn = [];
  for (let i = 0; i < N; i++) { out.push([up + (i + (r() - .5) * .6) / N * T, A - r() * S * .017]); inn.push([up + (i + .5 + (r() - .5) * .6) / N * T, B + r() * S * .015]); }
  const band = (G, dy = 0) => { G.beginPath(); for (const L of [out, inn]) { L.forEach(([a, R], i) => { const p = xy(a, R); i ? G.lineTo(p[0], p[1] + dy) : G.moveTo(p[0], p[1] + dy); }); G.closePath(); } };
  const sheet = () => { const e = document.createElement('canvas'); e.width = cv.width; e.height = cv.height; const G = e.getContext('2d'); G.setTransform(q, 0, 0, q, Z * q, Z * q); G.lineJoin = 'round'; G.lineCap = 'round'; return [e, G]; };
  /* the side under the face: the ring is thick */
  const [side, s] = sheet(); { const L = s.createLinearGradient(0, 0, 0, S); L.addColorStop(0, '#9CC9DF'); L.addColorStop(.5, '#4C86A5'); L.addColorStop(1, '#1D4560'); s.fillStyle = L; for (let d = dp; d > 0; d--) { band(s, d); s.fill('evenodd'); } }
  /* the soft light round the whole ring: only the shadow of the shape, which itself lies outside the picture; it fades when the melting begins */
  const [halo, u] = sheet(); u.shadowColor = 'rgba(120,190,226,.5)'; u.shadowBlur = S * .085 * q; u.shadowOffsetX = 3000 * q; u.translate(-3000, 0); u.fillStyle = '#fff'; band(u, 2); u.fill('evenodd');
  /* the face: cut planes, seams between the blocks, bubbles, frost, light on the edges */
  const [face, f] = sheet(); {
    const L = f.createLinearGradient(S * .2, 0, S * .72, S); [['0', '#FFFFFF'], ['.34', '#E9F5FB'], ['.68', '#C6E0ED'], ['1', '#98C2D7']].forEach(k => L.addColorStop(+k[0], k[1])); f.fillStyle = L; band(f); f.fill('evenodd'); f.save(); band(f); f.clip('evenodd');
    const K = 13, at = []; for (let i = 0; i < K; i++) at.push(up + .16 + (i + (r() - .5) * .62) / K * T);
    at.forEach((a, i) => { const b = i + 1 < K ? at[i + 1] : at[0] + T, w = r(); f.beginPath(); f.arc(c, c, A + 4, a, b); f.arc(c, c, B - 4, b, a, true); f.closePath(); f.fillStyle = w > .46 ? `rgba(255,255,255,${(w - .4) * .62})` : `rgba(52,98,128,${(.5 - w) * .42})`; f.fill(); });
    for (let i = 0; i < 46; i++) { const a = r() * T, on = i % 3 !== 1, edge = r() < .55 ? A : B, p = xy(a, edge), w = .06 + r() * .17, p2 = xy(a + w, edge), z = xy(a + w * (r() * 1.8 - .4), M + (edge === A ? -1 : 1) * h * (r() * 1.5 - .3)), G = f.createLinearGradient(p[0], p[1], z[0], z[1]);
      G.addColorStop(0, on ? 'rgba(255,255,255,.95)' : 'rgba(58,106,136,.34)'); G.addColorStop(1, on ? 'rgba(255,255,255,0)' : 'rgba(58,106,136,0)'); f.fillStyle = G; f.beginPath(); f.moveTo(...p); f.lineTo(...p2); f.lineTo(...z); f.closePath(); f.fill(); }
    at.forEach(a => { const P = [[a, B - 3], [a + (r() - .5) * .07, B + h * .7], [a + (r() - .5) * .08, B + h * 1.35], [a + (r() - .5) * .05, A + 3]].map(k => xy(...k)); [['rgba(30,72,98,.6)', 1.5, 0], ['rgba(255,255,255,.95)', 1.1, 1.2]].forEach(([k, w, d]) => { f.strokeStyle = k; f.lineWidth = w; f.beginPath(); P.forEach((p, i) => i ? f.lineTo(p[0] + d, p[1] + d) : f.moveTo(p[0] + d, p[1] + d)); f.stroke(); }); });
    for (let i = 0; i < 90; i++) { const p = xy(r() * T, B + r() * (A - B)), n = 2 + (r() * 2 | 0), a0 = r() * T, l = 2 + r() * 5; f.strokeStyle = `rgba(255,255,255,${.3 + r() * .5})`; f.lineWidth = .6; f.beginPath(); for (let j = 0; j < n; j++) { f.moveTo(...p); f.lineTo(p[0] + Math.cos(a0 + j * 1.05) * l, p[1] + Math.sin(a0 + j * 1.05) * l); } f.stroke(); }
    for (let i = 0; i < 24; i++) { const p = xy(r() * T, B + (A - B) * (.15 + r() * .7)), R = .7 + r() * r() * 2.4; f.beginPath(); f.arc(p[0], p[1], R, 0, 7); f.fillStyle = 'rgba(255,255,255,.95)'; f.fill(); f.strokeStyle = 'rgba(58,106,136,.42)'; f.lineWidth = .7; f.stroke(); }
    [out, inn].forEach((E, n) => E.forEach(([a, R], i) => { const b = E[(i + 1) % N], p = xy(a, R), z = xy(b[0], b[1]), m = (a + b[0]) / 2 + (i === N - 1 ? Math.PI : 0), k = (Math.cos(m) * -.5 + Math.sin(m) * -.86) * (n ? -1 : 1); f.strokeStyle = k > 0 ? `rgba(255,255,255,${.5 + .5 * k})` : `rgba(44,92,122,${.22 + .4 * -k})`; f.lineWidth = k > 0 ? 4.4 : 3.6; f.beginPath(); f.moveTo(...p); f.lineTo(...z); f.stroke(); }));
    f.restore(); }
  /* what is left of the ice: a wet round tip at `th`, the cut edges of the ring as they were, a short round end at the top */
  function left(th, end, dy, t) { const all = end - th; if (all < .012) return false; const d = Math.min(.5, all * .7), e = Math.min(.12, all * .3), thin = Math.min(1, Math.pow(all / .42, .75)), a = [], b = [], n = 22, m = Math.max(2, Math.ceil((all - d - e) / .12)), put = (x, w) => { w *= thin; const p = xy(x, M + w), z = xy(x, M - w); a.push([p[0], p[1] + dy]); b.push([z[0], z[1] + dy]); };
    for (let i = 0; i <= n; i++) { const k = i / n; put(th + d * k, (h - 1.5 + 8 * Math.pow(k, 5)) * Math.sqrt(1 - (1 - k) * (1 - k)) * (1 + .1 * Math.sin(k * 9 + t * 2.4) * (1 - k))); } for (let i = 1; i <= m; i++) put(th + d + (all - d - e) * i / m, h + 7); for (let i = 1; i <= 7; i++) { const k = 1 - i / 7; put(end - e * k, (h + 5) * Math.sqrt(1 - (1 - k) * (1 - k))); }
    g.beginPath(); a.concat(b.reverse()).forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.closePath(); return a.slice(0, 15).reverse().concat(b.slice(-15).reverse()); }
  const pic = e => g.drawImage(e, -Z, -Z, S + 2 * Z, H + 2 * Z), drops = [], beads = []; let lastBead = 0, owe = 0, boom = 0, fall = null;
  const line = (a, b, R, w, k) => { if (b - a < .004) return; g.beginPath(); g.arc(c, c, R, a, b); g.lineWidth = w; g.strokeStyle = k; g.stroke(); };
  /* p = the share that has melted, dt = ms since the last picture, amp = how loud the voice is (0..1), t = seconds */
  function draw(p, dt = 0, amp = 0, t = 0) {
    g.setTransform(q, 0, 0, q, Z * q, Z * q); g.clearRect(-Z, -Z, S + 2 * Z, H + 2 * Z); g.lineCap = 'round'; const soft = p <= 0 ? 1 : cl(1 - p * 13); if (soft > 0) { g.globalAlpha = soft; pic(halo); g.globalAlpha = 1; } const th = up + cl(p) * T, end = up + T, d = dt / 1000;
    if (amp > .01) { const R = S * .275 + amp * S * .078, G = g.createRadialGradient(c, c, S * .22, c, c, R); G.addColorStop(0, 'rgba(255,70,84,.75)'); G.addColorStop(1, 'rgba(227,16,31,0)'); g.fillStyle = G; g.beginPath(); g.arc(c, c, R, 0, 7); g.fill(); }
    /* the water that is left on the way */
    if (p > 0) { line(up, th, M, h * .9, 'rgba(120,176,204,.13)'); line(up, th, M, 2.4, 'rgba(206,232,246,.62)'); line(up + .02, th, M - 5, 1, 'rgba(206,232,246,.26)'); }
    for (const b of beads) { b.k = Math.max(.35, b.k - d * .12); const z = xy(b.a, b.R), R = b.s * b.k; g.beginPath(); g.ellipse(z[0], z[1], R, R * .84, 0, 0, 7); g.fillStyle = 'rgba(176,214,234,.55)'; g.fill(); g.beginPath(); g.arc(z[0] - R * .3, z[1] - R * .34, R * .34, 0, 7); g.fillStyle = 'rgba(255,255,255,.95)'; g.fill(); }
    if (p < 1) { if (p <= 0) { pic(side); pic(face); } else {
      g.save(); if (fall) { fall.v += 900 * d; fall.y += fall.v * d; fall.a += d * 1.5; const z = xy((th + end) / 2, M); g.globalAlpha = cl(1 - fall.y / 120); g.translate(z[0], z[1] + fall.y); g.rotate(fall.a); g.translate(-z[0], -z[1]); }
      g.save(); if (left(th, end, dp * .75, t)) { g.clip(); pic(side); } g.restore(); g.save(); const tip = left(th, end, 0, t);
      if (tip) { g.clip(); pic(face); const w = xy(th + .1, M), G = g.createRadialGradient(w[0], w[1], 1, w[0], w[1], h * 2.3); G.addColorStop(0, 'rgba(255,255,255,.96)'); G.addColorStop(.3, 'rgba(214,238,250,.8)'); G.addColorStop(.62, 'rgba(150,204,230,.42)'); G.addColorStop(1, 'rgba(150,204,230,0)'); g.fillStyle = G; g.fillRect(w[0] - h * 3, w[1] - h * 3, h * 6, h * 6); }
      g.restore(); if (tip) { g.beginPath(); tip.forEach((k, i) => i ? g.lineTo(k[0], k[1]) : g.moveTo(k[0], k[1])); g.lineWidth = 2.2; g.strokeStyle = 'rgba(255,255,255,.9)'; g.save(); band(g); g.clip('evenodd'); g.beginPath(); tip.forEach((k, i) => i ? g.lineTo(k[0], k[1]) : g.moveTo(k[0], k[1])); g.stroke(); g.restore(); } g.restore(); } }
    /* drops: more of them when it melts fast */
    if (p > 0 && p < 1 && !fall) { owe += (th - (draw.th || th)) * 15 + d * 1.6; while (owe > 1 && drops.length < 34) { owe--; const z = xy(th + .03, M + (r() - .5) * h * 1.1); drops.push({ x: z[0], y: z[1], y0: z[1], vx: (r() - .5) * 16, vy: 8 + r() * 22, s: 2.2 + r() * 2.6 }); } if (th - lastBead > .13 + r() * .1 || lastBead > th) { lastBead = th; beads.push({ a: th - .02, R: M + (r() - .5) * h * 1.25, s: 1.7 + r() * 2.7, k: 1 }); } }
    draw.th = th; for (let i = drops.length - 1; i >= 0; i--) { const k = drops[i]; k.vy += 620 * d; k.y += k.vy * d; k.x += k.vx * d; const al = cl(1.25 - (k.y - k.y0) / 92); if (al <= 0 || k.y > H) { drops.splice(i, 1); continue; } g.globalAlpha = al; g.beginPath(); g.ellipse(k.x, k.y, k.s * .82, k.s * (1 + k.vy / 420), 0, 0, 7); g.fillStyle = '#CDE8F6'; g.fill(); g.beginPath(); g.arc(k.x - k.s * .22, k.y - k.s * .2, k.s * .3, 0, 7); g.fillStyle = '#fff'; g.fill(); g.globalAlpha = 1; }
    /* the mark of the last time */
    if (o.mark) { const a = up + o.mark * T, z = o.open ? xy(a, B - S * .06) : xy(a - .15, M), P1 = xy(a, B - S * .012), P2 = xy(a, A + S * .012), past = p > o.mark; [['rgba(8,24,36,.75)', 5.4], [past ? '#8BE7B5' : '#fff', 2.4]].forEach(([k, w]) => { g.beginPath(); g.moveTo(...P1); g.lineTo(...P2); g.lineWidth = w; g.strokeStyle = k; g.stroke(); }); g.font = `700 ${o.open ? 20 : Math.max(14, Math.round(S * .054))}px Onest, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; if (o.open || th < a - .3) { g.fillStyle = o.open ? '#8BE7B5' : '#17405A'; g.fillText(o.name, z[0], z[1]); } }
    /* the whole ring has melted: the water shines once */
    if (boom) { boom += dt; const k = cl(boom / 760), e = eo(k); line(up, up + T, M, 3 + 8 * (1 - e), `rgba(255,255,255,${.62 + .38 * (1 - e)})`); line(up, up + T, M + e * S * .07, 2, `rgba(190,228,246,${.7 * (1 - k)})`); line(up, up + T, M + e * S * .036, 5, `rgba(150,206,232,${.4 * (1 - k)})`); }
    return drops.length > 0 || (boom && boom < 760) || (fall && fall.y < 130);
  }
  return { draw, open() { o.open = true; }, flash() { boom = 1; }, drop() { fall = { v: 0, y: 0, a: 0 }; }, S, H };
}
/* ---------- every word of the step ---------- */
const UZ = {
  close: 'Yopish', start: 'Boshlash', free: 'Baho qo‘yilmaydi.',
  t1: 'Bitta savol', c1: 'Bitta savolga 10 soniya javob bering. AI bitta joyini tuzatadi, keyin yana bir marta aytasiz.', d1: 'Kuniga 10 ta javob.',
  t2: 'Bitta jumla', c2: 'O‘zingiz yozgan bitta jumlani yaxshilaysiz. AI qaysi joyini tuzatishni ko‘rsatadi.', d2: 'Kuniga 12 ta tekshiruv.',
  limS: 'Bugungi 10 ta javob tugadi. Ertaga yana keling.', limW: 'Bugungi 12 ta tekshiruv tugadi. Ertaga yana keling.', limAll: 'Bugun barcha o‘quvchilar uchun ajratilgan qisqa tekshiruvlar tugadi. Ertaga yana keling.', sorry: 'Hozir ishlamayapti. Birozdan keyin qayta urinib ko‘ring.',
  bank: 'Savollar yuklanmadi. Internetni tekshirib, qayta bosing.', nosup: 'Bu brauzer ovoz yozishni qo‘llab-quvvatlamaydi. Chrome yoki Safari’ning yangi versiyasini oching.',
  /* speaking */
  a1: 'O‘n soniya yetadi', a2: 'Endi yigirma soniya', hold: 'Bosib turing va gapiring', open: 'Mikrofon ochilmoqda…', sec: 'soniya', tap: 'Tugatish uchun yana bosing', listenQ: 'Savolni eshitish',
  chips: ['javob', 'sabab', 'misol'], ideas: ['Well, I …', 'because …', 'For example, …'], full: ['O‘n soniya to‘ldi. Davom etsangiz ham bo‘ladi.', 'Yigirma soniya to‘ldi!'], more: 'O‘tgan safardan ko‘p gapirdingiz',
  wait: 'Javobingiz tinglanmoqda…', wait2: 'Yana ozgina…', resend: 'Qayta yuborish', priv: 'Ovozingiz EDUNEST’da saqlanmaydi, tekshirish uchun Google Gemini AI’ga yuboriladi.',
  tiny: 'Juda qisqa bo‘ldi. Kamida uch soniya gapiring.', quiet: 'Ovozingiz eshitilmadi. Telefonga yaqinroq gapiring.', hid: 'Ekran o‘chib qoldi, ovoz to‘liq yozilmadi. Yana bir marta ayting.', unclear: 'So‘zlaringiz tushunarli eshitilmadi. Sekinroq va aniqroq gapiring.',
  good: 'Yaxshi tomoni', goodAny: 'Savolga inglizcha javob berdingiz.', fix: 'Bittasini tuzatamiz', nofix: 'Xato eshitilmadi', addR: 'Endi javobingizga sabab ham qo‘shing.', addE: 'Endi javobingizga misol ham qo‘shing.', addM: 'Endi shu javobni yana bir marta, biroz uzunroq ayting.',
  again: 'Shu savolga yana bir marta', this: 'Bu safar:', said: n => n + ' soniya gapirdingiz.', last: n => 'O‘tgan safar ' + n + '.', placed: w => '«' + w + '» joyida.', still: 'Shu joyini yana bir marta ayting', nextQ: 'Yana bitta savol', leftS: n => 'Bugun yana ' + n + ' ta javob qoldi.',
  /* writing */
  b1: 'Bahoni nima ushlab turibdi?', holds: 'Shu jumla bahoni ushlab turibdi', rewrite: 'Shu jumlani qayta yozaman', field: 'Shu jumlani qayta yozing', check: 'Tekshirish', notyet: 'Hali emas.', same: 'Jumla o‘zgarmadi. Belgilangan joyga qarang.', short: 'Jumlani to‘liq yozing.', longS: 'Bitta jumla yetadi. Qisqaroq yozing.',
  show: w => 'Mana shunday bo‘ladi: «' + w + '».', reading: 'Jumlangiz o‘qilmoqda…', cracked: 'Muz yorildi, jumla ochildi', nextS: 'Yana bitta jumla', all: 'Bugunlik yetarli', all2: n => n + ' ta jumlani o‘zingiz tuzatdingiz.', honest: 'Bu taxminiy AI bahosi. Rasmiy imtihon natijasi farq qilishi mumkin.', lighter: 'yengillashdi',
  b0: 'Bitta jumla yozing', ans: 'Javobingiz, bitta jumla', one: 'Shu joyini yaxshilaymiz', clean: 'Xato topilmadi', privW: 'Jumlangiz EDUNEST’da saqlanmaydi, tekshirish uchun Google Gemini AI’ga yuboriladi.', leftW: n => 'Bugun yana ' + n + ' ta tekshiruv qoldi.',
  why: { grammar: 'Belgilangan joyda grammatika xatosi bor.', vocabulary: 'Belgilangan so‘z bu yerga to‘g‘ri kelmaydi.', mechanics: 'Belgilangan joyning yozilishiga qarang.', organisation: 'Belgilangan joyda fikrlar yaxshi bog‘lanmagan.', task: 'Belgilangan joy bu topshiriqning uslubiga mos emas.' }
};
/* one-sentence questions (our own) for a student who has no checked text yet */
const ONE = ['Why do you learn English?', 'What do you usually do after school?', 'What makes a good friend?', 'Why is sport good for you?', 'What did you do last weekend?', 'What would you like to change in your school?', 'Which season do you like best, and why?', 'How do you help your family at home?',
  'What do you like about your town?', 'What do you want to do next summer?', 'Why do people like travelling?', 'What is a good present for a friend?', 'How do you usually get to school?', 'What kind of music do you like, and why?'];
/* ---------- the server, the card on the AI page, the sealed full-screen stage ---------- */
let ROOT = null, HOST = null, A = null, B = null, LEFT = {}, HELD = [];
const SAY = 'speak' in H, KEY = ST + 'qs:', one = s => String(s == null ? '' : s).replace(/\s+/g, ' ').trim();
const nz = s => ' ' + one(s).toLowerCase().replace(/[’‘`]/g, "'").replace(/[^a-z0-9']+/g, ' ').trim() + ' ', has = (text, w) => nz(w).trim() !== '' && nz(text).indexOf(nz(w)) >= 0;
const upper = s => s.charAt(0).toUpperCase() + s.slice(1), put = (k, v) => lset(KEY + k, JSON.stringify(v)), got = k => { try { const v = JSON.parse(ls(KEY + k) || '[]'); return Array.isArray(v) ? v : []; } catch (e) { return []; } };
async function call(o, wait) {
  if (!SESSION || !SESSION.t) return { ok: false, error: 'auth' }; const c = new AbortController(), t = setTimeout(() => c.abort(), wait || 60000);
  try { const j = await (await fetch(CLOUD_URL, { method: 'POST', body: JSON.stringify(Object.assign({ action: 'aistep', id: SESSION.id, t: SESSION.t }, o)), signal: c.signal })).json(); if (j && j.left) LEFT = j.left; return j && typeof j === 'object' ? j : { ok: false, error: 'fail' }; }
  catch (e) { return { ok: false, error: 'net' }; } finally { clearTimeout(t); }
}
/* the student's own number is used up, or the one of all students together (the server says which) */
const limit = () => LEFT.full ? UZ.limAll : SAY ? UZ.limS : UZ.limW;
/* what the student reads when it did not work; the page's own words where they fit */
const told = j => { const e = j && j.error; return e === 'full' ? UZ.limAll : e === 'limit' ? limit() : e === 'short' ? UZ.short : e === 'long' ? UZ.longS : /^(off|busy|auth|net)$/.test(e) ? AI_ERR[e] : UZ.sorry; };
/* a question that was not asked yet; when all were asked it starts again */
function fresh(list, k) { let s = got(k), L = list.filter(q => s.indexOf(q) < 0); if (!L.length) { s = []; L = list; } const q = L[Math.floor(Math.random() * L.length)]; put(k, s.concat([q]).slice(-300)); return q; }

/* the card under the page's head; the page draws itself again after every «← Orqaga», so the card is put back each time */
function card() {
  const M = document.getElementById('main'), h = M && M.querySelector('.aip>.aihero'); if (!h || document.getElementById('qsc')) return;
  const c = document.createElement('section'); c.id = 'qsc'; c.innerHTML = `<div><h2>${SAY ? UZ.t1 : UZ.t2}</h2><p>${SAY ? UZ.c1 : UZ.c2}</p><small>${UZ.free} ${SAY ? UZ.d1 : UZ.d2}</small></div><button type="button">${UZ.start}</button><div id="qsm" role="status"></div>${SAY ? '<div id="smsg"></div>' : ''}`;
  h.after(c); c.querySelector('button').onclick = e => (SAY ? goSay : goLine)(e.currentTarget);
}
const note = (t, html) => { const e = document.getElementById('qsm'); if (e) e.innerHTML = t ? `<div class="aierr" role="alert">${html ? t : esc(t)}</div>` : ''; };

function stage(title) {
  HOST = document.createElement('div'); HOST.id = 'qs'; ROOT = HOST.attachShadow({ mode: 'open' });
  ROOT.innerHTML = `<style>${CSS}</style><div class="stg" role="dialog" aria-modal="true" aria-label="${title}" tabindex="-1"><div class="top"><b>${title}</b><button type="button" id="x">${UZ.close}</button></div><div class="view" id="view"><div class="scr" id="scr"><div id="body"></div></div></div></div>`;
  HELD = [...document.body.children].filter(e => !e.inert); HELD.forEach(e => { e.inert = true; });        /* the page behind cannot be reached */
  document.body.appendChild(HOST); document.documentElement.style.overflow = 'hidden'; fit(); $('x').onclick = shut; ROOT.querySelector('.stg').focus({ preventScroll: true }); try { history.pushState({ qs: 1 }, ''); } catch (e) {}
}
/* everything stops: the recording, the microphone, the voice that reads the question */
function down() {
  if (!HOST) return; const m = A; if (A) A.dead = true; A = B = null; if (m && m.rec) m.rec.stop().catch(() => {}); if (m && m.m) m.m.stop(); if (SAY) { spMicOff(); spWake(false); try { speechSynthesis.cancel(); } catch (e) {} }
  HELD.forEach(e => { e.inert = false; }); HELD = []; HOST.remove(); HOST = ROOT = null; document.documentElement.style.overflow = ''; const b = document.querySelector('#qsc>button'); if (b) b.focus({ preventScroll: true });
}
function shut() { if (!HOST) return; down(); if (history.state && history.state.qs) history.back(); }
addEventListener('popstate', down);                                        /* the phone's Back button closes the step, not the page */
addEventListener('keydown', e => { if (HOST && e.key === 'Escape') shut(); });
addEventListener('pagehide', down);
/* the phone's keyboard covers the bottom of a page: the stage ends above it, so the red button stays in reach */
function fit() { const v = window.visualViewport; if (!HOST || !v || v.scale > 1.01) return; HOST.style.height = v.height + 'px'; HOST.style.top = v.offsetTop + 'px'; HOST.classList.toggle('short', v.height < 340); const t = $('fd'); if (t && ROOT.activeElement === t) show(t); }
if (window.visualViewport) ['resize', 'scroll'].forEach(k => visualViewport.addEventListener(k, fit));

/* only the red button stays at the bottom while the rest scrolls */
const act = (red, more) => `${more ? `<div class="more">${more}</div>` : ''}<div class="act"><button class="go" id="go" type="button">${red}</button></div>`, room = () => $('view').clientHeight + 56, tight = () => room() <= 720 ? ' tight' : '';        /* room: what is left of the screen, also in Telegram */
function wipe(html, cls) { if (A) A.dead = true; A = null; $('scr').className = 'scr ' + cls + tight(); $('body').innerHTML = html; $('view').scrollTop = 0; hush(320); ROOT.querySelectorAll('#body .ice').forEach((e, i) => cut(e, cls + i)); }
const come = (sel, gap, from) => ROOT.querySelectorAll(sel).forEach((e, i) => rise(e, (from || 0) + i * gap));
/* the student's words with one place marked */
const marked = (t, w, cls) => { const p = w && place(t, w); return p ? esc(t.slice(0, p[0])) + `<mark class="${cls}">${esc(t.slice(p[0], p[1]))}</mark>` + esc(t.slice(p[1])) : esc(t); };
const pair = f => `<div class="pair" lang="en">${piece('span', 'one bad nite', SVG.no + '<span>' + esc(f.wrong) + '</span>')}${piece('span', 'one right snow', SVG.ok + '<span>' + esc(f.right) + '</span>')}</div>`;
/* the clear window over the sentence: the ice above it is thin, the words can be read */
function plate(k, cls) {
  ROOT.querySelectorAll('#fc>svg.wn').forEach(e => e.remove()); const f = $('fc'), F = f.getBoundingClientRect(), r = rng('win' + k), j = n => (r() - .5) * n, sv = el('svg', { class: 'wn ' + (cls || '') }, f);
  const d = lines(k).map(q => D([[q.l, q.t + j(2)], [(q.l * 2 + q.r) / 3, q.t - 1 + j(2)], [(q.l + q.r * 2) / 3, q.t + j(2)], [q.r, q.t - 1 + j(2)], [q.r + 2 + j(2), (q.t + q.b) / 2], [q.r - 1, q.b + j(2)], [(q.l + q.r) / 2, q.b - 1 + j(2)], [q.l + 1, q.b + j(2)], [q.l - 2 + j(2), (q.t + q.b) / 2]]) + 'Z').join('');
  el('path', { d, class: 'glow' }, sv); el('path', { d, class: 'rim' }, sv); el('path', { d, class: 'clear' }, sv); return sv;
}
/* its lines; where a neighbour sentence stands on the same line the window ends before that word */
const lines = k => { const F = $('fc').getBoundingClientRect(), T = $('tx').getBoundingClientRect(), Q = [...spanOf(k).getClientRects()].filter(q => q.width > 4), next = spanOf(k).nextElementSibling; return Q.map((q, i) => ({ l: q.left - F.left - (i === 0 && q.left - T.left > 6 ? 2.5 : 7), r: q.right - F.left + (i === Q.length - 1 && next && next.getClientRects()[0].top < q.bottom - 4 ? (spanOf(k).classList.contains('fixed') ? -1.5 : 2.5) : 7), t: q.top - F.top - 4, b: q.bottom - F.top + 5 })); };
/* ---------- the wow of half B: the ice with the old words breaks and falls, the better sentence stands clear ---------- */
/* one piece of the plate with the real old words in it: a small window onto a copy of the paragraph */
function shard(P, old, off, F) {
  const x0 = Math.min(...P.map(p => p[0])), y0 = Math.min(...P.map(p => p[1])), w = Math.max(...P.map(p => p[0])) - x0, h = Math.max(...P.map(p => p[1])) - y0, e = document.createElement('div'), c = old.cloneNode(true);
  e.className = 'shard'; e.style.cssText = `left:${f1(x0)}px;top:${f1(y0)}px;width:${f1(w)}px;height:${f1(h)}px;clip-path:polygon(${P.map(p => f1(p[0] - x0) + 'px ' + f1(p[1] - y0) + 'px').join(',')})`; c.style.cssText = `left:${f1(off.l - x0)}px;top:${f1(off.t - y0)}px;width:${f1(off.w)}px`;
  /* the piece itself is a little smaller than its dark edge */
  const n = document.createElement('div'), mx = P.reduce((s, p) => s + p[0], 0) / P.length, my = P.reduce((s, p) => s + p[1], 0) / P.length; n.style.clipPath = `polygon(${P.map(p => { const l = Math.hypot(p[0] - mx, p[1] - my) || 1, k = 1 - 2.2 / l; return f1(mx + (p[0] - mx) * k - x0) + 'px ' + f1(my + (p[1] - my) * (k - .05) - y0) + 'px'; }).join(',')})`; n.appendChild(c); e.appendChild(n); return e;
}
function breakIce(text) {
  const k = 'x', es = $('es'), tx = $('tx'); B.st = 'break'; text = text[0].toUpperCase() + text.slice(1) + (/[.!?]$/.test(text) ? '' : '.'); $('go').disabled = true; show(B.ks && blk(B.k));   /* first the block and the ice, then the words */
  const go = () => {
    const F = $('fc').getBoundingClientRect(), T = tx.getBoundingClientRect(), off = { l: T.left - F.left, t: T.top - F.top, w: T.width }, L = lines(k), r = rng('break' + k), old = tx.cloneNode(true); old.removeAttribute('id'); old.style.minHeight = '';
    setS(text); spanOf(k).classList.add('fixed'); const H0 = B.h; if ($('fc').offsetHeight !== H0) slab(); const win = plate(k, 'new'); if (calm.matches) { light(k); after(k); return; } win.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 160, delay: 270, fill: 'backwards' }); [$('low'), $('go')].forEach(e => e.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 240, delay: 120, fill: 'forwards' }));
    const fall = document.createElement('div'); fall.className = 'fall'; es.appendChild(fall); const cr = el('svg', { class: 'cr' }, fall), mid = L[Math.floor(L.length / 2)], ox = mid.l + (mid.r - mid.l) * .62, oy = (mid.t + mid.b) / 2, S = [], far = (x, y) => Math.hypot(x - ox, (y - oy) * 1.6);
    const crack = (P, w, at) => [['dark', 0], ['lit', 1.3]].forEach(([c, d]) => { const e = el('path', { d: D(P.map(p => [p[0] + d * .4, p[1] + d])), class: c, pathLength: 1, 'stroke-width': c === 'lit' ? w * .55 : w }, cr); e.animate([{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }], { duration: 150, delay: at, easing: 'ease-out', fill: 'both' }); });
    L.forEach(q => { const n = Math.max(1, Math.round((q.r - q.l) / 74)), W = q.r - q.l; let x = q.l, s = 0; for (let i = 0; i < n; i++) { const last = i === n - 1, x1 = last ? q.r : q.l + W * (i + 1) / n + (r() - .5) * 16, s1 = last ? 0 : (r() - .5) * 26, P = [[x + s, q.t - 1], [x1 + s1, q.t - 1], [x1 - s1, q.b + 1], [x - s, q.b + 1]]; S.push({ e: shard(P, old, off, F), x: (x + x1) / 2, y: (q.t + q.b) / 2 }); if (!last) crack(rough([[x1 + s1, q.t], [x1 - s1, q.b]], r, 7, 1.6), 1.7, far(x1, (q.t + q.b) / 2) * .55); x = x1; s = s1; }
      /* one long crack runs through the line, both ways from the point where it starts */
      const y = (q.t + q.b) / 2 + (r() - .5) * 5, c = cl(ox, q.l + 8, q.r - 8); [q.l, q.r].forEach(z => { if (Math.abs(z - c) > 12) crack(rough([[c, y], [c + (z - c) * .35, y + (r() - .5) * 9], [c + (z - c) * .7, y + (r() - .5) * 9], [z, y + (r() - .5) * 6]], r, 9, 2), 2.3, far(c, y) * .5); }); });
    S.forEach(s => fall.insertBefore(s.e, cr)); es.animate([{ transform: 'none' }, { transform: 'translateY(2.5px) rotate(.16deg)' }, { transform: 'translateY(-1.6px) rotate(-.1deg)' }, { transform: 'none' }], { duration: 260, delay: 90 }); cr.animate([{ opacity: 1 }, { opacity: 1, offset: .62 }, { opacity: 0 }], { duration: 470, fill: 'forwards' });
    let end = 0; S.forEach(s => { const at = 270 + far(s.x, s.y) * .75 + r() * 60, long = 820 + r() * 260, dx = (s.x - ox) * .22 + (r() - .5) * 46, a = (r() - .5) * 74, down = 250 + r() * 130; end = Math.max(end, at + long);
      s.e.animate([{ transform: 'none', opacity: 1, easing: 'ease-out' }, { transform: `translate(${f1(dx * .16)}px,-5px) rotate(${f1(a * .1)}deg)`, opacity: 1, offset: .16, easing: 'cubic-bezier(.5,.02,.86,.62)' }, { opacity: 1, offset: .7 }, { transform: `translate(${f1(dx)}px,${f1(down)}px) rotate(${f1(a)}deg)`, opacity: 0 }], { duration: long, delay: at, fill: 'both' }); });
    /* chips fly from the place where it cracked */
    for (let i = 0; i < 11; i++) { const z = 5 + r() * 8, e = document.createElement('i'), q = L[Math.floor(r() * L.length)], x = q.l + (q.r - q.l) * r(), y = (q.t + q.b) / 2, dx = (r() - .5) * 150, dy = -34 - r() * 56; e.className = 'chipp'; e.style.cssText = `left:${f1(x)}px;top:${f1(y)}px;width:${f1(z)}px;height:${f1(z)}px`; fall.appendChild(e); e.animate([{ transform: 'none', opacity: 0 }, { opacity: 1, offset: .05 }, { transform: `translate(${f1(dx * .6)}px,${f1(dy)}px) rotate(${f1(r() * 200)}deg)`, opacity: 1, offset: .4, easing: 'cubic-bezier(.5,0,.9,.6)' }, { transform: `translate(${f1(dx)}px,${f1(170 + r() * 60)}px) rotate(${f1(r() * 520)}deg)`, opacity: 0 }], { duration: 900 + r() * 300, delay: 250 + r() * 130, fill: 'both', easing: 'ease-out' }); }
    win.querySelector('.glow').animate([{ opacity: 0 }, { opacity: .85, offset: .3 }, { opacity: 0 }], { duration: 1300, delay: 330, fill: 'both' });
    const still = f => () => { if (B && $('es') === es && es.isConnected) f(k); }; setTimeout(still(light), 860); setTimeout(still(after), 1330); setTimeout(() => fall.remove(), end + 80);
  };
  if (calm.matches) return go();
  /* it breaks only when the block of the mark can be seen: a slow phone scrolls slowly (after a second it breaks anyway) */
  let n = 0; (function wait() { if (!(B && $('es') === es && es.isConnected)) return; const top = $('view').getBoundingClientRect().top; if (n++ >= 3 && ((B.ks ? blk(B.k) : es).getBoundingClientRect().top >= top - 3 || n > 15)) go(); else setTimeout(wait, 70); })();
}
/* ---------- «Bitta savol»: ten seconds of speech, one thing to repair, once more with twenty ----------
 * The microphone, the recorder and the wav are the page's own tested functions (spMic, spRec, spWav, spSay, spWake, spTip, spMicErr). */
let T = null;                                                              /* the question that is open: {q, first, aim} */
async function goSay(b) {
  b.disabled = true; note(''); let ok = false;
  try {
    if (!navigator.mediaDevices || !window.MediaRecorder) throw new Error('nosupport'); if (spTip(b)) return;
    const [j] = await Promise.all([call({ kind: 'left' }, 20000), spLoad().catch(() => { throw new Error('bank'); }), spMic()]);
    if (!j.ok || !j.left) note(told(j)); else if (!(j.left.say > 0)) note(limit()); else ok = b.isConnected;
  } catch (e) { const m = e && e.message; note(m === 'nosupport' ? UZ.nosup : m === 'bank' ? UZ.bank : spMicErr(e), 1); } finally { b.disabled = false; if (!ok && !document.querySelector('.spclock')) spMicOff(); }        /* .spclock: a full part has started meanwhile */
  if (ok) { stage(UZ.t1); ask(); }
}
function ask() { const all = [].concat(...Object.values(SP_BANK.p11)).filter(q => /\?$/.test(q) && q.length <= 70); T = { q: fresh(all, 'q'), first: null, aim: '' }; listen(0); }

const voice = () => { const r = rng('v' + T.q); return piece('div', 'voice snow', `<button class="play" id="pl" type="button" aria-label="${UZ.listenQ}">${SVG.play}</button><span class="wave" aria-hidden="true">${Array.from({ length: 40 }, (_, i) => `<i style="height:${Math.round(18 + r() * 70 * Math.sin((i + 1) / 41 * Math.PI))}%"></i>`).join('')}</span><span class="ask" lang="en">${esc(T.q)}</span>`); };
const chips = (on, ideas) => `<div class="chips">${UZ.chips.map((c, i) => `<span class="cw">${piece('span', 'chip ' + (on && on[i] ? 'snow' : 'nite'), SVG.ok + '<span>' + c + '</span>', `data-n="${i}"`)}${ideas ? `<em class="idea" lang="en">${UZ.ideas[i]}</em>` : ''}</span>`).join('')}</div>`;

/* n = 0 the first try, 1 the second; msg = why it starts again */
function listen(n, msg) {
  const ring = n ? 20 : 10, F = T.first;
  wipe(`${voice()}${chips(null, 1)}<div class="mid" id="mid"><div class="hd" id="hd"><h2>${n ? UZ.a2 : UZ.a1}</h2>${n && T.aim ? `<p>${UZ.this} <b lang="en">${esc(T.aim)}</b></p>` : ''}</div><p class="cue" id="cue" lang="en" aria-live="off"></p></div>
    <div class="mic" id="mic"><canvas id="rg" aria-hidden="true"></canvas><button class="rec" id="rec" type="button" aria-label="${UZ.hold}">${SVG.mic}</button><i class="drip"></i><div class="num" id="num" hidden><b>0</b><span>${UZ.sec}</span></div></div>
    <p class="under" id="under" role="status">${UZ.hold}</p><p class="note" id="note" role="status">${msg ? esc(msg) : ''}</p>${n ? '' : `<p class="priv">${UZ.priv}</p>`}`, 'a' + (n ? ' second' : ''));
  ROOT.querySelectorAll('.cw').forEach(e => e.style.setProperty('--sl', (e.firstChild.offsetWidth - e.offsetWidth) / 2 + 'px'));
  /* the ring takes what the rest leaves: a long question makes it smaller, the page does not scroll for a few pixels */
  const m = $('mic').style, v = $('view'), s0 = Math.max(170, Math.min($('scr').offsetWidth * .68, room() * .31, 270)); m.setProperty('--s', s0 + 'px'); const S = Math.round(Math.max(140, s0 - Math.max(0, v.scrollHeight - v.clientHeight))); m.setProperty('--s', S + 'px'); m.setProperty('--n', S + 'px');
  const me = A = { dead: false, st: 'idle', n, ring, max: (ring + 10) * 1000, tau: 0, amp: 0, R: Ring($('rg'), S, n ? { seed: 'b', mark: Math.min(.96, F.sec / ring), name: String(F.sec) } : { seed: 'a' }) };
  me.R.draw(0); come('.voice,.chips,.hd,.mic,.under', 60); hold(me); $('pl').onclick = () => { if (me.st !== 'idle') return; const v = ROOT.querySelector('.voice'); v.classList.add('on'); $('pl').classList.add('on'); spSay(T.q).then(() => { if (!me.dead) { v.classList.remove('on'); $('pl').classList.remove('on'); } }); };
  setTimeout(() => { if (!me.dead && me.st === 'idle') $('scr').classList.add('silent'); }, 3000);        /* the first words of each idea, for a quiet student */
}
/* hold to speak; a short tap keeps it going by itself and the next press ends it */
function hold(me) {
  const b = $('rec'), lock = () => { me.lock = true; $('note').textContent = UZ.tap; }; b.oncontextmenu = e => e.preventDefault(); b.addEventListener('touchstart', e => e.preventDefault(), { passive: false });
  b.onpointerdown = e => { if (e.button) return; e.preventDefault(); if (me.st === 'idle') { me.id = e.pointerId; me.down = performance.now(); try { b.setPointerCapture(e.pointerId); } catch (x) {} begin(me); } else if (me.lock && me.st === 'rec' && me.tau > 650) end(me); };
  b.onpointerup = e => { if (e.pointerId !== me.id || me.lock || !/^(rec|open)$/.test(me.st)) return; if (me.st === 'open' || performance.now() - me.down < 380) lock(); else end(me); };
  b.onpointercancel = e => { if (e.pointerId === me.id && !me.lock && /^(rec|open)$/.test(me.st)) lock(); };
  b.onclick = e => { if (e.detail !== 0) return; if (me.st === 'idle') { begin(me); lock(); } else if (me.lock && me.st === 'rec') end(me); };        /* the keyboard */
}
/* how loud it is, only for the light round the button; an iPhone keeps its microphone for the recorder alone */
function meter(stream) {
  if (spIOS()) return { level: () => .25, stop() {} };
  try { const X = window.AudioContext || window.webkitAudioContext, x = new X(), a = x.createAnalyser(), d = new Uint8Array(512); a.fftSize = 512; x.createMediaStreamSource(stream).connect(a); return { level() { a.getByteTimeDomainData(d); let m = 0; for (const v of d) m = Math.max(m, Math.abs(v - 128)); return Math.min(1, m / 60); }, stop() { x.close().catch(() => {}); } }; }
  catch (e) { return { level: () => .25, stop() {} }; }
}
async function begin(me) {
  me.st = 'open'; $('under').textContent = UZ.open; $('note').textContent = ''; try { speechSynthesis.cancel(); } catch (e) {}
  try { const s = await spMic(); if (me.dead) { spMicOff(); return; } me.rec = spRec(s); me.m = meter(s); } catch (e) { if (me.dead) return; me.st = 'idle'; me.lock = false; $('under').textContent = UZ.hold; $('note').innerHTML = spMicErr(e); return; }
  SPhid = document.hidden; spWake(true); me.st = 'rec'; $('scr').classList.remove('silent'); $('scr').classList.add('live'); $('under').innerHTML = `<b>0</b> ${UZ.sec}`;
  const t0 = performance.now(); let last = t0; setTimeout(() => { if (me.st === 'rec') end(me); }, me.max + 400);
  (function f(now) {
    if (me.dead || me.st !== 'rec') return; const dt = Math.min(260, Math.max(0, now - last)), s = (me.tau = Math.max(0, now - t0)) / 1000; last = now; me.amp = Math.max(me.m.level(), me.amp * Math.exp(-dt / 160));
    const n = Math.floor(s), i = s < me.ring * .38 ? 0 : s < me.ring * .68 ? 1 : 2; if (n !== me.sec) { me.sec = n; $('under').firstChild.textContent = n; }
    if (i !== me.i) { me.i = i; $('cue').textContent = UZ.ideas[i]; rise($('cue'), 0, 8); ROOT.querySelectorAll('.chip').forEach((c, k) => c.classList.toggle('now', k === i)); }
    if (s >= me.ring && !me.full) { me.full = true; me.R.flash(); $('note').textContent = UZ.full[me.n]; rise($('note'), 0, 8); } else if (me.n && !me.past && T.first && s > T.first.sec + .3) { me.past = true; $('note').textContent = UZ.more; rise($('note'), 0, 8); }
    if (!calm.matches) $('rec').style.setProperty('--v', (1 + me.amp * .035).toFixed(3)); me.R.draw(cl(s / me.ring), calm.matches ? 0 : dt, me.amp, now / 1000);
    if (me.tau >= me.max) end(me); else requestAnimationFrame(f);
  })(t0);
}
async function end(me) {
  if (me.st !== 'rec') return; me.st = 'end'; $('rec').disabled = true; $('note').textContent = ''; $('under').textContent = UZ.wait; const out = await me.rec.stop(), hid = SPhid; me.rec = null; me.m.stop(); spWake(false); spMicOff(); let w = null; try { w = await spWav(out.blob); URL.revokeObjectURL(w.url); } catch (e) {}
  if (me.dead) return; const bad = !w || w.sec < 2 ? UZ.tiny : hid ? UZ.hid : w.rms < .004 ? UZ.quiet : ''; if (bad) return listen(me.n, bad); me.w = w; me.sec = Math.round(w.sec); send(me);
}
/* the recording stays here until it is answered: «Qayta yuborish» sends the same one again */
async function send(me) {
  $('scr').classList.remove('fail'); $('scr').classList.add('wait'); $('under').textContent = UZ.wait; $('note').textContent = ''; const t = setTimeout(() => { if (!me.dead) $('under').textContent = UZ.wait2; }, 9000), j = await call({ kind: 'say', q: T.q, a: me.w.b64, sec: me.sec }); clearTimeout(t); if (me.dead) return;
  if (j.ok && j.r) { if (!j.r.heard) return listen(me.n, UZ.unclear); return me.n ? longer(me, j.r) : two(me, j.r); }
  $('scr').classList.replace('wait', 'fail'); $('under').textContent = ''; $('note').textContent = told(j); const p = ROOT.querySelector('.a .priv'), over = /^(limit|full|off|auth)$/.test(j.error), d = document.createElement('div'); d.innerHTML = act(over ? UZ.close : UZ.resend); const e = d.firstChild; if (p) p.remove(); $('body').appendChild(e); $('go').onclick = tapped(() => { if (over) return shut(); e.remove(); send(me); });
}
const sheet = (r, w, cls) => piece('div', 'sheet snow', `<b class="qs" lang="en">${esc(T.q)}</b><span class="tr" lang="en">${marked(r.heard, w, cls)}</span>`);
/* after the first try: one good thing, one thing to repair. No mark, no list. */
function two(me, r) {
  const f = r.fix; T.first = { sec: me.sec, r }; T.aim = f ? f.right : !r.reason ? UZ.ideas[1] : !r.example ? UZ.ideas[2] : '';
  wipe(`${sheet(r, f && f.wrong, 'x')}${chips([true, r.reason, r.example])}<section class="bit good"><h3>${SVG.ok}${UZ.good}</h3><p>${esc(r.good_uz || UZ.goodAny)}</p></section>
    <section class="bit">${f ? `<h3>${UZ.fix}</h3>${pair(f)}<p>${esc(f.why_uz)}</p>` : `<h3>${UZ.nofix}</h3><p>${!r.reason ? UZ.addR : !r.example ? UZ.addE : UZ.addM}</p>`}</section>${act(LEFT.say > 0 ? UZ.again : UZ.close, LEFT.say > 0 ? '' : `<p class="left">${limit()}</p>`)}`, 'a res');
  come('.sheet,.chips,.bit,.more,.act', 110); $('go').onclick = tapped(() => LEFT.say > 0 ? listen(1) : shut());
}
/* after the second try: the button turns into the number of seconds, and it climbs */
function longer(me, r) {
  const mic = $('mic'), b0 = mic.getBoundingClientRect(), a = T.first.sec, z = me.sec, f = T.first.r.fix, done = f && has(r.heard, f.right), still = f && !done && has(r.heard, f.wrong), more = LEFT.say > 0; me.st = 'over'; me.R.flash();
  $('body').innerHTML = `<div id="here"></div><p class="grew"><b>${UZ.said(z)}</b>${z > a ? ` <span>${UZ.last(a)}</span>` : ''}</p><section class="bit good"><h3>${SVG.ok}${UZ.good}</h3><p>${done ? esc(UZ.placed(upper(f.right))) + ' ' : ''}${esc(r.good_uz || (done ? '' : UZ.goodAny))}</p></section>${still ? `<section class="bit"><h3>${UZ.still}</h3>${pair(f)}</section>` : ''}${sheet(r, done && f.right, 'v')}${chips([true, r.reason, r.example])}${act(more ? UZ.nextQ : UZ.close, `<p class="left">${more ? UZ.leftS(LEFT.say) : limit()}</p>`)}`;
  $('here').replaceWith(mic); $('scr').className = 'scr a res grown' + tight(); $('view').scrollTop = 0; hush(500); ROOT.querySelectorAll('#body .ice').forEach((e, i) => cut(e, 'long' + i)); $('go').onclick = tapped(() => more ? ask() : shut());
  const n = $('num'), set = v => { n.firstChild.textContent = v; }, from = z > a ? a : 0; $('rec').hidden = true; n.hidden = false; me.R.open(); if (calm.matches) { set(z); me.R.draw(.95); return; }
  const b1 = mic.getBoundingClientRect(); mic.animate([{ transformOrigin: '0 0', transform: `translate(${b0.left - b1.left}px,${b0.top - b1.top}px) scale(${b0.width / b1.width})` }, { transformOrigin: '0 0', transform: 'none' }], { duration: 620, easing: 'cubic-bezier(.25,.9,.3,1)' });
  const t0 = performance.now() + 420; let last = performance.now(), top = false; set(from);
  (function up(now) { if (me.dead) return; const k = cl((now - t0) / 900), busy = me.R.draw(.95, Math.min(260, Math.max(0, now - last)), 0, now / 1000); last = now; set(Math.round(from + (z - from) * (1 - Math.pow(1 - k, 2)))); if (k >= 1 && !top) { top = true; n.animate([{ transform: 'none' }, { transform: 'scale(1.14)' }, { transform: 'none' }], { duration: 380 }); me.R.flash(); requestAnimationFrame(up); } else if (k < 1 || busy) requestAnimationFrame(up); })(last);
  come('.grew,.bit,.sheet,.chips,.more,.act', 120, 420);
}
/* ---------- «Bitta jumla»: one sentence of the student's own becomes better ----------
 * First from the student's last checked texts (the full check has already found the place, so this costs no AI call); a student without
 * one writes a new sentence and the AI finds the one place. The new sentence is checked here first, and only then by the AI. */
const CRIT = { grammar: 'grammar', vocabulary: 'vocabulary', spelling: 'mechanics', punctuation: 'mechanics', organisation: 'organisation', style: 'task', register: 'task' };
const name = k => (AI_C.find(c => c[0] === k) || [k, k, k])[2], sents = t => (String(t || '').match(/[^.!?\n]+[.!?]*["”’)]*/g) || []).map(one).filter(Boolean);
/* the place of words in a sentence, always whole words: exact() as they are written; place() also in other letters or with other signs between them */
const LT = /[A-Za-z0-9]/, exact = (s, w) => { for (let i = w ? s.indexOf(w) : -1; i >= 0; i = s.indexOf(w, i + 1)) if (!(LT.test(w[0]) && i > 0 && LT.test(s[i - 1])) && !(LT.test(w[w.length - 1]) && i + w.length < s.length && LT.test(s[i + w.length]))) return i; return -1; };
function place(s, w) {
  let i = exact(s, w); if (i < 0) i = exact(s.toLowerCase(), w.toLowerCase()); if (i >= 0) return [i, i + w.length];
  const W = w.match(/[A-Za-z0-9'’‘`]+/g), m = W && new RegExp('(^|[^A-Za-z0-9])(' + W.map(x => x.replace(/['’‘`]/g, "['’‘`]")).join('[^A-Za-z0-9]+') + ')(?![A-Za-z0-9])', 'i').exec(s); return m ? [m.index + m[1].length, m.index + m[0].length] : null;
}
const at = (s, w) => { const p = place(s, w); return p ? p[0] : -1; }, swap = (s, w, r) => { const p = place(s, w); return p ? s.slice(0, p[0]) + r + s.slice(p[1]) : s; };
/* a sentence that the student has repaired stays repaired: beside the next one, and on the next visit (kept on this phone only) */
const keep = (x, now) => { x.S[x.n] = now; put('txt', got('txt').concat([[x.id.split(':')[0] + ':' + x.n, now]]).slice(-60)); };
/* the newest checked text that still has something to repair. The mock of 29.11 (wsm…) is never used. */
function own(checks) {
  const seen = got('done'), kept = got('txt').filter(k => Array.isArray(k) && typeof k[1] === 'string').map(k => String(k[0]).split(':').concat([k[1]]));
  for (const c of checks || []) {
    if (!c || !c.r || !c.r.scores || !c.text || /^S/.test(String(c.type)) || /^wsm[0-9]/.test(String(c.src || ''))) continue; const S = sents(c.text), L = [];
    kept.forEach(([t, n, s]) => { if (t === String(c.at) && +n in S) S[n] = s; });
    (c.r.mistakes || []).forEach((m, i) => {
      const w = one(m.original), r = one(m.correction), why = one(m.explain_uz), id = c.at + ':' + i, k = CRIT[m.type]; if (m.kind === 'tip' || !k || !(k in c.r.scores) || !w || !r || w === r || !why || w.length > 90 || r.length > 110 || seen.indexOf(id) >= 0) return;
      let n = S.findIndex(s => exact(s, w) >= 0); if (n < 0) n = S.findIndex(s => at(s, w) >= 0); if (n < 0 || S[n].length > 230 || S[n].split(' ').length < 3 || L.some(x => x.was === S[n])) return;
      L.push({ id, k, S, n, was: S[n], get pre() { return S[n - 1] || ''; }, get post() { return S[n + 1] || ''; }, wrong: w, right: r, why, score: Math.round(+c.r.scores[k] || 0) });
    });
    if (L.length) return L;
  } return [];
}
async function goLine(b) {
  b.disabled = true; note(''); const get = async () => { try { const c = new AbortController(), t = setTimeout(() => c.abort(), 20000), j = await (await fetch(CLOUD_URL + '?action=aihist&id=' + encodeURIComponent(SESSION.id) + '&t=' + encodeURIComponent(SESSION.t), { signal: c.signal })).json(); clearTimeout(t); return j && j.ok ? j.checks : []; } catch (e) { return []; } };
  const [j, C] = await Promise.all([call({ kind: 'left' }, 20000), get()]); b.disabled = false; if (!b.isConnected) return; const L = own(C); if (!j.ok || !j.left) return note(told(j)); if (!L.length && !(j.left.text > 0)) return note(limit());
  stage(UZ.t2); if (L.length) mine(L); else first();
}
const spanOf = () => ROOT.querySelector('#tx .s[data-k]'), blk = k => ROOT.querySelector(`.blk[data-k="${k}"]`), show = e => { if (e) e.scrollIntoView({ block: 'nearest', behavior: calm.matches ? 'auto' : 'smooth' }); };
const setS = t => { spanOf().textContent = t; }, cutS = (s, end) => s.length < 95 ? s : end ? '…' + s.slice(-90).replace(/^\S*\s/, ' ') : s.slice(0, 90).replace(/\s\S*$/, '') + '…';
function low(html, red, f) { const e = $('low'), b = $('go'); e.innerHTML = html; [...e.children].forEach((x, i) => rise(x, i * 90, 12)); b.textContent = red; b.disabled = false; b.onclick = tapped(f); hush(260); }

/* the student's own text: the parts of the mark above it, one sentence clear, the rest under frost */
function mine(L) {
  B = { L, n: 0, done: {}, k: null, st: 'choose' }; B.ks = AI_C.map(c => c[0]).filter(k => L.some(x => x.k === k)).slice(0, 4);
  wipe(`<h2 class="ask2">${UZ.b1}</h2><div class="blocks">${B.ks.map(k => piece('button', 'blk nite', `${SVG.ok}<b>${L.find(x => x.k === k).score}</b><span>${esc(name(k))}</span>`, `type="button" data-k="${k}" aria-pressed="false"`)).join('')}</div><div id="room"></div><div class="low" id="low"></div>${act('')}`, 'b');
  B.ks.forEach(k => { blk(k).onclick = tapped(() => { if (B.st !== 'break' && B.k !== k && !B.done[k]) pick(k); }); }); come('.ask2,.blk', 55); pick(B.ks[0]);
}
function slabOf(x) {
  $('room').innerHTML = `<div class="ice snow essay" id="es"><i class="side"></i><div class="face" id="fc"><canvas></canvas><div class="psg"><p id="tx" lang="en">${x.pre ? `<span class="s">${esc(cutS(x.pre, 1))}</span> ` : ''}<span class="s lit" data-k="x">${marked(x.was, x.wrong, 'x')}</span>${x.post ? ` <span class="s">${esc(cutS(x.post))}</span>` : ''}</p><div class="veil"><canvas></canvas></div></div></div></div>`;
  const p = $('tx'), h = p.offsetHeight, keep = spanOf().innerHTML; setS(swap(x.was, x.wrong, x.right)); spanOf().classList.add('fixed'); p.style.minHeight = Math.max(h, p.offsetHeight) + 'px'; spanOf().classList.remove('fixed'); spanOf().innerHTML = keep;      /* room for the longer one: nothing jumps */
  slab(); if (x.pre || x.post) $('es').classList.add('frozen'); plate('x'); rise($('es'), 60);
}
function slab() { const f = $('fc'); cut($('es'), 'essay'); B.w = f.offsetWidth; B.h = f.offsetHeight; frost(f.querySelector('.veil canvas'), B.w, B.h, false); }
function pick(k) {
  const x = B.x = B.L.find(y => y.k === k); B.k = k; B.st = 'held'; B.miss = 0; B.ks.forEach(q => { const e = blk(q); e.classList.toggle('on', q === k); e.classList.toggle('off', q !== k); e.setAttribute('aria-pressed', String(q === k)); });
  slabOf(x); B.told = !has(x.why, x.right); low(`<h3>${UZ.holds}</h3><p>${esc(B.told ? x.why : UZ.why[k])}</p>`, UZ.rewrite, write);      /* a reason that gives the answer away waits for the first miss */
}
/* a new sentence: one question, one sentence, the AI finds the one place */
function first() {
  const q = fresh(ONE, 'one'); B = { st: 'new', q };
  wipe(`<h2 class="ask2 wrap">${UZ.b0}</h2><div id="room">${piece('div', 'sheet snow', `<span class="ask" lang="en">${esc(q)}</span>`)}</div><div class="low" id="low"></div>${act('', `<p class="priv">${UZ.privW}</p>`)}`, 'b');
  low(field(UZ.ans), UZ.check, () => look(q)); grows(); come('.ask2,.sheet', 60);
}
const field = l => `<label for="fd">${l}</label><textarea id="fd" rows="2" maxlength="400" lang="en" autocomplete="off" autocorrect="off" autocapitalize="sentences" enterkeyhint="done" spellcheck="false"></textarea><p class="hint" id="hint" role="status"></p>`;
function grows() { const t = $('fd'), fit = () => { const h = t.scrollHeight + 4; if (h > t.offsetHeight) t.style.height = h + 'px'; }; t.oninput = () => { fit(); t.classList.remove('miss'); $('hint').textContent = ''; }; t.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); $('go').click(); } }; fit(); }
function hint(t, bold) { const h = $('hint'); if (!h) return; h.textContent = t; if (bold) { const b = document.createElement('b'); b.textContent = UZ.notyet; h.prepend(b, ' '); } $('fd').classList.toggle('miss', !!bold); rise(h, 0, 8); show(h); }
const busy = on => { const b = $('go'); b.disabled = on; if (on) { B.red = b.textContent; b.textContent = UZ.reading; } else b.textContent = B.red; };
async function look(q) {
  const t = $('fd'), s = one(t.value); if (s.split(' ').length < 3) return hint(UZ.short); if (sents(s).length > 2) return hint(UZ.longS); t.blur(); busy(true); const me = B, j = await call({ kind: 'line', q, s }); if (B !== me || !HOST) return; busy(false); if (!j.ok || !j.r) return hint(told(j));
  const f = j.r.fix, x = B.x = { was: s, wrong: f && f.wrong, right: f && f.right, why: f && f.why_uz, pre: '', post: '' }; B.k = 'x'; B.miss = 0; B.st = 'held';
  if (!f || at(s, f.wrong) < 0) { slabOf(Object.assign(x, { wrong: '', right: '' })); return low(`<h3>${UZ.clean}</h3><p>${esc(j.r.good_uz || UZ.goodAny)}</p>${rest()}`, LEFT.text > 0 ? UZ.nextS : UZ.close, () => LEFT.text > 0 ? first() : shut()); }
  slabOf(x); B.told = !has(x.why, x.right); low(`<h3>${UZ.one}</h3><p>${esc(j.r.good_uz)}</p><p>${esc(B.told ? x.why : UZ.why.grammar)}</p>`, UZ.rewrite, write);
}
const rest = () => `<p class="left">${LEFT.text > 0 ? UZ.leftW(LEFT.text) : limit()}</p>`;
function write() { B.st = 'write'; low(field(UZ.field), UZ.check, check); $('fd').value = B.x.was; grows(); show($('fd')); }
/* here first: the same → say so; exactly the repaired sentence → right; anything else is read by the AI */
async function check() {
  const x = B.x, t = $('fd'), now = one(t.value), end = s => s.replace(/[’‘`]/g, "'").replace(/[.!?]+$/, ''), sure = end(now) === end(swap(x.was, x.wrong, x.right)); if (now.split(' ').length < 2) return hint(UZ.short); if (now === x.was) return hint(UZ.same, 1); t.blur();
  let done = sure || now === swap(x.was, x.wrong, x.right), text = ''; if (!done && LEFT.text > 0) { busy(true); const me = B, j = await call({ kind: 'fix', q: B.q || '', was: x.was, wrong: x.wrong, why: x.why, now }); if (B !== me || !HOST) return; busy(false); if (j.ok && j.r) { done = j.r.done; text = j.r.hint_uz; } else done = null; } else if (!done) done = null;
  if (done === null) { done = exact(now, x.right) >= 0 && (exact(x.right, x.wrong) >= 0 || exact(now, x.wrong) < 0); }            /* no AI now: the repaired words must stand there exactly */
  if (done) { if (x.id) keep(x, now); return breakIce(now); } B.miss++; hint(B.miss > 1 ? UZ.show(x.right) : !B.told ? x.why : text || x.why, 1); B.told = true;
}
/* the frost melts, the part of the mark rises and gets light; its number stays as it was: no promise of a better mark */
function light() {
  $('es').classList.remove('frozen'); const e = B.ks && blk(B.k); if (!e) return; B.done[B.k] = true; e.classList.replace('nite', 'snow'); e.classList.remove('on'); e.classList.add('light'); cut(e, 'light' + B.k); B.ks.forEach(q => { blk(q).classList.remove('off'); blk(q).setAttribute('aria-pressed', 'false'); }); e.setAttribute('aria-label', name(B.k) + ', ' + UZ.lighter);
  if (!calm.matches) e.animate([{ transform: 'translateY(4px)' }, { transform: 'translateY(-12px)', offset: .55 }, { transform: 'translateY(-7px)' }], { duration: 760, easing: 'cubic-bezier(.2,.8,.3,1)' });
}
function after() {
  const x = B.x, next = B.ks && B.ks.find(q => !B.done[q]); [$('low'), $('go')].forEach(e => e.getAnimations().forEach(a => a.cancel())); if (x.id) { put('done', got('done').concat([x.id]).slice(-300)); B.n++; }
  if (B.ks) { B.st = 'free'; const k = B.k; B.k = null; low(`<h3>${next ? UZ.cracked : UZ.all}</h3><p>${next ? '«' + esc(x.right) + '»' : UZ.all2(B.n)}</p><p class="honest">${UZ.honest}</p>`, next ? UZ.nextS : UZ.close, () => next ? pick(next) : shut()); show(blk(k)); }
  else low(`<h3>${UZ.cracked}</h3><p>«${esc(x.right)}»</p>${rest()}`, LEFT.text > 0 ? UZ.nextS : UZ.close, () => LEFT.text > 0 ? first() : shut());
  hush(420);
}
/* ---------- start: only on the two AI pages, only for a signed-in student (the page itself has checked that) ---------- */
{ const s = document.createElement('style'); s.textContent = CARDCSS; document.head.appendChild(s); const M = document.getElementById('main'); new MutationObserver(card).observe(M, { childList: true }); card(); }
})();
