// 24 Dec 2026 (owner: "with the loops playing and the drums hit play there's a bit of a delay"): the pattern must land exactly on the playing loop (a few ms apart = flanger).
// Freezes a beat, PLAYs the loop, PLAYs the same beat live and compares the SOUND of both. node tests/loop-drums-sync.js "$PWD/index.html"  -> OK / FAIL
const {chromium}=require('playwright');
(async()=>{ const b=await chromium.launch({args:['--mute-audio','--autoplay-policy=no-user-gesture-required']}); const p=await b.newPage({viewport:{width:1728,height:997}}); const errs=[]; p.on('pageerror',e=>errs.push(e.message));
 await p.goto('file://'+process.argv[2]+'?phone=0'); await p.waitForTimeout(1500);
 const r=await p.evaluate(async()=>{ const W=ms=>new Promise(r=>setTimeout(r,ms)), out=[]; document.getElementById('seqDrums').click(); ensureAudio(); await ctx.resume();
  seqApply({steps:Array.from({length:16},(_,i)=>i===0?{s:2,n:[36]}:{s:0}),len:16,rate:'1/16'}); if(seq.song)document.getElementById('seqSong').click(); await W(300);
  // records the output with exact sample times
  await ctx.audioWorklet.addModule('data:text/javascript,'+encodeURIComponent(`registerProcessor('tap',class extends AudioWorkletProcessor{process(i){const d=i[0][0];if(d)this.port.postMessage([currentFrame,d.slice()]);return true}})`));
  const sr=ctx.sampleRate, tap=new AudioWorkletNode(ctx,'tap'); let rec=null; tap.port.onmessage=e=>{ if(rec)rec.push(e.data); }; nodes.outPost.connect(tap); tap.connect(ctx.destination);
  const listen=async()=>{ rec=[]; await W(4600); const r=rec; rec=null; const f0=r[0][0], a=new Float32Array(r[r.length-1][0]-f0+128); r.forEach(([f,d])=>a.set(d,f-f0)); return {f0,a}; };
  const PRE=Math.round(.04*sr), LEN=Math.round(.2*sr);
  const cut=(r,ref)=>{ let k=Math.ceil((r.f0/sr-ref)/lp.period), s=Math.round((ref+k*lp.period)*sr)-r.f0; if(s<PRE)s=Math.round((ref+(k+1)*lp.period)*sr)-r.f0; return r.a.slice(s-PRE,s+LEN); };      // 40 ms before the loop's start to 200 ms after
  const hit=x=>{ let m=0; for(const v of x)m=Math.max(m,Math.abs(v)); return x.findIndex(v=>Math.abs(v)>m*.2)/sr*1000; };      // where the hit's attack is (20 % of its peak: a frozen loop has a faint sound, -37 dB, ~8 ms before the hit; with COMP on it reached 10 % and faked a 5.4 ms gap). Not a wave match: the browser draws every 909 kick a little differently
  await freezePattern(); if(lp.playing)loopPlay.onclick();
  for(const how of ['play','stop+play','count-in while stopped','reload','MASTER COMP on']){ await W(137+Math.random()*90);
    if(how==='count-in while stopped')cdAnchor(); if(how==='reload')lp.restored=true; if(how==='MASTER COMP on'){ lpMst().fx[2]=100; lpMstApply(); }
    loopPlay.onclick(); lp.layers[0].mute=false; lpApplyGain(lp.layers[0]); await W(300); const L=await listen(); 
    lp.layers[0].mute=true; lpApplyGain(lp.layers[0]); await W(300); seqEl.play.onclick(); const pressed=ctx.currentTime; await W(2300); const D=await listen(), first=beatAnchor+seq.startN*60/P.bpm*ARP_RATES[seq.rate];
out.push([how,+(hit(cut(D,lp.t0))-hit(cut(L,lp.t0))).toFixed(2),+(first-pressed).toFixed(2)]); seqStop(); loopPlay.onclick(); await W(300); }
  return out; });
 console.log('how | drums behind the loop, ms | wait after PLAY, s'); r.forEach(x=>console.log(x.join(' | '))); const ok=r.every(x=>Math.abs(x[1])<.5)&&!errs.length; console.log(errs,ok?'OK':'FAIL'); await b.close(); process.exit(ok?0:1); })();
