// FILTER DRUMS (VCF "Drums" = On): the Freq / Res knobs also filter the old / Voice drums + kits. Off (default) = wide open.
// node tests/drum-filter.js "$PWD/index.html"      Good result: OK
const {chromium}=require('playwright'); const f='file://'+process.argv[2];
(async()=>{ const b=await chromium.launch({args:['--autoplay-policy=no-user-gesture-required']}); const p=await b.newPage(); const errs=[]; p.on('pageerror',e=>errs.push(e.message));
await p.goto(f); await p.waitForTimeout(1000); await p.evaluate(()=>document.getElementById('start').click()); await p.waitForTimeout(1500);
const r=await p.evaluate(async()=>{ const out={}; const w=ms=>new Promise(r=>setTimeout(r,ms));
  out.def=P.fDrum; out.inPerf=PERF.includes('fDrum'); await ctx.resume();
  const hits={}; const name=[...drumSel.options].map(o=>o.textContent).find(n=>/Closed Hat/.test(n)&&!/engine|synth/i.test(n));
  drumSel.value=[...drumSel.options].find(o=>o.textContent===name).value; drumSel.onchange(); await w(300); out.drum=name;
  drumBus(); const an=ctx.createAnalyser(); an.fftSize=2048; nodes.drumF.connect(an); const buf=new Float32Array(2048);
  const hit=async()=>{ let sq=0,n=0; press('t60',60); const t0=performance.now(); while(performance.now()-t0<260){ an.getFloatTimeDomainData(buf); for(const v of buf){ sq+=v*v; n++; } await w(8);} release('t60'); await w(300); return Math.sqrt(sq/n); };
  P.fc=16000; updCut(); P.fDrum='Off'; updDrumFilter(); await w(200); out.offRms=await hit();                  // Off: knob closed or open, nothing happens
  P.fc=300; updCut(); await w(200); out.offClosedRms=await hit();
  P.fDrum='On'; updDrumFilter(); await w(200); out.onClosedRms=await hit();                                       // On: the closed filter darkens the hat
  P.fc=16000; updCut(); await w(200); out.onOpenRms=await hit();
  out.freqOn=(P.fc=300,P.fDrum='On',updDrumFilter(),await w(200),Math.round(nodes.drumF.frequency.value));
  P.fDrum='Off'; updDrumFilter(); await w(300); out.freqOff=Math.round(nodes.drumF.frequency.value);
  return out; });
console.log(JSON.stringify(r,null,1)); console.log('errors',errs);
const ok=r.def==='Off'&&r.inPerf&&r.offRms>1e-4&&Math.abs(r.offClosedRms/r.offRms-1)<.35&&r.onClosedRms<r.offRms*.4&&r.onOpenRms>r.offRms*.7&&r.freqOn<400&&r.freqOff>15000&&!errs.length;
console.log(ok?'OK':'FAIL'); await b.close(); process.exit(ok?0:1); })();
