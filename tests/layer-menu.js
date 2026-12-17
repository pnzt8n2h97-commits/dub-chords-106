// 16 Dec 2026: the mixer strip's name menu: DELETE (+ UNDO), ❄ UNFREEZE (pattern + sound back, FREEZE puts it back in place); frozen info survives the save.
// node tests/layer-menu.js "$PWD/index.html"  -> OK / FAIL
const {chromium}=require('playwright');
(async()=>{
 const b=await chromium.launch({args:['--autoplay-policy=no-user-gesture-required']}), p=await b.newPage({viewport:{width:1440,height:900}}), errs=[];
 p.on('pageerror',e=>errs.push(e.message)); p.on('console',m=>{ if(/FREEZE failed/.test(m.text()))errs.push(m.text()); });
 await p.goto('file://'+process.argv[2]+'?phone=0'); await p.waitForTimeout(1500);
 await p.evaluate(()=>{const s=document.getElementById('start'); if(s)s.click();}); await p.waitForTimeout(800);
 const r=await p.evaluate(async()=>{
  const W=ms=>new Promise(r=>setTimeout(r,ms)), out={bad:[]}, tags=()=>lp.layers.map(l=>l.tag+(l.frz?'*':'')).join(' '), pat=()=>seq.steps.slice(0,seq.len).map(x=>x.s?x.s+':'+(x.n||[x.d]).join('.'):'-').join(' ');
  demoLoad('909 beat · 909 kit',true); await W(800); const drumPat=pat(); await freezePattern();
  demoLoad('Demo 01',true); await W(600); await freezePattern();
  out.start=tags(); if(out.start!=='DRUMS* SYNTH*')out.bad.push('setup '+out.start);
  // the menu is on the strip's name
  const dots=document.querySelectorAll('#loopMix .lmix:not(.lghost) .lmore'), rowDots=document.querySelectorAll('#lpStack .lprow .lmore');
  out.dots=[dots.length,rowDots.length]; if(dots.length!==2||rowDots.length!==2)out.bad.push('⋯ buttons '+out.dots);
  rowDots[1].click(); const mn=document.getElementById('lpMenu'); out.menu=mn&&!mn.hidden?[...mn.querySelectorAll('button')].map(b=>b.textContent+(b.disabled?'(off)':'')).join(','):'closed';
  if(out.menu!=='✕ DELETE,❄ UNFREEZE')out.bad.push('menu '+out.menu); document.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true})); document.body.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true})); if(!mn.hidden)out.bad.push('menu does not close');
  // a 3rd layer (the drums again), through the menu path for DELETE below
  demoLoad('909 beat · 909 kit',true); await W(600); lp.refreezeAt=1; await freezePattern(); out.three=tags(); if(out.three!=='DRUMS* DRUMS* SYNTH*')out.bad.push('3 layers '+out.three);
  // DELETE layer 2, UNDO brings it back in place
  document.querySelectorAll('#loopMix .lmix:not(.lghost) .lmore')[1].click(); document.querySelector('#lpMenu .lm-del').click(); out.afterDel=tags(); if(lp.layers.length!==2)out.bad.push('del');
  document.getElementById('loopUndo').click(); out.afterUndo=tags(); if(out.afterUndo!=='DRUMS* DRUMS* SYNTH*'||!lp.layers[1].src)out.bad.push('undo '+out.afterUndo);
  // UNFREEZE layer 1 (drums) while the synth is on screen: the drum pattern + kit come back, the layer goes, FREEZE puts it back as layer 1
  lpAction(0,'unf'); await W(300);
  out.unf={layers:tags(),drum:drumVoice,pat:pat()===drumPat,refreezeAt:lp.refreezeAt,status:loopStatus.textContent.slice(0,40)};
  if(lp.layers.length!==2||drumVoice!=='909 Kit'||pat()!==drumPat||lp.refreezeAt!==0)out.bad.push('unfreeze '+JSON.stringify(out.unf));
  await freezePattern(); out.refrozen=tags(); if(out.refrozen!=='DRUMS* DRUMS* SYNTH*')out.bad.push('refreeze '+out.refrozen);
  // a synth layer unfreezes back to its sound
  lpAction(2,'unf'); await W(300); out.synthBack={drumVoice,preset:presetSel.value,chords:!!P.chordOn}; if(drumVoice)out.bad.push('synth unfreeze left drums on');
  // saved with the loop (IndexedDB keeps the frozen info)
  lpPersist(); await W(900);
  const saved=await new Promise(ok=>{ const q=indexedDB.open('dubChords106.loopDB',1); q.onsuccess=()=>{ const g=q.result.transaction('kv').objectStore('kv').get('loop'); g.onsuccess=()=>ok(g.result); g.onerror=()=>ok(null); }; q.onerror=()=>ok(null); });
  out.savedFrz=saved?saved.layers.map(x=>!!(x.frz&&x.frz.snap)):null; if(!saved||!out.savedFrz.every(Boolean))out.bad.push('frozen info not saved');
  return out; });
 console.log(JSON.stringify(r,null,1)); console.log('errors',errs);
 const ok=!r.bad.length&&!errs.length; console.log(ok?'OK':'FAIL'); await b.close(); process.exit(ok?0:1);
})();
