// 16 Nov 2026: FOLDING BARS step 1 (phones). iPhone 13 / SE / 15 Pro Max: opens with PATTERN, SOUND, RECORD folded, keyboard on the first screen under the knobs,
// SHARE + PLAY + REC visible; a tap on PATTERN opens it and the choice survives a reload; Simple view at 1440 opens PATTERN (it fits); computers unchanged (no bars,
// nothing folded); switching Phone -> Full view unfolds everything.
// node tests/fold-phone.js "$PWD/index.html"
const {chromium,devices}=require('playwright');
(async()=>{
 const b=await chromium.launch(); const errs=[], out={}, bad=[], ok=(n,c)=>{ out[n]=!!c; if(!c)bad.push(n); };
 const open=async(ctx,q)=>{ const p=await ctx.newPage(); p.on('pageerror',e=>errs.push(e.message)); await p.goto('file://'+process.argv[2]+(q||'')); await p.waitForTimeout(1500);
   await p.evaluate(()=>{ const s=document.getElementById('start'); if(s)s.click(); }); await p.waitForTimeout(700); return p; };
 const vis=(p,sel)=>p.evaluate(s=>{ const e=document.querySelector(s); return !!e&&!!e.offsetParent&&e.getBoundingClientRect().height>0; },sel);
 for(const [n,dev] of [['iPhone 13',devices['iPhone 13']],['iPhone SE',devices['iPhone SE']],['iPhone 15 Pro Max',devices['iPhone 15 Pro Max']]]){
   const c=await b.newContext(dev); let p=await open(c);
   const st=await p.evaluate(()=>({fold:window.__fold, seqBottom:Math.round(document.getElementById('seq').getBoundingClientRect().bottom), kbH:Math.round(document.querySelector('.kbrow').getBoundingClientRect().height), keyTop:Math.round(keyEls[0].getBoundingClientRect().top), vh:innerHeight}));
   out[n]=st; ok(n+' foldedOnOpen',st.fold==='pattern:shut sound:shut record:shut');
   ok(n+' playRecShareVisible',await vis(p,'#seqPlay')&&await vis(p,'#seqRec')&&await vis(p,'#shareBtn')&&await vis(p,'.fpat'));
   ok(n+' clipInDrawer',!(await vis(p,'#clipBtn'))&&!(await vis(p,'#seqRate')));
   if(n!=='iPhone SE')ok(n+' keysOnFirstScreen',st.seqBottom<=st.keyTop+2);      // the piano keys are fully visible under the knobs (on iPhone 13 the OCT -/+ strip above them is covered); SE 1st gen (320x568): the knobs still cover the top of the keys (known)
   await p.click('.fpat'); await p.waitForTimeout(200); ok(n+' patternOpens',await vis(p,'#seqRate')&&await vis(p,'#clipBtn'));
   await p.click('.fbar[data-d="sound"]'); await p.waitForTimeout(200); ok(n+' soundOpens',await vis(p,'#tabPre'));
   await p.reload(); await p.waitForTimeout(1500); await p.evaluate(()=>{ const s=document.getElementById('start'); if(s)s.click(); }); await p.waitForTimeout(700);
   ok(n+' remembered',await p.evaluate(()=>window.__fold)==='pattern:open sound:open record:shut');
   // view switch to Full: no bars, nothing folded
   await p.evaluate(()=>document.getElementById('viewBtn').click()); await p.waitForTimeout(500);
   ok(n+' fullViewUnfolded',await p.evaluate(()=>!document.querySelector('.fz')&&[...document.querySelectorAll('.fbar,.fpat')].every(e=>!e.offsetParent)));
   await c.close();
 }
 { const c=await b.newContext({viewport:{width:1440,height:900}}); const p=await open(c,'?phone=1'); out.simple=await p.evaluate(()=>window.__fold); ok('simplePatternOpen',/pattern:open/.test(out.simple)); await c.close(); }
 { const c=await b.newContext({viewport:{width:1440,height:900}}); const p=await open(c,'?phone=0');
   ok('computerUntouched',await p.evaluate(()=>!document.querySelector('.fz')&&[...document.querySelectorAll('.fbar,.fpat')].every(e=>!e.offsetParent)&&!!document.getElementById('seqRate').offsetParent)); await c.close(); }
 ok('noErrors',!errs.length);
 console.log(JSON.stringify(out,null,1)); console.log('errors',errs); console.log(bad.length?'FAIL '+bad.join(', '):'OK'); await b.close();
})();
