// 24 Dec 2026: MIDI STRIP DOWN, a multi-part file becomes mixer strips. node tests/midi-strip.js "$PWD/index.html" [song.mid ...]  -> OK / FAIL
const {chromium}=require('playwright'), fs=require('fs');
const vl=n=>n<128?[n]:[128|n>>7,n&127], trk=(name,ch,pg,ev)=>{      // ev: [tick, note, length]
  const e=[]; ev.forEach(([t,m,l])=>{ e.push([t,1,[0x90|ch,m,90]],[t+l,0,[0x80|ch,m,0]]); }); e.sort((a,b)=>a[0]-b[0]||a[1]-b[1]);
  const d=[0,0xFF,3,name.length,...Buffer.from(name),0,0xC0|ch,pg]; let at=0; e.forEach(([t,,x])=>{ d.push(...vl(t-at),...x); at=t; }); d.push(0,0xFF,0x2F,0);
  return [...Buffer.from('MTrk'),d.length>>24&255,d.length>>16&255,d.length>>8&255,d.length&255,...d]; };
const bar=[0,1,2,3], T=96, song=Buffer.from([...Buffer.from('MThd'),0,0,0,6,0,1,0,6,0,T,...[...Buffer.from('MTrk'),0,0,0,11,0,0xFF,0x51,3,0x09,0x27,0xC0,0,0xFF,0x2F,0],
  ...trk('Beat',9,0,bar.flatMap(b=>[0,1,2,3].map(q=>[b*384+q*96,q%2?38:36,12]))), ...trk('Low',0,33,bar.map(b=>[b*384,40,96])), ...trk('Stabs',1,4,bar.flatMap(b=>[60,63,67].map(m=>[b*384+48,m,24]))),
  ...trk('Strings',2,48,bar.flatMap(b=>[72,75].map(m=>[b*384,m,380]))), ...trk('Lead',3,80,bar.map(b=>[b*384+192,79,48]))]);
