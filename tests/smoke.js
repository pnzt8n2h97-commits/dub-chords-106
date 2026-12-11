const {chromium,devices}=require('playwright');
(async()=>{
 for(const [label,ctxOpt,q] of [['computer',{viewport:{width:1600,height:1000}},'phone=0'],['iPhone 13',devices['iPhone 13'],'phone=1']]){
 const b=await chromium.launch({args:['--autoplay-policy=no-user-gesture-required']}); const c=await b.newContext(ctxOpt); const p=await c.newPage();
 const errs=[]; p.on('pageerror',e=>errs.push(e.message)); p.on('console',m=>{ if(m.type()==='error'&&!/audio device/.test(m.text()))errs.push('console: '+m.text().slice(0,150)); });
 const t0=Date.now(); await p.goto('file://'+process.argv[2]+'?'+q); await p.waitForTimeout(1500);
 await p.evaluate(()=>{const s=document.getElementById('start'); if(s)s.click();}); await p.waitForTimeout(800);
 const r=await p.evaluate(async()=>{
   const W=ms=>new Promise(r=>setTimeout(r,ms)); const o={};
   o.demos=Object.keys(DEMOS).length; const bad=[]; let peakMax=0;
   for(const d of Object.keys(DEMOS)){ try{ demoLoad(d,true); if(!seq.on)document.getElementById('seqPlay').click(); await W(150); }catch(e){ bad.push(d+': '+e.message); } }
   if(seq.on)document.getElementById('seqPlay').click(); o.demoErrors=bad;
   // patches: every option of every tab
   if(typeof fold!=='undefined'){ const d=fold.D.find(x=>x.id==='sound'); if(d&&!d.open)foldSet(d,true); }      // phone (16 Nov): the patch tabs live in the folded SOUND drawer; open it like a person would
   const tabs=['pre','juno','dub','pad','bass','drum']; let n=0; const pbad=[];
   for(const t of tabs){ try{ showTab(t); }catch(e){ pbad.push('tab '+t+': '+e.message); continue; }
     const sels=[...document.querySelectorAll('select')].filter(s=>s.offsetParent&&s.id!=='demoSel'&&s.options.length>3&&/preset|patch|drum|bank/i.test(s.id+s.className));
     for(const s of sels){ for(const op of [...s.options]){ if(!op.value)continue; try{ s.value=op.value; s.dispatchEvent(new Event('change')); n++; }catch(e){ pbad.push(t+'/'+op.value+': '+e.message); } } } }
   o.patchesLoaded=n; o.patchErrors=pbad.slice(0,5);
   try{ showTab('pre'); }catch(e){}
   // play a chord
   try{ ensureAudio(); const t=ctx.currentTime+.05; seqVoices(t,0,false,t+.3); o.chord='ok'; }catch(e){ o.chord=e.message; }
   // share link round trip
   try{ const btn=[...document.querySelectorAll('button')].find(x=>/^SHARE$/i.test(x.textContent.trim())); o.shareButton=!!btn; }catch(e){}
   o.stepsMax=SEQ_STEPS; o.classicPads=Object.keys(CLASSIC_PADS).length;
   return o;});
 r.loadSeconds=((Date.now()-t0)/1000).toFixed(1);
 // view switch
 const v=await p.evaluate(async()=>{ const more=document.querySelector('.tbMore>button'); if(more&&more.offsetParent)more.click();   // iPhone top bar (11 Dec): FULL VIEW is in the ••• menu
  const b=[...document.querySelectorAll('button')].find(x=>/^(FULL VIEW|SIMPLE VIEW|PHONE VIEW|SIMPLE)$/i.test(x.textContent.trim())&&x.offsetParent); if(!b)return 'no view button'; const before=PHONE; b.click(); await new Promise(r=>setTimeout(r,600)); const mid=PHONE; const b2=[...document.querySelectorAll('button')].find(x=>/VIEW|SIMPLE/i.test(x.textContent.trim())&&x.offsetParent&&x!==b)||b; return before+'->'+mid; });
 r.viewSwitch=v;
 await p.screenshot({path:'smoke_'+label.replace(/ /g,'')+'.png'});
 console.log(label,JSON.stringify(r)); console.log('  errors:',errs.length?errs.slice(0,6):'none'); await b.close(); }})();
