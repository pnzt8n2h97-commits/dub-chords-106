// MOCK-UPS ONLY (17 Nov 2026): MacBook Pro 16" full-screen browser (1728x1117): effects folded, ONLY synth + keyboard open, synth fills the width. index.html NOT changed.
const {chromium}=require('playwright'); const f='file://'+process.argv[2], out=process.argv[3];
const PADS=true, KEYS=process.argv[4]==='keys', TIGHT=process.argv[5]==='tight';
const TIGHTCSS=`#rowB .stop{display:flex!important;flex-wrap:wrap!important;gap:5px 6px!important;align-items:center!important;height:auto!important;margin:4px 0!important}
#rowB .stop .sel{display:flex!important;flex-direction:row!important;align-items:center!important;gap:6px!important;height:auto!important;margin:0!important}
#rowB .stop .sel .lab{font-size:9px!important;margin:0!important;height:auto!important;letter-spacing:.12em!important}
#rowB .stop select{height:28px!important;font-size:11px!important;padding:0 6px!important;min-width:0!important}
#rowB .stop .seg button{height:28px!important;padding:0 8px!important;font-size:10px!important}
#rowB .sec.d{position:relative!important} #rowB .sec.d .stop .seg{position:absolute!important;top:12px!important;right:74px!important;height:auto!important;display:flex!important;width:auto!important} #rowB .sec.d .stop .seg button{height:24px!important;padding:0 7px!important;font-size:9.5px!important} #rowB .sec.d h2 small{display:none!important} #rowB .stop .sel:first-child .lab{display:none!important} #rowB .stop .sel:nth-child(3){display:none!important} #rowB .stop .sel select{width:auto!important;min-width:46px!important;padding:0 2px 0 4px!important} #rowB .stop .sel select.dstyle{width:92px!important} #rowB .stop .sel{gap:4px!important} #rowB .stop .sel .lab{font-size:8px!important;letter-spacing:.06em!important}`;
const CSS=`#rowB>.sec:nth-child(1){order:-1!important} html #rowB{grid-template-columns:repeat(5,minmax(0,1fr))!important;gap:10px!important} html #rowB>.sec{grid-column:auto!important;grid-row:auto!important;margin:0!important} #rowB canvas.fxview{height:64px!important} #rowB .sec.rack{padding-top:6px!important;padding-bottom:6px!important} .fbar[data-d=effects]{display:flex!important}
#start{display:none!important} .fbar[data-d=synth]{display:none!important} ${PADS?'':'#seqGrid .spitch,#seqGrid em{display:none!important} #seqGrid .spad{height:18px!important}'}
.vs input{width:140px!important;height:44px!important}
.vs input::-webkit-slider-runnable-track{height:12px!important;border-radius:6px!important;box-shadow:inset 0 2px 4px #000,0 0 0 1px #000,0 1px 0 #ffffff22!important}
.vs input::-webkit-slider-thumb{width:26px!important;height:46px!important;margin-top:-17px!important;border-radius:5px!important;box-shadow:0 3px 6px #000b,inset 0 0 0 1px #ffffff40!important}`;
(async()=>{ const b=await chromium.launch(); const c=await b.newContext({viewport:{width:1728,height:1117},deviceScaleFactor:2}); await c.addInitScript(()=>{ try{localStorage.setItem('dubChords106.wide','0');}catch(e){} }); const p=await c.newPage();
 await p.goto(f+'?phone=0'); await p.waitForTimeout(900); await p.mouse.click(4,4); await p.waitForTimeout(900); await p.addStyleTag({content:CSS+(TIGHT?TIGHTCSS:'')}); await p.evaluate(()=>{ try{demoLoad('Tape Dub 13',true);}catch(e){} }); await p.waitForTimeout(1500);
 const r=await p.evaluate((KEYS)=>{ fold.D.filter(d=>!d.phoneOnly).forEach(d=>foldSet(d,d.id==='synth'||d.id==='effects'||(d.id==='keys'&&KEYS))); foldRefit(); scrollTo(0,0);
  const VW=viewW(), H=innerHeight, de=document.documentElement, rowA=document.getElementById('rowA');
  const apply=S=>{ const w=Math.floor((VW-16)/S)+'px'; synthEl.style.width=w; synthEl.style.minWidth=w; synthEl.style.transform='scale('+S+')'; fitbox.style.width=(synthEl.offsetWidth*S)+'px'; fitbox.style.height=(synthEl.offsetHeight*S)+'px'; };
  const bottom=()=>synthEl.getBoundingClientRect().bottom+scrollY+14;
  const oneRow=()=>{ const ks=[...rowA.children].filter(e=>e.offsetParent); return new Set(ks.map(e=>e.offsetTop)).size===1; };
  de.style.setProperty('--kbH','150px'); let S=null; for(let m=1.3;m>=.5;m-=.005){ apply(m); if(oneRow()){ S=m; break; } } apply(S);
  let kh=150; if(KEYS)for(let i=0;i<5;i++){ kh=Math.min(Math.max(150,3.5*(Math.floor((VW-16)/S)-120)/29),kh+(H-bottom())/S); de.style.setProperty('--kbH',Math.max(150,kh)+'px'); apply(S); }
  return {S:+S.toFixed(3),cssW:Math.floor((VW-16)/S),kb:Math.round(kh),H,bottom:Math.round(bottom()),empty:Math.round(H-bottom())}; },KEYS);
 console.log(JSON.stringify(r)); await p.waitForTimeout(700); await p.screenshot({path:out+'/mbp16-effects-open'+(KEYS?'-with-keyboard':'-keyboard-folded')+(TIGHT?'-TIGHT':'')+'.png'}); await p.evaluate(()=>scrollTo(0,document.documentElement.scrollHeight)); await p.waitForTimeout(400); await p.screenshot({path:out+'/mbp16-effects-open'+(KEYS?'-with-keyboard':'-keyboard-folded')+(TIGHT?'-TIGHT':'')+'__scrolled-down.png'}); await b.close(); })();
