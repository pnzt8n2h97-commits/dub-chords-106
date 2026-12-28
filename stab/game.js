import {makeWorld,JUMPS} from './world.js';
import {load,LEVELS,LEVEL,LV,NOTES,slug,chordsOf,railLane,onRail,callsOf,DOT,BEAT,BAR,END,LANE,judge,GRACE,afterMiss,mult,POINTS,grade,section} from './song.js';
import {MIX} from './mix.js';
const $=id=>document.getElementById(id), body=document.body, Q=new URLSearchParams(location.search), cl=(v,a,b)=>Math.max(a,Math.min(b,v)), touch=matchMedia('(pointer:coarse)').matches, NATIVE=!!window.webkit?.messageHandlers?.stab;
const canvas=document.createElement('canvas'); body.prepend(canvas); let W=makeWorld(canvas);
let PATCH, ID, STEMS, VOL, CALLS; const ECHO=.5, setup=()=>{ PATCH=LEVEL.stabs; ID=slug(LEVEL); STEMS=MIX[ID].stems; VOL=MIX[ID].vol; CALLS=callsOf(LEVEL); }; setup();

// ---- sound: the synth page (engine.html) plays the stabs live; recorded drums / bass / pad loop under it, on the same audio clock ----
let E=null, ctx=null, an=null, lp=null, padF, water=null, stems={}, raw={}, t0=0, clockOff=null;
const fetchRaw=async l=>{ const id=slug(l), o={}; await Promise.all(Object.keys(MIX[id].stems).map(async k=>{ const r=await fetch('audio/'+id+'/'+k+'.flac'); if(!r.ok)throw new Error(k+' '+r.status); o[k]=await r.arrayBuffer(); })); return o; };
const fx={}, loading=Promise.all([fetchRaw(LEVEL).then(o=>raw=o), ...['dust','boom'].map(async k=>{ const r=await fetch('audio/fx/'+k+'.flac'); if(!r.ok)throw new Error(k+' '+r.status); fx[k]=await r.arrayBuffer(); }),
  new Promise((ok,no)=>{ const t=performance.now(), f=$('eng'), go=()=>{ if(f.contentWindow?.STAB){ E=f.contentWindow.STAB; ok(); } else if(performance.now()-t>20000)no(new Error('synth')); else setTimeout(go,60); }; go(); })])
  .then(()=>{ $('go').disabled=false; $('go').textContent='FLY'; if(Q.has('go')){ const q=new URLSearchParams(location.search); q.delete('go'); history.replaceState(null,'','?'+q); begin('play'); } },e=>{ $('go').textContent="COULDN'T LOAD: RELOAD"; $('go').disabled=false; $('go').onclick=()=>location.reload(); console.error(e); });
async function sound(){
  if(!ctx){ ctx=E.start(); const n=E.nodes; an=ctx.createAnalyser(); an.fftSize=512; an.smoothingTimeConstant=.72; n.outPre.gain.value=.415; n.outPost.gain.value=1.988; /* as loud as .5 x 1.65, but the limiter starts later: room for the kick */ n.outPost.connect(an); lp=E.filter(700,1.2); lp.connect(n.sum); water=E.filter(20000,.8); n.outPost.disconnect(ctx.destination); n.outPost.connect(water).connect(ctx.destination); padF=E.filter(260,4); padF.connect(n.sum);
    const wake=ctx.resume(); await Promise.race([wake,new Promise(r=>setTimeout(r,1500))]); if(ctx.state!=='running'){ ctx=null; throw new Error('locked'); }
    await Promise.all(Object.keys(STEMS).map(async k=>{ stems[k]={buf:await ctx.decodeAudioData(raw[k])}; })); for(const k in fx)if(fx[k] instanceof ArrayBuffer)fx[k]=await ctx.decodeAudioData(fx[k]);
    dust(); await new Promise(r=>setTimeout(r,250)); learn(); }
  if(ctx.state!=='running')await ctx.resume(); clockOff=null; }
