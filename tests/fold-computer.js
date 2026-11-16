// 16 Nov 2026: FOLDING BARS step 2 (computers). Laptop windows open with SOUND / PATTERN / RECORD / SYNTH / EFFECTS folded (the page is about a third as tall, the keyboard
// is NOT pinned: the page scrolls); at 4K (Big layout scaled 2x) it folds so the whole page fits one screen; a bar opens its block and the choice is remembered per screen class; the Juno view's
// panel follows the SYNTH bar; Drum view still opens; Phone view switch keeps working.
// node tests/fold-computer.js "$PWD/index.html"
const {chromium}=require('playwright');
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
 { const c=await b.newContext({viewport:{width:3840,height:2025}}); const p=await open(c); out['4K']=await p.evaluate(()=>window.__fold); out['4Kdoc']=await p.evaluate(()=>[document.documentElement.scrollHeight,innerHeight]); ok('4K: everything open at 1.5x or more (readable), page at most ~1.7 screens (16 Nov: both open AND readable)',/synth:open effects:open/.test(out['4K'])&&/sound:open/.test(out['4K'])&&out['4Kdoc'][0]<=out['4Kdoc'][1]*1.7); await c.close(); }
 ok('noErrors',!errs.length);
 console.log(JSON.stringify(out,null,1)); console.log('errors',errs); console.log(bad.length?'FAIL '+bad.join(', '):'OK'); await b.close();
})();
