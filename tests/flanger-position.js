// Flanger / Phaser POSITION switch (Before delay = default, After delay = the echoes sweep too).
// node tests/flanger-position.js "$PWD/index.html"      Good result: OK
const {chromium}=require('playwright'); const f='file://'+process.argv[2];
(async()=>{ const b=await chromium.launch({args:['--autoplay-policy=no-user-gesture-required']}); const p=await b.newPage(); const errs=[]; p.on('pageerror',e=>errs.push(e.message));
await p.goto(f); await p.waitForTimeout(1000); await p.evaluate(()=>document.getElementById('start').click()); await p.waitForTimeout(1500);
const r=await p.evaluate(async()=>{ const out={}; const w=ms=>new Promise(r=>setTimeout(r,ms));
  out.defaultPos=P.flPos; out.inPerf=PERF.includes('flPos');
  await ctx.resume(); for(let i=0;i<50&&!nodes.flNode;i++)await w(100); P.flMix=1; P.dMix=1; P.dFb=.5; P.dMode='Mono'; P.rMix=0; updFlanger(); await w(1500);
  const g=n=>+nodes[n].gain.value.toFixed(3); out.before={flDry:g('flDry'),mDryA:g('mDryA'),mDryB:g('mDryB'),toPost:g('flToPost'),toMaster:g('flToMaster'),srcPre:g('flSrcPre'),srcPost:g('flSrcPost')};
  const an=ctx.createAnalyser(); an.fftSize=2048; nodes.flWet.connect(an); const buf=new Float32Array(2048);
  const tail=async()=>{ let pk=0; const t0=performance.now(); while(performance.now()-t0<900){ an.getFloatTimeDomainData(buf); for(const v of buf)pk=Math.max(pk,Math.abs(v)); await w(40);} return pk; };
  const run=async pos=>{ P.flPos=pos; updFlanger(); await w(1200); press("t60",60); await w(120); release("t60"); await w(250);   // note over: only echoes remain
    const pk=await tail(); return pk; };
  out.tailBefore=await run('Before delay'); await w(2500);
  out.tailAfter=await run('After delay');
  out.after={flDry:g('flDry'),mDryA:g('mDryA'),mDryB:g('mDryB'),toPost:g('flToPost'),toMaster:g('flToMaster'),srcPre:g('flSrcPre'),srcPost:g('flSrcPost')};
  // toggle while playing: master must stay finite and bounded
  const an2=ctx.createAnalyser(); an2.fftSize=2048; nodes.master.connect(an2); const b2=new Float32Array(2048); let mx=0,bad=false;
  press("t55",55); for(let i=0;i<12;i++){ P.flPos=i%2?'Before delay':'After delay'; updFlanger(); await w(120); an2.getFloatTimeDomainData(b2); for(const v of b2){ if(!isFinite(v))bad=true; mx=Math.max(mx,Math.abs(v)); } } release("t55");
  out.toggleMax=+mx.toFixed(3); out.toggleBad=bad;
  P.flPos='Before delay'; P.flMix=0; updFlanger(); await w(500); out.off={flDry:g('flDry'),mDryA:g('mDryA')};
  return out; });
console.log(JSON.stringify(r,null,1)); console.log('errors',errs);
const ok=r.defaultPos==='Before delay'&&r.inPerf&&r.before.flDry===.5&&r.before.mDryA===1&&r.before.toPost===1&&r.before.toMaster===0&&r.before.srcPost===0
 &&r.after.flDry===1&&r.after.mDryA===.5&&r.after.mDryB===.5&&r.after.toMaster===1&&r.after.toPost===0&&r.after.srcPost===1
 &&r.tailBefore<.002&&r.tailAfter>.01&&!r.toggleBad&&r.toggleMax<1.5&&r.off.flDry===1&&!errs.length;
console.log(ok?'OK':'FAIL'); await b.close(); process.exit(ok?0:1); })();