// every stab is the synth's preset as it is, with its own filter, delay and reverb, nothing on top (owner 26 Dec)
const learn=()=>{ E.sounds.length=0; for(const p of PATCH){ E.learn(p[0]); const s=E.sounds.at(-1); if(/triplet/.test(s.div))s.div='Dotted 1/8'; } E.tempo(LEVEL.bpm); E.use(0); E.hall(false); };      // never triplets (owner)
// tape hiss + vinyl crackle, the same in every level (owner 26 Dec), and the boom of the drop: both played by the synth (render/make-fx.js). ONLY our engine makes sound (owner, twice): never an oscillator or noise in here.
let dustG=null; const DUST=.26, dusty=(v,tc)=>dustG?.gain.setTargetAtTime(v*DUST,ctx.currentTime,tc);
function dust(){ const o=ctx.createBufferSource(); o.buffer=fx.dust; o.loop=true; dustG=ctx.createGain(); dustG.gain.value=0; o.connect(dustG).connect(E.nodes.sum); o.start(); }
const audioNow=pf=>pf/1000+clockOff;      // the audio clock at any moment, also between its coarse steps
const tick=()=>{ const d=ctx.currentTime-performance.now()/1000; clockOff=clockOff===null||Math.abs(d-clockOff)>.08?d:Math.max(clockOff-.00004,d); };
const lat=()=>ctx.outputLatency||ctx.baseLatency||.01;
const songT=pf=>audioNow(pf)-t0-lat();      // what you HEAR at that moment
function startStems(at,skip=0){ for(const k in STEMS){ const o=stems[k]; try{ o.src?.stop(); }catch(e){} o.src=ctx.createBufferSource(); o.src.buffer=o.buf; o.src.loop=true; o.src.loopEnd=BAR*4; o.g=ctx.createGain(); o.g.gain.value=0; o.src.connect(o.g); o.g.connect(k==='kick'||k==='bass'||k==='air'?E.nodes.sum:k==='pad'?padF:lp); o.src.start(at,skip%(BAR*4)); } }
const level=(k,v,tc=.03)=>stems[k].g.gain.setTargetAtTime(v*STEMS[k],ctx.currentTime,tc);

// ---- game ----
let mode='title', combo=0, best=0, score=0, x=0, lane=0, sec=-1, energy=0, cnt={}, next=0, sayT=0, last=performance.now(), bot=Q.has('bot');
const show=m=>{ mode=m; body.className=m; };
const say=(s,c)=>{ const e=$('say'); e.textContent=s; e.style.color=c||''; e.style.transition='none'; e.style.opacity=1; sayT=performance.now()+420; };
let busy=false; async function begin(m){ if(busy||!E)return; busy=true;
  try{ try{ if(navigator.audioSession)navigator.audioSession.type='playback'; }catch(e){}      // iPhone: sound even on silent
    if(!ctx)E.start().resume();      // first, inside the tap itself: after the tilt question Safari no longer counts the tap as permission for sound
    if(touch&&!tilt.asked){ tilt.asked=true; const D=window.DeviceOrientationEvent; if(D?.requestPermission)try{ await D.requestPermission(); }catch(e){} }
    await sound(); }catch(e){ busy=false; $('pad').textContent='The sound is locked. Click FLY once with the mouse or a finger.'; return; }
  combo=best=score=0; energy=0; fxN=0; fxSet(''); x=0; lane=0; W.flash(.7); takeOff((+Q.get('from')||0)*BAR); busy=false; }      // ?from=20: start at bar 21, to try one part
// a level starts now, from its first bar
// the website's own visit counter (Vercel, no cookies): which levels get started and finished, nothing about the person
const LIVE=location.hostname==='dubchords106.com'&&!bot&&!Q.has('from'); if(LIVE){ window.va=window.va||function(){ (window.vaq=window.vaq||[]).push(arguments); }; const s=document.createElement('script'); s.defer=true; s.src='/_vercel/insights/script.js'; document.head.appendChild(s); }
function count(what){ if(LIVE)window.va('pageview',{path:`/stab/${what}/${String(LEVELS.indexOf(LEVEL)+1).padStart(2,'0')}-${ID}`}); }
let base=0; function takeOff(skip){ count('play'); base=score; NOTES.forEach(n=>n.state=n.t<skip?'skip':null); W.ride(-1); sec=-1; cnt={perfect:0,good:0,miss:0}; next=0; tilt.zero=tilt.raw; dir=0; moved=-1e9; W.reset(); hud();
  tick(); const T=ctx.currentTime+.35; hole=soft=false; rail=null; called=CALLS.filter(n=>n.t<skip).length; boomed=skip>=DROP*BAR; wet(1,T,.001); startStems(T,skip); t0=T-skip; E.set(OFF); $('patch').textContent=''; show('play'); }
