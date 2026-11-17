// AUDIO-MASTER CAPTURE. Records the REAL app + its exact audio (PCM tapped from the master output, saved as WAV) and times every scene change on the BAR GRID of the take.
// node capture-take.js <xy|phone|mac|wide> <outdir> <path/to/index.html> [demo name]
// t = 0 is the first chord of the take (measured from the PCM, not guessed). 1 bar = 60/124*4 s. Output: s/*.jpg, log.json, vals.json, meta.json, audio.wav (24-bit, onset .. total)
const {chromium,devices}=require('playwright');const fs=require('fs');const {execFileSync}=require('child_process');
const [,,KIND,out,html,DEMO0]=process.argv;const DEMO=DEMO0||'Tape Dub 13';fs.mkdirSync(out+'/s',{recursive:true});
const BAR=60/124*4,HB=BAR/2,SN=x=>Math.round(x/HB)*HB,BARS={xy:12,phone:20,mac:20,wide:20}[KIND],TOTAL=BARS*BAR,IN=2*BAR;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),sm=x=>x*x*(3-2*x);
function tilt(t){const k=sm(clamp((t-1)/1.6,0,1));let r=Math.sin(t*1.9)*.65+Math.sin(t*3.7+1)*.28,p=Math.sin(t*1.3+.6)*.6+Math.sin(t*2.9)*.25;
 const E=KIND==='xy'?TOTAL-IN-4.5:TOTAL-SN(22)-4.5; if(t>E){const q=sm(clamp((t-E)/1.2,0,1));p*=1-q;r*=1-q;} if(t>E+1.5){const q=sm(clamp((t-E-1.5)/1,0,1));r=Math.sin(t*7)*.9*q;p=0;}
 return [clamp(r*k,-1,1),clamp(p*k,-1,1)];}
function tapInit(){const orig=AudioNode.prototype.connect;const P=window.__pcm={L:[],R:[],blocks:[],sr:0,sp:null,onsetPerf:null,onsetSample:null,n:0,rec:false,origin:performance.timeOrigin};
 AudioNode.prototype.connect=function(d,...a){try{if(d&&d instanceof AudioDestinationNode){const ctx=d.context;if(!P.sp){const sp=ctx.createScriptProcessor(2048,2,2);P.sp=sp;P.sr=ctx.sampleRate;const z=ctx.createGain();z.gain.value=0;sp.connect(z);orig.call(z,ctx.destination);
   sp.onaudioprocess=e=>{if(!P.rec)return;const l=e.inputBuffer.getChannelData(0),r=e.inputBuffer.getChannelData(1),ts=ctx.getOutputTimestamp(),perf=ts.performanceTime+(e.playbackTime-ts.contextTime)*1000;
    P.L.push(new Float32Array(l));P.R.push(new Float32Array(r));
    if(P.onsetPerf===null){for(let i=0;i<l.length;i++){if(Math.abs(l[i])>.01||Math.abs(r[i])>.01){P.onsetPerf=perf+i/P.sr*1000;P.onsetSample=P.n+i;break;}}}
    P.n+=l.length;};}
   orig.call(this,P.sp);}}catch(e){}return orig.call(this,d,...a);};}
