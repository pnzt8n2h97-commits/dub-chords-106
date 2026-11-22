// 21 Nov 2026 (owner): on a computer, opening the loop mixer = FOCUS on RECORD: everything else folds (keyboard too, behind its KEYS bar) and the page zooms
// until the mixer fills the window. Esc puts it all back. Reloading with a saved loop does NOT jump into it.   node tests/mix-focus-computer.js "$PWD/index.html"
const {chromium}=require('playwright');
(async()=>{ const b=await chromium.launch({args:['--autoplay-policy=no-user-gesture-required']}); const errs=[]; const out={};
 for(const [W,H] of [[1440,900],[1920,1080]]){
  const p=await b.newPage({viewport:{width:W,height:H}}); p.on('pageerror',e=>errs.push(e.message)); await p.goto('file://'+process.argv[2]); await p.waitForTimeout(1500);
  const r=await p.evaluate(async()=>{ const s=document.getElementById('start'); if(s)s.click(); await new Promise(r=>setTimeout(r,400)); ensureAudio();
    const open=()=>Object.fromEntries(fold.D.filter(d=>!d.phoneOnly&&d.id!=='record').map(d=>[d.id,d.open])), before=JSON.stringify(open());
    const sr=48000, N=sr*2; [.3,.5,.4].forEach(a=>{ const bf=ctx.createBuffer(2,N,sr); lp.layers.push({buf:bf,obuf:bf,obpm:120,pbpm:120,src:null,gain:null,vol:1,mute:false,solo:false,eq:[0,0,0],fx:[0,0],dobuf:null}); });
    lp.bars=1; lp.period=2; recModeSet('loop'); lpUI(); lpMixUI(); await new Promise(r=>setTimeout(r,200));
    const noAuto=!focusSt;      // layers + loop mode without a person's action: nothing happens
    const rec=fold.D.find(d=>d.id==='record'); if(rec.open)foldTap(rec); foldTap(rec); await new Promise(r=>setTimeout(r,400));
    const m=document.getElementById('loopMix').getBoundingClientRect(), st=document.querySelector('.lmix').getBoundingClientRect(), vis=e=>!!e&&e.offsetParent!==null&&e.getBoundingClientRect().height>0;
    const inF={focus:document.documentElement.dataset.focus, keys:fold.D.find(d=>d.id==='keys').open, synthHidden:!vis(document.getElementById('rowA')), seqHidden:!vis(document.getElementById('seq')),
      mixBottom:Math.round(m.bottom), mixFill:+(m.bottom/innerHeight).toFixed(2), stripW:Math.round(st.width), stripH:Math.round(st.height), hscroll:document.documentElement.scrollWidth>innerWidth+1};
    document.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape'})); await new Promise(r=>setTimeout(r,300));
    return {noAuto,inF,after:{focus:!!focusSt,same:JSON.stringify(open())===before}}; });
  await p.reload(); await p.waitForTimeout(2500); r.reloadNoFocus=await p.evaluate(()=>!focusSt);
  out[W+'x'+H]=r;
  if(W===1440){ await p.evaluate(async()=>{ const rec=fold.D.find(d=>d.id==='record'); if(rec.open)foldTap(rec); recModeSet('loop',1); foldTap(rec); }); await p.waitForTimeout(500); await p.screenshot({path:__dirname+'/mix-focus-computer.png'}); }
 }
 console.log(JSON.stringify(out,null,1));
 const ok=Object.values(out).every(r=>r.noAuto&&r.inF.focus==='record'&&r.inF.keys===false&&r.inF.synthHidden&&r.inF.seqHidden&&r.inF.mixFill<=1.01&&r.inF.mixFill>.8&&r.inF.stripH>500&&!r.inF.hscroll&&!r.after.focus&&r.after.same&&r.reloadNoFocus)&&!errs.length;
 console.log('errors',errs); console.log(ok?'PASS':'FAIL'); await b.close(); process.exit(ok?0:1); })();