// like REZ (owner 26 Dec): a level melts into the next one. The air and the echoes keep sounding while the new world is built behind the white, your streak and your score fly along.
let ahead=null; const wait=ms=>new Promise(r=>setTimeout(r,ms));
function prepare(){ if(!ahead&&LV<LEVELS.length){ ahead=fetchRaw(LEVELS[LV]).then(async o=>{ for(const k in o)o[k]={buf:await ctx.decodeAudioData(o[k])}; return o; }); ahead.catch(()=>{}); } }
async function melt(){ const grade=tally(); endRail(); show('melt'); $('melted').textContent=LEVEL.name+' · '+grade; $('meltnext').textContent=LEVELS[LV].name; prepare(); level('air',1.2,.2); dusty(2.4,.3); wet(0,ctx.currentTime+.5,.25);
  let now; try{ [now]=await Promise.all([ahead,wait(750)]); }catch(e){ ahead=null; return finish(); }      // no internet: the normal end screen
  ahead=null; const old=stems, oldW=W; load(LV+1); setup(); const q=new URLSearchParams(location.search); q.set('level',LV); q.delete('from'); history.replaceState(null,'','?'+q);
  oldW.dispose(); W=makeWorld(canvas,oldW); W.look(0); W.draw(-.4,x,energy,.016,false); E.set({flMix:0}); learn(); stems=now; await wait(40);
  takeOff(0); for(const k in old){ old[k].g.gain.setTargetAtTime(0,ctx.currentTime+.4,.7); old[k].src.stop(ctx.currentTime+5); } levels(); }
function hud(){ $('score').textContent=score.toLocaleString('en-US'); $('combo').innerHTML=combo>1?'<small>x'+mult(combo)+'</small>'+combo:''; }
// the boost: 8 hits in a row = the ship speeds up and one of the synth's effects comes on, then it is gone (owner 26 Dec). No flanger. 28 Dec, owner: "in general add more delay boost": 3 of 4 boosts are DELAY, for two bars; REVERB one bar; the push of speed is always one bar
const OFF={flMix:0,boost:0}; let fxOn='', fxEnd=0, pushEnd=0, fxN=0; const songNow=()=>songT(performance.now());
function fxSet(k){ fxOn=k; const d=E?.sounds[Math.max(0,sec)]; if(!d)return; E.set(k==='DELAY'?{dMix:.5,dFb:.5}:{dMix:d.dMix,dFb:d.dFb}); E.hall(k==='REVERB'||k==='DELAY'&&d.dMix>.35&&songNow()<pushEnd);      // a preset that is full of echo already hardly changes at 50 %: it gets the big hall with it, for one bar
  for(const e of $('fx').children)e.className=e.textContent===k?'on':''; }
