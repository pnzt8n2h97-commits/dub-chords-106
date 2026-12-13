const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const p=await (await b.newContext({viewport:{width:1728,height:1083}})).newPage();
p.on('pageerror',e=>console.log('ERR',e.message));
await p.goto('file://'+(process.argv[2]||__dirname+'/../index.html'));await p.waitForTimeout(1500);
await p.evaluate(()=>document.getElementById('start')?.click());await p.waitForTimeout(700);
const synthSteps=await p.evaluate(()=>JSON.stringify(seq.steps.slice(0,16)));
await p.click('#seqDrums'); await p.waitForTimeout(800);
for(const [r,i] of [[0,0],[0,4],[2,4],[6,2],[6,6]]) await p.click(`#dgrid .c[data-r="${r}"][data-i="${i}"]`);
await p.click('#dgrid .c[data-r="0"][data-i="0"]');      // accent
await p.selectOption('#dgrid .snm[data-snd="0"] select','909 Kick (voice)'); await p.waitForTimeout(300);
const st=()=>p.evaluate(()=>({on:document.querySelectorAll('#dgrid .c.on').length,ac:document.querySelectorAll('#dgrid .c.ac').length,kit:drumSel.value,rows:document.querySelectorAll('#dgrid .row').length}));
const a=await st(); console.log('drums before',JSON.stringify(a));
await p.click('#seqDrums'); await p.waitForTimeout(800);
console.log('synth pattern back:', await p.evaluate(()=>JSON.stringify(seq.steps.slice(0,16)))===synthSteps);
await p.click('#seqDrums'); await p.waitForTimeout(800);
const c=await st(); console.log('drums after ',JSON.stringify(c)); console.log(JSON.stringify(a)===JSON.stringify(c)?'PASS beat kept':'FAIL');
await b.close();})();
