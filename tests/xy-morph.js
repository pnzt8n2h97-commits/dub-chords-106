// 16 Nov 2026 (axes swapped the same day: up / down = filter, left / right = send): XY pad (filter cutoff / delay send / throw strip), RETURN, TILT (fake deviceorientation + iOS permission), patch MORPH; UNDO, SHARE, MIDI out and controller lights still work.
// + pad LAYOUT (SWAP / flips, 16 Nov): every combination for drag, throw strip, captions, tilt, remembered, RESET.
// node tests/xy-morph.js "$PWD/index.html"
const {chromium}=require('playwright');
(async()=>{
 const b=await chromium.launch({args:['--autoplay-policy=no-user-gesture-required']}); const p=await b.newPage({viewport:{width:1440,height:900}}); const errs=[]; p.on('pageerror',e=>errs.push(e.message));
 await p.goto('file://'+process.argv[2]+'?phone=0'); await p.waitForTimeout(1500);
 await p.evaluate(()=>{const s=document.getElementById('start'); if(s)s.click();}); await p.waitForTimeout(800);
 const out={}, bad=[]; const ok=(n,c)=>{ out[n]=!!c; if(!c)bad.push(n); };
 await p.evaluate(()=>document.getElementById('xyBtn').click()); await p.waitForTimeout(200);
 const dir=await p.evaluate(()=>{ const pad=document.getElementById('xyPad'), r=pad.getBoundingClientRect(), th=pad.querySelector('.xythrow').getBoundingClientRect(); const f0=P.fc, d0=P.dMix; setters.fc(16000); updCut(); setters.dMix(1); updDelay(); xyDraw(); const d=pad.querySelector('.xdot').getBoundingClientRect(); const o={dotLeftFrac:+((d.left+d.width/2-r.left)/r.width).toFixed(2), dotTopFrac:+((d.top+d.height/2-r.top)/r.height).toFixed(2), throwAtRight:Math.abs(th.right-r.right)<2&&th.height>r.height*.9}; setters.fc(f0); updCut(); setters.dMix(d0); updDelay(); return o; });
 out.dir=dir; ok('openFilterTop', dir.dotTopFrac<=.02); ok('fullSendRight', dir.dotLeftFrac>=.86); ok('throwStripRight', dir.throwAtRight);
 ok('panelOpen', await p.evaluate(()=>xyEl.style.display==='block'&&!!document.getElementById('xyPad')));
 const box=await p.evaluate(()=>{ const r=document.getElementById('xyPad').getBoundingClientRect(); return {x:r.left,y:r.top,w:r.width,h:r.height}; });
 const at=(fx,fy)=>[box.x+fy*box.w, box.y+(1-fx)*box.h];      // value space (fx = cutoff, fy = send) -> pad; axes swapped 16 Nov: up = filter, right = send
 // drag to x .25, y .44 (= send .5)
 await p.mouse.move(...at(.5,.5)); await p.mouse.down(); await p.mouse.move(...at(.25,.44),{steps:5});
 const mid=await p.evaluate(()=>({fc:P.fc,dMix:P.dMix,thr:throwing,fcSlider:+(ctl.fc.r&&ctl.fc.r.value)||null}));
 const want=Math.round(40*Math.pow(400,.25));
 ok('dragFilter', Math.abs(mid.fc-want)<=want*.03); ok('knobFollows', mid.fcSlider!=null); ok('dragSend', Math.abs(mid.dMix-.5)<=.02); ok('noThrowLow', !mid.thr); out.mid=mid;
 await p.mouse.move(...at(.25,.95),{steps:3});
 ok('throwInStrip', await p.evaluate(()=>throwing&&P.dMix===1));
 await p.mouse.up(); await p.waitForTimeout(50);
 ok('throwOffOnRelease', await p.evaluate(()=>!throwing));
 ok('valuesStay', await p.evaluate(()=>P.dMix===1));
 // undo: the drag is one undo step back to the sound before it
 await p.waitForTimeout(900);
 const u=await p.evaluate(()=>{ const n=undoStack.length; undoDo(); return {n,fc:P.fc,dMix:P.dMix}; });
 ok('undoStep', u.n>=1); out.undo=u;
 ok('undoBack', u.fc!==mid.fc||u.dMix!==1);
 // RETURN
 await p.evaluate(()=>{ setters.fc(500); updCut(); setters.dMix(.3); updDelay(); xy.ret=true; xyRender(); });
 await p.mouse.move(...at(.8,.6)); await p.mouse.down(); await p.mouse.move(...at(.9,.7),{steps:3});
 const rd=await p.evaluate(()=>P.fc); await p.mouse.up();
 ok('returnMoved', rd>2000); ok('returnBack', await p.evaluate(()=>P.fc===500&&P.dMix===.3));
 await p.evaluate(()=>{ xy.ret=false; xyRender(); });
 // TILT: iOS-style permission asked on the tap, then readings move the dot relative to the first one
 const t=await p.evaluate(async()=>{
   let asked=0; window.DeviceOrientationEvent.requestPermission=async()=>{ asked++; return 'granted'; };
   setters.fc(400); updCut(); setters.dMix(.4); updDelay(); const g0=xyGet();
   xyEl.querySelector('[data-a="tilt"]').click(); await new Promise(r=>setTimeout(r,50));
   const fire=(beta,gamma)=>{ const e=new Event('deviceorientation'); Object.assign(e,{beta,gamma,alpha:0}); dispatchEvent(e); };
   fire(40,0); await new Promise(r=>setTimeout(r,50)); fire(40,25); await new Promise(r=>requestAnimationFrame(()=>setTimeout(r,30)));
   const g1=xyGet(); fire(15,25); await new Promise(r=>requestAnimationFrame(()=>setTimeout(r,30))); const g2=xyGet();
   const on=xy.tilt; xyEl.querySelector('[data-a="tilt"]').click(); fire(40,-40); await new Promise(r=>setTimeout(r,60));
   return {asked,on,sendUp:+(g1.y-g0.y).toFixed(2),filterSame:+(g1.x-g0.x).toFixed(2),filterUp:+(g2.x-g1.x).toFixed(2),after:+xyGet().y.toFixed(2),g2y:+g2.y.toFixed(2)};
 });
 out.tilt=t; ok('tiltPermission', t.asked===1&&t.on); ok('tiltRightMoreSend', t.sendUp>.3&&t.filterSame===0); ok('tiltAwayOpensFilter', Math.abs(t.filterUp-.5)<=.02); ok('tiltOffStops', t.after===t.g2y);
 // LAYOUT: SWAP / flip left-right / flip up-down, all 8 combinations, for drag, throw strip, labels, tilt; remembered per browser
 const combos=[]; for(const swap of [0,1])for(const fx of [0,1])for(const fy of [0,1])combos.push({swap,fx,fy});
 for(const c of combos){
   const st=await p.evaluate(c=>{ xy.map={swap:false,fx:false,fy:false}; xyRender();
     const click=a=>xyEl.querySelector('[data-a="'+a+'"]').click(); if(c.swap)click('swap'); if(c.fx)click('fx'); if(c.fy)click('fy');
     const pad=document.getElementById('xyPad'), r=pad.getBoundingClientRect(), th=pad.querySelector('.xythrow').getBoundingClientRect();
     const lx=pad.querySelector('.xlx').textContent, ly=pad.querySelector('.xly').textContent;
     const edge=th.width<r.width*.5?(Math.abs(th.right-r.right)<2?'r':'l'):(Math.abs(th.top-r.top)<2?'t':'b');
     let saved=null; try{ saved=JSON.parse(localStorage.getItem('dubChords106.xyMap')); }catch(e){}
     return {box:{x:r.left,y:r.top,w:r.width,h:r.height},edge,lx,ly,saved,map:JSON.stringify(xy.map)}; },c);
   const B=st.box, scr=(sx,sy)=>[B.x+sx*B.w, B.y+(1-sy)*B.h];
   // expected values from the screen point, worked out independently
   const sx=.7, sy=.3, hx=c.fx?1-sx:sx, vy=c.fy?1-sy:sy, f=c.swap?hx:vy, sd=c.swap?vy:hx;
   await p.mouse.move(...scr(sx,sy)); await p.mouse.down(); await p.mouse.move(...scr(sx+.001,sy),{steps:2});
   const got=await p.evaluate(()=>({fc:P.fc,dMix:P.dMix}));
   const wantFc=40*Math.pow(400,f), wantMix=Math.round(Math.min(sd/.88,1)*100)/100;
   // drag into the throw strip: the edge where the send is highest
   const sendHi=c.swap?{sx,sy:c.fy?.03:.97}:{sx:c.fx?.03:.97,sy};
   await p.mouse.move(...scr(sendHi.sx,sendHi.sy),{steps:3}); const thr=await p.evaluate(()=>throwing); await p.mouse.up();
   const wantEdge=c.swap?(c.fy?'b':'t'):(c.fx?'l':'r');
   // labels: the horizontal caption names what left / right does
   const lblOk=(c.swap?/FILTER/.test(st.lx)&&/SEND/.test(st.ly):/SEND/.test(st.lx)&&/FILTER/.test(st.ly))&&(c.fx?/^←/.test(st.lx):/→$/.test(st.lx));
   // tilt: the dot moves the way the phone tilts, in every layout
   const tl=await p.evaluate(async()=>{
     xy.tilt=false; window.DeviceOrientationEvent.requestPermission=async()=>'granted'; setters.fc(400); updCut(); setters.dMix(.4); updDelay(); xyDraw();
     const pad=document.getElementById('xyPad'), r=pad.getBoundingClientRect(), dot=()=>{ const d=pad.querySelector('.xdot').getBoundingClientRect(); return {sx:(d.left+d.width/2-r.left)/r.width, sy:1-(d.top+d.height/2-r.top)/r.height}; };
     const fire=(beta,gamma)=>{ const e=new Event('deviceorientation'); Object.assign(e,{beta,gamma,alpha:0}); dispatchEvent(e); };
     const tick=()=>new Promise(r=>requestAnimationFrame(()=>setTimeout(r,30)));
     xyEl.querySelector('[data-a="tilt"]').click(); await new Promise(r=>setTimeout(r,40));
     fire(40,0); await tick(); const d0=dot(); fire(40,10); await tick(); const d1=dot(); fire(30,10); await tick(); const d2=dot();
     xyEl.querySelector('[data-a="tilt"]').click(); if(throwing)setThrow(false);
     return {right:+(d1.sx-d0.sx).toFixed(2), rightSy:+(d1.sy-d0.sy).toFixed(2), up:+(d2.sy-d1.sy).toFixed(2), upSx:+(d2.sx-d1.sx).toFixed(2)};
   });
   const n='layout '+(c.swap?'S':'-')+(c.fx?'X':'-')+(c.fy?'Y':'-');
   ok(n+' drag', Math.abs(got.fc-wantFc)<=wantFc*.03&&Math.abs(got.dMix-wantMix)<=.02); ok(n+' throw', thr); ok(n+' edge', st.edge===wantEdge); ok(n+' labels', lblOk);
   const sv=st.saved||{swap:false,fx:false,fy:false}; ok(n+' saved', !!sv.swap===!!c.swap&&!!sv.fx===!!c.fx&&!!sv.fy===!!c.fy);
   ok(n+' tilt', Math.abs(tl.right-.2)<=.02&&Math.abs(tl.rightSy)<=.01&&Math.abs(tl.up-.2)<=.02&&Math.abs(tl.upSx)<=.01);
   (out.layouts=out.layouts||{})[n]={fc:Math.round(got.fc),wantFc:Math.round(wantFc),dMix:got.dMix,wantMix,thr,edge:st.edge,lx:st.lx,ly:st.ly,tilt:tl};
 }
 // remembered after a reload; RESET goes back to the standard layout
 await p.evaluate(()=>{ xy.map={swap:true,fx:true,fy:false}; xyMapSave(); });
 await p.reload(); await p.waitForTimeout(1500); const p3=p;
 const rl=await p3.evaluate(()=>{ const s=document.getElementById('start'); if(s)s.click(); document.getElementById('xyBtn').click(); const a=JSON.stringify(xy.map); xyEl.querySelector('[data-a="mapreset"]').click(); return {a,b:JSON.stringify(xy.map),edge:document.getElementById('xyPad').dataset.edge}; });
 ok('layoutRemembered', rl.a==='{"swap":true,"fx":true,"fy":false}'); ok('layoutReset', rl.b==='{"swap":false,"fx":false,"fy":false}'&&rl.edge==='r'); await p.waitForTimeout(500);
 await p.evaluate(()=>{ xy.map={swap:false,fx:false,fy:false}; xyMapSave(); xyRender(); });
 // MORPH
 const m=await p.evaluate(async()=>{
   const r={}; document.getElementById('morphBtn').click();
   const bpm0=P.bpm, arp0=P.arpOn, scale0=P.scale, vm0=P.vmode;
   const A='Presets|'+Object.keys(PRESETS)[0], B='Juno 106|'+Object.keys(JUNO_FLAT)[5];
   const sel=w=>xyEl.querySelector('select[data-m="'+w+'"]');
   sel('A').value=A; sel('A').dispatchEvent(new Event('change',{bubbles:true}));
   sel('B').value=B; sel('B').dispatchEvent(new Event('change',{bubbles:true}));
   const a=morphPick(A), bb=morphPick(B), keys=Object.keys(a).filter(k=>!MORPH_SKIP.has(k)&&setters[k]);
   const slide=v=>{ const s=xyEl.querySelector('#morphAmt'); s.value=v; s.dispatchEvent(new Event('input',{bubbles:true})); };
   const diff=o=>keys.filter(k=>typeof o[k]==='number'?Math.abs(P[k]-o[k])>Math.max(1e-3,Math.abs(o[k])*1e-3):P[k]!==o[k]);
   slide(0); r.atA=diff(a); slide(1000); r.atB=diff(bb);
   slide(500); r.fcMid=P.fc; r.fcGeo=Math.sqrt(a.fc*bb.fc); r.fcA=a.fc; r.fcB=bb.fc;
   r.waveMid=[P.o1w,a.o1w,bb.o1w];
   slide(490); r.waveBelow=P.o1w===a.o1w;
   r.perfKept=P.bpm===bpm0&&P.arpOn===arp0&&P.scale===scale0&&P.vmode===vm0;
   // Juno view on: morph still applies without errors
   junoSet(true); slide(800); r.junoOk=true; junoSet(false);
   return r;
 });
 out.morph=m; ok('morphAtA', !m.atA.length); ok('morphAtB', !m.atB.length);
 ok('morphLogMid', Math.abs(m.fcMid-m.fcGeo)<=m.fcGeo*.01); ok('morphWaveMid', m.waveMid[0]===m.waveMid[2]); ok('morphWaveBelow', m.waveBelow); ok('morphPerfKept', m.perfKept); ok('morphJuno', m.junoOk);
 // SHARE carries the morphed sound
 await p.evaluate(()=>{ navigator.share=undefined; window.__clip=''; navigator.clipboard.writeText=async t=>{ window.__clip=t; }; setters.fc(1234); updCut(); document.getElementById('shareBtn').click(); });
 await p.waitForTimeout(1200); const url=await p.evaluate(()=>window.__clip);
 const p2=await b.newPage(); p2.on('pageerror',e=>errs.push(e.message)); await p2.goto('file://'+process.argv[2]+'?phone=0'+url.slice(url.indexOf('#'))); await p2.waitForTimeout(2000);
 ok('shareFc', await p2.evaluate(()=>P.fc===1234));
 // MIDI out + controller lights with a fake VCI-400 port, after XY moves
 const mi=await p.evaluate(async()=>{
   const log=[]; const port={name:'VCI-400 Fake',send:(d,ts)=>log.push([...d])};
   midiAccessMain={inputs:new Map(),outputs:new Map([['f',port]])}; moFillOuts(); mo.name='VCI-400 Fake'; mo.ch=0; ccTpl='vci400';
   document.getElementById('xyBtn').click(); xySet(.3,.3);
   const v=makeVoice(60,ctx.currentTime+.05,.1,true,null,0,ctx.currentTime+.2,null); await new Promise(r=>setTimeout(r,400));
   return {ons:log.filter(d=>d[0]===0x90&&d[1]===60&&d[2]>0).length, leds:log.filter(d=>(d[0]&0xf0)===0x90&&(d[0]&15)>=2&&(d[0]&15)<=5&&d[1]>=7&&d[1]<=14&&d[2]===127).length, all:log.length};
 });
 out.midi=mi; ok('midiOut', mi.ons>=1); ok('controllerLights', mi.leds>=1);
 await p.evaluate(()=>{ const e=new KeyboardEvent('keydown',{key:'Escape'}); document.dispatchEvent(e); });
 ok('escCloses', await p.evaluate(()=>xyEl.style.display==='none'));
 out.errors=errs; ok('noErrors', !errs.length);
 console.log(JSON.stringify(out,null,1)); console.log(bad.length?'FAIL '+bad.join(', '):'OK');
 await b.close();
})();
