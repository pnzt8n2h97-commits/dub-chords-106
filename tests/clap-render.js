const {chromium}=require('playwright');
(async()=>{
 const b=await chromium.launch({args:['--autoplay-policy=no-user-gesture-required']}); const p=await b.newPage(); const errs=[]; p.on('pageerror',e=>errs.push(e.message));
 await p.goto('file://'+process.argv[2]+'?phone=0'); await p.waitForTimeout(1500);
 await p.evaluate(()=>{const s=document.getElementById('start'); if(s)s.click();}); await p.waitForTimeout(800);
 const r=await p.evaluate(async()=>{
  const rend=async(fn)=>{ const sv=ctx, sn=nodes, sr=48000, off=new OfflineAudioContext(1,sr*.6,sr);
    ctx=off; nodes={noiseBuf:sn.noiseBuf,synth:off.destination,drum:null}; try{ fn(.1); } finally{ ctx=sv; nodes=sn; }
    const buf=await off.startRendering(), d=buf.getChannelData(0), s0=Math.round(.1*sr);
    let pk=0,pi=0; for(let i=s0;i<d.length;i++){ const a=Math.abs(d[i]); if(a>pk){pk=a;pi=i;} }
    let on=-1; for(let i=s0;i<d.length;i++){ if(Math.abs(d[i])>pk*.1){on=i;break;} }
    // energy envelope in 5 ms windows over first 80 ms
    const env=[]; for(let w=0;w<16;w++){ let e=0; for(let i=0;i<240;i++){ const x=d[s0+w*240+i]||0; e+=x*x; } env.push(Math.round(10*Math.log10(e/240+1e-12))); }
    let ecent=0,et=0; for(let i=s0;i<s0+sr*.08;i++){ const x=d[i]*d[i]; ecent+=x*(i-s0); et+=x; }
    return {onsetMs:+((on-s0)/sr*1000).toFixed(1),peakMs:+((pi-s0)/sr*1000).toFixed(1),energyCentreMs:+(ecent/et/sr*1000).toFixed(1),env5ms:env.join(' ')}; };
  const o={};
  for(const [k,f] of Object.entries({
    '909 Kit kick (36)':t=>drumHit('909 Kit',36,t,.9),
    '909 Kit clap (39)':t=>drumHit('909 Kit',39,t,.9),
    '909 Kit snare (38)':t=>drumHit('909 Kit',38,t,.9),
    '808 Kit clap (39)':t=>drumHit('808 Kit',39,t,.9),
    '909 Clap (Drums-tab demo)':t=>drumHit('909 Clap',60,t,.9),
    '808 Clap (Drums-tab demo)':t=>drumHit('808 Clap',60,t,.9),
    '909 Kick (Drums-tab demo)':t=>drumHit('909 Kick',60,t,.9)})) o[k]=await rend(f);
  return o;});
 for(const [k,v] of Object.entries(r)) console.log(k.padEnd(28),'starts',v.onsetMs,'ms  loudest',v.peakMs,'ms  energy centre',v.energyCentreMs,'ms | dB per 5ms:',v.env5ms);
 console.log('errors',errs); await b.close();})();
