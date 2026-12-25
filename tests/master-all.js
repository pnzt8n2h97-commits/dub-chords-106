// MASTER (24 Dec 2026): works on the synth without any loop; flat = the sound as it was; FREEZE stays before it; never opens muted.   node tests/master-all.js <index.html>   -> OK
const {chromium}=require('playwright');
(async()=>{ const b=await chromium.launch({channel:process.env.PW_CHANNEL||undefined,args:['--mute-audio','--autoplay-policy=no-user-gesture-required']}), bad=[], ok=(n,v,x)=>{ console.log((v?'  ok ':'  BAD ')+n+(x===undefined?'':'  '+JSON.stringify(x))); if(!v)bad.push(n); };
 try{ const c=await b.newContext({viewport:{width:1728,height:1000}}), p=await c.newPage(); p.on('pageerror',e=>bad.push('error '+e.message)); const url='file://'+process.argv[2]+'?phone=0'; await p.goto(url); await p.waitForTimeout(1500);
 ok('strip is there without a loop',await p.evaluate(()=>!lp.layers.length&&!!document.querySelector('#loopMix .lmst')));
 await p.evaluate(()=>{ const s=document.getElementById('start'); if(s)s.click(); ensureAudio();
   window.O=ctx.createOscillator(); O.frequency.value=2000; const g=ctx.createGain(); g.gain.value=.2; O.connect(g); g.connect(nodes.limPost); O.start();      // a steady tone where synth + drums arrive
   const mk=n=>{ const a=ctx.createAnalyser(); a.fftSize=8192; n.connect(a); return a; }; window.TAP=mk(nodes.analyser); window.OUT=mk(nodes.sum);
   window.rms=a=>{ const x=new Float32Array(8192); a.getFloatTimeDomainData(x); return Math.sqrt(x.reduce((s,v)=>s+v*v,0)/8192); }; });
 const at=async(o)=>{ await p.evaluate(o=>{ Object.assign(lpMst(),{eq:[0,0,0],flt:0,fx:[0,0,0],vol:1,mute:false,pre:false},o); lpMstApply(true); },o); await p.waitForTimeout(900); return p.evaluate(()=>[rms(OUT),rms(TAP),lp.fx?0:1]); };
 const f=await at({}); ok('flat = unchanged',Math.abs(f[0]/f[1]-1)<.02&&f[1]>.05,f); ok('effects not built until used',f[2]===1);
 const v=await at({vol:.5}); ok('fader on the synth',Math.abs(v[0]/f[0]-.5)<.03,v); ok('recorder tap untouched',Math.abs(v[1]/f[1]-1)<.02);
 const m=await at({mute:true}); ok('mute on the synth',m[0]<1e-4,m); const l=await at({flt:-80}); ok('filter on the synth',l[0]<f[0]*.4,l);
 const w=await at({fx:[100,0,0]}); const e=await p.evaluate(()=>{ const x=new Float32Array(512); lp.fxRet[0].met.getFloatTimeDomainData(x); return Math.max(...x.map(Math.abs)); }); ok('DELAY send hears the synth',e>.01,e);
 await p.evaluate(()=>O.stop()); await p.waitForTimeout(400); const t=await p.evaluate(()=>rms(OUT)); ok('echo rings on',t>1e-4,t);
 const comp=await at({fx:[0,0,100]}); ok('COMP lit: 6 ms line-up',await p.evaluate(()=>Math.abs(lp.mstN.sy.delayTime.value-.006)<1e-6)); await at({}); ok('COMP off: still 6 ms, like the loops (0 was the flanger, 24 Dec)',await p.evaluate(()=>Math.abs(lp.mstN.sy.delayTime.value-.006)<1e-6));
 const fz=await p.evaluate(async()=>{ const pk=async()=>{ lp.layers.forEach(l=>lpDropLayer(l)); lp.layers=[]; lp.playing=false; lpUI(); await freezePattern(); for(let i=0;i<100&&!lp.layers.length;i++)await new Promise(r=>setTimeout(r,100)); const d=lp.layers[0].obuf.getChannelData(0); return Math.sqrt(d.reduce((s,v)=>s+v*v,0)/d.length); };
   demoLoad('Groove 04'); Object.assign(lpMst(),{vol:1,flt:0}); lpMstApply(); const a=await pk(); Object.assign(lpMst(),{vol:.3,flt:-60}); lpMstApply(); return [a,await pk()]; }); ok('FREEZE is before MASTER',!!fz&&fz[0]>1e-4&&Math.abs(fz[1]/fz[0]-1)<.1,fz);
 await p.evaluate(()=>{ Object.assign(lpMst(),{mute:true,vol:.7}); lpMstApply(); }); await p.reload(); await p.waitForTimeout(1500); ok('never opens muted, keeps the rest',await p.evaluate(()=>lpMst().mute===false&&lpMst().vol===.7));
 }catch(e){ bad.push('stopped: '+e.message.slice(0,300)); } console.log(bad.length?'FAIL '+bad.join(' ; '):'OK'); await b.close(); process.exit(bad.length?1:0); })();
