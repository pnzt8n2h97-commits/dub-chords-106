// GENERAL DEMO capture: the REAL app (iPhone viewport), Tape Dub 13 playing, a tour: pattern -> sound -> effects -> XY pad with TILT.
// node capture-general.js <outdir> <path/to/index.html>   (writes s/*.jpg screencast frames, log.json, vals.json, audio.webm)
const {chromium,devices}=require('playwright');const fs=require('fs');
const out=process.argv[2],html=process.argv[3];fs.mkdirSync(out+'/s',{recursive:true});
const DUR=32,T_XY=22,clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),sm=x=>x*x*(3-2*x);
function tilt(u){const t=u;const k=sm(clamp((t-1)/1.6,0,1));let r=Math.sin(t*1.9)*.65+Math.sin(t*3.7+1)*.28,p=Math.sin(t*1.3+.6)*.6+Math.sin(t*2.9)*.25;
 if(t>6.5){const q=sm(clamp((t-6.5)/1.2,0,1));p*=1-q;r*=1-q;} if(t>8){const q=sm(clamp((t-8)/1,0,1));r=Math.sin(t*7)*.9*q;p=0;}
 return [clamp(r*k,-1,1),clamp(p*k,-1,1)];}
(async()=>{
 const b=await chromium.launch({args:['--autoplay-policy=no-user-gesture-required']});
 const c=await b.newContext({...devices['iPhone 15'],viewport:{width:393,height:852},deviceScaleFactor:2});
 const p=await c.newPage();
 await p.addInitScript(()=>{const orig=AudioNode.prototype.connect;window.__tap=null;
  AudioNode.prototype.connect=function(d,...a){try{if(d&&d instanceof AudioDestinationNode){const ctx=d.context;if(!window.__tap)window.__tap=ctx.createMediaStreamDestination();orig.call(this,window.__tap);}}catch(e){}return orig.call(this,d,...a);};});
 p.on('pageerror',e=>console.log('ERR',e.message));
 await p.goto('file://'+html);await p.waitForTimeout(1500);
 await p.mouse.click(196,300);await p.waitForTimeout(900);
 await p.evaluate(DEMO=>{const s=document.getElementById('start');if(s)s.remove();window.DeviceOrientationEvent.requestPermission=async()=>'granted';demoLoad(DEMO,true);
   window.__fire=(beta,gamma)=>{const e=new Event('deviceorientation');Object.assign(e,{beta,gamma,alpha:0});dispatchEvent(e);};
   window.__scroll=(to,ms)=>{const a=scrollY,t0=performance.now();const f=n=>{const q=Math.min(1,(n-t0)/ms),e=q*q*(3-2*q);scrollTo(0,a+(to-a)*e);if(q<1)requestAnimationFrame(f);};requestAnimationFrame(f);};
   window.__fold=(d)=>{const b=document.querySelector('.fbar[data-d='+d+']');if(b)b.click();};},process.env.DEMO_NAME||'Tape Dub 13');
 await p.waitForTimeout(500);
 await p.evaluate(()=>document.getElementById('seqPlay').click());await p.waitForTimeout(400);
 await p.evaluate(()=>{window.__rec=new MediaRecorder(window.__tap.stream,{mimeType:'audio/webm'});window.__chunks=[];window.__rec.ondataavailable=e=>window.__chunks.push(e.data);window.__rec.start();});
 const cdp=await c.newCDPSession(p);const log=[];let i=0,t0=null;
 cdp.on('Page.screencastFrame',async f=>{if(t0===null)t0=f.metadata.timestamp;fs.writeFileSync(out+'/s/'+String(i).padStart(5,'0')+'.jpg',Buffer.from(f.data,'base64'));log.push({i,t:f.metadata.timestamp-t0});i++;try{await cdp.send('Page.screencastFrameAck',{sessionId:f.sessionId});}catch(e){}});
 await cdp.send('Page.startScreencast',{format:'jpeg',quality:92,maxWidth:786,maxHeight:1704,everyNthFrame:1});
 const ts=Date.now(),vals=[],done=new Set();
 const at=async(t,name,fn)=>{if((Date.now()-ts)/1000>=t&&!done.has(name)){done.add(name);await p.evaluate(fn);}};
 while((Date.now()-ts)/1000<DUR){
  const t=(Date.now()-ts)/1000;
  await at(3.5,'pat',()=>__fold('pat'));
  await at(3.5,'pat2',()=>{const f=document.querySelector('.fpat');if(f)f.click();});
  await at(8,'patc',()=>{const f=document.querySelector('.fpat');if(f)f.click();});
  await at(9,'s1',()=>__scroll(340,1500));
  await at(10.8,'snd',()=>__fold('sound'));
  await at(12.5,'s2',()=>__scroll(700,2200));
  await at(16,'s3',()=>__scroll(0,1500));
  await at(17.8,'dly',()=>dStyleSet('Dub techno'));
  await at(19.4,'rev',()=>rStyleSet('Big hall'));
  await at(T_XY-.4,'xy',()=>{__fold('sound');setters.fc(1200);updCut();setters.dMix(.5);updDelay();document.getElementById('xyBtn').click();});
  await at(T_XY,'tilt',()=>{xyEl.querySelector('[data-a="tilt"]').click();__fire(40,0);});
  if(t>=T_XY+.2){const [r,pp]=tilt(t-T_XY);await p.evaluate(([r,pp])=>__fire(40-pp*25,r*25),[r,pp]);}
  vals.push({t:(Date.now()-ts)/1000,...await p.evaluate(()=>({fc:P.fc,dMix:P.dMix}))});
  await new Promise(r=>setTimeout(r,16));
 }
 await cdp.send('Page.stopScreencast');
 fs.writeFileSync(out+'/vals.json',JSON.stringify(vals));fs.writeFileSync(out+'/log.json',JSON.stringify(log));
 const b64=await p.evaluate(()=>new Promise(res=>{window.__rec.onstop=()=>{const rd=new FileReader();rd.onload=()=>res(rd.result.split(',')[1]);rd.readAsDataURL(new Blob(window.__chunks));};window.__rec.stop();}));
 fs.writeFileSync(out+'/audio.webm',Buffer.from(b64,'base64'));console.log('frames',i);
 await b.close();})();
