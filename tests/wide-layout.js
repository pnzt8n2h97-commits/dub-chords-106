// WIDE layout (ultrawide, 16 Nov 2026): auto on at >= 2.1:1 windows, off on 16:9 / laptops / phones; the WIDE button switches, the choice is remembered; Synth + Effects side by side,
// no sideways overflow, no errors. node tests/wide-layout.js "$PWD/index.html"
const {chromium,devices}=require('playwright'); const f='file://'+process.argv[2]; let bad=0; const ok=(n,c,x)=>{ if(!c)bad++; console.log((c?'ok   ':'FAIL ')+n+(x?' '+x:'')); };
(async()=>{const b=await chromium.launch();
const st=p=>p.evaluate(()=>{const a=document.getElementById('rowA').getBoundingClientRect(),e=document.getElementById('rowB').getBoundingClientRect(),w=document.getElementById('wideBtn');return {wide:document.documentElement.classList.contains('wide'),side:e.left>a.right-5&&Math.abs(e.top-a.top)<400,btn:w.offsetParent!==null,docH:document.documentElement.scrollHeight,H:innerHeight,overflowX:document.documentElement.scrollWidth-innerWidth,fold:window.__fold,pref:localStorage.getItem('dubChords106.wide')}});
const open=async(c)=>{const p=await c.newPage();p.errs=[];p.on('pageerror',e=>p.errs.push(e.message));await p.goto(f);await p.waitForTimeout(1000);await p.addStyleTag({content:'#start{display:none!important}'});await p.evaluate(()=>{const s=document.getElementById('start'); if(s)s.click();});await p.waitForTimeout(2200);return p;};
for(const [n,w,h,expectWide] of [['3440x1440',3440,1440,false],['5120x1440',5120,1440,false],['2560x1080',2560,1080,false],['3840x2160 (16:9)',3840,2160,false],['2560x1440 (16:9)',2560,1440,false],['1920x1080',1920,1080,false]]){
  const c=await b.newContext({viewport:{width:w,height:h}}); const p=await open(c); const s=await st(p);
  ok(n+': auto '+(expectWide?'wide':'stacked'), s.wide===expectWide&&(!expectWide||s.side), JSON.stringify(s));
  ok(n+': no overflow, no errors', s.overflowX<=1&&!p.errs.length, p.errs.join(';'));
  if(w>=2400){ ok(n+': WIDE button visible',s.btn);
    await p.evaluate(()=>document.getElementById('wideBtn').click()); await p.waitForTimeout(1500); const t=await st(p);
    ok(n+': click flips to '+(expectWide?'stacked':'wide'), t.wide===!expectWide&&t.pref===(expectWide?'0':'1')&&t.overflowX<=1, JSON.stringify(t));
    await p.reload(); await p.waitForTimeout(1000); await p.evaluate(()=>document.getElementById('start').click()); await p.waitForTimeout(2200); const r=await st(p);
    ok(n+': choice remembered after reload', r.wide===t.wide, JSON.stringify(r));
    await p.evaluate(()=>document.getElementById('wideBtn').click()); await p.waitForTimeout(1500); const u=await st(p); ok(n+': flips back', u.wide===expectWide&&u.overflowX<=1&&!p.errs.length, JSON.stringify(u)); }
  else ok(n+': WIDE button hidden below 2400 px',!s.btn);
  await c.close(); }
{ const c=await b.newContext({...devices['iPhone 13 landscape']}); const p=await open(c); const bt=await p.evaluate(()=>document.getElementById('wideBtn').offsetParent!==null&&!document.documentElement.classList.contains('wide')?'shown':'hidden'); ok('phone: WIDE hidden, not wide',bt==='hidden'); await c.close(); }
await b.close(); console.log(bad?'FAIL':'OK'); process.exit(bad?1:0); })();
