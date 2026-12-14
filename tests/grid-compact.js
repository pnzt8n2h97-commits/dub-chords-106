// 13 Dec (owner: the computer drum grid must fill the width; too much space around M S x): jobs a user must be able to do on the computer grid.
// node tests/grid-compact.js /path/to/index.html
const {chromium}=require('playwright');
(async()=>{ const b=await chromium.launch(); const p=await b.newPage({viewport:{width:1728,height:1117}}); const errs=[]; p.on('pageerror',e=>errs.push(e.message));
  await p.goto('file://'+process.argv[2]+'?phone=0'); await p.waitForTimeout(2500);
  await p.evaluate(()=>document.getElementById('seqDrums').click()); await p.waitForTimeout(800);
  const ok={}, g='#dgrid';
  for(let k=0;k<12;k++){ const x=await p.$('#dgrid [data-x]'); if(!x)break; await x.click(); await p.waitForTimeout(150); }      // every drum on the grid: no name may be cut
  const m=await p.evaluate(()=>{ const g=document.getElementById('dgrid'), row=g.querySelector('.row'), c=row.querySelector('.c'), gw=g.getBoundingClientRect().width;
    const cut=[...g.querySelectorAll('.nm .ts, .dghint')].filter(e=>e.offsetParent&&e.scrollWidth>e.clientWidth+1).map(e=>e.textContent);
    const hintCut=[...g.querySelectorAll('.dghint')].some(e=>e.scrollWidth>e.clientWidth+1);
    return {step:c.getBoundingClientRect().width, stepsShare:16*c.getBoundingClientRect().width/gw, cut, hintCut}; });
  ok.wide=m.step>=68&&m.stepsShare>=.7; ok.noCut=!m.cut.length&&!m.hintCut;
  // job: hit a step
  await p.locator(g+' .row').first().locator('.c[data-i="2"]').click(); ok.hit=await p.evaluate(()=>!!document.querySelector('#dgrid .row .c[data-i="2"].on'));
  // job: mute, solo
  await p.locator(g+' .row [data-m]').first().click(); ok.mute=await p.evaluate(()=>!!document.querySelector('#dgrid .row [data-m].on'));
  await p.locator(g+' .row [data-m]').first().click(); await p.locator(g+' .row [data-s]').first().click(); ok.solo=await p.evaluate(()=>!!document.querySelector('#dgrid .row [data-s].on')); await p.locator(g+' .row [data-s]').first().click();
  // job: delete a row and bring it back
  const n0=await p.evaluate(()=>document.querySelectorAll('#dgrid .row').length);
  await p.locator(g+' .row').last().hover(); await p.locator(g+' .row').last().locator('[data-del]').click(); const n1=await p.evaluate(()=>document.querySelectorAll('#dgrid .row').length);
  await p.click('[data-undel]'); const n2=await p.evaluate(()=>document.querySelectorAll('#dgrid .row').length); ok.delUndo=n1===n0-1&&n2===n0;
  // job: swap a row's sound from its menu (no arrows any more)
  ok.arrows=await p.evaluate(()=>{ const s=document.querySelector("#dgrid .snm select"), was=s.value; s.parentElement.querySelectorAll(".rstep")[1].click(); return kitEditPads(drumSel.value)[0].drum!==was; });
  ok.swap=await p.evaluate(()=>{ const s=document.querySelector('#dgrid .snm select'); if(!s)return false; const was=s.value, o=[...s.options].find(o=>o.value&&o.value!==was); s.value=o.value; s.dispatchEvent(new Event('change',{bubbles:true})); const k=drumSel.value; return kitEditPads(k)[+s.closest('.snm').dataset.snd].drum===o.value; });
  console.log(JSON.stringify({m,ok})); const pass=Object.values(ok).every(Boolean)&&!errs.length; console.log(errs, pass?'OK':'FAIL'); await b.close(); process.exit(pass?0:1); })();
