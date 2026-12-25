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
  if(lp.playing||l1.src||seq.on)out.bad.push('something still plays after the freeze');      // owner 24 Dec: a freeze stops everything
  loopPlay.onclick(); if(!lp.playing||!l1.src)out.bad.push('PLAY in the mixer does not start the layer');      // left running: the next freeze must stop it
  await W(300); if(document.querySelector('.bpm').classList.contains('fz'))out.bad.push('tempo box hidden after the freeze'); out.mixerShown=document.documentElement.dataset.focus==='record'&&recBox.dataset.mode==='loop'&&!!document.querySelector('#loopMix')&&document.querySelector('#loopMix').offsetHeight>0; if(!out.mixerShown)out.bad.push('mixer not shown after freeze');
  // 2. a synth pattern frozen ON TOP: a 2nd layer at the loop's length
  focusOff(); focusOn('synth'); demoLoad('Demo 01',true); await W(800);      // from another big section: still ends in the mixer
  out.synthMs=await frz(); await W(300); if(lp.playing||lp.layers.some(l=>l.src))out.bad.push('a playing loop was not stopped'); if(document.documentElement.dataset.focus!=='record')out.bad.push('mixer not shown when another section was big');
  if(lp.layers.length!==2)out.bad.push('synth freeze made no 2nd layer');
  else { out.synthRms=+rms(lp.layers[1]).toFixed(4); if(Math.abs(lp.layers[1].buf.duration-lp.period)>.01)out.bad.push('2nd layer length != loop'); if(out.synthRms<.005)out.bad.push('synth layer silent'); out.synthNotes=lp.layers[1].notes.length; }
  // 2b. the loop grew to the 4-bar synth pattern; the 1-bar drum layer repeats exactly 4 times
  { const d=lp.layers[0].buf.getChannelData(0), q=Math.floor(d.length/4); out.grewBars=+lp.bars.toFixed(2); out.drumLayerBars=+(lp.layers[0].buf.duration/out.period).toFixed(2);
    if(Math.abs(lp.period-4*out.period)>.01)out.bad.push('loop did not grow to 4 bars ('+lp.period+')');
    let same=true; for(let i=0;i<q;i+=97)if(d[i]!==d[i+q]||d[i]!==d[i+3*q])same=false; if(!same)out.bad.push('drum layer not repeated exactly');
    if(lp.layers[0].notes&&lp.layers[0].notes.some(n=>n.b1>1.0001))out.bad.push('notes outside the loop'); }
  // 2c. a 1-bar pattern frozen on the 4-bar loop fills all 4 bars
  demoLoad('909 beat · 909 kit',true); await W(800); await frz();
  { const l=lp.layers[2], d=l.buf.getChannelData(0), q=Math.floor(d.length/4); let e=[0,0,0,0]; for(let k=0;k<4;k++)for(let i=k*q;i<(k+1)*q;i+=50)e[k]+=d[i]*d[i];
    out.shortBarsEnergy=e.map(v=>+v.toFixed(2)); if(e.some(v=>!(v>e[0]*.5)))out.bad.push('short pattern does not fill the loop'); }
  // 3. freeze while the pattern plays: the sequencer stops, the layer takes over, the live page keeps its own context
  demoLoad('Demo 01',true); await W(600); const liveCtx=ctx; document.getElementById('seqPlay').click(); await W(1500);
  out.playMs=await frz(); if(seq.on)out.bad.push('sequencer still playing after freeze'); if(lp.layers.length!==4)out.bad.push('4th layer missing');
  if(ctx!==liveCtx||!(ctx instanceof AudioContext))out.bad.push('live ctx was swapped');
  // the live graph still makes sound
  if(lp.playing)out.bad.push('loop still playing after freeze 4'); loopPlay.onclick(); await W(600); const an=nodes.analyser, buf=new Float32Array(1024); an.getFloatTimeDomainData(buf); out.liveOut=+Math.max(...buf.map(Math.abs)).toFixed(3);
  out.status=loopStatus.textContent; if(/fail/i.test(out.status))out.bad.push('status: '+out.status);
  return out; });
 console.log(JSON.stringify(r,null,1)); console.log('errors',errs);
 console.log(!r.bad.length&&!errs.length?'OK':'FAIL'); await b.close(); process.exit(r.bad.length||errs.length?1:0);
})();
