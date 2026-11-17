// DESKTOP GENERAL DEMO capture: the REAL app, Full view 1440x900, Tape Dub 13 playing: EFFECTS (echo + reverb styles) -> SYNTH -> PATTERN -> XY pad dragged with the mouse.
// node capture-desktop.js <outdir> <path/to/index.html>
const {chromium}=require('playwright');const fs=require('fs');
const out=process.argv[2],html=process.argv[3];fs.mkdirSync(out+'/s',{recursive:true});
const DUR=32,T_XY=21;
(async()=>{
 const b=await chromium.launch({args:['--autoplay-policy=no-user-gesture-required']});
 const p=await b.newPage({viewport:{width:1680,height:1300}});
 await p.addInitScript(()=>{const orig=AudioNode.prototype.connect;window.__tap=null;
  AudioNode.prototype.connect=function(d,...a){try{if(d&&d instanceof AudioDestinationNode){const ctx=d.context;if(!window.__tap)window.__tap=ctx.createMediaStreamDestination();orig.call(this,window.__tap);}}catch(e){}return orig.call(this,d,...a);};});
 p.on('pageerror',e=>console.log('ERR',e.message));
 await p.goto('file://'+html+'?phone=0');await p.waitForTimeout(1500);
 await p.mouse.click(700,450);await p.waitForTimeout(900);
 await p.evaluate(()=>{const s=document.getElementById('start');if(s)s.remove();demoLoad('Tape Dub 13',true);
   const c=document.createElement('div');c.id='fakecur';c.style.cssText='position:fixed;z-index:99999;width:26px;height:26px;margin:-13px 0 0 -13px;border-radius:50%;border:3px solid #e9e9e4;background:#e8672a99;box-shadow:0 0 14px #e8672a;pointer-events:none;display:none;left:0;top:0';document.body.appendChild(c);
   addEventListener('mousemove',e=>{c.style.display='block';c.style.left=(e.clientX/.84)+'px';c.style.top=(e.clientY/.84)+'px';   /* page zoom .84 scales fixed positions too */},true);
   window.__scroll=(to,ms)=>{const a=scrollY,t0=performance.now();const f=n=>{const q=Math.min(1,(n-t0)/ms),e=q*q*(3-2*q);scrollTo(0,a+(to-a)*e);if(q<1)requestAnimationFrame(f);};requestAnimationFrame(f);};
   window.__fake=(t,list)=>{list.forEach(([k,lo,hi,sp,ph])=>{const c=ctl[k];if(!c||!c.r)return;const fr=.5+.5*Math.sin(t*sp+ph),mn=+c.r.min,mx=+c.r.max;const v=(lo<=1&&hi<=1&&k==='fc')?mn+(mx-mn)*(lo+(hi-lo)*fr):lo+(hi-lo)*fr;c.r.value=v;c.r.dispatchEvent(new Event('input',{bubbles:true}));});};   // FAKE IT: sweep the real sliders so the panels look alive
   window.__fold=d=>{const b=document.querySelector('.fbar[data-d='+d+']');if(b)b.click();};
   window.__to=d=>{const b=document.querySelector('.fbar[data-d='+d+']');if(b)__scroll(Math.max(0,scrollY+b.getBoundingClientRect().top-90),1400);};});
 await p.evaluate(()=>{document.documentElement.style.zoom='.84';window.dispatchEvent(new Event('resize'));});   // page zoom so the whole synth fits the frame
 await p.waitForTimeout(700);
 await p.evaluate(()=>document.getElementById('seqPlay').click());await p.waitForTimeout(400);
 await p.evaluate(()=>{window.__rec=new MediaRecorder(window.__tap.stream,{mimeType:'audio/webm'});window.__chunks=[];window.__rec.ondataavailable=e=>window.__chunks.push(e.data);window.__rec.start();});
 const cdp=await (await b.contexts()[0]).newCDPSession(p);const log=[];let i=0,t0=null;
 cdp.on('Page.screencastFrame',async f=>{if(t0===null)t0=f.metadata.timestamp;fs.writeFileSync(out+'/s/'+String(i).padStart(5,'0')+'.jpg',Buffer.from(f.data,'base64'));log.push({i,t:f.metadata.timestamp-t0});i++;try{await cdp.send('Page.screencastFrameAck',{sessionId:f.sessionId});}catch(e){}});
 await cdp.send('Page.startScreencast',{format:'jpeg',quality:92,maxWidth:1680,maxHeight:1300,everyNthFrame:1});
 const ts=Date.now(),vals=[],done=new Set();let pad=null,down=false;
 const at=async(t,name,fn)=>{if((Date.now()-ts)/1000>=t&&!done.has(name)){done.add(name);await p.evaluate(fn);}};
 while((Date.now()-ts)/1000<DUR){
  const t=(Date.now()-ts)/1000;
  await at(.4,'syn',()=>__fold('synth'));                                                                                  // SYNTH is unfolded for the whole video
  await at(3,'fx',()=>{__fold('effects');setTimeout(()=>__scroll(Math.max(0,scrollY+document.querySelector('.fbar[data-d=effects]').getBoundingClientRect().top-420),1400),150);});   // effects come up UNDER the synth's lower half
  await at(6.5,'dly',()=>dStyleSet('Dub techno'));
  await at(8.5,'rev',()=>rStyleSet('Big hall'));
  await at(11,'fx2',()=>{__fold('effects');__scroll(0,1200);});
  await at(17.5,'pat',()=>{const f=document.querySelector('.fpat')||[...document.querySelectorAll('button')].find(b=>/^PATTERN/.test(b.textContent));if(f)f.click();});
  await at(20.2,'patc',()=>{const f=document.querySelector('.fpat')||[...document.querySelectorAll('button')].find(b=>/^PATTERN/.test(b.textContent));if(f)f.click();setters.fc(1200);updCut();setters.dMix(.5);updDelay();});
  await at(T_XY,'xy',()=>document.getElementById('xyBtn').click());
  if(t>=T_XY+.8){
   if(!pad){pad=await p.evaluate(()=>{const r=document.getElementById('xyPad').getBoundingClientRect();return{x:r.left,y:r.top,w:r.width,h:r.height};});}
   const u=t-T_XY-.8,fx=u>9?0.94:.5+.4*Math.sin(u*1.1)*Math.cos(u*.37),fy=.5+.38*Math.sin(u*1.7+.5);
   const px=pad.x+Math.max(.04,Math.min(.97,fx))*pad.w,py=pad.y+Math.max(.04,Math.min(.96,fy))*pad.h;
   await p.mouse.move(px,py);if(!down){await p.mouse.down();down=true;}
  }
  if(t>=3.6&&t<11)await p.evaluate(t=>__fake(t,[['chRate',.6,2,1.3,0],['dFb',.4,.85,1.7,1],['dMix',.15,.7,1.1,2],['rMix',.2,.6,.9,0]]),t);          // EFFECTS scene
  if(t>=.8)await p.evaluate(t=>__fake(t,[['pw',.2,.8,1.8,0],['fq',1.5,12,1.4,1],['lfoR',.3,3,1.6,2],['famt',.5,3,1.1,3]]),t);                   // SYNTH always alive
  if(t>=.8&&t<20)await p.evaluate(t=>__fake(t,[['fc',.3,.75,1.2,0]]),t);                                                                      // cutoff sweeps until the XY pad takes it over
  vals.push({t:(Date.now()-ts)/1000,...await p.evaluate(()=>({fc:P.fc,dMix:P.dMix}))});
  await new Promise(r=>setTimeout(r,16));
 }
 if(down)await p.mouse.up();
 await cdp.send('Page.stopScreencast');
 fs.writeFileSync(out+'/vals.json',JSON.stringify(vals));fs.writeFileSync(out+'/log.json',JSON.stringify(log));
 const b64=await p.evaluate(()=>new Promise(res=>{window.__rec.onstop=()=>{const rd=new FileReader();rd.onload=()=>res(rd.result.split(',')[1]);rd.readAsDataURL(new Blob(window.__chunks));};window.__rec.stop();}));
 fs.writeFileSync(out+'/audio.webm',Buffer.from(b64,'base64'));console.log('frames',i);
 await b.close();})();
