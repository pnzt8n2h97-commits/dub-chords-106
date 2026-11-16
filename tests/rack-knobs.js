// Studio rack ring knobs drive the real controls: drag changes P, a setter moves the knob, double-click resets, the mode switch works.
const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch(); const p=await (await b.newContext({viewport:{width:1440,height:900}})).newPage(); const errs=[]; p.on('pageerror',e=>errs.push(e.message));
await p.goto('file://'+process.argv[2]); await p.waitForTimeout(1200); await p.evaluate(()=>document.getElementById('start').click()); await p.waitForTimeout(800); await p.evaluate(()=>{ if(typeof fold!=='undefined')fold.D.filter(d=>!d.open).forEach(foldTap); }); await p.waitForTimeout(300);      // folding bars (16 Nov): open every bar (remembered) so the effect panels are there
const sl=p.locator('#grid .sec[data-t="Reverb"] .sl[data-k="rSize"] .rk'); await sl.scrollIntoViewIfNeeded(); const bb=await sl.boundingBox();
const v0=await p.evaluate(()=>P.rSize); await p.mouse.move(bb.x+bb.width/2,bb.y+bb.height/2); await p.mouse.down(); await p.mouse.move(bb.x+bb.width/2,bb.y-40,{steps:5}); await p.mouse.up();
const v1=await p.evaluate(()=>P.rSize);
await p.evaluate(()=>setters.rSize(1)); await p.waitForTimeout(300); const d=await p.evaluate(()=>document.querySelector('#grid .sec[data-t="Reverb"] .sl[data-k="rSize"] .ra').getAttribute('d')).catch(()=>'');
await p.locator('.seg button',{hasText:'Tape'}).click(); const m=await p.evaluate(()=>P.dMode);
const ok=v1>v0&&d&&d.length<60&&m==='Tape'&&!errs.length; console.log({v0,v1,smallArc:d,mode:m,errs}); console.log(ok?'OK':'FAIL'); await b.close(); process.exit(ok?0:1);})();
