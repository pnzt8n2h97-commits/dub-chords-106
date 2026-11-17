// No full-screen gate: page opens without #start on screen; first tap anywhere starts audio and still reaches the target; shared link keeps its gate; ?gate=1 brings the old gate back.
// node tests/start-gate.js "$PWD/index.html"
const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch({args:['--autoplay-policy=document-user-activation-required']}); const out={}; let bad=0; const ok=(k,v)=>{ out[k]=v; if(v!==true)bad++; };
const file='file://'+process.argv[2], errs=[];
const c=await b.newContext({viewport:{width:1280,height:800}}); const p=await c.newPage(); p.on('pageerror',e=>errs.push(e.message));
await p.goto(file); await p.waitForTimeout(1200);
ok('gateHidden', await p.evaluate(()=>{ const g=document.getElementById('start'); return !g||getComputedStyle(g).display==='none'; }));
ok('noAudioBeforeTap', await p.evaluate(()=>typeof ctx==='undefined'||!ctx||ctx.state!=='running'));
await p.evaluate(()=>{ window.__hit=0; document.getElementById('seqPlay').addEventListener('click',()=>window.__hit++); });
await p.click('#seqPlay'); await p.waitForTimeout(800);
ok('tapPassesThrough', await p.evaluate(()=>window.__hit===1));
ok('audioRunning', await p.evaluate(()=>!!ctx&&ctx.state==='running'));
ok('gateGone', await p.evaluate(()=>!document.getElementById('start')));
ok('welcomedFlag', await p.evaluate(()=>localStorage.getItem('dubChords106.welcomed')==='1'));
const p2=await (await b.newContext()).newPage(); await p2.goto(file+'?gate=1'); await p2.waitForTimeout(800);
ok('oldGateWithParam', await p2.evaluate(()=>getComputedStyle(document.getElementById('start')).display!=='none'));
const p3=await (await b.newContext()).newPage(); await p3.goto(file+'#p=jeyJ2IjoxfQ'); await p3.waitForTimeout(1500);
ok('sharedLinkKeepsGate', await p3.evaluate(()=>{ const g=document.getElementById('start'); return !!g&&getComputedStyle(g).display!=='none'; }));
ok('errors', errs.length===0); if(errs.length)out.errs=errs;
console.log(out); await b.close(); console.log(bad?'FAIL':'OK'); process.exit(bad?1:0);})();
