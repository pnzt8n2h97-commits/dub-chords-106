// MASTER strip (owner 17 Dec): last strip, same parts as a loop strip, and its knobs really change the sound.
const {chromium}=require('playwright');
(async()=>{
 const b=await chromium.launch({args:['--autoplay-policy=no-user-gesture-required']}); const p=await b.newPage({viewport:{width:1728,height:1000}}); const errs=[]; p.on('pageerror',e=>errs.push(e.message)); p.on('console',m=>{ if(m.type()==='error')errs.push(m.text()); });
 await p.goto('file://'+process.argv[2]+'?phone=0'); await p.waitForTimeout(1500);
 await p.evaluate(()=>{ const s=document.getElementById('start'); if(s)s.click(); try{ indexedDB.deleteDatabase('dubChords106.loopDB'); localStorage.removeItem('dubChords106.loopMaster.v1'); }catch(e){} }); await p.waitForTimeout(800);
 const r=await p.evaluate(async()=>{ const W=ms=>new Promise(r=>setTimeout(r,ms)), out={};
   demoLoad('Clap · 909 on 2 and 4',true); document.getElementById('seqPlay').click(); await W(600);
   lp.want=1; await lpStart('first'); for(let i=0;i<80&&!lp.playing;i++)await W(100); document.getElementById('seqPlay').click(); await W(400);
   const strips=[...document.querySelectorAll('#loopMix .lmix')], last=strips[strips.length-1], lay=strips[0];
   out.lastIsMaster=last.classList.contains('lmst'); out.sameParts=[...last.children].map(x=>x.className.split(' ')[0]).join()===[...lay.children].map(x=>x.className.split(' ')[0]).join();
   out.knobs=[...last.querySelectorAll('.lk > span')].map(x=>x.textContent).join();
   const peak=async()=>{ const a=lp.mstN.met, buf=new Float32Array(512); let m=0; for(let k=0;k<40;k++){ a.getFloatTimeDomainData(buf); for(const v of buf)m=Math.max(m,Math.abs(v)); await W(25); } return +m.toFixed(3); };
   out.peakOn=await peak();
   const sl=last.querySelector('.vs input'); sl.value=50; sl.oninput(); out.peakHalf=await peak(); out.gain=lp.mstN.g.gain.value;
   last.querySelector('.lms button').click(); await W(50); out.peakMuted=await peak();
   document.querySelector('#loopMix .lmst .lms button').click(); await W(50);
   const m=lpMst(); m.flt=-100; lpMstApply(); out.lowpassHz=Math.round(lp.mstN.a.fl[0].frequency.value); out.sendCopyHz=Math.round(lp.mstN.b.fl[0].frequency.value);
   m.flt=0; m.fx=[60,0,0]; lpMstApply(); out.delaySend=+lp.mstN.sD.gain.value.toFixed(3);
   out.saved=JSON.parse(localStorage.getItem('dubChords106.loopMaster.v1')).fx[0];
   m.mute=true; const blob=await lpMix(false), dv=new DataView(await blob.arrayBuffer()); let nz=0; for(let i=44;i<dv.byteLength;i++)if(dv.getUint8(i))nz++; out.mutedWavNonZeroBytes=nz;
   m.mute=false; m.fx=[0,0,0]; m.vol=1; lpMstApply(); lpMixUI();
   return out; });
 await p.evaluate(()=>{ const d=fold.D.find(x=>x.id==='record'); if(d&&!d.open)foldTap(d); recModeSet('loop'); lpUI(); }); await p.waitForTimeout(500); await p.locator('#loopMix').screenshot({path:process.argv[3]||'/tmp/loop-master.png'});
 console.log(JSON.stringify(r)); console.log('errors',errs.slice(0,3)); await b.close();})();
