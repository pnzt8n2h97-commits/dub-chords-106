// Effects must stay inside the panel with SYNTH folded (owner 16 Nov: MacBook Pro full screen, effects ran off the right). Big view off AND on, remembered fold choice at load,
// and after a window resize (= entering full screen). node tests/effects-leak.js "$PWD/index.html"
const {chromium}=require('playwright'); const f='file://'+process.argv[2]; let bad=0; const ok=(n,c,x)=>{ if(!c)bad++; console.log((c?'ok   ':'FAIL ')+n+(x?' '+x:'')); };
const m=()=>{const VW=innerWidth,S=document.getElementById('synth').getBoundingClientRect();const secs=[...document.querySelectorAll('#rowB>.sec')].filter(e=>e.offsetParent).map(e=>Math.round(e.getBoundingClientRect().right));
 return {big:document.documentElement.classList.contains('big'),n:secs.length,maxSecR:Math.max(...secs),synthR:Math.round(S.right),VW,overflowX:document.documentElement.scrollWidth-VW}};
(async()=>{const b=await chromium.launch();
for(const [n,w,h,w2,h2,key] of [['MBP14 1512x982',1512,982,1512,945,'computer-laptop'],['MBP16 1728x1117',1728,1117,1728,1080,'computer-monitor'],['MBP13 1440x900',1440,900,1440,860,'computer-laptop'],['1920x1080',1920,1080,1920,1080,'computer-monitor']])
 for(const big of ['0','auto']){
  const c=await b.newContext({viewport:{width:w,height:h},deviceScaleFactor:2});const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
  await p.addInitScript(([k,big])=>{ try{ if(!sessionStorage.getItem('seeded')){ localStorage.setItem('dubChords106.fold.'+k,JSON.stringify({pattern:true,sound:true,record:false,synth:false,effects:true})); if(big==='0')localStorage.setItem('dubChords106.big','0'); sessionStorage.setItem('seeded','1'); } }catch(e){} },[key,big]);
  await p.goto(f);await p.waitForTimeout(1000);await p.evaluate(()=>document.getElementById('start').click());await p.waitForTimeout(2200);
  let a=await p.evaluate(m); ok(n+' big='+big+': effects inside the panel at load (synth folded)', a.n>0&&a.maxSecR<=a.synthR+1&&a.maxSecR<=a.VW&&a.overflowX<=1, JSON.stringify(a));
  await p.setViewportSize({width:w2,height:h2}); await p.waitForTimeout(1200); a=await p.evaluate(m);
  ok(n+' big='+big+': still inside after resize (full screen)', a.maxSecR<=a.synthR+1&&a.maxSecR<=a.VW&&a.overflowX<=1&&!errs.length, JSON.stringify(a)+errs.join(';'));
  await c.close(); }
await b.close(); console.log(bad?'FAIL':'OK'); process.exit(bad?1:0); })();
