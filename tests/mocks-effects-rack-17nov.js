// MOCK-UPS ONLY (17 Nov 2026): synth-first + PATTERN GRID FOLDED to a thin step strip + the scale chosen continuously so the page exactly fills the screen height
// (no empty space) while the synth fills the full width. Real app + injected CSS / calls; index.html is NOT changed.
// node tests/mocks-fit-width-17nov.js "$PWD/index.html" docs/mocks-17nov/fit-width
const {chromium}=require('playwright'); const f='file://'+process.argv[2], out=process.argv[3];
const V=(n,w,h,d,extra)=>[n,{viewport:{width:w,height:h},deviceScaleFactor:d,...(extra||{})}];
const SIZES=[V('2560x1440',2560,1440,1),V('3840x2160-4k',3840,2160,1)]; const VARIANTS=['C-effects-rack'];
const CSS=`#start{display:none!important}
.fbar[data-d=synth]{display:none!important} #seqGrid .spitch,#seqGrid em{display:none!important} #seqGrid .spad{height:18px!important} #seqGrid{gap:5px!important} 
.vs input{width:140px!important;height:44px!important}
.vs input::-webkit-slider-runnable-track{height:12px!important;border-radius:6px!important;box-shadow:inset 0 2px 4px #000,0 0 0 1px #000,0 1px 0 #ffffff22!important}
.vs input::-webkit-slider-thumb{width:26px!important;height:46px!important;margin-top:-17px!important;border-radius:5px!important;box-shadow:0 3px 6px #000b,inset 0 0 0 1px #ffffff40!important}`;
const FXCSS=`.fbar[data-d=effects]{display:none!important}
html #rowB{grid-template-columns:repeat(5,minmax(0,1fr))!important;gap:10px!important}
html #rowB>.sec{grid-column:auto!important;grid-row:auto!important;margin:0!important}
#rowB canvas.fxview{height:64px!important}
#rowB .sec.rack{padding-top:6px!important;padding-bottom:6px!important}`;
const RUN=(VAR)=>{ const mk=(t,sum)=>{ const b=document.createElement('button'); b.type='button'; b.className='fbar'; b.innerHTML='<span class="ftri">▸</span><b>'+t+'</b><span class="fsum">'+sum+'</span><i class="fled"></i>'; return b; };
  fold.D.filter(d=>!d.phoneOnly).forEach(d=>foldSet(d,d.id==='synth'||d.id==='effects')); foldRefit(); scrollTo(0,0);
  const VW=viewW(), H=innerHeight, de=document.documentElement;
  const S0=parseFloat((synthEl.style.transform.match(/scale\(([\d.]+)\)/)||[0,1])[1])||1;
  const apply=S=>{ const w=Math.floor((VW-16)/S)+'px'; synthEl.style.width=w; synthEl.style.minWidth=w; synthEl.style.transform='scale('+S+')'; fitbox.style.width=(synthEl.offsetWidth*S)+'px'; fitbox.style.height=(synthEl.offsetHeight*S)+'px'; return de.scrollHeight; };
  const bottom=()=>synthEl.getBoundingClientRect().bottom+scrollY+14, fill=()=>{ const ks=[...document.getElementById('rowA').children].filter(e=>e.offsetParent), top=Math.max(...ks.map(e=>e.offsetTop)); const last=ks.filter(e=>Math.abs(e.offsetTop-top)<4), first=ks.filter(e=>e.offsetTop===Math.min(...ks.map(e=>e.offsetTop))); const w=e=>e.offsetWidth; const rowW=ks.length&&document.getElementById('rowA').clientWidth; return last.reduce((a,e)=>a+w(e),0)/rowW; };
  const hi=Math.min(3,(VW-16)/800), KMIN=150, KMAX=240; let S=S0, found=null, best=null, kbOpen=false; apply(S0);
  const kbShow=()=>{ const st=document.getElementById('kbhide'); if(st)st.remove(); foldSet(fold.D.find(d=>d.id==='keys'),true); document.querySelector('.fbar[data-d=keys]').style.display='none'; };
  const kbSet=h=>de.style.setProperty('--kbH',h+'px');
  kbShow(); kbSet(KMIN); apply(S0);
  if(bottom()<=H+1){ for(let m=hi;m>=S0-1e-6;m-=.01){ apply(m); if(bottom()<=H+1&&fill()>=.4){ found=m; break; } } }
  if(found){ S=found; kbOpen=true; apply(S); let kh=KMIN; for(let i=0;i<4;i++){ kh=(VAR==='B-taller-keyboard')?kh+(H-bottom())/S:Math.min(Math.max(KMIN,3.5*(Math.floor((VW-16)/S)-120)/29),kh+(H-bottom())/S); kbSet(Math.max(KMIN,kh)); apply(S); } }
  else { // keyboard does not fit: fold it again; the synth alone gets the single-row scale
    const st=document.createElement('style'); st.id='kbhide'; st.textContent='.kbrow{display:none!important}'; document.head.appendChild(st); foldSet(fold.D.find(d=>d.id==='keys'),false); document.querySelector('.fbar[data-d=keys]').style.display=''; apply(S0);
    if(bottom()<=H+1){ for(let m=hi;m>=S0-1e-6;m-=.01){ apply(m); if(bottom()<=H+1&&fill()>=.8){ S=m; break; } } apply(S); } }
  const fl=+fill().toFixed(2), bt=Math.round(bottom());
  return {S0:+S0.toFixed(2),S:+S.toFixed(2),cssW:Math.floor((VW-16)/S),contentBottom:bt,H,emptyBelow:H-bt,lastRowFill:fl,balanced:fl>=.6,keyboardOpen:kbOpen}; };
(async()=>{ const b=await chromium.launch(); const rep=[];
for(const VAR of VARIANTS)for(const [name0,o] of SIZES){ const name=name0+'__'+VAR; const c=await b.newContext(o); await c.addInitScript(()=>{ try{localStorage.setItem('dubChords106.wide','0');}catch(e){} }); const p=await c.newPage();
  await p.goto(f+'?phone=0'); await p.waitForTimeout(900); await p.mouse.click(4,4); await p.waitForTimeout(900);
  await p.addStyleTag({content:CSS+FXCSS}); await p.evaluate(()=>{ const st=document.createElement('style'); st.id='kbhide'; st.textContent='.kbrow{display:none!important}'; document.head.appendChild(st); }); await p.evaluate(()=>{ try{demoLoad('Tape Dub 13',true);}catch(e){} }); await p.waitForTimeout(1500);
  const r=await p.evaluate(`(${RUN})(${JSON.stringify(VAR)})`); await p.waitForTimeout(600);
  await p.screenshot({path:`${out}/${name}.png`}); if(r.contentBottom>r.H+4)await p.screenshot({path:`${out}/${name}__fullpage.png`,fullPage:true});
  console.log(name,JSON.stringify(r)); rep.push([name,r]); await c.close(); }
require('fs').writeFileSync(out+'/report.json',JSON.stringify(rep,null,1)); await b.close(); })();
