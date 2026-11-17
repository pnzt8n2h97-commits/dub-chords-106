// MOCK-UP ONLY (17 Nov 2026): the plugin window (the plugin's UI is the web page in a WebView) at three window sizes. Real app + injected CSS / calls; index.html NOT changed.
// The plugin's real window size is NOT known here (the plugin repo is not in this session): sizes are guesses. Desktop + title bar are composed afterwards (tools/compose in the README).
const {chromium}=require('playwright'); const f='file://'+process.argv[2], out=process.argv[3];
const SIZES=[['1280x760',1280,760],['1700x960',1700,960],['2400x1000',2400,1000]];
const CSS=`#start{display:none!important} .fbar[data-d=synth]{display:none!important} #seqGrid{display:none!important}
#rowB>.sec:nth-child(1){order:-1!important}
.vs input{width:140px!important;height:44px!important}
.vs input::-webkit-slider-runnable-track{height:12px!important;border-radius:6px!important;box-shadow:inset 0 2px 4px #000,0 0 0 1px #000,0 1px 0 #ffffff22!important}
.vs input::-webkit-slider-thumb{width:26px!important;height:46px!important;margin-top:-17px!important;border-radius:5px!important;box-shadow:0 3px 6px #000b,inset 0 0 0 1px #ffffff40!important}
#fsBtn,#installBanner{display:none!important} #rowA{justify-content:space-between!important}`;
const COMPACT=`html #rowB{grid-template-columns:repeat(5,minmax(0,1fr))!important;gap:10px!important} html #rowB>.sec{grid-column:auto!important;grid-row:auto!important;margin:0!important} #rowB canvas.fxview{height:64px!important} #rowB .sec.rack{padding-top:6px!important;padding-bottom:6px!important}
#rowB .stop{display:flex!important;flex-wrap:wrap!important;gap:5px 6px!important;align-items:center!important;height:auto!important;margin:4px 0!important} #rowB .stop .sel{display:flex!important;flex-direction:row!important;align-items:center!important;gap:4px!important;height:auto!important;margin:0!important} #rowB .stop .sel .lab{font-size:8px!important;margin:0!important;height:auto!important} #rowB .stop select{height:28px!important;font-size:11px!important;padding:0 2px 0 4px!important;min-width:46px!important;width:auto!important} #rowB .stop select.dstyle{width:92px!important}
#rowB .sec.d{position:relative!important} #rowB .sec.d .stop .seg{position:absolute!important;top:12px!important;right:74px!important;height:auto!important;display:flex!important;width:auto!important} #rowB .sec.d .stop .seg button{height:24px!important;padding:0 7px!important;font-size:9.5px!important} #rowB .sec.d h2 small{display:none!important} #rowB .stop .sel:first-child .lab{display:none!important} #rowB .stop .sel:nth-child(3){display:none!important}`;
(async()=>{ const b=await chromium.launch(); const rep=[];
for(const [name,w,h] of SIZES) for(const FX of [false,true]){ if(FX&&w<2000)continue;
 const c=await b.newContext({viewport:{width:w,height:h},deviceScaleFactor:1}); await c.addInitScript(()=>{ try{localStorage.setItem('dubChords106.wide','0');}catch(e){} }); const p=await c.newPage();
 await p.goto(f+'?phone=0'); await p.waitForTimeout(900); await p.mouse.click(4,4); await p.waitForTimeout(900); await p.addStyleTag({content:CSS+(FX?COMPACT:'')}); await p.evaluate(()=>{ try{demoLoad('Tape Dub 13',true);}catch(e){} }); await p.waitForTimeout(1500); await p.evaluate(()=>{ const b=document.createElement('button'); b.type='button'; b.className='fbar'; b.innerHTML='<span class="ftri">▸</span><b>Steps</b><span class="fsum">16-step pattern grid</span><i class="fled"></i>'; document.querySelector('#seq .seqtop').after(b); });
 const r=await p.evaluate(`((FX)=>{ fold.D.filter(d=>!d.phoneOnly).forEach(d=>foldSet(d,d.id==='synth'||(FX&&d.id==='effects')||(!FX&&d.id==='keys'))); foldRefit(); scrollTo(0,0);
  const VW=viewW(), H=innerHeight, de=document.documentElement, rowA=document.getElementById('rowA'), S0=parseFloat((synthEl.style.transform.match(/scale\\(([\\d.]+)\\)/)||[0,1])[1])||1;
  const apply=S=>{ const w=Math.floor((VW-16)/S)+'px'; synthEl.style.width=w; synthEl.style.minWidth=w; synthEl.style.transform='scale('+S+')'; fitbox.style.width=(synthEl.offsetWidth*S)+'px'; fitbox.style.height=(synthEl.offsetHeight*S)+'px'; };
  const bottom=()=>synthEl.getBoundingClientRect().bottom+scrollY+14, oneRow=()=>new Set([...rowA.children].filter(e=>e.offsetParent).map(e=>e.offsetTop)).size===1;
  de.style.setProperty('--kbH','150px'); let S1=null; for(let m=Math.max(1.6,S0);m>=.5;m-=.005){ apply(m); if(oneRow()){ S1=m; break; } }
  let S=(S1&&S1>=.7)?S1:S0; apply(S); if(S1&&S1>=.7){ while(bottom()>H&&S>.8){ S-=.01; apply(S); } }
  if(!FX){ let kh=150; for(let i=0;i<5;i++){ kh=Math.min(Math.max(150,3.5*(Math.floor((VW-16)/S)-120)/29),kh+(H-bottom())/S); de.style.setProperty('--kbH',Math.max(150,kh)+'px'); apply(S); } }
  return {S0:+S0.toFixed(2),S:+S.toFixed(3),oneRow:oneRow(),H,bottom:Math.round(bottom()),empty:Math.round(H-bottom())}; })(${FX})`);
 console.log(name,FX?'effects':'keys',JSON.stringify(r)); await p.waitForTimeout(600); await p.screenshot({path:`${out}/window-${name}${FX?'-effects':''}.png`}); rep.push([name,FX,r]); await c.close(); }
require('fs').writeFileSync(out+'/report.json',JSON.stringify(rep,null,1)); await b.close(); })();
