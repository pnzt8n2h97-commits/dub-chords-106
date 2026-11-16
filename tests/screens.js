// Every screen size, both views: nothing runs off the side, Simple view is never shrunk, the Effects card shows its displays at a readable size.
// node tests/screens.js "$PWD/index.html"            (add a folder as the 2nd argument to also save a screenshot of each)
const {chromium,devices}=require('playwright');
const f='file://'+process.argv[2], shots=process.argv[3];
const SIZES=[['laptop 13"',{viewport:{width:1280,height:800}}],['1440x900',{viewport:{width:1440,height:900}}],['MacBook Pro 14"',{viewport:{width:1512,height:982}}],['MacBook Pro 16"',{viewport:{width:1728,height:1117}}],['1920x1080',{viewport:{width:1920,height:1080}}],['2560x1440',{viewport:{width:2560,height:1440}}],['4K 3840x2160',{viewport:{width:3840,height:2160}}],
  ['iPad portrait',devices['iPad (gen 7)']],['iPad landscape',devices['iPad (gen 7) landscape']],['iPhone 13',devices['iPhone 13']],
  ['iPhone 15 landscape',devices['iPhone 15 landscape']],
  ['1366x633 window',{viewport:{width:1366,height:633}}],['1536x729 window',{viewport:{width:1536,height:729}}],['1280x585 window',{viewport:{width:1280,height:585}}],['3840x2025 window',{viewport:{width:3840,height:2025}}]];      // laptop / 4K browser windows (folding bars plan, 16 Nov)
(async()=>{ const b=await chromium.launch(); let bad=0;
for(const [name,o] of SIZES){ const c=await b.newContext({...o,deviceScaleFactor:1}); const p=await c.newPage(); const errs=[]; p.on('pageerror',e=>errs.push(e.message));
  await p.goto(f); await p.waitForTimeout(1200); await p.evaluate(()=>document.getElementById('start').click()); await p.waitForTimeout(900);
  for(const pass of [0,1]){
    await p.waitForTimeout(900);
    const r=await p.evaluate(async()=>{ const de=document.documentElement, phone=de.classList.contains('phone');
      if(phone){ const g=[...document.querySelectorAll('.gh')].find(x=>/Effects/.test(x.textContent)); if(g&&!g.parentElement.classList.contains('open'))g.click(); await new Promise(r=>setTimeout(r,900)); }
      const z=parseFloat(document.body.style.zoom||'1');
      const labs=[...document.querySelectorAll('#grid .sec.rack .lab')].filter(e=>e.offsetParent).map(e=>parseFloat(getComputedStyle(e).fontSize)*z);
      const cv=[...document.querySelectorAll('canvas.fxview')].map(c=>c.clientWidth);
      return {view:phone?(de.classList.contains('simple')?'simple':'phone'):'full', overflow:de.scrollWidth-de.clientWidth, zoom:z, minLabel:labs.length?Math.min(...labs):null, displays:cv}; });
    const fail=[]; if(r.overflow>1)fail.push('runs off the side by '+r.overflow+'px');
    if(r.view!=='full'){ if(r.zoom<1)fail.push('shrunk to '+r.zoom); if(r.minLabel!==null&&r.minLabel<9)fail.push('labels '+r.minLabel.toFixed(1)+'px'); if(r.displays.some(w=>w<200))fail.push('display too small '+r.displays); }
    if(errs.length)fail.push('errors '+errs.join('; '));
    if(fail.length)bad++; console.log((fail.length?'FAIL ':'ok   ')+name.padEnd(20)+r.view.padEnd(7)+JSON.stringify(r)+(fail.length?'  <- '+fail.join(', '):''));
    if(shots)await p.screenshot({path:shots+'/'+name.replace(/\W+/g,'_')+'-'+r.view+'.png'});
    if(!pass){ await p.evaluate(()=>{ scrollTo(0,0); const v=document.getElementById('viewBtn'); if(v&&v.offsetParent)v.click(); else{ const fb=document.querySelector('#phoneBtn button,#phoneBtn'); fb&&fb.click(); } }); }
  }
  await c.close(); }
await b.close(); console.log(bad?'FAIL':'OK'); process.exit(bad?1:0); })();
