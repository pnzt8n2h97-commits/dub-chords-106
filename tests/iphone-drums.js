// 13 Dec (owner: build Mockups/iphone-whole 1-drums.png + 2-drums-sound-open.png as they are). Job list: what a user must be able to DO on the iPhone drum page.
// node tests/iphone-drums.js /path/to/index.html     (pass/fail per job; runs before any looks jury)
const {chromium,devices}=require('playwright');
(async()=>{ const b=await chromium.launch(); const c=await b.newContext({...devices['iPhone 15 Pro']}); const p=await c.newPage(); const errs=[]; p.on('pageerror',e=>errs.push(e.message));
  await p.goto('file://'+process.argv[2]); await p.waitForTimeout(2500);
  const ok={}, ev=(f,a)=>p.evaluate(f,a), tap=s=>p.locator(s).first().click();
  await tap('#pnav [data-nav="drums"]'); await p.waitForTimeout(800);
  ok.drumTab=await ev(()=>document.body.classList.contains('drumtab')&&document.body.classList.contains('dgon'));
  ok.rate16=await ev(()=>seq.rate==='1/16'&&seq.len===16&&seqEl.rate.value==='1/16');      // owner 14 Dec
  // 1 top row = PLAY, tempo, XY, ••• on one line; the rest is in •••
  ok.topRow=await ev(()=>{ const t=['#seqPlay','.tbT','#xyHero','.tbMore'].map(s=>{ const r=document.querySelector(s).getBoundingClientRect(); return r.top+r.height/2; }); return Math.max(...t)-Math.min(...t)<6&&['#seqRec','.fpat','#shareBtn','#seqDrums','#seqUndo'].every(s=>!document.querySelector(s).offsetParent); });
  await tap('.tbMore>button'); ok.moreMenu=await ev(()=>{ const t=[...document.querySelectorAll('.tbMenu button')].map(b=>b.textContent); return ['SHARE','UNDO','PATTERN','REC NOTES'].every(w=>t.some(x=>x.includes(w))); }); await tap('.tbMore>button');
  // 2 kit arrows
  const k0=await ev(()=>drumSel.value); await tap('#dgrid [data-kit="1"]'); const k1=await ev(()=>drumSel.value); await tap('#dgrid [data-kit="-1"]');
  ok.kitArrows=k1!==k0&&await ev(()=>drumSel.value)===k0&&await ev(()=>document.querySelector('#dgrid .pkit b').textContent===drumSel.value);
  // 3 pick a drum, tap its steps
  await tap('#dgrid .pchips [data-p="2"]'); ok.pick=await ev(()=>/SNARE · STEPS/.test(document.querySelector('#dgrid').textContent)&&/SNARE SOUND/.test(document.querySelector('#dgrid .psnd').textContent));
  await tap('#dgrid .ppads [data-i="4"]'); await p.waitForTimeout(200); ok.hit=await ev(()=>dgHas(4,2)&&document.querySelector('#dgrid .pchips [data-p="2"] em').textContent==='1');
  // 4 + DRUM -> tiles -> add
  await tap('#dgrid [data-add]'); const nT=await p.locator('#dgrid .ptiles [data-x]').count(); await tap('#dgrid .ptiles [data-x]'); ok.addDrum=nT>0&&await p.locator('#dgrid .pchips [data-p]').count()===4;
  // 5 length + swing
  if(await ev(()=>document.documentElement.classList.contains('ptOn'))){      /* iPhone: STEPS lives in the pattern panel (••• > PATTERN), SWING stays on screen */
    await ev(()=>{ const l=document.getElementById('seqLen'); l.value='8'; l.dispatchEvent(new Event('change',{bubbles:true})); }); ok.length=await ev(()=>seq.len===8); await ev(()=>{ const l=document.getElementById('seqLen'); l.value='16'; l.dispatchEvent(new Event('change',{bubbles:true})); });
    await ev(()=>{ const r=document.getElementById('seqSwing'); r.value=60; r.dispatchEvent(new Event('input',{bubbles:true})); }); ok.swing=await ev(()=>seq.swing==60);
  } else {
  await p.selectOption('#dgrid select[data-len]','8'); ok.length=await ev(()=>seq.len===8); await p.selectOption('#dgrid select[data-len]','16');
  await ev(()=>{ const r=document.querySelector('#dgrid input[data-sw]'); r.value=60; r.dispatchEvent(new Event('input',{bubbles:true})); }); ok.swing=await ev(()=>seq.swing==60&&/60%/.test(document.querySelector('#dgrid .pbox.sw').textContent));
  }
  // 5b the picked drum's card like the computer, always shown: VOLUME..ACCENT + DUB SENDS ECHO / REVERB as faders (owner 14 Dec)
  ok.sends=await ev(()=>{ const l=[...document.querySelectorAll('#drumRow .slotEd .dk')].filter(e=>e.offsetParent).map(e=>e.querySelector('.l').textContent).join(); return /VOLUME,PITCH,LENGTH,TONE,PAN,ACCENT AMT/.test(l)&&!!document.querySelector('#dgrid .psend input[data-send="rs"]').offsetParent; });
  { const R=await ev(()=>+document.querySelector('#dgrid .pchips .pick').dataset.p); await ev(()=>{ const r=document.querySelector('#dgrid input[data-send="ds"]'); r.value=.5; r.dispatchEvent(new Event('input',{bubbles:true})); }); ok.sendMoves=await ev(R=>kitPads(drumSel.value)[R].ds>0.4,R);
  // 5c mute + solo the picked drum
    await tap('#dgrid .pms [data-m]'); ok.mute=await ev(R=>kitPads(drumSel.value)[R].mute&&document.querySelector('#dgrid .pchips .pick').classList.contains('mute'),R); await tap('#dgrid .pms [data-m]');
    await tap('#dgrid .pms [data-s]'); ok.solo=await ev(R=>kitPads(drumSel.value)[R].solo&&document.querySelectorAll('#dgrid .pchips .nm.mute').length>0,R); await tap('#dgrid .pms [data-s]'); }
  // 6 swap the picked drum's sound with ◀ ▶ (no menu)
  await tap('#dgrid .pchips [data-p="0"]'); const s0=await ev(()=>kitPads(drumSel.value)[0].drum); await tap('#dgrid [data-ss="1"]'); const s1=await ev(()=>kitPads(drumSel.value)[0].drum);
  ok.swap=s1!==s0&&await ev(()=>document.querySelector('#dgrid .psnd b').textContent.length>0); await tap('#dgrid [data-ss="-1"]'); ok.swapBack=await ev(()=>kitPads(drumSel.value)[0].drum)===s0;
  // 6b tap the sound name = pick any sound: turn the snare into a clap, its button says CLAP (owner 14 Dec)
  await tap('#dgrid .pchips [data-p="2"]'); const was2=await ev(()=>kitPads(drumSel.value)[2].drum);
  await ev(()=>{ const s=document.querySelector('#dgrid .psel'), o=[...s.options].find(o=>(dgGrp(o.value)||[])[0]==="Claps"); s.value=o.value; s.dispatchEvent(new Event('change',{bubbles:true})); });
  ok.type=await ev(()=>dgGrp(kitPads(drumSel.value)[2].drum)[0]==='Claps'&&/CLAP/.test(document.querySelector('#dgrid .pchips [data-p="2"]').textContent)&&/CLAP SOUND/.test(document.querySelector('#dgrid .psnd').textContent)&&!document.querySelector('#dgrid [data-ty]'));
  await ev(w=>{ const s=document.querySelector('#dgrid .psel'); s.value=w; s.dispatchEvent(new Event('change',{bubbles:true})); },was2); ok.typeBack=await ev(w=>kitPads(drumSel.value)[2].drum===w,was2); await tap('#dgrid .pchips [data-p="0"]');
  // 7 EDIT -> 5 faders, move TUNE, CLOSE
  await tap('#dgrid [data-ed]'); ok.faders=await ev(()=>!!document.querySelector('#drumRow .dpanel').offsetParent&&!!document.querySelector('#dgrid .prem'));
  { const h=await p.evaluateHandle(()=>[...document.querySelectorAll('#drumRow .slotEd .dk')].find(e=>e.querySelector('.l').textContent==='PITCH').querySelector('canvas')); await h.scrollIntoViewIfNeeded(); const b=await h.boundingBox(); await p.mouse.move(b.x+b.width/2,b.y+b.height/2); await p.mouse.down(); await p.mouse.move(b.x+b.width/2,b.y+b.height/2-40,{steps:5}); await p.mouse.up(); } /* drag the PITCH knob up */ ok.tune=await ev(()=>kitPads(drumSel.value)[0].tune>0);
  // 8 REMOVE + UNDO
  const nC=await p.locator('#dgrid .pchips [data-p]').count(); await tap('#dgrid .prem'); const nC1=await p.locator('#dgrid .pchips [data-p]').count();
  const undoVis=await p.locator('#dgrid .pundo [data-undel]').isVisible(); await tap('#dgrid .pundo [data-undel]'); ok.removeUndo=nC1===nC-1&&undoVis&&await p.locator('#dgrid .pchips [data-p]').count()===nC;
  await tap('#dgrid [data-ed]'); const o1=await ev(()=>!!document.querySelector('#drumRow .dpanel').offsetParent); await tap('#dgrid [data-ed]'); ok.close=o1&&await ev(()=>!document.querySelector('#drumRow .dpanel').offsetParent);
  // 8b the whole drum page is faders (owner 14 Dec): no knob canvases on the phone; EDIT open shows the deep panels, closed hides them; no 2nd kit menu
  // 8a pattern panel folds to SWING on the drum page; ••• > PATTERN opens A B C D / RATE / STEPS and folds again (owner 13 Dec); only where the iPhone panel is built
  if(await ev(()=>document.documentElement.classList.contains('ptOn'))){
    await ev(()=>document.querySelectorAll('.ptm, .ptm *').forEach(e=>e.classList.remove('fz')));
    const st=()=>ev(()=>({sw:!!document.getElementById('seqSwing').offsetParent, rate:!!document.getElementById('seqRate').offsetParent, slots:!!document.querySelector('#seqSlots button').offsetParent}));
    let a=await st(); ok.patFolded=a.sw&&!a.rate&&!a.slots;
    await tap('.tbMore>button'); ok.patFirst=await ev(()=>{ const b=document.querySelector('.tbMenu button'); return !!b&&b.classList.contains('ptItem'); }); await tap('.tbMenu .ptItem');
    a=await st(); ok.patOpens=a.sw&&a.rate&&a.slots; ok.playRowOk=await ev(()=>{ const p=document.getElementById('seqPlay').getBoundingClientRect(); return p.width>100; });
    await tap('.tbMore>button'); await tap('.tbMenu .ptItem'); a=await st(); ok.patFoldsAgain=!a.rate;
  }
  await tap('#dgrid [data-ed]'); ok.kitKnobs=await ev(()=>{ const c=[...document.querySelectorAll('#drumRow .wk canvas')].map(e=>e.getBoundingClientRect()); return c.length===3&&c.every(r=>Math.abs(r.top-c[0].top)<2&&r.width>=50); }); ok.allKnobs=await ev(()=>!document.querySelector('#drumRow .pfd')&&document.querySelectorAll('#drumRow .drow2 canvas').length>10&&!!document.querySelector('#drumRow .dpanel').offsetParent);
  await tap('#dgrid [data-ed]'); ok.editHides=await ev(()=>!document.querySelector('#drumRow .dpanel').offsetParent&&!!document.querySelector('#drumRow .dtop').offsetParent&&!document.querySelector('#drumRow .pdup').offsetParent);
  // 9 nothing wider than the phone, bottom bar does not hide the page's end
  ok.noSideScroll=await ev(()=>document.documentElement.scrollWidth<=innerWidth+1);
  ok.navFixed=await ev(()=>{ const n=document.getElementById('pnav').getBoundingClientRect(); return n.bottom>=innerHeight-1&&parseFloat(getComputedStyle(document.body).paddingBottom)>=n.height-1; });
  // 10 bottom bar: SYNTH leaves drums, DRUMS comes back with the beat, REC + MIX open the record bar
  await tap('#pnav [data-nav="synth"]'); ok.navSynth=await ev(()=>!document.body.classList.contains('drumtab'));
  await tap('#pnav [data-nav="drums"]'); ok.navDrums=await ev(()=>document.body.classList.contains('drumtab')&&dgHas(4,2));
  // 10b from DRUMS, MIX must show the mixer: the drum grid folds away (it sat in the pinned bar, taller than the screen, and covered RECORD), DRUMS brings it back; with a loop (mix focus on)
  await ev(()=>{ lp.layers.push({}); recBox.dataset.mode='loop'; });
  await tap('#pnav [data-nav="mix"]'); await p.waitForTimeout(1200);
  ok.mixFromDrums=await ev(()=>{ const r=document.getElementById('recBarBox').getBoundingClientRect(), sq=document.getElementById('seq').getBoundingClientRect(), e=document.elementFromPoint(r.x+r.width/2,r.y+10); return sq.height<innerHeight/2&&r.top>=0&&r.top<innerHeight&&!!e&&!!e.closest('#recBarBox')&&document.querySelector('#pnav [data-nav="mix"]').matches('body[data-nav="mix"] #pnav *'); });
  await tap('#pnav [data-nav="drums"]'); ok.drumsBack=await ev(()=>!!document.getElementById('dgrid').offsetParent&&document.body.classList.contains('drumtab'));
  await ev(()=>{ lp.layers.pop(); });
  await tap('#pnav [data-nav="rec"]'); await p.waitForTimeout(400); ok.navRec=await ev(()=>{ const r=document.getElementById('recBarBox'); return !!r.offsetParent&&!r.closest('.fz'); });
  await tap('#pnav [data-nav="mix"]'); await p.waitForTimeout(400); ok.navMix=await ev(()=>{ const r=document.getElementById('recBarBox'); const y=r.getBoundingClientRect().top; return y>=0&&y<innerHeight; });
  if(process.argv[3]){ await tap('#pnav [data-nav="drums"]'); await p.evaluate(()=>scrollTo(0,0)); await p.waitForTimeout(300); await p.screenshot({path:process.argv[3]+'-1.png'});
    await tap('#dgrid [data-ed]'); await p.evaluate(()=>document.querySelector('#dgrid .plab.st').scrollIntoView()); await p.evaluate(()=>scrollBy(0,60)); await p.waitForTimeout(300); await p.screenshot({path:process.argv[3]+'-2.png'}); }
  const bad=Object.keys(ok).filter(k=>!ok[k]); console.log(JSON.stringify(ok)); console.log(errs, bad.length||errs.length?'FAIL '+bad:'OK');
  await b.close(); process.exit(bad.length||errs.length?1:0); })();
