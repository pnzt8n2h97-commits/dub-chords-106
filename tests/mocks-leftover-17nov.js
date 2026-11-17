// MOCK-UPS ONLY (17 Nov 2026): synth-first + PATTERN GRID FOLDED to a thin step strip + the scale chosen continuously so the page exactly fills the screen height
// (no empty space) while the synth fills the full width. Real app + injected CSS / calls; index.html is NOT changed.
// node tests/mocks-fit-width-17nov.js "$PWD/index.html" docs/mocks-17nov/fit-width
const {chromium}=require('playwright'); const f='file://'+process.argv[2], out=process.argv[3];
const V=(n,w,h,d,extra)=>[n,{viewport:{width:w,height:h},deviceScaleFactor:d,...(extra||{})}];
const SIZES=[V('2560x1440',2560,1440,1),V('3840x2160-4k',3840,2160,1)]; const VARIANTS=['A-graphics-panel','B-taller-keyboard'];
const CSS=`#start{display:none!important}
.fbar[data-d=synth]{display:none!important} #seqGrid .spitch,#seqGrid em{display:none!important} #seqGrid .spad{height:18px!important} #seqGrid{gap:5px!important} 
.vs input{width:140px!important;height:44px!important}
.vs input::-webkit-slider-runnable-track{height:12px!important;border-radius:6px!important;box-shadow:inset 0 2px 4px #000,0 0 0 1px #000,0 1px 0 #ffffff22!important}
.vs input::-webkit-slider-thumb{width:26px!important;height:46px!important;margin-top:-17px!important;border-radius:5px!important;box-shadow:0 3px 6px #000b,inset 0 0 0 1px #ffffff40!important}`;
const RUN=(VAR)=>{ const mk=(t,sum)=>{ const b=document.createElement('button'); b.type='button'; b.className='fbar'; b.innerHTML='<span class="ftri">▸</span><b>'+t+'</b><span class="fsum">'+sum+'</span><i class="fled"></i>'; return b; };
  fold.D.filter(d=>!d.phoneOnly).forEach(d=>foldSet(d,d.id==='synth')); foldRefit(); scrollTo(0,0);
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
  if(VAR==='A-graphics-panel'&&kbOpen){ const panel=document.createElement('div'); panel.id='gfxPanel'; panel.style.cssText='display:flex;gap:14px;margin:0 0 12px;padding:12px;background:#23262b;border:1px solid #000;border-radius:6px;box-shadow:inset 0 1px 0 #ffffff22'; 
    const names=['OSCILLATORS','FILTER','ENVELOPES','SCOPE']; names.forEach(n=>{ const w=document.createElement('div'); w.style.cssText='flex:1;display:flex;flex-direction:column;gap:6px;min-width:0'; w.innerHTML='<div style="font:700 11px Helvetica,Arial;letter-spacing:.22em;color:#aab">'+n+'</div><canvas style="width:100%;flex:1;min-height:0;border-radius:5px;background:#0b1013;box-shadow:inset 0 1px 4px #000,0 0 0 1px #1f2a2f"></canvas>'; panel.appendChild(w); });
    document.querySelector('.fbar[data-d=record]').before(panel);
    const fitH=()=>{ let h=150; for(let i=0;i<4;i++){ panel.style.height=h+'px'; apply(S); h=Math.max(100,h+(H-bottom())/S); } };
    fitH();
    const cv=[...panel.querySelectorAll('canvas')]; const dpr=S; cv.forEach(c=>{ c.width=Math.round(c.clientWidth*dpr); c.height=Math.round(c.clientHeight*dpr); });
    const line=(x,col,pts,w)=>{ x.strokeStyle=col; x.shadowColor=col; x.shadowBlur=10; x.lineWidth=w; x.lineJoin='round'; x.beginPath(); pts.forEach((p,i)=>i?x.lineTo(p[0],p[1]):x.moveTo(p[0],p[1])); x.stroke(); x.shadowBlur=0; };
    const grid=(x,W,Hh)=>{ x.strokeStyle='#ffffff14'; x.lineWidth=1; for(let i=1;i<4;i++){ x.beginPath(); x.moveTo(0,Hh*i/4); x.lineTo(W,Hh*i/4); x.stroke(); } for(let i=1;i<8;i++){ x.beginPath(); x.moveTo(W*i/8,0); x.lineTo(W*i/8,Hh); x.stroke(); } };
    cv.forEach((c,i)=>{ const x=c.getContext('2d'), W=c.width, Hh=c.height; grid(x,W,Hh); const lw=Math.max(2,Hh/60);
      if(i===0){ const p=[]; const q=[]; for(let k=0;k<=W;k++){ const t=k/W*3; p.push([k,Hh*.5-Hh*.34*(2*((t%1))-1)]); q.push([k,Hh*.5-Hh*.34*((t*1.01%1)<.5?1:-1)*.6]); } line(x,'#f2b632',p,lw); line(x,'#4fe3d6',q,lw*.8); }
      if(i===1){ const p=[]; for(let k=0;k<=W;k++){ const f=k/W; const y=1/Math.sqrt(1+Math.pow(f*3.2,8)); const pk=1+1.1*Math.exp(-Math.pow((f-.3)*9,2)); p.push([k,Hh-Hh*.12-(y*pk)*Hh*.55]); } line(x,'#2f7fc1',p,lw); x.lineTo(W,Hh); x.lineTo(0,Hh); x.fillStyle='#2f7fc122'; x.fill(); }
      if(i===2){ const e1=[[W*.04,Hh*.88],[W*.2,Hh*.12],[W*.4,Hh*.45],[W*.7,Hh*.5],[W*.96,Hh*.88]], e2=[[W*.04,Hh*.88],[W*.1,Hh*.2],[W*.3,Hh*.38],[W*.7,Hh*.42],[W*.96,Hh*.88]]; line(x,'#e8672a',e1,lw); line(x,'#f2b632',e2,lw); }
      if(i===3){ const p=[]; for(let k=0;k<=W;k++){ const t=k/W*14; p.push([k,Hh*.5+Hh*.32*(Math.sin(t)+.45*Math.sin(2.02*t+1))*.7]); } line(x,'#7fe08a',p,lw); } });
  }
  const fl=+fill().toFixed(2), bt=Math.round(bottom());
  return {S0:+S0.toFixed(2),S:+S.toFixed(2),cssW:Math.floor((VW-16)/S),contentBottom:bt,H,emptyBelow:H-bt,lastRowFill:fl,balanced:fl>=.6,keyboardOpen:kbOpen}; };
