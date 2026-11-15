const {chromium}=require('playwright');
(async()=>{
 const b=await chromium.launch({args:['--autoplay-policy=no-user-gesture-required']}); const p=await b.newPage(); const errs=[]; p.on('pageerror',e=>errs.push(e.message));
 await p.goto('file://'+process.argv[2]+'?phone=0'); await p.waitForTimeout(1500);
 await p.evaluate(()=>{const s=document.getElementById('start'); if(s)s.click();}); await p.waitForTimeout(800);
 const r=await p.evaluate(async()=>{
   const out={}; const ok=window.kitHit; const log=[]; window.kitHit=function(kit,midi,t){ log.push([midi,t]); return ok.apply(this,arguments); };
   demoLoad('4/4 Master House',true); P.strum=60;      // a leftover Strum from an earlier patch
   const t=ctx.currentTime+.05; seqVoices(t,0,false,t+.1,[36,39]);
   out.kitStrum60=log.map(([m,x])=>m+'@'+((x-t)*1000).toFixed(1)+'ms').join(' ');
   window.kitHit=ok;
   // synth-path chord still strums when no drum is selected
   drumSet(null); const mv=window.makeVoice, l2=[]; window.makeVoice=function(m,t0){ l2.push(((t0-t)*1000).toFixed(0)); return mv.apply(this,arguments); };
   seqVoices(t,0,false,t+.1,[60,64,67]); window.makeVoice=mv; out.synthStrum60=l2.join(',');
   // clap demos run without errors
   for(const d of ['Clap · 909 on 2 and 4','Clap · 808 on 2 and 4','Clap · 909 double tap','Full drums · house 4/4']){ demoLoad(d,true); document.getElementById('seqPlay').click(); await new Promise(r=>setTimeout(r,600)); document.getElementById('seqPlay').click(); }
   // the synth claps
   for(const n of ['909 Clap (synth)','808 Clap Long (synth)']){ drumSet(n); const t2=ctx.currentTime+.05; makeVoice(60,t2,.3,true,null,0,null,null); }
   // drum view clap knobs default
   out.dvClapBurst=JSON.stringify(DRUM_VOICE['909 Clap (voice)'].noise[0].burst);
   return out;});
 console.log(r); console.log('errors',errs); await b.close();})();
