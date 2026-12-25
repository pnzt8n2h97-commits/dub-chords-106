// 14 Dec 2026 (owner): SAVE EVERYTHING = one dated file (patches, pattern, drums, sound, loop layers). node tests/project-save.js "$PWD/index.html"
// jobs: the file has loops + extra + session + a dated name; opening it on a clean page brings the 2 layers back (same length, same sound within 16-bit), nothing breaks.
const {chromium}=require('playwright');
(async()=>{ const b=await chromium.launch({args:['--autoplay-policy=no-user-gesture-required']}); const errs=[], ok={};
 const ctx1=await b.newContext(); const p=await ctx1.newPage(); p.on('pageerror',e=>errs.push(e.message)); p.on('dialog',d=>d.accept());
 await p.goto('file://'+process.argv[2]); await p.waitForTimeout(1500);
 const file=await p.evaluate(async()=>{ const s=document.getElementById('start'); if(s)s.click(); await new Promise(r=>setTimeout(r,300)); ensureAudio();
   const sr=48000, N=sr; lp.bars=1; lp.bpm0=120; lp.period=2;
   for(let k=0;k<2;k++){ const bf=ctx.createBuffer(2,N,sr), L=bf.getChannelData(0), R=bf.getChannelData(1); for(let i=0;i<N;i++){ L[i]=.5*Math.sin(2*Math.PI*(220*(k+1))*i/sr); R[i]=-L[i]; }
     lp.layers.push({buf:bf,obuf:bf,obpm:120,pbpm:120,src:null,gain:null,vol:k?.7:1,mute:false,solo:false,eq:[0,0,0],fx:[k*10,0],flt:k*20,tag:k?'BASS':'LEAD',dobuf:null,notes:[],frz:k?null:{snap:Object.assign(snapshot(),{fc:777}),drum:null,tab:'pad',preset:''}}); }
   userPatches['TestPatch']=Object.assign({},DEFAULTS); persistUser();
   const j=JSON.stringify(projectBundle()); return {j,kb:Math.round(j.length/1024),name:''}; });
 const [dl]=await Promise.all([p.waitForEvent('download'),p.evaluate(()=>document.getElementById('userExp').click())]); file.name=dl.suggestedFilename(); const saved=await dl.path();      // the real file, opened with the real OPEN FILE input below
 const o=JSON.parse(file.j); ok.kind=o.kind==='project'&&o.version===3; ok.loops=!!o.loops&&o.loops.layers.length===2; ok.hasExtra=!!o.extra; ok.hasPatch=!!(o.patches&&o.patches.TestPatch); ok.dated=/^dub-chords-project-\d{4}-\d{2}-\d{2}\.dub$/.test(file.name);
 // a clean page (new browser profile) opens it
 const ctx2=await b.newContext(); const q=await ctx2.newPage(); q.on('pageerror',e=>errs.push(e.message)); q.on('dialog',d=>d.accept());
 await q.goto('file://'+process.argv[2]); await q.waitForTimeout(1500);
 const body=require('fs').readFileSync(saved), use=async(pg,name)=>{ await pg.setInputFiles('#userFile',{name,mimeType:'',buffer:body}); await pg.waitForTimeout(3500); }; await use(q,'song.dub');
 const old=await (await b.newContext()).newPage(); old.on('dialog',d=>d.accept()); await old.goto('file://'+process.argv[2]); await old.waitForTimeout(1500); await use(old,'legacy.json'); ok.legacyJson=await old.evaluate(async()=>{ for(let i=0;i<60&&!lp.layers.length;i++)await new Promise(r=>setTimeout(r,100)); return lp.layers.length===2; });
 const r=await q.evaluate(async()=>{ for(let i=0;i<60&&!lp.layers.length;i++)await new Promise(r=>setTimeout(r,100)); const l=lp.layers; return {n:l.length,len:l[1]&&l[1].obuf.length,tag:l[1]&&l[1].tag,vol:l[1]&&l[1].vol,flt:l[1]&&l[1].flt,fx:l[1]&&l[1].fx[0],a:l[0]&&Math.abs(l[0].obuf.getChannelData(0)[100]-.5*Math.sin(2*Math.PI*220*100/48000))<.001,patch:!!userPatches['TestPatch'],frz:l.map(x=>!!x.frz),fc:(lpAction(0,'unf'),P.fc),left:lp.layers.length,bad:prjFrz({snap:{fc:'x'}})}; });
 ok.restoredLayers=r.n===2&&r.len===48000; ok.layerSettings=r.tag==='BASS'&&Math.abs(r.vol-.7)<.001&&r.flt===20&&r.fx===10; ok.sameSound=r.a===true; ok.patchBack=r.patch; ok.unfreeze=r.frz[0]&&!r.frz[1]&&Math.abs(r.fc-777)<1&&r.left===1&&r.bad===null;
 console.log(JSON.stringify({file:file.kb+' KB',ok,r})); console.log('errors',errs); const pass=Object.values(ok).every(Boolean)&&!errs.length; console.log(pass?'PASS':'FAIL'); await b.close(); process.exit(pass?0:1); })();
