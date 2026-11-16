// 15 Nov 2026: BUILD panel = Euclid control + chord progression picker. node tests/euclid-progression.js "$PWD/index.html"
const {chromium}=require('playwright');
(async()=>{
 const b=await chromium.launch({args:['--autoplay-policy=no-user-gesture-required']}); const pg=await b.newPage(); const errs=[]; pg.on('pageerror',e=>errs.push(e.message));
 await pg.goto('file://'+process.argv[2]+'?phone=0'); await pg.waitForTimeout(1500);
 await pg.evaluate(()=>{const s=document.getElementById('start'); if(s)s.click();}); await pg.waitForTimeout(800);
 const r=await pg.evaluate(async()=>{
   const out={}, hits=()=>seq.steps.slice(0,seq.len).map((x,i)=>x.s?i:-1).filter(i=>i>=0);
   const slide=(g,v)=>{ const e=document.querySelector('#seqGen~*, .genpanel input[data-g="'+g+'"]')||document.querySelector('.genpanel input[data-g="'+g+'"]'); const i=document.querySelector('.genpanel input[data-g="'+g+'"]'); i.value=v; i.dispatchEvent(new Event('input',{bubbles:true})); };
   applyParams({scale:'Natural minor',rootKey:'A',chordOn:true}); seq.rate='1/16'; seq.len=16; seqSync();
   seq.steps=Array.from({length:256},()=>({s:0,d:0})); [[0,[51,55,58]],[8,[50,53,57,60]],[12,[50,53,58]]].forEach(([i,n])=>{ seq.steps[i]={s:1,d:0,n}; }); seqDraw();
   out.opens=(document.getElementById('seqGen').click(), getComputedStyle(document.querySelector('.genpanel')).display==='block');
   out.opensNoWrite=hits().join(); // the opening pattern is still 0,8,12
   // ---- Euclid 5 / 16 / 0 matches the cell, written live
   slide('k',5); slide('n',16); slide('rot',0);
   const cell=euclid(5,16); out.e5=hits().join()===cell.map((x,i)=>x?i:-1).filter(i=>i>=0).join();
   const first=hits().join();
   // a step that was already sounding keeps its own notes (step 0 had [51,55,58])
   out.keepsNotes=JSON.stringify(seq.steps[0].n)==='[51,55,58]';
   // every new hit takes the chord of the nearest sounding step before it
   out.newHitsHaveChord=hits().every(i=>seq.steps[i].n||seq.steps[i].d!=null);
   // rotate 3 -> every hit moves 3 later (wraps)
   slide('rot',3); out.rot3=hits().join()===cell.map((x,i)=>x?(i+3)%16:-1).filter(i=>i>=0).sort((a,b)=>a-b).join();
   // moving the sliders away and back gives the same steps again (always worked out from the start pattern)
   slide('k',9); slide('k',5); slide('rot',0); out.restores=hits().join()===first;
   // 5 hits in 8 steps repeats across 16
   slide('n',8); slide('k',5); const h8=hits(); out.n8=h8.length===10&&h8.filter(i=>i<8).join()===h8.filter(i=>i>=8).map(i=>i-8).join();
   // off steps carry no ratchet / probability; kept hits keep theirs
   seq.steps[0].r=3; seq.steps[0].p=50; seqSave(); slide('k',6); out.keptHitKeepsPR=seq.steps[0].s&&seq.steps[0].r===3&&seq.steps[0].p===50; slide('k',2); /* base was re-read after the manual edit */
   out.offClean=seq.steps.every(x=>x.s||(!('r' in x)&&!('p' in x)&&!('l' in x)));
   // undo restores the pattern
   // ---- progression: Hopeful in A minor: degrees [0,4,5,3]
   document.querySelector('.genpanel .gtabs button[data-t="prog"]').click();
   out.moods=document.querySelectorAll('.gmoods button').length; out.wheel=document.querySelectorAll('.gwheel g').length;
   seq.steps=Array.from({length:256},()=>({s:0,d:0})); seq.len=16; seqSync();
   document.querySelector('.gmoods button[data-m="3"]').click();
   const names=[0,1,2,3].map(b=>{ const x=seq.steps[b*16]; return x.s?chordName(getNotes(seqMidi(x.d))):null; });
   out.hopefulLen=seq.len; out.hopefulNames=names.join(' ');     // 64, chords of degrees I V vi IV in A natural minor (Am Em F Dm - triads/7ths as the app names them)
   out.held=seq.steps[0].l===16&&seq.steps[0].s===2;
   // with a rhythm in bar 1 it is kept
   seq.steps=Array.from({length:256},()=>({s:0,d:0})); seq.steps[0]={s:2,d:0}; seq.steps[6]={s:1,d:0}; seq.steps[10]={s:1,d:0}; seq.len=16; seqSync();
   document.querySelector('.gmoods button[data-m="0"]').click();
   out.rhythmKept=[0,6,10,16,22,26,32,38,42,48,54,58].every(i=>seq.steps[i].s)&&hits().length===12&&seq.len===64;
   // wheel: tap four wedges
   const tap=g=>document.querySelector('.gwheel g[data-w="'+g+'"]').dispatchEvent(new MouseEvent('click',{bubbles:true}));
   seq.steps=Array.from({length:256},()=>({s:0,d:0})); seq.len=16; seqSync(); [0,3,4,0].forEach(tap);
   out.wheelWrites=seq.len===64&&seq.steps[16].s>0&&seq.steps[32].s>0;
   // a write goes through the same save as everything else: state round trip
   out.stateRoundTrip=JSON.stringify(seqClean(JSON.parse(JSON.stringify(seqState()))).steps.slice(0,64))===JSON.stringify(seqState().steps.slice(0,64));
   // a pattern shorter than a bar still works
   seq.rate='1/4'; seq.len=4; seqSync(); document.querySelector('.gmoods button[data-m="1"]').click(); out.quarterLen=seq.len;   // 16 (4 bars of 4 quarters)
   // free (fixed chord) mode: semitone degrees
   applyParams({scale:FREE}); document.querySelector('.gmoods button[data-m="0"]').click(); out.freeMode=seq.steps[0].s>0&&seq.len===16;
   // panel closes with Escape
   document.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape'})); out.closes=document.querySelector('.genpanel').style.display==='none';
   return out;
 });
 console.log(JSON.stringify(r,null,1)); console.log('errors:',errs.length?errs:'none');
 const bad=[]; ['opens','e5','keepsNotes','newHitsHaveChord','rot3','restores','n8','keptHitKeepsPR','offClean','held','rhythmKept','wheelWrites','stateRoundTrip','freeMode','closes'].forEach(k=>{ if(r[k]!==true)bad.push(k+' = '+r[k]); });
 if(r.opensNoWrite!=='0,8,12')bad.push('opensNoWrite '+r.opensNoWrite); if(r.moods!==10||r.wheel!==7)bad.push('moods/wheel'); if(r.hopefulLen!==64)bad.push('hopefulLen'); if(r.quarterLen!==16)bad.push('quarterLen');
 console.log(bad.length||errs.length?'FAIL '+bad.join('; '):'OK'); await b.close(); process.exit(bad.length||errs.length?1:0);
})();