(async()=>{
 const b=await chromium.launch({args:['--autoplay-policy=no-user-gesture-required']}); let fail=0;
 const shuf=Buffer.from([...Buffer.from('MThd'),0,0,0,6,0,1,0,2,0,T,...trk('Drums',9,0,bar.flatMap(b=>[0,64,96,160,192,256].map(x=>[b*384+x,42,10]))),...trk('Bass',0,33,bar.flatMap(b=>[0,64,160].map(x=>[b*384+x,40,20])))]);
 const files=[{name:'test.mid',buffer:song},{name:'shuffle.mid',buffer:shuf},...process.argv.slice(3).map(f=>({name:f.split('/').pop(),buffer:fs.readFileSync(f)}))];
 for(const f of files){
  const p=await b.newPage({viewport:{width:1440,height:900}}), errs=[]; p.on('pageerror',e=>errs.push(e.message)); p.on('console',m=>{ if(/FREEZE failed/.test(m.text()))errs.push(m.text()); });
  await p.goto('file://'+process.argv[2]+'?phone=0'); await p.waitForTimeout(1500); await p.evaluate(()=>{const s=document.getElementById('start'); if(s)s.click();}); await p.waitForTimeout(600);
  const pre=await p.evaluate(()=>{ inScaleSet(true); return {tab:curTab(),fc:P.fc,steps:JSON.stringify(seq.steps),len:seq.len}; });
  await p.setInputFiles('#seqMidiFile',{name:f.name,mimeType:'audio/midi',buffer:f.buffer}); await p.waitForSelector('#midiAsk[open]',{timeout:5000});
  const ask=await p.$$eval('#midiAsk label.part',l=>l.map(x=>(x.querySelector('input').checked?'[x] ':'[ ] ')+x.textContent)); if(process.env.SHOT)await p.screenshot({path:process.env.SHOT+'/'+f.name+'-ask.png'});
  const want=ask.filter(x=>x[1]==='x').length, t0=Date.now(); await p.click('#midiAsk button:has-text("STRIP DOWN")');
  await p.waitForFunction(()=>/parts are in the mixer|None of|Could not/.test((document.getElementById('seqMidiMsg')||{}).textContent),null,{timeout:300000}); const s=(Date.now()-t0)/1000; await p.waitForTimeout(500);
  if(process.env.SHOT)await p.screenshot({path:process.env.SHOT+'/'+f.name+'-mix.png'});
  const r=await p.evaluate(pre=>({rate:(((lp.layers[0]||{}).frz||{snap:{seq:{}}}).snap.seq||{}).rate,msg:seqMidiMsg.textContent,bpm:P.bpm,bars:lp.bars,pads:[...new Set((((lp.layers[0]||{}).frz||{snap:{seq:{steps:[]}}}).snap.seq.steps).flatMap(s=>s.s&&s.n||[]).map(n=>n%12))].sort((x,y)=>x-y).join(),layers:lp.layers.map(l=>{ const a=l.buf.getChannelData(0); let e=0,k=0; for(const x of a){e+=x*x;k=Math.max(k,Math.abs(x));} return {tag:l.tag,vol:l.vol,rms:+Math.sqrt(e/a.length).toFixed(4),peak:+k.toFixed(2),notes:l.notes.length,pcs:[...new Set(l.notes.map(n=>n.m%12))].sort((x,y)=>x-y).join(),dur:+l.buf.duration.toFixed(2)}; }),
    back:curTab()===pre.tab&&P.fc===pre.fc&&JSON.stringify(seq.steps)===pre.steps&&seq.len===pre.len,lock:inScale.on}),pre);
  const bad=[]; if(r.layers.length!==want){ if(!/does not play in those bars/.test(r.msg))bad.push('strips '+r.layers.length+' of '+want); }; if(r.layers.some(l=>l.rms<.001))bad.push('silent strip'); if(!r.back)bad.push('own sound / pattern not restored'); if(!r.lock)bad.push('IN SCALE not restored'); if(errs.length)bad.push(...errs);
  if(f.buffer===song){ if(r.layers.map(l=>l.tag).join()!=='DRUMS,BASS,CHORDS,PAD,LEAD')bad.push('wrong parts'); if(r.pads!=='0,2')bad.push('drum pads '+r.pads); if(r.rate!=='1/16')bad.push('grid '+r.rate); if(r.bpm!==100||r.bars!==4)bad.push('tempo / length'); if(r.layers[2]&&r.layers[2].pcs!=='0,3,7')bad.push('chord notes changed'); }
  { const m=await p.evaluate(a=>{ const sel=SELS(), has=(t,n)=>[...sel[t].options].some(o=>(o.value||o.textContent)===n), f=midiFileParse(new Uint8Array(a).buffer), one=()=>midiParts(f).map(x=>x.snd.join(':')), s=one(), syn=s.filter(x=>!x.startsWith('drum:'));      // 25 Dec: smart sounds
    return {gone:[...new Set(Object.values(MIDI_BANK).flatMap(b=>Object.values(b).join(',').split(',')))].filter(k=>{ const i=k.indexOf(':'); return !midiSound(k)||!has(k.slice(0,i),k.slice(i+1)); }).concat(Object.values(MIDI_KITS).flat().filter(k=>!has('drum',k))),twice:syn.length-new Set(syn).size,same:one().join()===s.join(),fam:midiParts(f).map(x=>x.fam).join(),gm:MIDI_GM.length}; },[...f.buffer]);
   if(m.gone.length)bad.push('sounds that do not exist: '+m.gone); if(m.twice&&ask.length<9)bad.push('the same sound twice'); if(!m.same)bad.push('other sounds on a second try'); if(m.gm!==120)bad.push('GM list'); if(f.buffer===song&&m.fam!=='drums,bass,stab,strings,lead')bad.push('families '+m.fam); }
  if(f.buffer===shuf&&r.rate!=='1/8T')bad.push('shuffle on '+r.rate);
  if(f.buffer===shuf){ const o=await p.evaluate(a=>{ const r=seqImportMidi(new Uint8Array(a).buffer); return r.rate+' '+r.len+' '+seq.steps.slice(0,12).map(x=>x.s?1:0).join(''); },[...shuf]); if(o!=='1/8T 48 101001000000')bad.push('OPEN AS IS on shuffle: '+o); }
  await p.evaluate(()=>loopPlay.onclick()); await p.waitForTimeout(700); if(!await p.evaluate(()=>lp.playing&&lp.layers.every(l=>l.src)))bad.push('PLAY does not start all strips');
  console.log('\n'+f.name,s.toFixed(1)+' s',bad.length?'FAIL '+bad.join('; '):'OK'); console.log(ask.join('\n')); console.log(r.msg,'|',r.bpm,'BPM'); console.log(r.layers.map(l=>JSON.stringify(l)).join('\n')); fail+=bad.length; await p.close();
 }
 console.log(fail?'FAIL':'OK'); await b.close(); process.exit(fail?1:0);
})().catch(e=>{ console.error(e); process.exit(1); });