(async()=>{ const b=await chromium.launch(); const rep=[];
for(const VAR of VARIANTS)for(const [name0,o] of SIZES){ const name=name0+'__'+VAR; const c=await b.newContext(o); await c.addInitScript(()=>{ try{localStorage.setItem('dubChords106.wide','0');}catch(e){} }); const p=await c.newPage();
  await p.goto(f+'?phone=0'); await p.waitForTimeout(900); await p.mouse.click(4,4); await p.waitForTimeout(900);
  await p.addStyleTag({content:CSS}); await p.evaluate(()=>{ const st=document.createElement('style'); st.id='kbhide'; st.textContent='.kbrow{display:none!important}'; document.head.appendChild(st); }); await p.evaluate(()=>{ try{demoLoad('Tape Dub 13',true);}catch(e){} }); await p.waitForTimeout(1500);
  const r=await p.evaluate(`(${RUN})(${JSON.stringify(VAR)})`); await p.waitForTimeout(600);
  await p.screenshot({path:`${out}/${name}.png`}); if(r.contentBottom>r.H+4)await p.screenshot({path:`${out}/${name}__fullpage.png`,fullPage:true});
  console.log(name,JSON.stringify(r)); rep.push([name,r]); await c.close(); }
require('fs').writeFileSync(out+'/report.json',JSON.stringify(rep,null,1)); await b.close(); })();
