// MOCK-UPS ONLY (17 Nov 2026): "everything folds except SYNTH, SYNTH always shows, the keyboard shows if there is room, thicker faders", every non-phone size.
// The real app with CSS / a few calls injected in the browser; index.html is NOT changed. node tests/mocks-fold-all-17nov.js "$PWD/index.html" docs/mocks-17nov/fold-all
const {chromium,devices}=require('playwright'); const f='file://'+process.argv[2], out=process.argv[3];
const V=(n,w,h,d,extra)=>[n,{viewport:{width:w,height:h},deviceScaleFactor:d,...(extra||{})}];
const SIZES=[V('1280x800-laptop13',1280,800,2),V('1366x768-laptop',1366,768,2),V('1440x900',1440,900,2),V('1512x982-mbp14',1512,982,2),V('1728x1117-mbp16',1728,1117,2),V('1920x1080',1920,1080,2),V('2560x1440',2560,1440,1),V('3440x1440-ultrawide',3440,1440,1),V('3840x2160-4k',3840,2160,1),
 V('ipad-portrait-1024x1366',1024,1366,2,{hasTouch:true,isMobile:true}),V('ipad-landscape-1366x1024',1366,1024,2,{hasTouch:true,isMobile:true})];
const CSS=`.fbar[data-d=synth]{display:none!important}
.vs input{width:140px!important;height:44px!important}
.vs input::-webkit-slider-runnable-track{height:12px!important;border-radius:6px!important;box-shadow:inset 0 2px 4px #000,0 0 0 1px #000,0 1px 0 #ffffff22!important}
.vs input::-webkit-slider-thumb{width:26px!important;height:46px!important;margin-top:-17px!important;border-radius:5px!important;box-shadow:0 3px 6px #000b,inset 0 0 0 1px #ffffff40!important}`;
const HANDLE=`.kbrow{display:none!important} body::after{content:"▲  KEYS  (slide-up keyboard)";position:fixed;left:50%;bottom:0;transform:translateX(-50%);padding:10px 36px;background:linear-gradient(#3a3d42,#26282c);border:1px solid #000;border-bottom:0;border-radius:10px 10px 0 0;color:#fff;font:700 14px "Helvetica Neue",Arial;letter-spacing:.24em;box-shadow:0 -4px 16px #000a;z-index:50}`;
(async()=>{ const b=await chromium.launch(); const rep=[];
for(const [name,o] of SIZES){ const c=await b.newContext(o); await c.addInitScript(()=>{ try{localStorage.setItem('dubChords106.wide','0');}catch(e){} }); const p=await c.newPage();
  await p.goto(f+'?phone=0'); await p.waitForTimeout(900); await p.mouse.click(4,4); await p.waitForTimeout(900);
  await p.addStyleTag({content:'#start{display:none!important}'+CSS}); await p.evaluate(()=>{ try{demoLoad('Tape Dub 13',true);}catch(e){} }); await p.waitForTimeout(1500);
  const r=await p.evaluate(async()=>{ const H=innerHeight, VW=viewW();
    fold.D.filter(d=>!d.phoneOnly).forEach(d=>foldSet(d,d.id==='synth')); foldRefit(); scrollTo(0,0);
    const kb=()=>document.querySelector('.kbrow').getBoundingClientRect().bottom+scrollY, big=!PHONE&&bigK(VW)>0;
    let scale=null, kbShown=kb()<=H+1;
    if(big){ const top=Math.min(2,VW/1920), cand=[2,1.8,1.6,1.45,1.3,1.2,1.1,1].filter(x=>x<=top+.001); if(!cand.length||cand[0]<top-.001)cand.unshift(top);
      kbShown=false; for(const S of cand){ bigSOver=S; lockWidth(); foldRefit(); if(kb()<=H+1){ scale=S; kbShown=true; break; } }
      if(!kbShown){ document.querySelector('.kbrow').style.display='none'; for(const S of cand){ bigSOver=S; lockWidth(); foldRefit(); if(document.documentElement.scrollHeight<=H+1){ scale=S; break; } } if(scale==null){ scale=cand[cand.length-1]; bigSOver=scale; lockWidth(); foldRefit(); } document.querySelector('.kbrow').style.display=''; } }
    return {scale,kbShown,pageH:document.documentElement.scrollHeight,H,big}; });
  if(!r.kbShown){ await p.addStyleTag({content:HANDLE}); await p.evaluate(()=>{ foldRefit(); scrollTo(0,0); }); }
  await p.waitForTimeout(500); const pageH=await p.evaluate(()=>document.documentElement.scrollHeight); r.pageH=pageH;
  await p.screenshot({path:`${out}/${name}.png`}); if(pageH>r.H+4)await p.screenshot({path:`${out}/${name}__fullpage.png`,fullPage:true});
  console.log(name,JSON.stringify(r)); rep.push([name,r]); await c.close(); }
require('fs').writeFileSync(out+'/report.json',JSON.stringify(rep,null,1)); await b.close(); })();
