// 13 Dec (owner: the computer drum grid must fill the width; too much space around M S x): jobs a user must be able to do on the computer grid.
// node tests/grid-compact.js /path/to/index.html
const {chromium}=require('playwright');
(async()=>{ const b=await chromium.launch(); const p=await b.newPage({viewport:{width:1728,height:1117}}); const errs=[]; p.on('pageerror',e=>errs.push(e.message));
  await p.goto('file://'+process.argv[2]+'?phone=0'); await p.waitForTimeout(2500);
  await p.evaluate(()=>document.getElementById('seqDrums').click()); await p.waitForTimeout(800);
  const ok={}, g='#dgrid';
  // 24 Dec: the tab is the DRUM MACHINE: 12 pads, 12 rows in the window, 16 big step keys for the picked drum. All 149 sounds must keep their knobs on the machine
  ok.pieces=await p.evaluate(()=>['.nm','.row','.dgk'].map(q=>document.querySelectorAll('#dgrid '+q).length).join()==='12,12,16');
  const fit=await p.evaluate(()=>{ const bad=[], hear=dgHear, k0=JSON.stringify(kitEdits[drumSel.value]||null); dgHear=()=>{};
    for(const n of Object.keys(DRUM_VOICE)){ const q=kitEditPads(drumSel.value)[2]; q.drum=n; q.voice=null; dvw.sel=2; dvRender(); const l=drumRow.querySelector('.dgline'); if(!l){ bad.push(n); continue; } const L=l.getBoundingClientRect();
      const c=[...drumRow.querySelectorAll('canvas,button')].filter(e=>e.offsetWidth).map(e=>e.getBoundingClientRect());
      if([...l.querySelectorAll('canvas,button,.l')].some(e=>{ const r=e.getBoundingClientRect(); return r.width&&(r.right>L.right+1||r.bottom>L.bottom+3); })||c.some((a,i)=>c.some((b,j)=>j>i&&a.left<b.right-2&&b.left<a.right-2&&a.top<b.bottom-2&&b.top<a.bottom-2)))bad.push(n); }
    if(k0==='null')delete kitEdits[drumSel.value]; else kitEdits[drumSel.value]=JSON.parse(k0); dvw.sel=0; dgHear=hear; dgDraw(); dvRender(); return bad; }); ok.fit=!fit.length; if(fit.length)console.log('sounds that do not fit',fit);
  // owner 24 Dec ("the panels always move around"): every knob, button and title has ONE place, whatever the drum or its sound
  const moved=await p.evaluate(()=>{ const hear=dgHear, k0=JSON.stringify(kitEdits[drumSel.value]||null); dgHear=()=>{}; let ref=null; const bad=new Set;
    const snap=()=>{ const o={}; drumRow.querySelectorAll('.dgline>.dpanel').forEach((q,i)=>{ if(i<4)q.querySelectorAll('h2,.tag,.dbtns button,.dk').forEach((e,j)=>{ const r=e.getBoundingClientRect(); o[i+'.'+j]=[r.left,r.top,r.width].map(Math.round).join(); }); }); drumRow.querySelectorAll('.slotEd .dk,.slotEd button,.dtop .dk,.dtop button,.dtop select').forEach((e,j)=>{ const r=e.getBoundingClientRect(); o['top'+j]=[r.left,r.top].map(Math.round).join(); }); return JSON.stringify(o); };
    const check=n=>{ const s=snap(); if(!ref)ref=s; else if(s!==ref){ const a=JSON.parse(ref), c=JSON.parse(s); bad.add(n+': '+Object.keys(Object.assign({},a,c)).filter(k=>a[k]!==c[k]).slice(0,3).map(k=>k+' '+a[k]+' -> '+c[k]).join('; ')); } };
    for(let i=0;i<12;i++){ dvw.sel=i; dvRender(); check('pad '+i); } dvw.sel=2; for(const n of Object.keys(DRUM_VOICE)){ const q=kitEditPads(drumSel.value)[2]; q.drum=n; q.voice=null; dvRender(); check(n); }
    if(k0==='null')delete kitEdits[drumSel.value]; else kitEdits[drumSel.value]=JSON.parse(k0); dvw.sel=0; dgHear=hear; dgDraw(); dvRender(); return [...bad]; }); ok.still=!moved.length; if(moved.length)console.log('panels move for',moved.length,moved.slice(0,5));
  ok.inSight=await p.evaluate(()=>document.querySelector('#seqPlay').getBoundingClientRect().bottom<innerHeight);      // PLAY without scrolling
  await p.locator('#dgrid .nm[data-p="6"]').click(); ok.pad=await p.evaluate(()=>drumRow.querySelector('.who .big').textContent==='CLOSED HAT'); await p.locator('#dgrid .dgk .c[data-i="3"]').click(); ok.key=await p.evaluate(()=>dgHas(3,6)&&!!document.querySelector('#dgrid .row .c[data-i="3"][data-r="6"].on')); await p.locator('#dgrid .dgk .c[data-i="3"]').click(); ok.keyAccent=await p.evaluate(()=>!!document.querySelector('#dgrid .dgk .c[data-i="3"].ac')); await p.locator('#dgrid .dgk .c[data-i="3"]').click(); ok.keyOff=await p.evaluate(()=>!dgHas(3,6));
  await p.locator('#dgrid .dgk .c[data-i="0"]').click(); await p.click('#seqPlay'); ok.padLight=await p.waitForFunction(()=>!!document.querySelector('#dgrid .nm.hit'),null,{timeout:6000,polling:15}).then(()=>true,()=>false); await p.click('#seqPlay'); await p.locator('#dgrid .nm[data-p="0"]').click();
  const m=await p.evaluate(()=>{ const g=document.getElementById('dgrid'), row=g.querySelector('.row'), c=row.querySelector('.c'), gw=g.getBoundingClientRect().width;
    const cut=[...g.querySelectorAll('.nm .ts, .dghint')].filter(e=>e.offsetParent&&e.scrollWidth>e.clientWidth+1).map(e=>e.textContent);
    const hintCut=[...g.querySelectorAll('.dghint')].some(e=>e.scrollWidth>e.clientWidth+1);
    return {step:c.getBoundingClientRect().width, stepsShare:16*c.getBoundingClientRect().width/gw, cut, hintCut}; });
  ok.wide=m.step>=44&&m.stepsShare>=.45; ok.noCut=!m.cut.length&&!m.hintCut;
  // job: hit a step
  await p.locator(g+' .row').first().locator('.c[data-i="2"]').click(); ok.hit=await p.evaluate(()=>!!document.querySelector('#dgrid .row .c[data-i="2"].on'));
  // job: mute, solo
  await p.locator(g+' .row [data-m]').first().click(); ok.mute=await p.evaluate(()=>!!document.querySelector('#dgrid .row [data-m].on'));
  await p.locator(g+' .row [data-m]').first().click(); await p.locator(g+' .row [data-s]').first().click(); ok.solo=await p.evaluate(()=>!!document.querySelector('#dgrid .row [data-s].on')); await p.locator(g+' .row [data-s]').first().click();
  // job: clear one drum and bring it back
  const hits=()=>p.evaluate(()=>seq.steps.filter((x,i)=>i<seq.len&&dgHas(i,0)).length), n0=await hits(); await p.locator(g+' .row.sel [data-del]').click(); const n1=await hits(); await p.click('[data-undel]'); const n2=await hits(); ok.delUndo=n0>0&&n1===0&&n2===n0;
  // job: swap a row's sound from its menu (no arrows any more)
  ok.arrows=await p.evaluate(()=>{ const s=document.querySelector("#dgrid .snm select"), was=s.value; s.parentElement.querySelectorAll(".rstep")[1].click(); return kitEditPads(drumSel.value)[0].drum!==was; });
  ok.swap=await p.evaluate(()=>{ const s=document.querySelector('#dgrid .snm select'); if(!s)return false; const was=s.value, o=[...s.options].find(o=>o.value&&o.value!==was); s.value=o.value; s.dispatchEvent(new Event('change',{bubbles:true})); const k=drumSel.value; return kitEditPads(k)[+s.closest('.snm').dataset.snd].drum===o.value; });
  // every window: step 16, its key and the tool row stay on the machine, PLAY in sight, and the size does not flicker
  for(const [w,h] of [[1180,820],[1280,720],[1728,997],[1920,950],[2560,1300]]){ await p.setViewportSize({width:w,height:h}); await p.waitForTimeout(600);
    ok['size'+w]=await p.evaluate(async()=>{ const s=document.getElementById('seq'), R=s.getBoundingClientRect(), us=new Set; for(let i=0;i<8;i++){ await new Promise(requestAnimationFrame); us.add(s.style.getPropertyValue('--u')); }
      const top=[...s.querySelectorAll('.seqtop>*')].filter(e=>e.offsetWidth), y=e=>{ const r=e.getBoundingClientRect(); return r.top+r.height/2; }, tool=top.filter(e=>!e.matches('.bpm,.seqpages,#seqPlay')).map(y);
      return us.size===1&&[...s.querySelectorAll('.dgk,.row .c,.seqtop>*')].every(e=>e.getBoundingClientRect().right<=R.right)&&Math.max(...tool)-Math.min(...tool)<20&&s.querySelector('#seqPlay').getBoundingClientRect().bottom<=innerHeight; }); }
  console.log(JSON.stringify({m,ok})); const pass=Object.values(ok).every(Boolean)&&!errs.length; console.log(errs, pass?'OK':'FAIL'); await b.close(); process.exit(pass?0:1); })();
