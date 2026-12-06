// node tests/midi-out-vo.js   MIDI out: "Out: chords" sends every chord note, "Out: one note" only the root (owner 5 Dec)
const {chromium}=require('playwright'); const path=require('path');
(async()=>{ const b=await chromium.launch(); const p=await b.newPage(); const e=[]; p.on('pageerror',x=>e.push(x.message)); let ok=true; const chk=(n,v,x)=>{ console.log(v?'ok  ':'FAIL',n,JSON.stringify(x)); ok=ok&&!!v; };
  await p.addInitScript(()=>{ window.__out=[]; const o={name:'Fake Synth',id:'f',state:'connected',send:d=>__out.push([...d])}; navigator.requestMIDIAccess=()=>Promise.resolve({inputs:new Map(),outputs:new Map([['f',o]]),onstatechange:null,sysexEnabled:true}); });
  await p.goto('file://'+path.resolve(__dirname,'../index.html')); await p.waitForTimeout(1500); await p.evaluate(()=>{ document.getElementById('start').click(); }); await p.waitForTimeout(300);
  const r=await p.evaluate(async()=>{ const w=ms=>new Promise(r=>setTimeout(r,ms)); await enableMidi(); await w(200); midiOutSel.value='Fake Synth'; midiOutSel.dispatchEvent(new Event('change'));
    if(!P.chordOn)chordBtn.click(); const run=async one=>{ midiOutVo.value=one?'1':'0'; midiOutVo.dispatchEvent(new Event('change')); await w(50); __out.length=0; press('t',60,null); await w(150); release('t'); await w(150); return __out.filter(d=>(d[0]&0xF0)===0x90&&d[2]>0).length; };
    return {chords:await run(false),one:await run(true),saved:JSON.parse(localStorage.getItem('dubChords106.midiOut')).one}; });
  chk('chords sends several notes',r.chords>=3,r); chk('one note sends one',r.one===1,r); chk('choice remembered',r.saved===true,r); chk('no page errors',!e.length,e);
  await b.close(); process.exit(ok?0:1); })();
