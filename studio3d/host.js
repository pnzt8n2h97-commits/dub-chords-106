// The real synth page runs in a hidden frame behind the 3D picture. This file opens it, keeps every panel unfolded and gives the 3D side a small set of hands.
// .dgk lamps: plain colours, because a 3D lamp takes the first colour of a gradient (there: the white shine)
const CSS = `*,*::before,*::after{transition:none!important;animation:none!important;caret-color:#6ff5e4}
.fbar,#tfTag,#betaPop,#start,#rotateHint,#pnav,#rowCtabs,.kbrow small,#lab3d{display:none!important}
#rowC{display:flex!important;flex-wrap:wrap!important}#rowC>.sec{display:block!important}#rowC>.sec>h2{display:block!important}#rowC>.sec>.stop,#rowC>.sec>.row{display:flex!important}#rowC .midi{display:flex!important}
body.dgon #rowB{display:flex!important}
#stepsBtn,#fpatBtn,#bigBtn,#wideBtn,#viewBtn{display:none!important}
#seqGrid{margin-top:14px}
html body.dgon #dgrid .dgk .c.on+i{background:#c80000!important}html body.dgon #dgrid .dgk .c.ac+i{background:#ff9a00!important}html body.dgon #dgrid .dgk .c.now+i{background:#fff!important}
#rowC{align-items:flex-start!important}#rowC>.sec{flex:0 0 auto!important}#rowC>.sec:has(#midiBtn){width:500px!important}#rowC .midi{max-width:100%;flex-flow:row wrap!important;gap:8px;align-items:center}#rowC .midi>*{margin:0!important;max-width:100%}#rowC .midi>button{width:auto!important}#rowC>.sec:has(#outSel){margin-top:-62px!important}
#loopMix{width:max-content!important;max-width:none!important;flex-wrap:nowrap!important}#arr{width:1240px!important}#recBarBox,#packRow,#lpStack{width:1040px!important;box-sizing:border-box}
#synth header{position:relative}#synth header .stripe,#tipBtn{display:none!important}#s3pick{position:absolute;left:1131px;top:8px;width:757px}#s3pick .pickrow{width:518px!important;margin:0!important}#s3pick .tabs{position:absolute;left:0;top:98px;width:100%;margin:0!important;flex-wrap:nowrap}#s3pick .tab{flex:1 1 auto;padding:8px 6px;white-space:nowrap}
body>.shOv{inset:auto!important;left:20px!important;top:2400px!important;width:620px!important;height:auto!important;min-height:0!important;padding:26px!important;box-sizing:border-box}body>.shOv video{height:600px!important;width:auto!important;max-height:none!important}
#s3nav,#s3menu,#s3ask,#s3drums,#s3mix{position:fixed;left:20px;font-family:"Helvetica Neue",Arial,sans-serif;color:#f1f0ea;box-sizing:border-box}
#s3nav{top:4900px;width:1360px;display:flex;gap:9px;align-items:stretch;height:52px}#s3nav button{flex:0 0 auto;padding:0 16px;font:700 14px "Avenir Next","Helvetica Neue",sans-serif;letter-spacing:.6px}
#s3nav button.on,#s3menu button.on,#s3ask button.on{background:#e8692c!important;color:#1d0d04!important}#s3hint{flex:1;background:#071214;border-radius:5px;padding:6px 12px;overflow:hidden;color:#6ff5e4}#s3hint span{display:block;font:700 11px "Helvetica Neue";letter-spacing:1px;color:#46cfc0;white-space:nowrap}#s3hint b{display:block;font:600 11.5px/13px "Helvetica Neue";margin-top:2px;color:#d6ece8}
#s3menu{top:3500px;column-gap:12px;font-size:13px}#s3menu h5{margin:8px 0 6px;font:700 12px "Helvetica Neue";letter-spacing:1px;text-transform:uppercase;color:#46cfc0;break-after:avoid}#s3menu button{display:block;width:100%;height:30px;margin:0 0 7px;padding:0 10px;text-align:left;font:600 13px "Helvetica Neue";break-inside:avoid;overflow:hidden;white-space:nowrap}
#s3ask{top:3500px;width:430px;padding:10px}#s3ask p{font:500 16px/22px "Helvetica Neue";margin:0 0 16px}#s3ask input{color:#d6fff6;width:100%;height:36px;font-size:16px;margin-bottom:16px;box-sizing:border-box}#s3ask div{display:flex;gap:10px}#s3ask button{width:120px;height:38px;font:700 14px "Helvetica Neue"}
#s3drums,#s3mix{top:4500px;width:900px;height:380px;padding:60px}#s3mix{left:960px;width:700px}#s3drums h1,#s3mix h1{font:italic 800 52px "Helvetica Neue";letter-spacing:2px;margin:0 0 14px}#s3drums p,#s3mix p{font:500 19px/27px "Helvetica Neue";margin:0 0 34px;color:#c9c9c4}#s3drums button,#s3mix button{height:52px;padding:0 24px;margin-right:14px;font:700 17px "Helvetica Neue"}`;
export async function openHost(frame) {
  const W = 1728, H = 5000; Object.assign(frame.style, { position: 'fixed', left: '-3000px', top: 0, width: W + 'px', height: H + 'px', border: 0 });
  // it stands beside the window, not behind the picture: Safari would repaint it all the time (26 pictures a second instead of 60)
  await new Promise(r => { frame.onload = r; frame.src = 'index.html?phone=0&in3d=1' + location.hash });
  const win = frame.contentWindow, doc = win.document, js = s => win.eval(s);
  Object.defineProperty(win, 'innerHeight', { get: () => 1000, configurable: true });
  const st = doc.createElement('style'); st.textContent = CSS; doc.head.append(st);
  // folds stay open, and nothing about folds or zoom is written over what the person chose on the normal page
  const set = win.Storage.prototype.setItem; win.Storage.prototype.setItem = function (k, v) { if (!/fold|sizeLvl|wide|\.big|openV/i.test(k)) set.call(this, k, v) };
  const fold0 = win.foldSet; win.foldSet = (d, on) => fold0(d, d.id !== 'scope'); win.focusOn = () => {}; win.mixFocusUpd = () => {};
  const open = () => { js('fold.D.forEach(d=>foldSet(d,true))'); doc.querySelectorAll('#rowC>.sec').forEach(s => s.classList.add('open')) };
  // iPad: the normal page pins the keys to the bottom of the screen. In 3D they belong on the synth.
  win.kbPin = () => {}; js('if(kbHome){kbHome.replaceWith(document.querySelector(".kbrow"));kbHome=null}document.body.style.paddingBottom=""');
  // the presets sit on the synth itself, in the free space right of the display (on the normal page they are in the row below)
  const pick = doc.querySelector('.tabs').parentElement; pick.id = 's3pick'; doc.querySelector('#synth header').append(pick);
  open(); js('foldRefit()');
  // the page likes to re-fit itself to the window (bigger in drum mode, one column on small screens). In 3D the machines must keep their size.
  const syn = doc.getElementById('synth'), size = { width: '2025px', minWidth: '2025px', transform: 'scale(.845)' }, hold = () => { Object.assign(syn.style, size); doc.documentElement.classList.add('sf1', 'fx5') };
  for (const f of ['fit', 'lockWidth', 'mainFit', 'foldRefit']) { const was = win[f]; win[f] = (...a) => { const r = was(...a); hold(); return r } } hold(); await new Promise(r => setTimeout(r, 400));
  return { frame, win, doc, js, open };
}
