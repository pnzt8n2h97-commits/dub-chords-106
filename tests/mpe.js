// 31 Dec 2026: MPE keyboards. Sends the messages a real one sends and measures the SOUND of each finger. node tests/mpe.js "$PWD/index.html"  -> OK / FAIL
const {chromium}=require('playwright');
(async()=>{ const b=await chromium.launch({args:['--mute-audio','--autoplay-policy=no-user-gesture-required']}); const p=await b.newPage({viewport:{width:1728,height:997}}); const errs=[]; p.on('pageerror',e=>errs.push(e.message));
 await p.goto('file://'+process.argv[2]+'?phone=0'); await p.waitForTimeout(1500);
 const r=await p.evaluate(async()=>{ const W=ms=>new Promise(r=>setTimeout(r,ms)), out=[], ok=(n,c,v)=>out.push([c?'ok  ':'FAIL',n,v===undefined?'':v]);
  ensureAudio(); await ctx.resume(); await Promise.all(nodes.wl||[]); await W(500);
  Object.assign(P,{o1l:1,o1w:'sawtooth',o1o:0,o1s:0,o1d:0,o2l:0,o3l:0,subL:0,nzL:0,famt:0,fkey:0,fq:0,fc:9000,lfoV:0,porta:0,strum:0,aA:.002,aD:.1,aS:1,aR:.05,vmode:'Poly 1',pmEnv:0,pmOsc:0}); updCut(); updLFO(); if(P.chordOn)toggleChords();
  const an=ctx.createAnalyser(); an.fftSize=32768; an.smoothingTimeConstant=0; nodes.synth.connect(an);
  const tx=(...d)=>onMidi({data:d,timeStamp:performance.now(),target:{name:'test'}});
  const spec=async()=>{ await W(900); const a=new Float32Array(an.frequencyBinCount); an.getFloatFrequencyData(a); return a; };
  const hz=n=>440*Math.pow(2,(n-69)/12), at=(a,f)=>{ const i=Math.round(f/ctx.sampleRate*32768); return Math.max(...a.slice(i-2,i+3)); };
  const has=(a,n)=>at(a,hz(n))>-50, bend=(c,semi,r)=>{ const v=Math.round(8192+semi/r*8192); tx(0xE0|c,v&127,v>>7); };
  let a;
  // off: exactly as before
  ok('off by default',!mpe.on); tx(0x91,60,100); bend(1,2,2); a=await spec(); ok('off: a normal bend moves the note 2 semitones',has(a,62)&&!has(a,60)); bend(1,0,2); tx(0x81,60,0);
  // the keyboard announces itself
  tx(0xB0,101,0); tx(0xB0,100,6); tx(0xB0,6,15); ok('turns on by itself',mpe.on&&document.getElementById('mpeBtn').classList.contains('on'));
  bend(1,0,48); bend(2,0,48); tx(0xB1,74,64); tx(0xB2,74,20); tx(0x91,60,100); tx(0x92,67,100); a=await spec(); ok('two fingers, two notes',has(a,60)&&has(a,67));
  const fc=P.fc; bend(1,5,48); a=await spec(); ok('only finger 1 bends',has(a,65)&&has(a,67)&&!has(a,60));
  bend(1,-12,48); a=await spec(); ok('an octave down',has(a,48)&&has(a,67)); bend(1,0,48);
  a=await spec(); const h=n=>at(a,hz(n)*8), h1=h(60), h2=h(67), l1=at(a,hz(60)); tx(0xB1,74,0); a=await spec();
  ok('slide down darkens finger 1 only, dB',h(60)<h1-3&&Math.abs(h(67)-h2)<1.5,[(h(60)-h1).toFixed(1),(h(67)-h2).toFixed(1)].join(' / ')); ok('slide leaves the Cutoff knob alone',P.fc===fc); tx(0xB1,74,64);
  tx(0xD1,127); a=await spec(); ok('press: finger 1 is 6 dB louder',Math.abs(at(a,hz(60))-l1-6)<1,(at(a,hz(60))-l1).toFixed(1)); tx(0xD1,0);
  bend(0,2,2); a=await spec(); ok('the master wheel still bends both',has(a,62)&&has(a,69)); bend(0,0,2);
  tx(0x81,60,0); await W(300); bend(1,7,48); tx(0x91,64,100); a=await spec(); ok('a bend sent before the key counts',has(a,71)&&has(a,67)); tx(0x81,64,0); bend(1,0,48);
  tx(0x93,67,100); tx(0x82,67,0); a=await spec(); ok('same note, two fingers: the last one holds it',has(a,67)); tx(0x83,67,0); await W(400); ok('no stuck notes',!Object.keys(active).length&&!allVoices.size,allVoices.size);
  tx(0xB0,64,127); tx(0x91,60,100); tx(0x81,60,0); await W(200); ok('pedal holds',!!active.m60); tx(0xB0,64,0); await W(500); ok('pedal lets go',!active.m60);
  tx(0xB1,101,0); tx(0xB1,100,0); tx(0xB1,6,24); bend(1,12,24); tx(0x91,60,100); a=await spec(); ok('bend range from the keyboard (24)',has(a,72)); tx(0x81,60,0); await W(300);
  tx(0x90,60,100); a=await spec(); ok('a normal key after a bent finger plays in tune',has(a,60)); tx(0x80,60,0); bend(1,0,24); await W(300);
  toggleChords(); tx(0x91,60,100); await W(100); const ns=active.m60.vs.length; ok('chord mode: the whole chord follows the finger',ns>1&&mpe.keys.m60.vs.size===ns,ns); tx(0x81,60,0); toggleChords(); await W(400);
  P.vmode='Unison'; tx(0x91,60,100); tx(0x92,67,100); await W(300); tx(0x82,67,0); await W(400); bend(1,2,24); a=await spec(); ok('Unison: back on the first key, still bends',has(a,62)); tx(0x81,60,0); bend(1,0,24); P.vmode='Poly 1'; await W(400);
  P.o1w='square'; tx(0x91,60,100); bend(1,7,24); a=await spec(); ok('square wave bends',has(a,67)&&!has(a,60)); tx(0x81,60,0); await W(400);
  document.getElementById('mpeBtn').click(); ok('button turns it off',!mpe.on); tx(0xB0,101,0); tx(0xB0,100,6); tx(0xB0,6,15); ok('off by hand stays off',!mpe.on); document.getElementById('mpeBtn').click(); ok('and on again',mpe.on);
  await W(300); ok('nothing left running',!allVoices.size&&Object.values(mpe.keys).every(k=>!k.vs.size));
  return out; });
 r.forEach(x=>console.log(x.join(' '))); const good=r.every(x=>x[0]!=='FAIL')&&!errs.length; console.log(errs,good?'OK':'FAIL'); await b.close(); process.exit(good?0:1); })();
