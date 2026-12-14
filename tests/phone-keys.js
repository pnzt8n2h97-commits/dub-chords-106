// node tests/phone-keys.js "$PWD/index.html"   (also works on the plugin's UI/index.html)
// iPhone: black keys stay shorter than white ones upright and sideways, and the mixer's KEYS bar survives rotating.
const {webkit}=require('playwright');
(async()=>{ const b=await webkit.launch(); let ok=true;
 const c=await b.newContext({viewport:{width:393,height:759},hasTouch:true,isMobile:true,userAgent:'Mozilla/5.0 (iPhone; CPU iPhone OS 26_1 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148'});
 if(/UI[\/\\]index/.test(process.argv[2]))await c.addInitScript(()=>{ window.__JUCE__={initialisationData:{},backend:{addEventListener(){},removeEventListener(){},emitEvent(){}}}; });
 const p=await c.newPage(); const errs=[]; p.on('pageerror',e=>errs.push(e.message)); await p.goto('file://'+process.argv[2]); await p.waitForTimeout(2000);
 const chk=(n,v)=>{ console.log(v?'ok  ':'FAIL',n); ok=ok&&v; };
 const keys=()=>p.evaluate(()=>{ const h=s=>document.querySelector(s).getBoundingClientRect().height; return {w:h('#kbd .key:not(.black)'),k:h('#kbd .key.black'),bar:h('#mixKeys'),focus:document.documentElement.classList.contains('mixfocus')}; });
 await p.evaluate(()=>{ lp.layers.push({vol:1,mute:false,eq:[0,0,0]}); const d=fold.D.find(x=>x.id==='record'); if(!d.open)foldTap(d); recModeSet('loop',true); }); await p.waitForTimeout(600);
 for(const [n,w,h] of [['upright',393,759],['sideways',734,393],['upright again',393,759],['sideways small',667,343]]){
  await p.setViewportSize({width:w,height:h}); await p.waitForTimeout(900);
  let r=await keys(); chk(n+': mixer KEYS bar there, keyboard folded '+JSON.stringify(r),r.focus&&r.bar>0&&r.w===0);
  await p.tap('#mixKeys'); await p.waitForTimeout(500); r=await keys(); chk(n+': KEYS opens the keyboard, black/white '+(r.k/r.w).toFixed(2),r.w>0&&r.k/r.w>.5&&r.k/r.w<.7);
  if(process.argv[3])await p.screenshot({path:process.argv[3]+'-'+n.replace(/ /g,'-')+'.png'});
  await p.tap('#mixKeys'); await p.waitForTimeout(400); r=await keys(); chk(n+': KEYS folds it again',r.w===0);
 }
 await p.setViewportSize({width:393,height:759}); await p.waitForTimeout(900); await p.tap('#mixKeys'); await p.waitForTimeout(500);
 { const r=await p.evaluate(()=>{ const k=document.getElementById('kbd'); k.scrollLeft=99999; return {n:keyEls.length,sw:k.scrollWidth,cw:k.clientWidth,sl:k.scrollLeft}; }); chk('upright: all 37 keys, the strip swipes sideways (owner 14 Dec) '+JSON.stringify(r),r.n===37&&r.sw>r.cw*2&&r.sl>0); }
 chk('no page errors '+errs.join('|'),!errs.length); await b.close(); process.exit(ok?0:1); })();
