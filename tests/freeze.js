// 16 Dec 2026: ❄ FREEZE turns the pattern into a loop layer (offline render). node tests/freeze.js "$PWD/index.html"  -> OK / FAIL
const {chromium}=require('playwright');
(async()=>{
 const b=await chromium.launch({args:['--autoplay-policy=no-user-gesture-required']}), p=await b.newPage({viewport:{width:1440,height:900}}), errs=[];
 p.on('pageerror',e=>errs.push(e.message)); p.on('console',m=>{ if(/FREEZE failed/.test(m.text()))errs.push(m.text()); });
 await p.goto('file://'+process.argv[2]+'?phone=0'); await p.waitForTimeout(1500);
 await p.evaluate(()=>{const s=document.getElementById('start'); if(s)s.click();}); await p.waitForTimeout(800);
 const r=await p.evaluate(async()=>{
  const W=ms=>new Promise(r=>setTimeout(r,ms)), out={bad:[]}, rms=l=>{ const a=l.buf.getChannelData(0); let s=0; for(const x of a)s+=x*x; return Math.sqrt(s/a.length); };
  const frz=async()=>{ const t=performance.now(); await freezePattern(); return Math.round(performance.now()-t); };
  // 1. drums, stopped: first freeze sets the loop
  demoLoad('909 beat · 909 kit',true); await W(1200);
  out.drumMs=await frz(); const l1=lp.layers[0];
  if(lp.layers.length!==1)out.bad.push('drum freeze made no layer');
  else { out.drumRms=+rms(l1).toFixed(4); out.period=+lp.period.toFixed(3); if(Math.abs(lp.period-seq.len*60/P.bpm*ARP_RATES[seq.rate])>.001)out.bad.push('loop length != pattern'); if(out.drumRms<.01)out.bad.push('drum layer silent'); }
  if(!lp.playing||!l1.src)out.bad.push('layer not playing');
  // 2. a synth pattern frozen ON TOP: a 2nd layer at the loop's length
  demoLoad('Demo 01',true); await W(800);
  out.synthMs=await frz();
  if(lp.layers.length!==2)out.bad.push('synth freeze made no 2nd layer');
  else { out.synthRms=+rms(lp.layers[1]).toFixed(4); if(Math.abs(lp.layers[1].buf.duration-lp.period)>.01)out.bad.push('2nd layer length != loop'); if(out.synthRms<.005)out.bad.push('synth layer silent'); out.synthNotes=lp.layers[1].notes.length; }
  // 3. freeze while the pattern plays: the sequencer stops, the layer takes over, the live page keeps its own context
  const liveCtx=ctx; document.getElementById('seqPlay').click(); await W(1500);
  out.playMs=await frz(); if(seq.on)out.bad.push('sequencer still playing after freeze'); if(lp.layers.length!==3)out.bad.push('3rd layer missing');
  if(ctx!==liveCtx||!(ctx instanceof AudioContext))out.bad.push('live ctx was swapped');
  // the live graph still makes sound
  await W(600); const an=nodes.analyser, buf=new Float32Array(1024); an.getFloatTimeDomainData(buf); out.liveOut=+Math.max(...buf.map(Math.abs)).toFixed(3);
  out.status=loopStatus.textContent; if(/fail/i.test(out.status))out.bad.push('status: '+out.status);
  return out; });
 console.log(JSON.stringify(r,null,1)); console.log('errors',errs);
 console.log(!r.bad.length&&!errs.length?'OK':'FAIL'); await b.close(); process.exit(r.bad.length||errs.length?1:0);
})();