function boost(t){ const k=fxN++%4===3?'REVERB':'DELAY'; pushEnd=t+BAR; fxEnd=t+(k==='DELAY'?2:1)*BAR; W.flash(.25); fxSet(k); }
// a gate plays its own stab: the sound is booked a moment early so it lands exactly on the beat, the flash and the points come when you see it
// a miss is a hole: no stab, and the pad (same chords) goes silent too, until the next gate you hit. The echoes ring out by themselves: cutting them sounded like a gated reverb (owner 26 Dec)
let hole=false, rail=null, rode=0, held=-9, beatN=0, soft=false, called=0; const wet=(v,at,tc)=>{ const p=E.nodes.duckPre.gain; p.cancelScheduledValues(at); p.setTargetAtTime(v,at,tc); };
const best2=(a,b)=>a==='perfect'||b==='perfect'?'perfect':a==='good'||b==='good'?'good':'miss';
// the call: the synth plays the pattern softly and darker, then you answer
function call(lead){ while(called<CALLS.length&&CALLS[called].t<=lead){ const n=CALLS[called++], at=t0+n.t; if(at<ctx.currentTime-.05)continue; endRail(); if(!soft){ wet(.55,at,.004); soft=true; hole=false; } E.bright(-.35,at); for(const [o,c,len] of chordsOf(LEVEL,n))E.chord(c,Math.max(ctx.currentTime+.002,at+o),80,len); } }
function book(n,late){ if(rail!==n)endRail(); const fresh=performance.now()-moved<GRACE*1000; if(n.kind==='fork'){ n.lane=lane||(fresh?from:0)||-1; n.x=n.lane*LANE; }
  const recent=fresh?judge(n,from*LANE):'miss', at=Math.max(ctx.currentTime+.002,t0+n.t); let q=best2(judge(n,x),recent); if(q==='miss'&&lane===n.lane)q='good';
  const sing=v=>{ for(const [o,c,len] of chordsOf(LEVEL,n))E.chord(c,at+o,v,len); };
  if(n.kind==='rail'&&rail!==n){ rail=n; rode=beatN=0; held=-9; if(q==='miss'&&(!hole||soft)){ wet(0,at,.001); hole=true; soft=false; } sing(100); }      // a rail always runs; you hear it while you are on it, so you can also jump on late
  if(q==='miss'){ if(late){ n.state=q; if(!hole||soft)wet(0,at,.03); hole=true; soft=false; } return; }
  n.state=q; if(hole||soft)wet(1,at,.001); hole=soft=false; E.bright(LEVEL.dub?-.25+energy*.9+.45*Math.sin(n.t/BAR*Math.PI/4)+(n.kind==='fork'?n.lane*.45:0):(q==='perfect'?.5:0)-.5+energy*1.6+(n.kind==='high'?.4:n.kind==='fork'?n.lane*.75:0),at); if(n.kind!=='rail')sing(q==='perfect'?115:95); }
// riding: the longer you stay on, the wider the filter opens, pulsing on every dotted 1/8
function ride(t){ if(!rail||!rail.state||t<rail.t)return; if(t>rail.end){ endRail(); return; }
  const n=rail; if(onRail(n,t,lane,x))held=t; const on=t-held<.25, now=ctx.currentTime, k=cl((t-n.t)/(n.end-n.t)/.85,0,1), P=E.P, top=Math.log2((LEVEL.dub?1700:5500)/P.fc)-P.famt*Math.max(P.fS,.45),      // held: crossing to the next lane never cuts the chord; top: every sound opens to the same height
     p=(t-n.t)/DOT, b=Math.floor(p); if(on===hole&&(on||t<n.end-.2)){ wet(on?1:0,now,.015); hole=!on; }
  if(!on){ W.ride(-1); return; } const w=Math.pow(1-(p-b),1.4); E.bright(-.6+(top+.6)*k+w*(.5+k*.5),now); W.ride(NOTES.indexOf(n),t,x);
  if(b>=beatN){ beatN=b+1; rode++; score+=45*mult(combo); rumble(.3); hud(); } }
function endRail(){ if(!rail)return; const all=Math.ceil((rail.end-rail.t)/DOT-.01); if(rode>=all*.8&&mode==='play'){ score+=300*mult(combo); say('FULL RIDE','#ffb27a'); W.flash(.2); hud(); } rail=null; W.ride(-1); }
let fxT=0;
function pass(i,t){ const n=NOTES[i], q=n.state; cnt[q]++;
  if(q==='miss'){ say(cnt.miss===1?'FLY THROUGH THE GATES!':combo>7?'LOST IT':'MISSED',cnt.miss===1?'#ff7a2b':''); if(cnt.miss===1)sayT+=700; combo=afterMiss(combo); if(fxOn)fxSet(''); W.miss(i); hud(); return; }
  combo++; best=Math.max(best,combo); score+=POINTS[q]*mult(combo); W.hit(i,q,t,ECHO); rumble(q==='perfect'?1:.45); if(n.kind==='roll')for(const k of [1,2])setTimeout(()=>rumble(.6),k*DOT*1000); if(combo%8===0){ boost(t); say(fxOn+' BOOST','#ff7a2b'); fxT=performance.now()+1100; sayT=fxT; } else if(performance.now()>fxT)n.kind==='fork'?say(n.lane<0?'DEEP':'BRIGHT',n.lane<0?'#ff6a55':'#8fc8ff'):say(q==='perfect'?'PERFECT':'GOOD',q==='perfect'?'#ffb27a':''); hud(); }
