// owner 13 Dec: a synth drum never gets a sample mixed in (the old SAMPLE panel put Ride K Istanbul under the kick); stray saved ones are cleaned; sample drums keep their own SAMPLE knobs. Run: node tests/no-sample-mix.js /path/index.html
const {webkit,devices}=require('playwright');
(async()=>{ const b=await webkit.launch(); const c=await b.newContext({...devices['iPhone 15 Pro']}); const p=await c.newPage(); const errs=[]; p.on('pageerror',e=>errs.push(e.message));
 await p.goto('file://'+process.argv[2]); await p.waitForTimeout(3000);
 await p.click('#pnav [data-nav="drums"]'); await p.waitForTimeout(800);
 // put the stray ride under the kick like the old panel did, save, reload
 await p.evaluate(()=>{ const k=drumSel.value, pads=kitEditPads(k); pads[0].voice=dvClone(DRUM_VOICE[pads[0].drum]); pads[0].voice.sample={id:'93907',lvl:.7,atk:.001,tau:1.5,hpf:0,lpf:0,rate:1}; dvJput(KIT_EDIT_KEY,kitEdits); });
 await p.reload(); await p.waitForTimeout(3000); await p.click('#pnav [data-nav="drums"]'); await p.waitForTimeout(800); await p.click('[data-ed]'); await p.waitForTimeout(500);
 const r=await p.evaluate(()=>{ const pads=kitPads(drumSel.value); return {strayGone:!(pads[0].voice&&pads[0].voice.sample), samplePanel:[...document.querySelectorAll('#drumRow h2')].some(h=>/SAMPLE/.test(h.textContent))}; });
 // a sample drum still gets its own SAMPLE knobs
 await p.evaluate(()=>{ const sel=document.querySelector('#dgrid .psel'); const o=[...sel.options].find(o=>/\(sample\)/.test(o.value)); sel.value=o.value; sel.dispatchEvent(new Event('change',{bubbles:true})); }); await p.waitForTimeout(600);
 r.sampleDrumPanel=await p.evaluate(()=>[...document.querySelectorAll('#drumRow h2')].some(h=>/SAMPLE/.test(h.textContent))); r.errs=errs; console.log(JSON.stringify(r));
 await b.close(); })();
