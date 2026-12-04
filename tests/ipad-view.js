// iPad: upright = Simple view, sideways = full panel; phones and computers unchanged.  node tests/ipad-view.js "$PWD/index.html"
const {webkit}=require('playwright');
const IPAD='Mozilla/5.0 (iPad; CPU OS 26_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.0 Mobile/15E148 Safari/604.1';
(async()=>{const b=await webkit.launch();let bad=0;const ok=(n,v)=>{console.log((v?'PASS ':'FAIL ')+n);if(!v)bad++};
const open=async o=>{const c=await b.newContext(o),p=await c.newPage(),err=[];p.on('pageerror',e=>err.push(e.message));await p.goto('file://'+process.argv[2]);await p.waitForTimeout(2000);return {c,p,err}};
const st=p=>p.evaluate(()=>({phone:document.documentElement.classList.contains('phone'),btn:getComputedStyle(document.getElementById('viewBtn')).display!=='none',fold:window.__fold,play:document.getElementById('seqPlay').className,kb:document.querySelector('.kbrow').getBoundingClientRect().height>50}));
const {p,err}=await open({viewport:{width:810,height:1010},hasTouch:true,userAgent:IPAD});
let s=await st(p);ok('upright opens Simple',s.phone);ok('upright hides view button',!s.btn);
await p.click('#seqPlay');await p.waitForTimeout(500);const playing=(await st(p)).play;
for(let i=0;i<3;i++){
 await p.setViewportSize({width:1080,height:740});await p.waitForTimeout(900);s=await st(p);
 ok('turn '+i+' sideways: full, synth open, sound shut',!s.phone&&/synth:open/.test(s.fold)&&/sound:shut/.test(s.fold)&&/effects:shut/.test(s.fold)&&/record:shut/.test(s.fold)&&s.kb);
 ok('turn '+i+' sideways: button back, sequencer still on',s.btn&&s.play===playing&&/\bon\b/.test(s.play));
 ok('turn '+i+' bend wheel centred',await p.evaluate(()=>{const w=document.getElementById('bendWheel');return Math.abs(parseFloat(w.querySelector('i').style.top)-(w.clientHeight-12)/2)<2}));
 if(i===0)await p.screenshot({path:process.argv[3]+'/new-side.png'});
 await p.setViewportSize({width:810,height:1010});await p.waitForTimeout(900);s=await st(p);
 ok('turn '+i+' upright: Simple, sequencer still on',s.phone&&!s.btn&&s.kb&&s.play===playing);}
await p.screenshot({path:process.argv[3]+'/new-up.png'});ok('no page errors '+err.join('|'),!err.length);
const d=await open({viewport:{width:900,height:1200}});s=await st(d.p);ok('computer, tall window: still full',!s.phone&&s.btn);
const ph=await open({viewport:{width:390,height:844},hasTouch:true,userAgent:IPAD.replace(/iPad; CPU OS/,'iPhone; CPU iPhone OS'),screen:{width:390,height:844}});ok('iPhone: still phone view',(await st(ph.p)).phone);
await b.close();process.exit(bad?1:0)})();