// the pad's filter is your speed: closed when you crawl, wide open when you fly (owner's idea, 26 Dec)
const padHz=t=>240*Math.pow(2,(LEVEL.dub?4.1:4.8)*cl((W.speed(t)/LEVEL.speed-112)/80*.4+Math.min(1,energy*1.5)*.65,0,1));
// the drop: bar 19 the drums go, bar 20 it is dark and only the synth calls, bar 21 everything slams back
const DROP=20; let boomed=false;
const BOOM=.3;
function boom(at){ const o=ctx.createBufferSource(), a=ctx.createGain(); o.buffer=fx.boom; a.gain.value=BOOM; o.connect(a).connect(E.nodes.sum); o.start(at); }
function mix(t){ const b=(ctx.currentTime-t0+.02)/BAR, brk=b>=DROP-2&&b<DROP, dark=b>=DROP-1&&b<DROP, out=b>=30, k=b>=30.98?0:1;      // b: what the sound card plays next, so the first kick of the drop is never cut
  level('kick',brk||out?0:1,.004); level('bass',b<2||brk||out?0:1,.006); level('pad',hole||dark?0:k,hole||dark?.05:out?.8:.1); padF.frequency.setTargetAtTime(brk?padHz(t)*Math.pow(.12,b-DROP+2):padHz(t),ctx.currentTime,.1); level('air',b>DROP-.25&&b<DROP?0:k*(dark?.6:hole?1:.3),dark?.03:hole?.12:.5); level('hats',b<1||brk||out?0:combo>=4?1:.6,.008); level('clap',b<2||brk||out?0:combo>=8?1:.65,.008);
  dusty(b>DROP-.25&&b<DROP?0:brk?2.4:hole?1.6:1,brk?.5:.08);      // louder where it is empty, gone just before the drop
  water.frequency.setTargetAtTime(20000*Math.pow(.034,W.muffle()),ctx.currentTime,.05);      // under water the whole song goes dull
  if(!boomed&&b>=DROP-.06&&b<DROP+.1){ boomed=true; boom(Math.max(ctx.currentTime,t0+DROP*BAR)); }
  lp.frequency.setTargetAtTime(Math.min(12000,(LEVEL.dub?1200:1400)*Math.pow(2,energy*2.7)),ctx.currentTime,.08); }
const stopMusic=()=>{ for(const k in STEMS)level(k,0,.25); dusty(0,.4); };
// PLAY THIS SOUND: the synth's own share link, with the stab you are flying and the four bars around it
function sounds(k){ let u='https://dubchords106.com/'; const [name]=PATCH[k]; try{ const id={Presets:'P','Juno 106':'J','Dub Stabs':'S','Dub Pads':'D',Bass:'B',Keys:'K',Motion:'M'}, g=$('eng').contentWindow.xyBank(true).find(([g,m])=>id[g]&&m[name])[0], from=[4,12,20][k], steps=Array(64).fill(0);
    for(const n of NOTES)if(n.bar>=from&&n.bar<from+4)for(const [o,c] of chordsOf(LEVEL,n)){ const i=Math.round((n.t+o)/BAR*16)-from*16; if(i>=0&&i<64)steps[i]=[1,0,c]; }
    u+='#p=j'+btoa(JSON.stringify({v:2,b:id[g]+':'+name,s:{bpm:LEVEL.bpm},c:0,q:{steps,len:64,rate:'1/16',gate:.6,swing:50,oct:0}})).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,''); }catch(e){}      // any trouble: the plain synth
  document.querySelectorAll('.snd').forEach(a=>{ a.href=u; }); }
