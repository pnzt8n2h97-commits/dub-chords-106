// Design mock screenshots (17 Nov 2026): the REAL app at 1728x1117 with CSS / a few DOM bits injected (nothing in index.html changes).
// node tests/mocks-17nov.js "$PWD/index.html" docs/mocks-17nov
const {chromium}=require('playwright'); const f='file://'+process.argv[2], out=process.argv[3];
const BASE=`
.fbar[data-d=synth]{position:relative;height:72px;padding:0 22px 0 30px!important;gap:18px!important;border-radius:8px!important;overflow:hidden;
  background:linear-gradient(180deg,#43464c 0%,#2d2f34 48%,#232529 100%)!important;border:1px solid #000!important;box-shadow:inset 0 1px 0 #ffffff33,inset 0 -1px 0 #0008,0 6px 18px #000a!important}
.fbar[data-d=synth]::before{content:"";position:absolute;left:0;top:0;bottom:0;width:8px;background:linear-gradient(#f2b632 0 25%,#e8672a 25% 50%,#d6372f 50% 75%,#2f7fc1 75%)}
.fbar[data-d=synth] b{font:italic 900 30px/1 "Helvetica Neue",Arial,sans-serif!important;letter-spacing:.12em!important;color:#fff;text-shadow:0 2px 0 #000,0 0 18px #f2b63255}
.fbar[data-d=synth] .fsum{font-size:12px!important;letter-spacing:.2em!important;color:#aab!important;flex:1}
.fbar[data-d=synth] .ftri{font-size:18px}
.fbar[data-d=synth] .fled{width:16px!important;height:16px!important}
.fbar[data-d=synth].on .fled{background:radial-gradient(#fff,#f2b632 40%,#e8672a)!important;box-shadow:0 0 14px 3px #f2b632aa,0 0 2px #fff!important}
/* faders: thicker rail, bigger cap, bigger numbers */
.vs input{width:140px!important;height:44px!important}
.vs input::-webkit-slider-runnable-track{height:12px!important;border-radius:6px!important;box-shadow:inset 0 2px 4px #000,0 0 0 1px #000,0 1px 0 #ffffff22!important}
.vs input::-webkit-slider-thumb{width:26px!important;height:46px!important;margin-top:-17px!important;border-radius:5px!important;box-shadow:0 3px 6px #000b,inset 0 0 0 1px #ffffff40!important}
`;
const GFX=`
.fbar[data-d=synth] canvas.mini{height:52px;width:150px;flex:none;border-radius:6px;background:#0b1013;box-shadow:inset 0 1px 4px #000,0 0 0 1px #1f2a2f}
`;
const GFXJS=()=>{ const b=document.querySelector('.fbar[data-d=synth]'); const sum=b.querySelector('.fsum'); const mk=(draw)=>{ const c=document.createElement('canvas'); c.className='mini'; c.width=300; c.height=104; const x=c.getContext('2d'); x.lineWidth=3; x.lineJoin='round'; draw(x,300,104); sum.after(c); return c; };
  const L=(x,col,pts)=>{ x.strokeStyle=col; x.shadowColor=col; x.shadowBlur=8; x.beginPath(); pts.forEach((p,i)=>i?x.lineTo(p[0],p[1]):x.moveTo(p[0],p[1])); x.stroke(); };
  const cs=[]; // order after .fsum: reversed insert, so build envelope, filter, wave last->first
  cs.push(mk((x,w,h)=>{ L(x,'#e8672a',[[10,h-12],[50,14],[100,40],[210,50],[290,h-12]]); }));      // envelope
  cs.push(mk((x,w,h)=>{ const p=[]; for(let i=0;i<=280;i++){ const t=i/280; p.push([10+i, h-14-(Math.min(1,1/Math.sqrt(1+Math.pow(t*2.4,6)))*(h-34))*(1+.35*Math.exp(-Math.pow((t-.41)*9,2)))*.85]); } L(x,'#4fe3d6',p); }));      // filter curve
  cs.push(mk((x,w,h)=>{ const p=[]; for(let i=0;i<=280;i++){ const ph=(i/280*3)%1; p.push([10+i, 14+ph*(h-28)]); } L(x,'#f2b632',p); }));      // wave
};
const S=(n)=>`${out}/${n}.png`;
(async()=>{ const b=await chromium.launch(); const c=await b.newContext({viewport:{width:1728,height:1117},deviceScaleFactor:2}); const p=await c.newPage();
 const prep=async(css,js,onlySynth)=>{ await p.goto(f+'?phone=0'); await p.waitForTimeout(800); await p.mouse.click(800,500); await p.waitForTimeout(900); await p.addStyleTag({content:'#start{display:none!important}'+css}); await p.evaluate(()=>{ try{demoLoad('Tape Dub 13',true);}catch(e){} });
   await p.waitForTimeout(1200); await p.evaluate(()=>{ fold.D.filter(d=>(d.bar||d.btn)&&(d.bar||d.btn).offsetParent).forEach(d=>foldSet(d,d.id==='synth')); foldRefit(); scrollTo(0,0); }); if(js)await p.evaluate(js); await p.waitForTimeout(600); };
 // today: synth open, whole page + first screen
 await prep('',null); await p.screenshot({path:S('0-today-synth-open-screen')});
 // A: faceplate header + thicker faders (no graphics)
 await prep(BASE,null); await p.screenshot({path:S('A-faceplate-screen')}); await p.screenshot({path:S('A-faceplate-fullpage'),fullPage:true});
 await p.evaluate(()=>{ fold.D.forEach(d=>d.id==='synth'&&foldSet(d,false)); foldRefit(); scrollTo(0,0); }); await p.waitForTimeout(400); await p.screenshot({path:S('A-faceplate-folded-header'),clip:{x:0,y:300,width:1728,height:500}});
 // B: A + live-style graphics in the header
 await prep(BASE+GFX,GFXJS); await p.screenshot({path:S('B-faceplate-graphics-screen')});
 await p.evaluate(()=>{ fold.D.forEach(d=>d.id==='synth'&&foldSet(d,false)); foldRefit(); scrollTo(0,0); }); await p.waitForTimeout(400); await p.screenshot({path:S('B-faceplate-graphics-folded-header'),clip:{x:0,y:300,width:1728,height:500}});
 // C: synth-first: the keyboard goes into a slide-up drawer (here: closed, only its handle is pinned), so the first synth row sits on the first screen
 await prep(BASE+GFX+`.kbrow{display:none!important} body::after{content:"▲  KEYS   (slide-up keyboard)";position:fixed;left:50%;bottom:0;transform:translateX(-50%);padding:10px 36px;background:linear-gradient(#3a3d42,#26282c);border:1px solid #000;border-bottom:0;border-radius:10px 10px 0 0;color:#fff;font:700 14px "Helvetica Neue",Arial;letter-spacing:.24em;box-shadow:0 -4px 16px #000a;z-index:50}`,GFXJS);
 await p.screenshot({path:S('C-synth-first-screen')});
 await b.close(); })();
