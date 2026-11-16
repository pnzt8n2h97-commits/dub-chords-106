// 16 Nov 2026: demo levels. Plays every demo for one pass (capped) at its own tempo and measures, through AudioWorklet taps:
//  - "into limiter": the signal after Volume / Boost, sidechain and the master compressor, i.e. what the safety limiter gets. Above 0.9 (-0.9 dBFS) the limiter
//    starts rounding peaks off (audible as crunch on loud chords); >= 1.0 would have been a hard clip without it.
//  - the final output (after the limiter) peak and RMS (loudness).
//  - the compressor's largest gain reduction.
// Fails if a demo pushes the limiter: into-limiter peak above -1 dBFS (0.891) or any sample >= 1.0.
// node tests/demo-levels.js "$PWD/index.html" [maxSecondsPerDemo=12] [name filter regex]
const {chromium}=require('playwright');
(async()=>{
 const maxS=+(process.argv[3]||20), filt=process.argv[4]?new RegExp(process.argv[4]):null;
 const b=await chromium.launch({args:['--autoplay-policy=no-user-gesture-required']}); const p=await b.newPage({viewport:{width:1440,height:900}}); const errs=[]; p.on('pageerror',e=>errs.push(e.message));
 await p.goto('file://'+process.argv[2]+'?phone=0'); await p.waitForTimeout(1500);
 await p.evaluate(async()=>{ const s=document.getElementById('start'); if(s)s.click(); ensureAudio(); if(ctx.state==='suspended')await ctx.resume();
   const src=`class LvlTap extends AudioWorkletProcessor{ constructor(){ super(); this.r(); this.port.onmessage=e=>{ if(e.data==='get')this.port.postMessage(this.s); if(e.data==='reset')this.r(); }; }
     r(){ this.s={pk:0,n:0,sq:0,o90:0,o100:0}; }
     process(ins){ const i=ins[0]; if(i&&i[0]){ const s=this.s; for(const ch of i){ for(let k=0;k<ch.length;k++){ const a=Math.abs(ch[k]); if(a>s.pk)s.pk=a; s.sq+=a*a; s.n++; if(a>.9)s.o90++; if(a>=1)s.o100++; } } } return true; } }
     registerProcessor('lvl-tap',LvlTap);`;
   await ctx.audioWorklet.addModule('data:application/javascript;charset=utf-8,'+encodeURIComponent(src));      // data: URL (blob: does not load from file://)
   const mk=node=>{ const t=new AudioWorkletNode(ctx,'lvl-tap',{numberOfInputs:1,numberOfOutputs:1,outputChannelCount:[2],channelCount:2,channelCountMode:'explicit'}); const m=ctx.createGain(); m.gain.value=0; node.connect(t); t.connect(m); m.connect(ctx.destination); return t; };
   window.__taps={pre:mk(nodes.comp),post:mk(nodes.limPost)};
   window.__get=t=>new Promise(ok=>{ t.port.onmessage=e=>ok(e.data); t.port.postMessage('get'); });
   try{ dvLoadSamples(); }catch(e){}
 });
 await p.waitForTimeout(1500);
 const names=(await p.evaluate(()=>[...document.getElementById('demoSel').options].map(o=>o.textContent))).filter(n=>!filt||filt.test(n));
 const rows=[];
 for(const name of names){
   const r=await p.evaluate(async([name,maxS])=>{
     const sleep=ms=>new Promise(r=>setTimeout(r,ms));
     if(seq.on)document.getElementById('seqPlay').click(); releaseAll(); await sleep(400);
     demoLoad(name,false); await sleep(300);
     const step=60/P.bpm*(ARP_RATES[seq.rate]||.25), slots=seq.song&&seq.chain&&seq.chain.length?seq.chain.length:1, pass=seq.len*step*slots, dur=Math.max(4,Math.min(maxS,pass));      // at least 4 s (two passes of a 1-bar drum demo)
     document.getElementById('seqPlay').click(); await sleep(150);
     if(DEMOS[name]&&DEMOS[name].press)demoLoad(name,true);      // an arpeggiator demo needs its first chord pressed (as picking it from the menu does)
     await sleep(100);
     __taps.pre.port.postMessage('reset'); __taps.post.port.postMessage('reset');
     let red=0; const t0=performance.now(); while(performance.now()-t0<dur*1000){ await sleep(50); red=Math.min(red,nodes.comp.reduction); }
     const pre=await __get(__taps.pre), post=await __get(__taps.post);
     document.getElementById('seqPlay').click(); releaseAll();
     const db=v=>+(20*Math.log10(v+1e-12)).toFixed(1);
     return {name,bpm:P.bpm,secs:+dur.toFixed(1),inPeakDb:db(pre.pk),over90:pre.o90,over100:pre.o100,outPeakDb:db(post.pk),outRmsDb:db(Math.sqrt(post.sq/Math.max(1,post.n))),compRedDb:+red.toFixed(1),vol:P.vol,boost:P.boost||0};
   },[name,maxS]);
   rows.push(r); process.stdout.write('.');
 }
 console.log(''); console.table(rows.map(r=>({name:r.name,bpm:r.bpm,s:r.secs,'into lim dB':r.inPeakDb,'>0.9':r.over90,'>=1':r.over100,'out pk':r.outPeakDb,'out rms':r.outRmsDb,'comp dB':r.compRedDb,vol:r.vol,boost:r.boost})));
 const bad=rows.filter(r=>r.inPeakDb>-1||r.over100>0);
 const rms=rows.map(r=>r.outRmsDb).sort((a,b)=>a-b); console.log('out RMS median',rms[Math.floor(rms.length/2)],'range',rms[0],'..',rms[rms.length-1]);
 console.log('errors',errs); console.log(bad.length||errs.length?'FAIL '+bad.map(r=>r.name).join(', '):'OK'); await b.close();
})();
