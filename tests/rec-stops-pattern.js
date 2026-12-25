// 25 Dec 2026 (owner: "once a loop recording finishes, the pattern should stop to avoid flanging"): the pattern stops when a take is done, the loop plays on, and the handover is
// neither doubled nor a hole. Records LOOP and + LAYER for real on DRUMS and SYNTH. node tests/rec-stops-pattern.js "$PWD/index.html"  -> OK / FAIL
const {chromium}=require('playwright');
const run=async(b,side,phone)=>{ const p=await b.newPage({viewport:phone?{width:390,height:844}:{width:1728,height:997}}); const errs=[]; p.on('pageerror',e=>errs.push(e.message));
 await p.goto('file://'+process.argv[2]+'?phone='+(phone?1:0)); await p.waitForTimeout(1500);
 const r=await p.evaluate(async side=>{ const W=ms=>new Promise(r=>setTimeout(r,ms)), out=[]; ensureAudio(); await ctx.resume();
  if(side==='drums')tabPick('drum'); setters.dFb(.5); setBpm(150); await W(300);
  seqApply({steps:Array.from({length:16},(_,i)=>i%4===0?{s:2,n:side==='drums'?[36]:[48+i/4*3]}:{s:0}),len:16,rate:'1/16'}); if(seq.song)document.getElementById('seqSong').click();
  await ctx.audioWorklet.addModule('data:text/javascript,'+encodeURIComponent(`registerProcessor('tap',class extends AudioWorkletProcessor{process(i){const d=i[0][0];if(d)this.port.postMessage([currentFrame,d.slice()]);return true}})`));
  const sr=ctx.sampleRate, tap=new AudioWorkletNode(ctx,'tap'), rec=[]; tap.port.onmessage=e=>rec.push(e.data); nodes.outPost.connect(tap); tap.connect(ctx.destination);
  const len=document.getElementById('loopLen'); len.value='1'; len.onchange(); seqEl.play.click(); await W(300);
  for(const [btn,n] of [['loopBtn',1],['loopAdd',2]]){ if(!seq.on)seqEl.play.click(); await W(300); document.getElementById(btn).click(); for(let i=0;i<400&&lp.layers.length<n;i++)await W(25); const end=lp.start+lp.period; rec.length=0;
   const t0=ctx.currentTime; await W(lp.period*4000+300); const f0=rec[0][0], a=new Float32Array(rec[rec.length-1][0]-f0+128); rec.forEach(([f,d])=>a.set(d,f-f0));
   const db=(from,secs)=>{ let s=0; const i0=Math.round((from-0)*sr); for(let i=i0;i<i0+secs*sr;i++)s+=a[i]*a[i]; return 10*Math.log10(s/(secs*sr)+1e-12); }, beat=60/P.bpm, k=Math.ceil((f0/sr+.02-lp.t0)/beat), b0=lp.t0+k*beat-f0/sr;
   const d=[]; for(let i=0;i<4;i++)d.push(+(db(b0+i*beat-.005,beat)-db(b0+i*beat-.005+3*lp.period-0,beat)).toFixed(1));
   out.push({take:n,layers:lp.layers.length,pattern:seq.on||seqEl.play.classList.contains('on'),loop:lp.playing,beatsVsLater:d}); }
  // a key pressed after the take is heard, and PLAY brings the pattern back
  const lv=()=>lp.mstN.live.gain.value, was=lv(); press('t',60); await W(120); const key=lv(); release('t'); seqEl.play.click(); await W(1800); out.push({liveAfterTake:was,liveAfterKey:key,patternAgain:seq.on});
  return out; },side); await p.close(); return {side:side+(phone?' phone':''),r,errs}; };
(async()=>{ const b=await chromium.launch({args:['--mute-audio','--autoplay-policy=no-user-gesture-required']}); let ok=true;
 for(const x of await Promise.all([run(b,'drums',false),run(b,'synth',false),run(b,'drums',true)])){ console.log(x.side,JSON.stringify(x.r),x.errs); ok=ok&&!x.errs.length&&x.r.length===3&&x.r[2].liveAfterTake===0&&x.r[2].liveAfterKey===1&&x.r[2].patternAgain&&x.r.slice(0,2).every((t,i)=>t.layers===i+1&&!t.pattern&&t.loop&&t.beatsVsLater.every(d=>Math.abs(d)<1)); }
 console.log(ok?'OK':'FAIL'); await b.close(); process.exit(ok?0:1); })();
