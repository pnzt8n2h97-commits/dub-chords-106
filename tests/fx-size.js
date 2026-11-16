// The Reverb / Delay displays must not grow: the canvas's pixel buffer must never feed back into its CSS width (bug seen 15 Nov on desktop).
// node tests/fx-size.js "$PWD/index.html"   -> good result: "growth 0" for every size
const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch(); let bad=0;
for(const [w,h,d] of [[1920,1080,2],[1440,900,2],[1440,900,1],[2560,1300,2]]){
  const c=await b.newContext({viewport:{width:w,height:h},deviceScaleFactor:d}); const p=await c.newPage();
  await p.goto('file://'+process.argv[2]); await p.waitForTimeout(1200); await p.evaluate(()=>{ if(typeof fold!=='undefined')fold.D.filter(d=>!d.open).forEach(foldTap); }); await p.waitForTimeout(300);      // folding bars (16 Nov): open every bar (remembered) so the effect panels are there
  const st=()=>p.evaluate(()=>[...document.querySelectorAll('canvas.fxview')].map(c=>c.clientWidth));
  const a=await st(); await p.waitForTimeout(2500); const z=await st();
  await p.setViewportSize({width:w-300,height:h}); await p.waitForTimeout(600); await p.setViewportSize({width:w,height:h}); await p.waitForTimeout(800); const r=await st();
  const g=Math.max(...z.map((v,i)=>Math.abs(v-a[i])),...r.map((v,i)=>Math.abs(v-a[i]))); if(g)bad++;
  console.log(w+'x'+h+' @'+d, 'widths', a, z, r, 'growth', g); await c.close();}
await b.close(); console.log(bad?'FAIL':'OK'); process.exit(bad?1:0);})();
