// 16 Nov 2026: FOLDING BARS step 2 (computers). Laptop windows open with SOUND / PATTERN / RECORD / SYNTH / EFFECTS folded (the page is about a third as tall, the keyboard
// is NOT pinned: the page scrolls); a 4K window that fits everything opens everything; a bar opens its block and the choice is remembered per screen class; the Juno view's
// panel follows the SYNTH bar; Drum view still opens; Phone view switch keeps working.
// + STEP 3 (16 Nov): 1920 / 2560 fill the window (1.25x / 1.67x), iPads at real size (1x) with the effect modules inside the panel.
// node tests/fold-computer.js "$PWD/index.html"
const {chromium,devices}=require('playwright');
(async()=>{
 const b=await chromium.launch(); const errs=[], out={}, bad=[], ok=(n,c)=>{ out[n]=!!c; if(!c)bad.push(n); };
 const open=async(c)=>{ const p=await c.newPage(); p.on('pageerror',e=>errs.push(e.message)); await p.goto('file://'+process.argv[2]+'?phone=0'); await p.waitForTimeout(1600);
   await p.evaluate(()=>{ const s=document.getElementById('start'); if(s)s.click(); }); await p.waitForTimeout(800); return p; };
 const vis=(p,sel)=>p.evaluate(s=>{ const e=document.querySelector(s); return !!e&&e.getBoundingClientRect().height>0; },sel);
 for(const [w,h] of [[1366,633],[1280,705],[1440,789],[1536,729]]){
   const n=w+'x'+h, c=await b.newContext({viewport:{width:w,height:h}}); const p=await open(c);
   const st=await p.evaluate(()=>({fold:window.__fold, docH:document.documentElement.scrollHeight, kbTop:Math.round(document.querySelector('.kbrow').getBoundingClientRect().top), kbPos:getComputedStyle(document.querySelector('.kbrow')).position}));
   out[n]=st; ok(n+' folded',st.fold==='pattern:shut sound:shut record:shut synth:shut effects:shut'); ok(n+' short page',st.docH<=h*1.8); ok(n+' keyboard not pinned',st.kbPos!=='fixed'&&st.kbPos!=='sticky');
   ok(n+' play visible',await vis(p,'#seqPlay')&&await vis(p,'.fpat')&&await vis(p,'#seqSlots'));
   if(w===1366){
     await p.click('.fbar[data-d=synth]'); await p.waitForTimeout(300); ok('synth opens',await vis(p,'#rowA'));
     await p.click('.fbar[data-d=effects]'); await p.waitForTimeout(300); ok('effects opens',await vis(p,'#rowB'));
     await p.click('.fpat'); await p.waitForTimeout(200); ok('pattern opens',await vis(p,'#seqRate'));
     // Juno view: its panel is inside the SYNTH block
     await p.evaluate(()=>{ scrollTo(0,0); document.getElementById('junoView').click(); }); await p.waitForTimeout(400); const junoOpen=await vis(p,'#junoRow');
     await p.click('.fbar[data-d=synth]'); await p.waitForTimeout(300); const junoShut=!(await vis(p,'#junoRow'));
     ok('juno panel follows synth bar',junoOpen&&junoShut); await p.evaluate(()=>document.getElementById('junoView').click()); await p.waitForTimeout(300);
     await p.reload(); await p.waitForTimeout(1600); await p.evaluate(()=>{ const s=document.getElementById('start'); if(s)s.click(); }); await p.waitForTimeout(800);
     out.afterReload=await p.evaluate(()=>window.__fold); ok('remembered',out.afterReload==='pattern:open sound:shut record:shut synth:shut effects:open');
     // drum view still opens (its panel is not inside a bar)
     await p.evaluate(()=>{ demoLoad('Kick · 909 four on the floor',true); }); await p.waitForTimeout(400); ok('drum view opens',await vis(p,'#drumRow'));
     // Phone view and back
     await p.evaluate(()=>document.getElementById('viewBtn').click()); await p.waitForTimeout(500); out.phoneFold=await p.evaluate(()=>window.__fold);
     await p.evaluate(()=>document.getElementById('viewBtn').click()); await p.waitForTimeout(500); out.backFold=await p.evaluate(()=>window.__fold);
     ok('view switch',out.phoneFold==='pattern:shut scope:open sound:shut record:shut'&&out.backFold===out.afterReload);
   }
   await c.close();
 }
 // STEP 3: monitors fill the window at a readable scale; iPads at real size, effect modules inside the panel
 const plan=async(o,tag)=>{ const c=await b.newContext({...o,deviceScaleFactor:1}); const p=await open(c);
   const r=await p.evaluate(async()=>{ ['synth','effects'].forEach(id=>{ const d=fold.D.find(x=>x.id===id); if(!d.open)foldTap(d); }); await new Promise(r=>setTimeout(r,400));
     const sy=document.querySelector('.synth'), rr=sy.getBoundingClientRect(), sc=+(sy.style.transform.match(/scale\(([\d.]+)/)||[0,1])[1], g=document.getElementById('rowB').getBoundingClientRect();
     const secs=[...document.querySelectorAll('#rowB>.sec')].map(s=>{ const q=s.getBoundingClientRect(); return [...s.querySelectorAll('.rk,select,canvas')].every(e=>{ const z=e.getBoundingClientRect(); return z.width===0||z.right<=q.right+1; }); });
     return {vw:innerWidth, shownW:Math.round(rr.width), scale:+sc.toFixed(3), overflowX:document.documentElement.scrollWidth-document.documentElement.clientWidth, effectsInside:secs.every(Boolean)&&g.right<=rr.right+1}; });
   out[tag]=r; await c.close(); return r; };
 { const r=await plan({viewport:{width:1920,height:969}},'1920'); ok('1920 fills at 1.25x',r.scale===1.25&&r.shownW>=r.vw-30&&!r.overflowX&&r.effectsInside); }
 { const r=await plan({viewport:{width:2560,height:1289}},'2560'); ok('2560 fills at ~1.67x',Math.abs(r.scale-2560/1536)<.01&&r.shownW>=r.vw-30&&!r.overflowX&&r.effectsInside); }
 for(const d of ['iPad (gen 7)','iPad (gen 7) landscape','iPad Pro 11','iPad Pro 11 landscape']){ const r=await plan(devices[d],d); ok(d+' real size',r.scale===1&&!r.overflowX&&r.effectsInside); }
 { const c=await b.newContext({viewport:{width:3840,height:2025}}); const p=await open(c); out['4K']=await p.evaluate(()=>window.__fold); ok('4K everything open',out['4K']==='pattern:open sound:open record:open synth:open effects:open'); await c.close(); }
 ok('noErrors',!errs.length);
 console.log(JSON.stringify(out,null,1)); console.log('errors',errs); console.log(bad.length?'FAIL '+bad.join(', '):'OK'); await b.close();
})();
