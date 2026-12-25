// 24 Dec 2026 (owner: a drum's ECHO / REVERB "sends it to main reverb and delay"): the drums have their own units. The synth's Delay / Reverb must not change them,
// the level stays what it was, and the settings come back with the beat. node tests/drum-fx.js "$PWD/index.html"  -> OK / FAIL
const {chromium}=require('playwright');
(async()=>{ const b=await chromium.launch({args:['--mute-audio','--autoplay-policy=no-user-gesture-required']}); const errs=[];
 const run=(send,synth)=>b.newPage({viewport:{width:1728,height:997}}).then(async p=>{ p.on('pageerror',e=>errs.push(e.message)); await p.goto('file://'+process.argv[2]+'?phone=0'); await p.waitForTimeout(1300);
  const r=await p.evaluate(async([send,synth])=>{ const W=ms=>new Promise(r=>setTimeout(r,ms)); document.querySelector('#start')?.remove(); ensureAudio(); await ctx.resume(); document.getElementById('seqDrums').click(); await W(3000);
   if(synth){ setters.div('1/2'); setters.dFb(.7); setters.dMode('Tape'); setters.rSize(6); setters.rDamp(1500); await W(700); }
   const q=kitEditPads(drumSel.value)[1]; q.ds=q.rs=0; if(send)q[send]=1; const an=ctx.createAnalyser(); an.fftSize=32768; nodes.outPost.connect(an); const d=new Float32Array(32768), t=ctx.currentTime+.05; kitHit(drumSel.value,37,t,1); await W((t+1.0-ctx.currentTime)*1000); an.getFloatTimeDomainData(d); let m=0; for(const v of d)m+=v*v;
   const keep=kitFx.div+kitFx.rSize, s=cleanPatch(JSON.parse(JSON.stringify(snapshot()))); kitFx=Object.assign({},kitFx,{div:'1/16',rSize:1}); loadSnapshot(s);
   return {db:+(10*Math.log10(m/d.length+1e-12)).toFixed(1), back:kitFx.div+kitFx.rSize===keep}; },[send,synth]); await p.close(); return r; });
 const [none,echo,echo2,rev,rev2]=await Promise.all([run('',0),run('ds',0),run('ds',1),run('rs',0),run('rs',1)]); console.log(JSON.stringify({none,echo,echo2,rev,rev2}),errs);
 const ok=none.db<-60&&echo.db>-45&&rev.db>-55&&Math.abs(echo.db-echo2.db)<1&&Math.abs(rev.db-rev2.db)<1&&[none,echo,echo2,rev,rev2].every(x=>x.back)&&!errs.length; console.log(ok?'OK':'FAIL'); await b.close(); process.exit(ok?0:1); })();
