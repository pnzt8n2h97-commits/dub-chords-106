// PROB (chance) is off since 12 Dec (owner): this test fails until it comes back.
// 15 Nov 2026: per-step probability (p) + ratchets (r). node tests/prob-ratchet.js "$PWD/index.html"
const {chromium}=require('playwright');
(async()=>{
 const b=await chromium.launch({args:['--autoplay-policy=no-user-gesture-required']}); const pg=await b.newPage(); const errs=[]; pg.on('pageerror',e=>errs.push(e.message));
 await pg.goto('file://'+process.argv[2]+'?phone=0'); await pg.waitForTimeout(1500);
 await pg.evaluate(()=>{const s=document.getElementById('start'); if(s)s.click();}); await pg.waitForTimeout(800);
 const r=await pg.evaluate(async()=>{
   const out={}; P.strum=0;
   // ---- saving: nothing extra unless set
   out.plainHasNoPR=!JSON.stringify(seqState()).match(/"[pr]":/);
   seq.steps[0].p=50; seq.steps[0].r=3; seq.steps[1].p=100; seq.steps[1].r=1;
   const st=seqState().steps; out.saved0=JSON.stringify([st[0].p,st[0].r]); out.saved1_clean=!('p' in st[1])&&!('r' in st[1]);
   const c=seqClean(JSON.parse(JSON.stringify(seqState()))); out.cleanKeeps=c.steps[0].p===50&&c.steps[0].r===3&&!('p' in c.steps[1]);
   out.cleanClamps=JSON.stringify([seqClean({steps:[{s:1,d:0,p:900,r:9}],len:1}).steps[0].r,seqClean({steps:[{s:1,d:0,p:-5}],len:1}).steps[0].p]);   // 4, 0
   out.p0kept=seqClean({steps:[{s:1,d:0,p:0}],len:1}).steps[0].p===0;
   // ---- slots carry them
   seq.steps[0].p=50; seq.steps[0].r=3; slotGo(1); seq.steps[2]={s:1,d:0,r:2}; slotGo(0);
   const sl=seqState().sl; out.slotCarries=!!(sl&&sl.list[1]&&sl.list[1].steps[2].r===2);
   // ---- share link round trip
   const pay=JSON.parse(await __shareClip.unpack(await __shareClip.pack(JSON.stringify(__shareClip.sharePayload())))); out.linkHas=pay.seq.steps[0].p===50&&pay.seq.steps[0].r===3;
   // ---- probability with a controlled random
   const calls=[], mv=window.makeVoice; window.makeVoice=function(m,t0){ calls.push(t0); return mv.apply(this,arguments); };
   const stp=seq.steps[0]; stp.s=1; stp.n=[60]; delete stp.r; stp.p=50;
   const fire=rv=>{ window.__seqRand=()=>rv; calls.length=0; seqFire(ctx.currentTime+.2,0,.125); return calls.length; };
   out["p50_rand0.25"]=fire(.25); out["p50_rand0.75"]=fire(.75);      // want 1, 0
   stp.p=0; out.p0_never=fire(0); stp.p=100; delete stp.p; window.__seqRand=()=>.999; calls.length=0; seqFire(ctx.currentTime+.2,0,.125); out.noP_alwaysPlays=calls.length;   // 0, 1
   // ---- ratchets: r hits evenly inside the step, last one inside the step too
   for(const n of [2,3,4]){ stp.r=n; calls.length=0; const t=ctx.currentTime+.3; seqFire(t,0,.2); out['ratchet'+n]=calls.map(x=>+((x-t)*1000).toFixed(1)); }   // 0,100 / 0,67,133 / 0,50,100,150
   stp.l=2; stp.r=4; calls.length=0; seqFire(ctx.currentTime+.3,0,.2); out.holdIgnoresRatchet=calls.length;   // 1
   delete stp.l; delete stp.r; delete stp.p;
   // ---- ratchet notes leave through MIDI out
   const log=[]; const port={name:'Fake Out',send:(d,ts)=>log.push({d:[...d],ts})};
   midiAccessMain={inputs:new Map(),outputs:new Map([['f',port]])}; moFillOuts(); mo.name='Fake Out'; mo.ch=1; mo.clock=false;
   stp.r=3; const t1=ctx.currentTime+.2; seqFire(t1,0,.3); out.midiNoteOns=log.filter(e=>(e.d[0]&0xf0)===0x90).length; mo.name=''; delete stp.r;   // 3
   window.makeVoice=mv; window.__seqRand=undefined;
   // ---- popup chips write the step and the badge shows
   seq.steps[3]={s:1,d:0}; seqDraw(); seqPop(3);
   const chip=(label,txt)=>[...document.querySelectorAll('.sprob')].find(x=>x.querySelector('b').textContent===label)&&[...[...document.querySelectorAll('.sprob')].find(x=>x.querySelector('b').textContent===label).querySelectorAll('button')].find(x=>x.textContent===txt);
   chip('PROB','50').click(); chip('RATCH','3').click();
   out.popWrote=JSON.stringify([seq.steps[3].p,seq.steps[3].r]);   // [50,3]
   out.badge=seqEl.cells[3].pad.dataset.b;                         // ×3 50%
   chip('PROB','100').click(); chip('RATCH','off').click();
   out.popCleared=!('p' in seq.steps[3])&&!('r' in seq.steps[3]); seqPopClose();
   return out;
 });
 console.log(JSON.stringify(r,null,1)); console.log('errors:',errs.length?errs:'none');
 const bad=[]; const w=(k,v)=>{ if(JSON.stringify(r[k])!==JSON.stringify(v))bad.push(k+' = '+JSON.stringify(r[k])+' want '+JSON.stringify(v)); };
 w('plainHasNoPR',true);w('saved0','[50,3]');w('saved1_clean',true);w('cleanKeeps',true);w('cleanClamps','[4,0]');w('p0kept',true);w('slotCarries',true);w('linkHas',true);
 w('p50_rand0.25',1);w('p50_rand0.75',0);w('p0_never',0);w('noP_alwaysPlays',1);w('holdIgnoresRatchet',1);w('midiNoteOns',3);w('popWrote','[50,3]');w('badge','×3 50%');w('popCleared',true);
 if(JSON.stringify(r.ratchet2)!=='[0,100]'||JSON.stringify(r.ratchet3)!=='[0,66.7,133.3]'||JSON.stringify(r.ratchet4)!=='[0,50,100,150]')bad.push('ratchet timing '+JSON.stringify([r.ratchet2,r.ratchet3,r.ratchet4]));
 console.log(bad.length||errs.length?'FAIL '+bad.join('; '):'OK'); await b.close(); process.exit(bad.length||errs.length?1:0);
})();
