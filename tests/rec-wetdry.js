// 16 Nov 2026: REC WET / DRY. A 4-bar take of one short chord at bar 1 with heavy delay + reverb: the DRY WAV (tap before chorus / flanger / delay / reverb)
// is silent after the note dies, the WET WAV (as heard, unchanged path) still rings; same length; the button toggles; the .mid is the same file either way.
// node tests/rec-wetdry.js "$PWD/index.html"
const {chromium}=require('playwright');
(async()=>{
 const b=await chromium.launch({args:['--autoplay-policy=no-user-gesture-required']}); const p=await b.newPage({viewport:{width:1440,height:900}}); const errs=[]; p.on('pageerror',e=>errs.push(e.message));
 await p.goto('file://'+process.argv[2]+'?phone=0'); await p.waitForTimeout(1500);
 await p.evaluate(()=>{const s=document.getElementById('start'); if(s)s.click();}); await p.waitForTimeout(600);
 const r=await p.evaluate(async()=>{
   const sleep=ms=>new Promise(r=>setTimeout(r,ms)), out={};
   ensureAudio(); if(ctx.state==='suspended')await ctx.resume();
   applyParams({aA:.002,aD:.1,aS:0,aR:.05,fA:.002,fD:.1,fS:.3,fR:.05,dMode:'Stereo',dMix:.8,dFb:.6,div:'1/8',rMix:.8,rSize:3,chMode:'II',chMix:.8});
   const steps=Array.from({length:64},()=>({s:0,d:0})); steps[0]={s:2,d:0};
   seqApply({steps,len:64,rate:'1/16',gate:.1,swing:50,oct:0}); P.bpm=150;
   recLen.value='4'; recLen.onchange(); clickOn=false;
   document.getElementById('seqPlay').click(); await sleep(300);
   recStart();
   const t0=performance.now(); while(!(rec.state==='idle'&&rec.wav)&&performance.now()-t0<40000)await sleep(100);
   document.getElementById('seqPlay').click();
   out.done=!!rec.wav; out.hasDry=!!rec.dry; if(!rec.dry)return out;
   const dec=async blob=>{ const v=new DataView(await blob.arrayBuffer()), n=(v.byteLength-44)/6, L=new Float32Array(n); for(let i=0;i<n;i++){ const o=44+i*6; let q=v.getUint8(o)|v.getUint8(o+1)<<8|v.getUint8(o+2)<<16; if(q&0x800000)q-=0x1000000; L[i]=q/8388607; } return L; };
   const wet=await dec(rec.wav);
   // download path: DRY button makes the -dry file from the dry copy
   let names=[]; const ca=document.createElement; document.createElement=function(t){ const e=ca.call(document,t); if(t==='a')e.click=()=>names.push(e.download); return e; };
   document.getElementById('recFx').click(); out.btnDry=document.getElementById('recFx').textContent;
   document.getElementById('recWav').click(); const dryBlob=rec.wavDry; document.getElementById('recMid').click();
   document.getElementById('recFx').click(); out.btnWet=document.getElementById('recFx').textContent; document.getElementById('recWav').click(); document.getElementById('recMid').click();
   document.createElement=ca; out.files=names;
   const dry=await dec(dryBlob), sr=ctx.sampleRate;
   const rms=(a,s,e)=>{ let x=0; for(let i=s;i<e;i++)x+=a[i]*a[i]; return Math.sqrt(x/Math.max(1,e-s)); }, db=v=>+(20*Math.log10(v+1e-12)).toFixed(1);
   const beat=60/150, N=dry.length;
   let pk=0; for(let i=0;i<N;i++)if(Math.abs(dry[i])>Math.abs(dry[pk]))pk=i;      // the one chord of the 4-bar pattern (wherever the sequencer's bar 1 fell in the take)
   const win=(a,s,len)=>{ const o=new Float32Array(len); for(let k=0;k<len;k++)o[k]=a[(s+k)%N]; return o; };      // the WAV loops, so wrap round
   const head=Math.round(.15*sr), gap=Math.round(.5*sr), tail=Math.round(3*sr);      // chord: gate .1 of a 1/16 + 50 ms release, gone well before 0.5 s after its peak
   out.lenWet=wet.length; out.lenDry=N; out.lenSec=+(wet.length/sr).toFixed(3); out.wantSec=+(16*beat).toFixed(3); out.chordAtSec=+(pk/sr).toFixed(3);
   out.wetHeadDb=db(rms(win(wet,pk-head,2*head),0,2*head)); out.dryHeadDb=db(rms(win(dry,pk-head,2*head),0,2*head));
   out.wetTailDb=db(rms(win(wet,pk+gap,tail),0,tail)); out.dryTailDb=db(rms(win(dry,pk+gap,tail),0,tail));
   return out;
 });
 const bad=[], ok=(n,c)=>{ if(!c)bad.push(n); };
 ok('done',r.done); ok('hasDry',r.hasDry); ok('sameLength',r.lenWet===r.lenDry); ok('lengthIs4Bars',Math.abs(r.lenSec-r.wantSec)<.01);
 ok('dryHasTheChord',r.dryHeadDb>-30); ok('dryTailSilent',r.dryTailDb<-70); ok('wetTailRings',r.wetTailDb>-45);
 const D=(n=>n.getFullYear()+'-'+String(n.getMonth()+1).padStart(2,'0')+'-'+String(n.getDate()).padStart(2,'0'))(new Date());      // 14 Dec: file names carry the date
 ok('button',r.btnDry==='DRY'&&r.btnWet==='WET'); ok('files',JSON.stringify(r.files)===JSON.stringify(['dub-chords-150bpm-4bars-'+D+'-dry.wav','dub-chords-150bpm-4bars-'+D+'.mid','dub-chords-150bpm-4bars-'+D+'.wav','dub-chords-150bpm-4bars-'+D+'.mid']));
 ok('noErrors',!errs.length);
 console.log(JSON.stringify(r,null,1)); console.log('errors',errs); console.log(bad.length?'FAIL '+bad.join(', '):'OK'); await b.close();
})();