document.querySelectorAll('a.b').forEach(a=>a.addEventListener('click',()=>count('synth')));
const NAME={S:'S: PURE DUB',A:'A: DEEP',B:'B: IN THE GROOVE',C:'C: WARMING UP',D:'D: LOST IN THE ECHO'};
function tally(){ count('finish'); const g=grade((cnt.perfect+cnt.good*.75)/NOTES.length), o=bests[ID], s=score-base; if(!bot&&!Q.has('from')&&(!o||s>o.s)){ bests[ID]={s,g}; try{ localStorage.setItem('stabBest2',JSON.stringify(bests)); }catch(e){} levels(); } return NAME[g]; }
function finish(){ stopMusic(); $('grade').textContent=mode==='melt'?$('melted').textContent:tally();
  $('stats').innerHTML=[['score',score.toLocaleString('en-US')],['position',W.pos()+' / 4'],['perfect',cnt.perfect+' / '+NOTES.length],['good',cnt.good],['missed',cnt.miss],['best combo',best]].map(([a,b])=>`<div><b>${b}</b>${a}</div>`).join(''); show('end'); }
// picking a level in the menu is a new page load: a clean track, song and synth
function pick(n,go){ if(n<1||n>LEVELS.length||(n===LV&&!go))return; const q=new URLSearchParams(location.search); q.set('level',n); q.delete('from'); go?q.set('go',1):q.delete('go'); location.search=q; }
let bests={}; try{ bests=JSON.parse(localStorage.getItem('stabBest2'))||{}; }catch(e){}
const levels=()=>{ $('levels').innerHTML=LEVELS.map((l,i)=>`<button class="${i+1===LV?'on':''}" aria-pressed="${i+1===LV}"><b>${i+1} ${l.name}</b><small>${l.tag}${bests[slug(l)]?' · <b class="g">'+bests[slug(l)].g+'</b>':''}</small></button>`).join(''); [...$('levels').children].forEach((b,i)=>b.onclick=()=>pick(i+1)); const on=$('levels').children[LV-1]; $('levels').scrollTop=on.offsetTop-$('levels').offsetTop-($('levels').clientHeight-on.offsetHeight)/2; }; levels();
function pause(){ if(mode==='play'){ ctx.suspend(); show('pause'); } }
async function resume(){ await ctx.resume(); clockOff=null; tick(); show('play'); }
const main=()=>{ if(mode==='title')begin('play'); else if(mode==='end')begin('play'); else if(mode==='pause')resume(); };

// ---- controls: keys, mouse / touch, phone tilt, controllers ----
// the ship stays in the lane you put it in: one push = one lane, hold = keep going (owner 26 Dec: never slide back to the middle by itself)
const tilt={raw:0,zero:0,on:false,asked:false}, stick={x:0}; let from=0, moved=-1e9, dir=0, again=0;
const go=n=>{ n=cl(n,-1,1); if(n===lane)return; from=lane; lane=n; moved=performance.now(); };
const step=d=>{ if(mode==='title'){ pick(LV+d); return; } if(mode==='play')go(lane+d); };
function lean(now){ const v=stick.x||(tilt.on?tilt.raw-tilt.zero:0), on=stick.x?.45:.32, d=Math.abs(v)>(dir?on*.6:on)?Math.sign(v):0;
  if(d&&(d!==dir||now>again)){ step(d); again=now+(d!==dir?230:140); } dir=d; if(!d&&tilt.on)tilt.zero+=(tilt.raw-tilt.zero)*.006; }      // the resting angle follows your hands slowly
addEventListener('keydown',e=>{ if(e.repeat||e.metaKey||e.ctrlKey)return; const k=e.key; const btn=document.activeElement?.tagName==='BUTTON'||document.activeElement?.tagName==='A';
  if(k==='Escape'||k==='p'){ mode==='pause'?resume():pause(); return; } if(k==='f'){ if(NATIVE)post({full:1}); else document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen?.(); return; }
  if(mode==='play'){ if(k==='ArrowLeft'||k==='a')step(-1); else if(k==='ArrowRight'||k==='d')step(1); else if(k!==' ')return; e.preventDefault(); }
  else if(mode==='title'&&(k==='ArrowLeft'||k==='ArrowRight'))step(k==='ArrowLeft'?-1:1); else if((k===' '||k==='Enter')&&!btn){ e.preventDefault(); main(); } });
