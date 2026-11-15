// 15 Nov 2026: (1) makeIR skips the rebuild when Size / Damp are unchanged (demo loads), still rebuilds when they change and on fxFlush;
// (2) seqTick plays a step the timer was late for (up to .15 s) instead of dropping it.
const {chromium}=require('playwright');
(async()=>{
 const b=await chromium.launch({args:['--autoplay-policy=no-user-gesture-required']}); const p=await b.newPage(); const errs=[]; p.on('pageerror',e=>errs.push(e.message));
 await p.goto('file://'+process.argv[2]+'?phone=0'); await p.waitForTimeout(1500);
 await p.evaluate(()=>{const s=document.getElementById('start'); if(s)s.click();}); await p.waitForTimeout(800);
 const r=await p.evaluate(async()=>{
   const out={}, sleep=ms=>new Promise(r=>setTimeout(r,ms));
   // ---- reverb
   makeIR(); await sleep(50); const s0=irStamp, ms=[];
   for(let i=0;i<6;i++){ queueIR(); await sleep(260); } out.sameSettingsRebuilds=irStamp-s0;      // want 0
   const t0=performance.now(); makeIR(true); out.flushMs=+(performance.now()-t0).toFixed(1); out.flushRebuilt=irStamp-s0;       // want 1 (cheap copy)
   P.rSize=5; queueIR(); await sleep(400); out.sizeChangeRebuilt=irStamp-s0-1;                                                   // want 1
   P.rDamp=2500; queueIR(); await sleep(400); out.dampChangeRebuilt=irStamp-s0-2;                                               // want 1
   out.irLenOk=Math.abs(nodes.conv.buffer.length-Math.floor(ctx.sampleRate*5.1))<2;
   for(const n of ['Tape Dub 13','Dancefloor 10','Skyline 12']){ const a=irStamp; demoLoad(n,true); await sleep(500); out['demo '+n+' rebuilds']=irStamp-a; }
   // ---- late step
   demoLoad('Bright Chord Stabs',true); await sleep(100);
   const fired=[], sf=window.seqFire; window.seqFire=function(t,i,d){ fired.push(i); return sf.apply(this,arguments); };
   document.getElementById('seqPlay').click(); await sleep(1500);
   const busy=ms=>{ const e=performance.now()+ms; while(performance.now()<e){} };
   fired.length=0; let lost=0;
   for(let k=0;k<6;k++){ await sleep(300); busy(200); }       // block the main thread 200 ms (timer late by ~175 ms, > LOOK .12)
   await sleep(600);
   let gaps=0; for(let k=1;k<fired.length;k++){ if(((fired[k]-fired[k-1])%seq.len+seq.len)%seq.len!==1)gaps++; }
   out.stepsFired=fired.length; out.skippedSteps=gaps; // want 0
   document.getElementById('seqPlay').click(); window.seqFire=sf;
   return out;});
 console.log(r); console.log('errors',errs.filter(e=>!/AudioContext/.test(e))); await b.close();})();
