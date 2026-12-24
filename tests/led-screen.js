// LED screen (23 Dec 2026): chord while playing, current sound at rest, never stuck on the last demo.   node tests/led-screen.js <index.html>   -> OK
const {chromium}=require('playwright');
(async()=>{ const b=await chromium.launch({channel:process.env.PW_CHANNEL||undefined,args:['--mute-audio','--autoplay-policy=no-user-gesture-required']}), bad=[], ok=(n,v,got)=>{ if(!v)bad.push(n+': '+JSON.stringify(got)); };
 try{ const p=await b.newPage({viewport:{width:1728,height:1000}}); p.on('pageerror',e=>bad.push('error '+e.message)); await p.goto('file://'+process.argv[2]+'?phone=0'); await p.waitForTimeout(1500);
 const led=()=>p.evaluate(()=>[...document.getElementById('lcd3d').children].map(x=>x.textContent)), log=async(n,v)=>{ if(process.env.LOG)console.log(n,v); return v; }, wait=ms=>p.waitForTimeout(ms);
 await p.evaluate(()=>{ const s=document.getElementById('start'); if(s)s.click(); ensureAudio(); }); await wait(300); let x=await log('open',await led()); ok('at rest: sound',/^Sound/.test(x[0]),x);
 await p.evaluate(()=>press('t1',startMidi())); await wait(150); const c=await p.evaluate(()=>chordName(getNotes(startMidi()))); x=await log('key held',await led()); ok('key: chord',x[1]===c,x); await p.evaluate(()=>release('t1')); await wait(1000); x=await led(); ok('after the key: sound',/^Sound/.test(x[0]),x);
 await p.click('#seqPlay'); const seen=new Set(); for(let i=0;i<40;i++){ await wait(100); x=await led(); seen.add(x[1]); } await log('playing',[x,[...seen]]); ok('pattern: chords',/^(Chord|Note)/.test(x[0]),x);
 if(process.env.SHOT)await p.screenshot({path:process.env.SHOT});
 await p.click('#seqPlay'); await wait(1100); x=await log('stopped',await led()); ok('stopped: sound',/^Sound/.test(x[0]),x);
 const want=await p.evaluate(()=>{ showTab('pre'); presetSel.selectedIndex=2; presetSel.onchange&&presetSel.onchange(); presetSel.dispatchEvent(new Event('change')); return presetSel.options[presetSel.selectedIndex].text.trim(); }); await wait(3500); x=await log('preset',await led()); ok('new sound: its name',x[1]===want,[x,want]);
 await p.evaluate(()=>tabPick('user')); await wait(200); x=await led(); ok('USER tab keeps the name',x[1]===want,x);
 await p.evaluate(()=>{ const i=[...document.querySelectorAll('.sl input[type=range]')].find(e=>e.offsetParent); i.dispatchEvent(new Event('input',{bubbles:true})); }); await wait(200); x=await log('fader',await led()); ok('fader shows',x.length===3,x); await wait(1800); x=await led(); ok('fader goes away',x[1]===want,x);
 await p.evaluate(()=>tabPick('drum')); await wait(400); x=await log('drums',await led()); ok('drums: the kit',/^Drums/.test(x[0])&&/909/.test(x[1]),x); await p.evaluate(()=>{ seq.steps[0].s=1; }); await p.click('#seqPlay'); await wait(500); x=await led(); ok('drums playing: still the kit',/^Drums/.test(x[0]),x);
 }catch(e){ bad.push('stopped: '+e.message.slice(0,200)); } console.log(bad.length?'FAIL '+bad.join(' ; '):'OK'); await b.close(); process.exit(bad.length?1:0); })();