// swipe = one lane, keep going = the next one too; a short tap = straight to the lane under your finger
let sw=null; addEventListener('pointerdown',e=>{ if(mode!=='play'||!e.isPrimary)return; e.preventDefault(); sw={x:e.clientX,far:Math.min(34,innerWidth*.08),used:false}; });
addEventListener('pointermove',e=>{ if(!sw||!e.isPrimary||mode!=='play')return; const d=e.clientX-sw.x; if(Math.abs(d)>sw.far){ step(Math.sign(d)); sw.x=e.clientX; sw.far=Math.min(90,innerWidth*.2); sw.used=true; } });
addEventListener('pointerup',e=>{ if(sw&&!sw.used&&mode==='play'&&e.isPrimary)go(Math.floor(cl(e.clientX/innerWidth,0,.999)*3)-1); sw=null; }); addEventListener('pointercancel',()=>sw=null);
$('hud').addEventListener('contextmenu',e=>e.preventDefault());
addEventListener('deviceorientation',e=>{ if(e.gamma==null)return; const a=screen.orientation?.angle??window.orientation??0; setTilt((a===90?e.beta:a===270||a===-90?-e.beta:e.gamma)/24); });
function setTilt(v){ if(!tilt.on){ tilt.on=true; tilt.zero=v; how(); } tilt.raw=v; }
const setStick=v=>{ stick.x=Math.abs(v)<.2?0:v; };
const post=m=>{ try{ window.webkit.messageHandlers.stab.postMessage(m); }catch(e){} };
let web=null; function rumble(v){ if(NATIVE)post({rumble:v}); else web?.vibrationActuator?.playEffect?.('dual-rumble',{duration:v>.7?90:45,strongMagnitude:v*.8,weakMagnitude:v}).catch?.(()=>{}); }
const padName=n=>{ $('pad').textContent=n?'Controller ready: '+n:''; };
// the Mac app reads the controller itself (faster, and it has the gyro) and calls this
window.nativePad=(k,v)=>{ if(k==='a'){ if(mode!=='play')main(); } else if(k==='start')mode==='play'?pause():main(); else if(k==='left')step(-1); else if(k==='right')step(1); else if(k==='stick')setStick(v); else if(k==='tilt')setTilt(v); else if(k==='pad'){ padName(v); if(!v){ tilt.on=false; stick.x=0; pause(); } } };
const was={}; function pollPads(){ if(NATIVE)return; const g=[...(navigator.getGamepads?.()||[])].find(p=>p&&p.connected); if(!g){ if(web){ web=null; stick.x=0; padName(''); pause(); } return; } if(!web)padName(g.id.replace(/\(.*/,'').trim()); web=g; setStick(g.axes[0]||0);
  g.buttons.forEach((b,i)=>{ if(b.pressed&&!was[i]){ if(i<4||i===6||i===7)window.nativePad('a'); else if(i===9||i===8)window.nativePad('start'); else if(i===14||i===4)step(-1); else if(i===15||i===5)step(1); } was[i]=b.pressed; }); }
setInterval(pollPads,4);
$('go').onclick=()=>begin('play'); $('res').onclick=resume; $('menu').onclick=$('menu2').onclick=()=>{ stopMusic(); ctx.resume(); show('title'); }; $('again').onclick=$('again2').onclick=()=>begin('play');
document.addEventListener('visibilitychange',()=>{ if(document.hidden&&!bot)pause(); });
const how=()=>{ $('how').textContent=touch?'Swipe left or right to change lane. Tap or tilt works too.':'Push left or right'+(tilt.on?', or tilt the controller,':'')+' to change lane. You stay there until you push again.'; }; how();

// ---- every frame ----
const bins=new Uint8Array(256);
function frame(now){ requestAnimationFrame(frame); const dt=Math.min(.1,(now-last)/1000)||.016; last=now; pollPads();
  if(an){ an.getByteFrequencyData(bins); for(let i=0;i<64;i++)W.spec[i]=bins[Math.min(255,Math.floor(Math.pow(i/64,1.7)*150)+1)]; } else for(let i=0;i<64;i++)W.spec[i]=70+60*Math.sin(now/300+i*.7);
  let t; if(mode==='title'){ if(stick.x)lean(now); else dir=0; }
  if(mode==='title'||mode==='end'){ t=8+(now/1000*.8)%50; W.look(section(Math.floor(t/BAR))); W.draw(t,2.5*Math.sin(now/1700),.35,dt,true); return; }
  if(mode==='pause')return; tick(); t=songT(performance.now()); if(mode==='melt'){ energy=Math.max(energy,.5); W.draw(t,x,energy,dt,false); return; }
  if(bot){ const n=NOTES[next]; if(rail&&t<rail.end-.12)go(railLane(rail,t+.1)); else if(n&&n.t-t<.4)go(n.lane); }
  const lead=audioNow(performance.now())-t0+.03; call(lead); for(let i=next;i<NOTES.length&&NOTES[i].t<=lead;i++)if(!NOTES[i].state)book(NOTES[i],t>NOTES[i].t+GRACE);
  while(next<NOTES.length&&NOTES[next].t<=t&&NOTES[next].state){ if(NOTES[next].state!=='skip')pass(next,t); next++; }
  const b=Math.floor(t/BAR), s=section(cl(b,0,31)); if(s!==sec&&t>=0){ if(sec>=0)s===2?W.drop():W.flash(.4); sec=s; E.use(s); E.set({vol:VOL[s]}); fxSet(fxOn); W.look(s); $('patch').textContent=PATCH[s][0]+' · DUB CHORDS 106'; sounds(s); }
  if(fxOn){ if(t>fxEnd)fxSet(''); else if(t<pushEnd)W.push(1); else if(fxOn==='DELAY')E.hall(false); }
  energy+=(Math.min(1,combo/28)-energy)*(1-Math.exp(-dt*(combo?1.5:5)));
  lean(performance.now()); const tx=lane*LANE;
  x+=(tx-x)*(1-Math.exp(-dt*19)); ride(t); mix(t);
  if(JUMPS.some(([b])=>t>(b-.3)*BAR&&t<b*BAR)){ say('JUMP','#ff7a2b'); sayT=performance.now()+150; }
  if(LEVEL.rows[Math.floor(t/BAR)]?.[0]==='?'){ const k=Math.floor(t%BAR/BEAT), w=k<2?'LISTEN':k===2?'YOUR':'TURN'; if($('say').textContent!==w)say(w,k<2?'#fff':'#ffb27a'); sayT=performance.now()+200; } if(next<NOTES.length&&NOTES[next].kind==='fork'&&NOTES[next].cell===0&&NOTES[next].t-t<BEAT*1.6&&LEVEL.rows[NOTES[next].bar-1]!==LEVEL.rows[NOTES[next].bar]&&performance.now()>sayT-300)say('YOU CHOOSE','#fff');
 if(performance.now()>sayT){ $('say').style.transition='opacity .25s'; $('say').style.opacity=0; }
  $('bar').firstChild.style.transform='scaleX('+cl(t/END,0,1)+')'; $('speed').firstChild.textContent=Math.round(W.speed(t)*6*(1+energy*.35)); $('pos').textContent=W.pos()+'/4';
  W.draw(t,x,energy,dt,false); if(t>DROP*BAR)prepare(); if(LV<LEVELS.length?t>END-BAR:t>END+.8)LV<LEVELS.length?melt():finish(); }
requestAnimationFrame(frame);
window.G={get s(){ return {mode,t:ctx?songT(performance.now()):null,combo,score,cnt,x,sec,fx:fxOn,energy,hole,rail:!!rail,pad:padF?padF.frequency.value:0,dull:water?Math.round(water.frequency.value):0,lat:ctx?lat():0,...W.info()}; },begin,tilt};
