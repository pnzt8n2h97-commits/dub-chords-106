// 15 Nov 2026: Human (timing / loudness drift), Voicing (Normal / Smooth / Open), pattern slots A-D + SONG, MIDI OUT (notes + clock).
// node tests/seq-extras.js "$PWD/index.html"
const {chromium}=require('playwright');
(async()=>{
 const b=await chromium.launch({args:['--autoplay-policy=no-user-gesture-required']}); const p=await b.newPage(); const errs=[]; p.on('pageerror',e=>errs.push(e.message));
 await p.goto('file://'+process.argv[2]+'?phone=0'); await p.waitForTimeout(1500);
 await p.evaluate(()=>{const s=document.getElementById('start'); if(s)s.click();}); await p.waitForTimeout(800);
 const r=await p.evaluate(async()=>{
   const out={}, sleep=ms=>new Promise(r=>setTimeout(r,ms));
   // ---- record every voice the engine starts
   const calls=[], mv=window.makeVoice; window.makeVoice=function(m,t0,sc,isRoot){ calls.push({m,t0,sc,isRoot}); return mv.apply(this,arguments); };
   const fire=(hum)=>{ seq.hum=hum; calls.length=0; const t=ctx.currentTime+.2; seqVoices(t,0,false,t+.1,[60,64,67]); return calls.map(c=>+((c.t0-t)*1000).toFixed(2)); };
   P.strum=0;
   out.human0_offsetsMs=fire(0);                                                   // want all 0
   let mx=0, any=false; for(let k=0;k<40;k++){ fire(100).forEach(o=>{ mx=Math.max(mx,Math.abs(o)); if(Math.abs(o)>.01)any=true; }); }
   out.human100_maxOffsetMs=+mx.toFixed(1); out.human100_moves=any;                // want <= 23 (15 chord + 8 per note), true
   seq.hum=0;
   // ---- voicing: a I-vi-IV-V style walk of scale chords, total movement between chords
   const prog=[[60,64,67],[57,60,64],[65,69,72],[67,71,74],[60,64,67]];
   const move=mode=>{ let prev=null, tot=0; prog.forEach(c=>{ const v=voiceLead(prev,c,mode); if(prev)v.forEach((m,i)=>tot+=Math.abs(m-prev[Math.min(i,prev.length-1)])); prev=v; }); return tot; };
   out.voicing_moveNormal=move('off'); out.voicing_moveSmooth=move('smooth');      // want smooth < normal
   out.voicing_open=JSON.stringify([voiceLead(null,[60,64,67],'open'),voiceLead(null,[60,64,67,71],'open')]);
   // sub stays on the real root after an inversion
   seq.on=true; seq.vo='smooth'; seq.vlPrev=[60,64,67]; calls.length=0; let t=ctx.currentTime+.2; seqVoices(t,0,false,t+.1,null);
   const notes=calls.map(c=>c.m), roots=calls.filter(c=>c.isRoot).map(c=>c.m%12); out.voicing_rootsFlagged=roots.length; out.voicing_rootPcIsChordRoot=roots[0]===getNotes(seqMidi(0))[0]%12;
   seq.on=false; seq.vo='off'; seq.vlPrev=null;
   window.makeVoice=mv;
   // ---- pattern slots: B queued while A plays switches exactly where A comes round
   const fired=[], sf=window.seqFire; window.seqFire=function(t,i,d){ fired.push({i,slot:seq.slot,len:seq.len}); return sf.apply(this,arguments); };
   const until=async(f,ms)=>{ const e=performance.now()+ms; while(!f()&&performance.now()<e)await sleep(20); return f(); };
   P.bpm=180; seq.rate='1/16'; seq.len=16; document.getElementById('seqPlay').click(); await until(()=>fired.length>2,4000);
   document.getElementById('seqSlots').children[1].click(); out.slots_queued=seq.queue===1;
   out.slots_switchedToB=await until(()=>seq.slot===1,4000); await sleep(100);
   seq.len=8; seqSave(); fired.length=0;                                          // B is 8 steps
   document.getElementById('seqSlots').children[0].click(); out.slots_backToA=await until(()=>seq.slot===0,4000); await sleep(1500);
   let bad=0; for(let k=1;k<fired.length;k++){ const a=fired[k-1], c=fired[k]; if(c.slot!==a.slot){ if(c.i!==0||a.i!==a.len-1)bad++; } else if(c.i!==(a.i+1)%a.len)bad++; }
   out.slots_switches=fired.filter((f,k)=>k&&f.slot!==fired[k-1].slot).length; out.slots_badSteps=bad;   // want 1, 0 (B 8 steps -> A 16 steps, in phase)
   // SONG AB: alternates every pass
   seq.chain=[0,1]; seq.song=true; fired.length=0; await sleep(4200);
   let sw=0; bad=0; for(let k=1;k<fired.length;k++){ const a=fired[k-1], c=fired[k]; if(c.slot!==a.slot){ sw++; if(c.i!==0||a.i!==a.len-1)bad++; } else if(c.i!==(a.i+1)%a.len)bad++; }
   out.song_switches=sw; out.song_badSteps=bad;                                   // want >= 2, 0
   seq.song=false; document.getElementById('seqPlay').click(); window.seqFire=sf; await sleep(200);
   out.slots_endSlot=seq.slot;
   // ---- MIDI OUT with a fake port
   const log=[]; const port={name:'Fake Out',send:(d,ts)=>log.push({d:[...d],ts:ts==null?performance.now():ts})};
   midiAccessMain={inputs:new Map(),outputs:new Map([['f',port]])}; moFillOuts();
   mo.name='Fake Out'; mo.ch=2; mo.clock=true;
   const t0=ctx.currentTime+.1; makeVoice(60,t0,.1,true,null,0,t0+.25,null);
   const on=log.find(e=>(e.d[0]&0xf0)===0x90), off=log.find(e=>(e.d[0]&0xf0)===0x80);
   out.midi_seqNote=on&&off?{ch:(on.d[0]&15)+1,note:on.d[1],vel:on.d[2],lenMs:Math.round(off.ts-on.ts)}:null;   // want ch 3, note 60, len 250
   log.length=0; const v=makeVoice(64,ctx.currentTime,.1,true,null,0,null,null); await sleep(100);
   out.midi_heldOffBeforeRelease=log.filter(e=>(e.d[0]&0xf0)===0x80).length; v.release();
   out.midi_heldOffAfterRelease=log.filter(e=>(e.d[0]&0xf0)===0x80).length;        // want 0, 1
   log.length=0; P.bpm=120; document.getElementById('seqPlay').click(); await sleep(2600); document.getElementById('seqPlay').click(); await sleep(100);
   const ticks=log.filter(e=>e.d[0]===0xF8).map(e=>e.ts); const ivs=ticks.slice(1).map((x,i)=>x-ticks[i]);
   out.clock_start=log.filter(e=>e.d[0]===0xFA).length; out.clock_stop=log.filter(e=>e.d[0]===0xFC).length;
   out.clock_ticks=ticks.length; out.clock_meanMs=+(ivs.reduce((a,c)=>a+c,0)/ivs.length).toFixed(2);          // want 1, 1, ~ 20.83 ms at 120
   const st=log.find(e=>e.d[0]===0xFA).ts; out.clock_firstTickMinusStartMs=+(ticks[0]-st).toFixed(2); out.clock_maxJitterMs=+Math.max(...ivs.map(x=>Math.abs(x-60000/120/24))).toFixed(2);
   const ons=log.filter(e=>(e.d[0]&0xf0)===0x90).length, offs=log.filter(e=>(e.d[0]&0xf0)===0x80).length; out.notes_onOff=[ons,offs];
   mo.clock=false;
   mo.name=''; midiAccessMain=null;
   return out;});
 console.log(r); console.log('errors',errs.filter(e=>!/AudioContext/.test(e))); await b.close();})();
