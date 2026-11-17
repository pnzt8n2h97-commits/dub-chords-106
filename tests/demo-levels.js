// Plays every demo for N seconds and reports the peak level the meter sees (nodes.analyser). Red on the meter starts above -3 dB, the clip lamp at -0.5 dB.
// node tests/demo-levels.js "$PWD/index.html" [seconds=16] [onlyNameRegex]      Output: one JSON line per demo + a summary of the ones above -3 dB
const {chromium}=require('playwright'); const f='file://'+process.argv[2]; const SEC=+(process.argv[3]||16), ONLY=process.argv[4]?new RegExp(process.argv[4]):null;
(async()=>{ const b=await chromium.launch({args:['--autoplay-policy=no-user-gesture-required']}); const p=await b.newPage(); const errs=[]; p.on('pageerror',e=>errs.push(e.message));
await p.goto(f); await p.waitForTimeout(1000); await p.evaluate(()=>document.getElementById('start').click()); await p.waitForTimeout(1500);
const names=await p.evaluate(()=>[...document.getElementById('demoSel').options].map(o=>o.value));
const rows=[];
for(const name of names){ if(ONLY&&!ONLY.test(name))continue;
  const r=await p.evaluate(async([name,SEC])=>{ const w=ms=>new Promise(r=>setTimeout(r,ms)); await ctx.resume();
    demoLoad(name,false); await w(200); if(!seq.on)document.getElementById('seqPlay').click();
    const an=ctx.createAnalyser(); an.fftSize=2048; nodes.analyser.connect(an); const buf=new Float32Array(2048); let pk=0, over3=0, n=0; const t0=performance.now();
    while(performance.now()-t0<SEC*1000){ an.getFloatTimeDomainData(buf); let m=0; for(const v of buf){ const a=Math.abs(v); if(a>m)m=a; } if(m>pk)pk=m; if(m>.708)over3++; n++; await w(25); }
    try{ nodes.analyser.disconnect(an); }catch(e){}
    seqStop(); releaseAll(); await w(1500);
    return {name,peakDb:+(20*Math.log10(Math.max(pk,1e-6))).toFixed(1),vol:P.vol,boost:P.boost,overPct:+(100*over3/n).toFixed(0)}; },[name,SEC]);
  rows.push(r); console.log(JSON.stringify(r)); }
const bad=rows.filter(r=>r.peakDb>-3); console.log('ABOVE -3 dB:',bad.length,'of',rows.length); bad.forEach(r=>console.log(' ',r.name,r.peakDb,'dB'));
console.log('errors',errs); await b.close(); })();
