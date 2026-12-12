// 16 Nov 2026: FOLDING BARS step 2 (computers). Laptop windows open with SOUND / PATTERN / RECORD / SYNTH / EFFECTS folded (the page is about a third as tall, the keyboard
// is NOT pinned: the page scrolls); at 4K (Big layout scaled 2x) it folds so the whole page fits one screen; a bar opens its block and the choice is remembered per screen class; the Juno view's
// panel follows the SYNTH bar; Drum view still opens; Phone view switch keeps working.
// node tests/fold-computer.js "$PWD/index.html"
const {chromium}=require('playwright');
(async()=>{
 const b=await chromium.launch(); const errs=[], out={}, bad=[], ok=(n,c)=>{ out[n]=!!c; if(!c)bad.push(n); };
 const open=async(c)=>{ const p=await c.newPage(); p.on('pageerror',e=>errs.push(e.message)); await p.goto('file://'+process.argv[2]+'?phone=0'); await p.waitForTimeout(1600);
   await p.addStyleTag({content:'#start{display:none!important}'}); await p.evaluate(()=>{ const s=document.getElementById('start'); if(s)s.click(); }); await p.waitForTimeout(800); return p; };
 const vis=(p,sel)=>p.evaluate(s=>{ const e=document.querySelector(s); return !!e&&e.getBoundingClientRect().height>0; },sel);
 for(const [w,h] of [[1366,633],[1280,705],[1440,789],[1536,729]]){
   const n=w+'x'+h, c=await b.newContext({viewport:{width:w,height:h}}); const p=await open(c);
   const st=await p.evaluate(()=>({fold:window.__fold, docH:document.documentElement.scrollHeight, kbTop:Math.round(document.querySelector('.kbrow').getBoundingClientRect().top), kbPos:getComputedStyle(document.querySelector('.kbrow')).position}));
   out[n]=st; ok(n+' folded (17 Nov: SYNTH always open, the rest folded)',/^pattern:shut sound:shut record:shut synth:open effects:shut/.test(st.fold)||/synth:open effects:shut/.test(st.fold)&&!/(pattern|sound|record|effects):open/.test(st.fold)); ok(n+' short page',st.docH<=h*3.2); ok(n+' keyboard not pinned',st.kbPos!=='fixed'&&st.kbPos!=='sticky');
   ok(n+' play visible',await vis(p,'#seqPlay')&&await vis(p,'.fpat')&&await vis(p,'#seqSlots'));
   if(w===1366){
     ok('synth open with no bar',await vis(p,'#rowA')&&!(await vis(p,'.fbar[data-d=synth]')));
     await p.click('.fbar[data-d=effects]'); await p.waitForTimeout(300); ok('effects opens',await vis(p,'#rowB'));
     await p.click('.fpat'); await p.waitForTimeout(200); ok('pattern opens',await vis(p,'#seqRate'));
     // Juno view: its panel is inside the SYNTH block
     await p.evaluate(()=>{ scrollTo(0,0); document.getElementById('junoView').click(); }); await p.waitForTimeout(400); const junoOpen=await vis(p,'#junoRow'); ok('juno panel shows',junoOpen); await p.evaluate(()=>document.getElementById('junoView').click()); await p.waitForTimeout(300);
     await p.reload(); await p.waitForTimeout(1600); await p.evaluate(()=>{ const s=document.getElementById('start'); if(s)s.click(); }); await p.waitForTimeout(800);
     out.afterReload=await p.evaluate(()=>window.__fold); ok('remembered',['pattern:open','sound:shut','record:shut','synth:open','effects:open','keys:shut'].every(t=>out.afterReload.includes(t)));
     // drum view still opens (its panel is not inside a bar)
     await p.evaluate(()=>{ demoLoad('Kick · 909 four on the floor',true); }); await p.waitForTimeout(400); ok('drum view opens',await vis(p,'#drumRow'));
     // Phone view and back
     await p.evaluate(()=>document.getElementById('viewBtn').click()); await p.waitForTimeout(500); out.phoneFold=await p.evaluate(()=>window.__fold);
     await p.evaluate(()=>document.getElementById('viewBtn').click()); await p.waitForTimeout(500); out.backFold=await p.evaluate(()=>window.__fold);
     ok('view switch',/scope:open/.test(out.phoneFold)&&!/synth|effects|keys/.test(out.phoneFold)&&out.backFold===out.afterReload);
   }
   await c.close();
 }
 { const c=await b.newContext({viewport:{width:3840,height:2025}}); const p=await open(c); out['4K']=await p.evaluate(()=>window.__fold); out['4Kdoc']=await p.evaluate(()=>[document.documentElement.scrollHeight,innerHeight,window.__sf]); ok('4K (17 Nov): synth open in one row, everything else folded or keys open, page fits one screen',/synth:open effects:shut/.test(out['4K'])&&out['4Kdoc'][0]<=out['4Kdoc'][1]+4&&!!out['4Kdoc'][2]); await c.close(); }
 { const c=await b.newContext({viewport:{width:1728,height:1117}}); const p=await open(c); const a=await p.evaluate(()=>({f:window.__fold,sf:window.__sf})); ok('1728x1117: one-row scale ~.856 (9 Dec middle way; was .755), keys open, effects shut',a.sf&&Math.abs(a.sf.S-.856)<.02&&/keys:open/.test(a.f)&&/effects:shut/.test(a.f)); await p.click('.fbar[data-d=effects]'); await p.waitForTimeout(400); const e=await p.evaluate(()=>({k:document.querySelector('.kbrow').getBoundingClientRect().height,s:window.__sf.S,fx5:document.documentElement.classList.contains('fx5'),first:document.querySelector('#rowB>.sec').dataset.t,ord:[...document.querySelectorAll('#rowB>.sec')].sort((a,b)=>a.getBoundingClientRect().left-b.getBoundingClientRect().left).map(x=>x.dataset.t)})); out.fx=e; ok('effects open: keyboard folds, same scale, 5 columns, Chorus first',e.k===0&&Math.abs(e.s-a.sf.S)<.001&&e.fx5&&e.ord[0]==='Chorus'&&e.ord.length===5); await c.close(); }
 ok('noErrors',!errs.length);
 console.log(JSON.stringify(out,null,1)); console.log('errors',errs); console.log(bad.length?'FAIL '+bad.join(', '):'OK'); await b.close();
})();
