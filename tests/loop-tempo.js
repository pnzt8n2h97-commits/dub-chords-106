const {chromium}=require('playwright');
(async()=>{
 const b=await chromium.launch({args:['--autoplay-policy=no-user-gesture-required']}); const p=await b.newPage(); const errs=[]; p.on('pageerror',e=>errs.push(e.message)); p.on('console',m=>{ if(m.type()==='error')errs.push(m.text()); });
 await p.goto('file://'+process.argv[2]+'?phone=0'); await p.waitForTimeout(1500);
 await p.evaluate(()=>{const s=document.getElementById('start'); if(s)s.click(); try{ indexedDB.deleteDatabase('dubChords106.loopDB'); }catch(e){} }); await p.waitForTimeout(800);
 const r=await p.evaluate(async(scn)=>{
   const W=ms=>new Promise(r=>setTimeout(r,ms));
   const out={scn};
   demoLoad('Clap · 909 on 2 and 4',true); document.getElementById('seqPlay').click(); await W(600);
   lp.want=1; await lpStart('first'); out.t0vsGrid=+((((lp.t0-beatAnchor)/(60/P.bpm))%1)).toFixed(4);
   for(let i=0;i<80&&!lp.playing;i++)await W(100);
   out.loopPlaying=lp.playing; if(!lp.playing){ out.ctx=ctx.state; out.lpState=lp.state; return out; }
   const sr=ctx.sampleRate, d=lp.layers[0].buf.getChannelData(0), beat=60/lp.bpm0;
   // onsets in the loop buffer: first sample above 20% of peak in windows around each expected clap
   let pk=0; for(const x of d)pk=Math.max(pk,Math.abs(x));
   const ons=[]; let i=0; while(i<d.length){ if(Math.abs(d[i])>pk*.03){ ons.push(+(i/sr*1000).toFixed(1)); i+=Math.round(.2*sr); } else i++; }
   out.loopBufferClapsMs=ons; const seg=(a,b2)=>{ const o=[]; for(let ms=a;ms<b2;ms+=5){ let m=0; for(let k=Math.round(ms/1000*sr);k<Math.round((ms+5)/1000*sr);k++)m=Math.max(m,Math.abs(d[k]||0)); o.push(Math.round(20*Math.log10(m/pk+1e-9))); } return o.join(" "); }; out.first150ms=seg(0,150); out.around484=seg(470,520); out.click=typeof metro!=="undefined"?JSON.stringify(metro).slice(0,120):"?"; out.clickPref=(()=>{try{return localStorage.getItem("dubChords106.click")}catch(e){return "x"}})(); out.expectedMs=[+(beat*1000).toFixed(1),+(beat*3000).toFixed(1)];
   // grid check: seq step 1 times vs the loop's start
   const sd=60/P.bpm*ARP_RATES[seq.rate];
   out.seqVsLoopMs=+((((beatAnchor+seq.startN*sd-lp.t0)%lp.period+lp.period)%lp.period)*1000).toFixed(2);
   const ph=()=>{ const sdx=60/P.bpm*ARP_RATES[seq.rate]; const q=((((beatAnchor+seq.startN*sdx-lp.t0)%lp.period)+lp.period)%lp.period); return +((Math.min(q,lp.period-q))*1000).toFixed(1); };
   if(scn==='switch'){ demoLoad('Clap · 909 double tap',true); await W(2500); out.switchMs=ph(); document.getElementById('seqPlay').click(); await W(700); demoLoad('4/4 Master House',true); document.getElementById('seqPlay').click(); await W(2500); out.restartMs=ph(); document.getElementById('seqPlay').click(); setBpm(112); await W(3500); document.getElementById('seqPlay').click(); await W(2600); out.tempoWhileStoppedMs=ph(); }
   if(scn==='drag'){ for(let v=124;v>=104;v-=.5){ setBpm(v); await W(30); } await W(3500); const sd2=60/P.bpm*ARP_RATES[seq.rate]; let ph=((((beatAnchor+seq.startN*sd2-lp.t0)%lp.period)+lp.period)%lp.period); out.dragDownMs=+((Math.min(ph,lp.period-ph))*1000).toFixed(1); for(let v=104;v<=124.3;v+=.3){ setBpm(v); await W(25); } await W(3500); const sd3=60/P.bpm*ARP_RATES[seq.rate]; ph=((((beatAnchor+seq.startN*sd3-lp.t0)%lp.period)+lp.period)%lp.period); out.dragUpMs=+((Math.min(ph,lp.period-ph))*1000).toFixed(1); out.bpm=P.bpm; out.tw=!!lp.tw; }
   if(scn==='tempo'){ for(const v of [118,110,100]){ setBpm?setBpm(v):setters.bpm(v); await W(200); } await W(3500);
     const sd2=60/P.bpm*ARP_RATES[seq.rate]; const ph=((((beatAnchor+seq.startN*sd2-lp.t0)%lp.period)+lp.period)%lp.period); out.afterTempoSeqVsLoopMs=+((Math.min(ph,lp.period-ph))*1000).toFixed(1); out.bpm=P.bpm; out.tw=!!lp.tw; }
   return out;},process.argv[3]);
 console.log(JSON.stringify(r)); console.log('errors',errs.slice(0,3)); await b.close();})();
