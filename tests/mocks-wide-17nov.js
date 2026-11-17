// MOCK-UPS ONLY (17 Nov 2026): wide screens + MacBook Pro 16" (full-screen browser, 1728x1117), four states each. Real app + injected CSS / calls; index.html NOT changed.
// node tests/mocks-wide-17nov.js "$PWD/index.html" docs/mocks-17nov/wide-mbp16
const {chromium}=require('playwright'); const f='file://'+process.argv[2], out=process.argv[3];
const V=(n,w,h,d)=>[n,{viewport:{width:w,height:h},deviceScaleFactor:d}];
const SIZES=[V('mbp16-1728x1117',1728,1117,2),V('2560x1440',2560,1440,1),V('2560x1080-ultrawide',2560,1080,1),V('3440x1440-ultrawide',3440,1440,1),V('5120x1440-superwide',5120,1440,1)];
const MODES=['1-synth','2-synth+effects','3-synth+keys','4-everything-open'];
const CSS=`#start{display:none!important} .fbar[data-d=synth]{display:none!important} #seqGrid .spitch,#seqGrid em{display:none!important} #seqGrid .spad{height:18px!important}
.vs input{width:140px!important;height:44px!important}
.vs input::-webkit-slider-runnable-track{height:12px!important;border-radius:6px!important;box-shadow:inset 0 2px 4px #000,0 0 0 1px #000,0 1px 0 #ffffff22!important}
.vs input::-webkit-slider-thumb{width:26px!important;height:46px!important;margin-top:-17px!important;border-radius:5px!important;box-shadow:0 3px 6px #000b,inset 0 0 0 1px #ffffff40!important}
#rowB>.sec:nth-child(1){order:-1!important}`;
const COMPACT=`html #rowB{grid-template-columns:repeat(5,minmax(0,1fr))!important;gap:10px!important} html #rowB>.sec{grid-column:auto!important;grid-row:auto!important;margin:0!important} #rowB canvas.fxview{height:64px!important} #rowB .sec.rack{padding-top:6px!important;padding-bottom:6px!important}`;
const RUN=(MODE)=>{ const open={ '1-synth':['synth'],'2-synth+effects':['synth','effects'],'3-synth+keys':['synth','keys'],'4-everything-open':['synth','effects','keys','sound','record'] }[MODE];
  fold.D.filter(d=>!d.phoneOnly).forEach(d=>foldSet(d,open.includes(d.id))); foldRefit(); scrollTo(0,0);
  const VW=viewW(), H=innerHeight, de=document.documentElement, S0=parseFloat((synthEl.style.transform.match(/scale\(([\d.]+)\)/)||[0,1])[1])||1;
  const apply=S=>{ const w=Math.floor((VW-16)/S)+'px'; synthEl.style.width=w; synthEl.style.minWidth=w; synthEl.style.transform='scale('+S+')'; fitbox.style.width=(synthEl.offsetWidth*S)+'px'; fitbox.style.height=(synthEl.offsetHeight*S)+'px'; };
  const bottom=()=>synthEl.getBoundingClientRect().bottom+scrollY+14;
  const wide=VW>=2400; if(open.includes('effects')&&wide&&(VW-16)/S0>=2000){ const st=document.createElement('style'); st.id='cmp'; st.textContent=arguments[1]; }
  return {S0,VW,H}; };
(async()=>{ const b=await chromium.launch(); const rep=[];
for(const [name,o] of SIZES){ for(const MODE of MODES){ const c=await b.newContext(o); await c.addInitScript(()=>{ try{localStorage.setItem('dubChords106.wide','0');}catch(e){} }); const p=await c.newPage();
  await p.goto(f+'?phone=0'); await p.waitForTimeout(900); await p.mouse.click(4,4); await p.waitForTimeout(900);
  const big=o.viewport.width>=2400; await p.addStyleTag({content:CSS+((MODE==='2-synth+effects'||MODE==='4-everything-open')&&big?COMPACT:'')}); await p.evaluate(()=>{ try{demoLoad('Tape Dub 13',true);}catch(e){} }); await p.waitForTimeout(1500);
  const r=await p.evaluate(`(()=>{ const MODE=${JSON.stringify(MODE)}; const open={ '1-synth':['synth'],'2-synth+effects':['synth','effects'],'3-synth+keys':['synth','keys'],'4-everything-open':['synth','effects','keys','sound','record'] }[MODE];
    fold.D.filter(d=>!d.phoneOnly).forEach(d=>foldSet(d,open.includes(d.id))); foldRefit(); scrollTo(0,0);
    const VW=viewW(), H=innerHeight, de=document.documentElement, S0=parseFloat((synthEl.style.transform.match(/scale\\(([\\d.]+)\\)/)||[0,1])[1])||1;
    const apply=S=>{ const w=Math.floor((VW-16)/S)+'px'; synthEl.style.width=w; synthEl.style.minWidth=w; synthEl.style.transform='scale('+S+')'; fitbox.style.width=(synthEl.offsetWidth*S)+'px'; fitbox.style.height=(synthEl.offsetHeight*S)+'px'; };
    const bottom=()=>synthEl.getBoundingClientRect().bottom+scrollY+14;
    const rowA=document.getElementById('rowA'), fill=()=>{ const ks=[...rowA.children].filter(e=>e.offsetParent); const t=Math.max(...ks.map(e=>e.offsetTop)); return ks.filter(e=>Math.abs(e.offsetTop-t)<4).reduce((a,e)=>a+e.offsetWidth,0)/rowA.clientWidth; };
    let S=S0; const big=VW>=2400; const kbOpen=open.includes('keys');
    if(big){ if(kbOpen)de.style.setProperty('--kbH','150px'); apply(S0); if(MODE!=='4-everything-open'){ const hi=Math.min(3,(VW-16)/800); let found=false; for(let m=hi;m>=1-1e-6;m-=.01){ apply(m); if(bottom()<=H+1&&fill()>=.4){ S=m; found=true; break; } } if(!found){ S=S0; } apply(S);
      if(kbOpen){ let kh=150; for(let i=0;i<4;i++){ kh=Math.min(Math.max(150,3.5*(Math.floor((VW-16)/S)-120)/29),kh+(H-bottom())/S); de.style.setProperty('--kbH',Math.max(150,kh)+'px'); apply(S); } } } }
    return {mode:MODE,S0:+S0.toFixed(2),S:+S.toFixed(2),H,bottom:Math.round(bottom()),scrolls:bottom()>H+4}; })()`);
  await p.waitForTimeout(700); await p.screenshot({path:`${out}/${name}__${MODE}.png`}); if(r.scrolls)await p.screenshot({path:`${out}/${name}__${MODE}__fullpage.png`,fullPage:true});
  console.log(name,JSON.stringify(r)); rep.push([name,r]); await c.close(); } }
require('fs').writeFileSync(out+'/report.json',JSON.stringify(rep,null,1)); await b.close(); })();
