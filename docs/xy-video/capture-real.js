// Drives the REAL app (index.html) in an iPhone viewport: Tape Dub 13 demo, XY pad open, TILT on,
// fake deviceorientation readings (the same way tests/xy-morph.js does). Saves screen frames + tilt log + audio.
// node capture-real.js <outdir> <path/to/index.html>
const {chromium,devices}=require('playwright');const fs=require('fs');
const out=process.argv[2],html=process.argv[3];fs.mkdirSync(out+'/s',{recursive:true});
const DUR=+(process.env.DUR||14),clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),sm=x=>x*x*(3-2*x);
function tilt(t){const k=sm(clamp((t-1.2)/1.8,0,1));let r=Math.sin(t*1.9)*.65+Math.sin(t*3.7+1)*.28,p=Math.sin(t*1.3+.6)*.6+Math.sin(t*2.9)*.25;
 if(t>9){const q=sm(clamp((t-9)/1.5,0,1));p*=1-q;r*=1-q;} if(t>11){const q=sm(clamp((t-11)/1.2,0,1));r=Math.sin(t*7)*.9*q;p=0;}
 return [clamp(r*k,-1,1),clamp(p*k,-1,1)];}
(async()=>{
 const b=await chromium.launch({args:['--autoplay-policy=no-user-gesture-required']});
 const c=await b.newContext({...devices['iPhone 15'],viewport:{width:393,height:852},deviceScaleFactor:2});
 const p=await c.newPage();
 await p.addInitScript(()=>{ // tap the master output for an audio take
  const orig=AudioNode.prototype.connect; window.__tap=null;
  AudioNode.prototype.connect=function(d,...a){ try{ if(d&&d instanceof AudioDestinationNode){ const ctx=d.context; if(!window.__tap){ window.__tap=ctx.createMediaStreamDestination(); } orig.call(this,window.__tap); } }catch(e){} return orig.call(this,d,...a); };
 });
 p.on('pageerror',e=>console.log('ERR',e.message));
 await p.goto('file://'+html); await p.waitForTimeout(1500);
 await p.mouse.click(196,300); await p.waitForTimeout(900);   // a real tap starts the audio
 await p.evaluate(()=>{ const s=document.getElementById('start'); if(s)s.remove(); });   // never film the TAP TO START gate
 await p.evaluate(()=>{ window.DeviceOrientationEvent.requestPermission=async()=>'granted'; demoLoad('Tape Dub 13',true); });
 await p.waitForTimeout(600);
 await p.evaluate(()=>{ document.getElementById('xyBtn').click(); });
 await p.waitForTimeout(300);
 await p.evaluate(()=>{ document.getElementById('seqPlay').click(); }); await p.waitForTimeout(500);
 await p.evaluate(()=>{ setters.fc(1200); updCut(); setters.dMix(.5); updDelay(); xyRender(); });   // start mid-pad so tilting can go every way
 await p.evaluate(()=>{ const m=xyEl.querySelector('[data-a="tilt"]'); m.click(); });
 await p.waitForTimeout(150);
 await p.evaluate(()=>{ window.__fire=(beta,gamma)=>{ const e=new Event('deviceorientation'); Object.assign(e,{beta,gamma,alpha:0}); dispatchEvent(e); }; window.__fire(40,0);
   window.__rec=new MediaRecorder(window.__tap.stream,{mimeType:'audio/webm'}); window.__chunks=[]; window.__rec.ondataavailable=e=>window.__chunks.push(e.data); window.__rec.start(); });
 const cdp=await c.newCDPSession(p); const log=[]; let i=0, t0=null;
 cdp.on('Page.screencastFrame',async f=>{ if(t0===null)t0=f.metadata.timestamp; const t=f.metadata.timestamp-t0;
   fs.writeFileSync(out+'/s/'+String(i).padStart(5,'0')+'.jpg',Buffer.from(f.data,'base64')); log.push({i,t}); i++; try{await cdp.send('Page.screencastFrameAck',{sessionId:f.sessionId});}catch(e){} });
 await cdp.send('Page.startScreencast',{format:'jpeg',quality:92,maxWidth:786,maxHeight:1704,everyNthFrame:1});
 const ts=Date.now(); let n=0; const vals=[];
 while((Date.now()-ts)/1000<DUR){
  const t=(Date.now()-ts)/1000,[r,pp]=tilt(t);
  await p.evaluate(([r,pp])=>window.__fire(40-pp*25,r*25),[r,pp]); n++;
  vals.push({t:(Date.now()-ts)/1000,...await p.evaluate(()=>({fc:P.fc,dMix:P.dMix}))});
  await new Promise(r=>setTimeout(r,16));
 }
 await cdp.send('Page.stopScreencast');
 fs.writeFileSync(out+'/vals.json',JSON.stringify(vals));
 fs.writeFileSync(out+'/log.json',JSON.stringify(log));
 const b64=await p.evaluate(()=>new Promise(res=>{window.__rec.onstop=async()=>{const bl=new Blob(window.__chunks);const rd=new FileReader();rd.onload=()=>res(rd.result.split(',')[1]);rd.readAsDataURL(bl);};window.__rec.stop();}));
 fs.writeFileSync(out+'/audio.webm',Buffer.from(b64,'base64')); console.log('frames',i,'audio bytes',b64.length);
 await b.close();
})();