(async()=>{
 const b=await chromium.launch({args:['--autoplay-policy=no-user-gesture-required']});
 const cfg={xy:{...devices['iPhone 15'],viewport:{width:393,height:852},deviceScaleFactor:2},phone:{...devices['iPhone 15'],viewport:{width:393,height:852},deviceScaleFactor:2},
  mac:{viewport:{width:1728,height:1117},deviceScaleFactor:1},wide:{viewport:{width:3840,height:2160},deviceScaleFactor:.5}}[KIND];
 const ctx=await b.newContext(cfg);const p=await ctx.newPage();await p.addInitScript(tapInit);
 p.on('pageerror',e=>console.log('ERR',e.message));
 await p.goto('file://'+html+(KIND==='phone'||KIND==='xy'?'':'?phone=0'));await p.waitForTimeout(1500);
 await p.mouse.click(196,300);await p.waitForTimeout(900);
 await p.evaluate(DEMO=>{const s=document.getElementById('start');if(s)s.remove();window.DeviceOrientationEvent.requestPermission=async()=>'granted';demoLoad(DEMO,true);
   window.__fire=(beta,gamma)=>{const e=new Event('deviceorientation');Object.assign(e,{beta,gamma,alpha:0});dispatchEvent(e);};
   window.__scroll=(to,ms)=>{const a=scrollY,t0=performance.now();const f=n=>{const q=Math.min(1,(n-t0)/ms),e=q*q*(3-2*q);scrollTo(0,a+(to-a)*e);if(q<1)requestAnimationFrame(f);};requestAnimationFrame(f);};
   window.__fold=d=>{const b=document.querySelector('.fbar[data-d='+d+']');if(b)b.click();};
   window.__to=d=>{const b=document.querySelector('.fbar[data-d='+d+']');if(b)__scroll(Math.max(0,scrollY+b.getBoundingClientRect().top-90),1400);};
   window.__fake=(t,list)=>{list.forEach(([k,lo,hi,sp,ph])=>{const c=ctl[k];if(!c||!c.r)return;const fr=.5+.5*Math.sin(t*sp+ph),mn=+c.r.min,mx=+c.r.max;const v=(k==='fc')?mn+(mx-mn)*(lo+(hi-lo)*fr):lo+(hi-lo)*fr;c.r.value=v;c.r.dispatchEvent(new Event('input',{bubbles:true}));});};
   const c=document.createElement('div');c.id='fakecur';const sz=innerWidth>2000?52:26;c.style.cssText='position:fixed;z-index:99999;width:'+sz+'px;height:'+sz+'px;margin:-'+sz/2+'px 0 0 -'+sz/2+'px;border-radius:50%;border:'+sz/8+'px solid #e9e9e4;background:#e8672a99;box-shadow:0 0 14px #e8672a;pointer-events:none;display:none;left:0;top:0';document.body.appendChild(c);
   addEventListener('mousemove',e=>{c.style.display='block';c.style.left=e.clientX+'px';c.style.top=e.clientY+'px';},true);},DEMO);
 if(KIND==='wide')await p.evaluate(()=>wideSet(true));
 await p.evaluate(()=>{const st=document.createElement('style');st.textContent='.kbrow{display:none!important}';document.head.appendChild(st);window.dispatchEvent(new Event('resize'));});   // OWNER RULE (17 Nov): the keyboard is folded away in every view, the videos show the app, not the keys
 if(KIND==='xy')await p.evaluate(()=>{setters.fc(1200);updCut();setters.dMix(.5);updDelay();document.getElementById('xyBtn').click();});
 await p.waitForTimeout(700);
 const cdp=await ctx.newCDPSession(p);const log=[];let i=0,epoch0=null;
 cdp.on('Page.screencastFrame',async f=>{if(epoch0===null)epoch0=f.metadata.timestamp;fs.writeFileSync(out+'/s/'+String(i).padStart(5,'0')+'.jpg',Buffer.from(f.data,'base64'));log.push({i,t:f.metadata.timestamp-epoch0});i++;try{await cdp.send('Page.screencastFrameAck',{sessionId:f.sessionId});}catch(e){}});
 const SW=KIND==='wide'?1920:KIND==='mac'?1728:786,SH=KIND==='wide'?1080:KIND==='mac'?1117:1704;
 await cdp.send('Page.startScreencast',{format:'jpeg',quality:92,maxWidth:SW,maxHeight:SH,everyNthFrame:1});
 await p.evaluate(()=>{__pcm.rec=true;});
 const ts=Date.now()/1000,vals=[],done=new Set();let onset=null,pad=null,down=false,it=0,played=false;
 const at=async(t,name,fn)=>{if(tt>=SN(t)&&!done.has(name)){done.add(name);await p.evaluate(fn);}};let tt=-1;
 const TXY=SN(22), MXY=SN(21);
 while(true){
  const now=Date.now()/1000;
  if(!played&&now-ts>.4){played=true;await p.evaluate(()=>document.getElementById('seqPlay').click());}
  if(onset===null&&played){const o=await p.evaluate(()=>__pcm.onsetPerf===null?null:[__pcm.onsetPerf,__pcm.origin]);if(o)onset=(o[1]+o[0])/1000;}
  tt=onset===null?-1:now-onset;
  if(tt>=TOTAL+.3)break; if(now-ts>20&&onset===null){console.log('NO AUDIO ONSET');break;}
  it++;
  if(tt>=0){
   if(KIND==='phone'){
    await at(3.5,'pat',()=>{__fold('pat');const f=document.querySelector('.fpat');if(f)f.click();});
    await at(8,'patc',()=>{const f=document.querySelector('.fpat');if(f)f.click();});
    await at(9,'s1',()=>__scroll(340,1500));await at(10.8,'snd',()=>__fold('sound'));await at(12.5,'s2',()=>__scroll(700,2200));await at(16,'s3',()=>__scroll(0,1500));
    await at(17.8,'dly',()=>dStyleSet('Dub techno'));await at(19.4,'rev',()=>rStyleSet('Big hall'));
    await at(21.6,'xy',()=>{__fold('sound');setters.fc(1200);updCut();setters.dMix(.5);updDelay();document.getElementById('xyBtn').click();});
    await at(22,'tilt',()=>{xyEl.querySelector('[data-a="tilt"]').click();__fire(40,0);});
    if(tt>=TXY+.2){const [r,pp]=tilt(tt-TXY);await p.evaluate(([r,pp])=>__fire(40-pp*25,r*25),[r,pp]);}
   }
   if(KIND==='xy'){
    await at(IN/1+0,'tilt',()=>{xyEl.querySelector('[data-a="tilt"]').click();__fire(40,0);});
    if(tt>=IN+.2){const [r,pp]=tilt(tt-IN);await p.evaluate(([r,pp])=>__fire(40-pp*25,r*25),[r,pp]);}
   }
   if(KIND==='mac'){
    await at(3,'fx',()=>{__fold('effects');setTimeout(()=>__to('effects'),150);});await at(6.5,'dly',()=>dStyleSet('Dub techno'));await at(8.5,'rev',()=>rStyleSet('Big hall'));
    await at(11,'fx2',()=>{__fold('effects');__fold('synth');setTimeout(()=>__to('synth'),150);});await at(15.5,'sy2',()=>{__fold('synth');__scroll(0,1000);});
    await at(17.5,'pat',()=>{const f=[...document.querySelectorAll('button')].find(b=>/^PATTERN/.test(b.textContent));if(f)f.click();});
    await at(20.2,'xset',()=>{const f=[...document.querySelectorAll('button')].find(b=>/^PATTERN/.test(b.textContent));if(f)f.click();setters.fc(1200);updCut();setters.dMix(.5);updDelay();});
    await at(21,'xy',()=>document.getElementById('xyBtn').click());
    if(tt>=SN(3.6)&&tt<SN(11))await p.evaluate(t=>__fake(t,[['chRate',.6,2,1.3,0],['dFb',.4,.85,1.7,1],['dMix',.15,.7,1.1,2],['rMix',.2,.6,.9,0]]),tt);
    if(tt>=SN(11.6)&&tt<SN(15.5))await p.evaluate(t=>__fake(t,[['pw',.2,.8,1.8,0],['fq',1.5,12,1.4,1],['fc',.3,.75,1.2,0],['lfoR',.3,3,1.6,2],['famt',.5,3,1.1,3]]),tt);
   }
   if(KIND==='wide'){
    await at(6.5,'dly',()=>dStyleSet('Dub techno'));await at(8.5,'rev',()=>rStyleSet('Big hall'));await at(20.2,'xset',()=>{setters.fc(1200);updCut();setters.dMix(.5);updDelay();});await at(21,'xy',()=>document.getElementById('xyBtn').click());
    if(it%4===0)await p.evaluate(t=>__fake(t,[['chRate',.6,2,1.3,0],['dFb',.4,.85,1.7,1],['rMix',.2,.6,.9,0],['pw',.2,.8,1.8,0],['fq',1.5,12,1.4,1],['lfoR',.3,3,1.6,2],['famt',.5,3,1.1,3]]),tt);
    if(it%4===1&&tt<SN(20.2))await p.evaluate(t=>__fake(t,[['fc',.3,.75,1.2,0],['dMix',.15,.7,1.1,2]]),tt);
   }
   if(KIND==='mac'||KIND==='wide'){
    if(tt>=MXY+.8){
     if(!pad)pad=await p.evaluate(()=>{const r=document.getElementById('xyPad').getBoundingClientRect();return{x:r.left,y:r.top,w:r.width,h:r.height};});
     const u=tt-MXY-.8,fx=u>TOTAL-MXY-5?.94:.5+.4*Math.sin(u*1.1)*Math.cos(u*.37),fy=.5+.38*Math.sin(u*1.7+.5);
     await p.mouse.move(pad.x+clamp(fx,.04,.97)*pad.w,pad.y+clamp(fy,.04,.96)*pad.h);if(!down){await p.mouse.down();down=true;}
    }
   }
  }
  if(epoch0!==null&&(KIND!=='wide'||it%2===0))vals.push({t:Date.now()/1000-epoch0,...await p.evaluate(()=>({fc:P.fc,dMix:P.dMix}))});
  await new Promise(r=>setTimeout(r,16));
 }
 if(down)await p.mouse.up();
 await cdp.send('Page.stopScreencast');await p.evaluate(()=>{__pcm.rec=false;});
 const onsetLog=onset-epoch0;
 fs.writeFileSync(out+'/vals.json',JSON.stringify(vals));fs.writeFileSync(out+'/log.json',JSON.stringify(log));fs.writeFileSync(out+'/meta.json',JSON.stringify({kind:KIND,bar:BAR,total:TOTAL,bars:BARS,onsetLog}));
 // ---- exact audio: flat interleaved float32 -> raw -> WAV (24-bit), cut at the measured first chord
 const info=await p.evaluate(()=>{const P=__pcm,n=P.L.reduce((a,x)=>a+x.length,0),f=new Float32Array(n*2);let o=0;for(let k=0;k<P.L.length;k++){const l=P.L[k],r=P.R[k];for(let j=0;j<l.length;j++){f[o++]=l[j];f[o++]=r[j];}}
   window.__flat=f;window.__b64=(off,len)=>{const u=new Uint8Array(__flat.buffer,off,len);let s='';for(let i=0;i<len;i+=0x8000)s+=String.fromCharCode.apply(null,u.subarray(i,Math.min(len,i+0x8000)));return btoa(s);};return{sr:P.sr,n,bytes:f.byteLength,onsetSample:P.onsetSample};});
 const chunks=[];for(let off=0;off<info.bytes;off+=3145728){chunks.push(Buffer.from(await p.evaluate(([o,l])=>__b64(o,l),[off,Math.min(3145728,info.bytes-off)]),'base64'));}
 fs.writeFileSync(out+'/audio.f32',Buffer.concat(chunks));
 execFileSync('ffmpeg',['-y','-loglevel','error','-f','f32le','-ar',String(info.sr),'-ac','2','-i',out+'/audio.f32','-af',`atrim=start_sample=${info.onsetSample}:end_sample=${info.onsetSample+Math.round(TOTAL*info.sr)},asetpts=PTS-STARTPTS,afade=t=out:st=${(TOTAL-.8).toFixed(3)}:d=0.8`,'-c:a','pcm_s24le',out+'/audio.wav']);
 fs.unlinkSync(out+'/audio.f32');
 console.log('frames',i,'onsetLog',onsetLog.toFixed(3),'total',TOTAL.toFixed(2),'audio sr',info.sr);
 await b.close();})();
