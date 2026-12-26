// Everything you see: track, city, ship, pads, echoes. The track is a function of song time, so a pad always reaches the ship exactly on its beat.
import * as T from 'three';
import {EffectComposer} from './lib/postprocessing/EffectComposer.js'; import {RenderPass} from './lib/postprocessing/RenderPass.js'; import {UnrealBloomPass} from './lib/postprocessing/UnrealBloomPass.js'; import {ShaderPass} from './lib/postprocessing/ShaderPass.js'; import {OutputPass} from './lib/postprocessing/OutputPass.js';
import {scenery,skyGL,SUN} from './scenery.js';
import {NOTES,LANE,railX,DOT,BAR,BEAT,END,LEVEL,callsOf} from './song.js';
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z), C=h=>new T.Color(h), lerp=(a,b,k)=>a+(b-a)*k, cl=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)), ss=(a,b,v)=>{ v=cl((v-a)/(b-a)); return v*v*(3-2*v); };
let seed=7; const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;

// ---- speed -> distance: S(t) metres after t seconds ----
// PACE: metres on the road per metre on the speedometer. Small = the gates sit close together, so you can read two bars ahead like sheet music.
const PACE=.56, T0=-8, DT=.02, KEY=[[-9,60],[0,74],[2,86],[9.5,96],[10,112],[17.9,116],[18.2,78],[19.9,84],[20.1,158],[29,172],[30.5,120],[34,80],[60,80]];
export const speedAt=t=>{ const b=t/BAR; let i=1; while(i<KEY.length-1&&KEY[i][0]<b)i++; return LEVEL.speed*lerp(KEY[i-1][1],KEY[i][1],ss(KEY[i-1][0],KEY[i][0],b)); };
let ST=[0], N=0, fr=[], LOOK=[];
export const S=t=>{ const f=cl((t-T0)/DT,0,ST.length-2), i=Math.floor(f); return lerp(ST[i],ST[i+1],f-i); };
let ti=0; const timeAt=s=>{ while(ti<ST.length-2&&ST[ti+1]<s)ti++; while(ti>0&&ST[ti]>s)ti--; return T0+(ti+(s-ST[ti])/(ST[ti+1]-ST[ti]))*DT; };

// ---- the track's centre line: position + right / up / forward every 2 m ----
const DS=2; function layout(){ seed=7; ti=0; ST=[0]; for(let i=1;i<(END+30-T0)/DT;i++)ST.push(ST[i-1]+speedAt(T0+i*DT)*PACE*DT); N=Math.floor(ST[ST.length-1]/DS)-1; fr=[]; LOOK=LEVEL.look.map(l=>Object.fromEntries(Object.entries(l).map(([k,v])=>[k,C(v)])));
  const p=V(), up=V(0,1,0);
  // LEVEL.circuit: yaw = left / right, hill = up / down, each [size, length, start]. The break climbs and the drop dives. Limits: size / length under .004 for yaw, .0012 for hill, or you cannot read the road.
  const Z=LEVEL.circuit, wav=(l,s)=>l.reduce((a,[A,P,o])=>a+A*Math.sin(s/P+o),0), yaw=s=>wav(Z.yaw,s), hump=(a,b,s)=>{ const k=cl((s-S(a*BAR))/(S(b*BAR)-S(a*BAR))); return Math.sin(Math.PI*k)**2; };
  for(let i=0;i<=N;i++){ const s=i*DS, y=yaw(s), q=wav(Z.hill,s)+.2*hump(17.4,20,s)-.3*hump(19.9,22.6,s), f=V(Math.sin(y)*Math.cos(q),Math.sin(q),-Math.cos(y)*Math.cos(q)), r=f.clone().cross(up).normalize(), u=r.clone().cross(f);
    const a=(yaw(s+20)-yaw(s-20))/40*130+wav(Z.roll||[],s)+Math.PI*2*(Z.spins||[]).reduce((x,b)=>x+ss(S(b*BAR),S((b+1.6)*BAR),s),0), R=r.clone().multiplyScalar(Math.cos(a)).addScaledVector(u,-Math.sin(a)), U=u.clone().multiplyScalar(Math.cos(a)).addScaledVector(r,Math.sin(a));
    fr.push({p:p.clone(),r:R,u:U,f,flat:r}); p.addScaledVector(f,DS); } }
const F={p:V(),r:V(),u:V(),f:V()};
const frame=(s,o=F)=>{ const k=cl(s/DS,0,N-1), i=Math.floor(k), a=fr[i], b=fr[i+1]; for(const q of ['p','r','u','f'])o[q].lerpVectors(a[q],b[q],k-i); return o; };
const at=(s,x,y,v)=>{ frame(s); return v.copy(F.p).addScaledVector(F.r,x).addScaledVector(F.u,y); };
const M4=new T.Matrix4(), back=V(), basis=(s,x,y,m=M4)=>{ frame(s); back.copy(F.f).negate(); m.makeBasis(F.r,F.u,back); return m.setPosition(F.p.x+F.r.x*x+F.u.x*y,F.p.y+F.r.y*x+F.u.y*y,F.p.z+F.r.z*x+F.u.z*y); };

// ---- three looks a level, one per synth sound (levels.js) ----
const tmp0=new T.Vector3();
const HOT=C('#ff6a1a'), LC=['#ff3d22','#ffc21f','#2f9bff'].map(C), v3=c=>`vec3(${c.r.toFixed(4)},${c.g.toFixed(4)},${c.b.toFixed(4)})`, laneGL=`vec3 lc(float l){ return l<0.?mix(${v3(LC[1])},${v3(LC[0])},-l):mix(${v3(LC[1])},${v3(LC[2])},l); }`;      // left red, middle yellow, right blue
export function makeWorld(canvas,old){ layout();
  const gl=old?old.gl:new T.WebGLRenderer({canvas,antialias:false,powerPreference:'high-performance'}); gl.toneMapping=T.ACESFilmicToneMapping; gl.toneMappingExposure=1.0;
  const sc=new T.Scene(); sc.fog=new T.FogExp2(0,.0042); const cam=new T.PerspectiveCamera(68,1,.1,4000);
  const spec=new Uint8Array(64), specT=new T.DataTexture(spec,64,1,T.RedFormat); specT.magFilter=T.LinearFilter;
  const U={uT:{value:0},uS:{value:0},uBeat:{value:0},uE:{value:0},uSpec:{value:specT},uFog:{value:C(0)},uLine:{value:C(0)},uSky:{value:C(0)},uSun:{value:C(0)},uHot:{value:HOT},uK:{value:.0042},uClock:{value:0},uHit:{value:0},uRide:{value:-1},uWave:{value:0}};
  // the road ahead bends up like a wave: a low camera, but the far tiles still face you (owner 26 Dec: the high camera was too high)
  const WAVE='uniform float uWave; vec4 wave(vec4 p){ float d=max(0.,-p.z-16.), a=min(d,130.); p.y+=uWave*(a*a+2.*a*(d-a)); return p; }\n', bent=m=>{ m.onBeforeCompile=s=>{ s.uniforms.uWave=U.uWave; s.vertexShader=WAVE+s.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\n gl_Position=projectionMatrix*wave(mvPosition);'); }; return m; };
  const FOG='float fogOf(float d){ return 1.-exp(-uK*uK*d*d); }';
  const mat=(vs,fs,o={},far)=>new T.ShaderMaterial(Object.assign({uniforms:U,vertexShader:far?vs:WAVE+vs.replace(/projectionMatrix\*modelViewMatrix\*(vec4\(\w+,1\.\))/g,'projectionMatrix*wave(modelViewMatrix*$1)').replace(/projectionMatrix\*p\b/g,'projectionMatrix*wave(p)'),fragmentShader:'uniform float uT,uS,uBeat,uE,uK,uClock,uHit,uRide; uniform vec3 uFog,uLine,uSky,uSun,uHot; uniform sampler2D uSpec;\n'+FOG+fs.replace('gl_FragColor=vec4(mix(c,uFog,fogOf(z)),1.);',m=>'if(fogOf(z)>.86+.13*fract(sin(dot(gl_FragCoord.xy,vec2(12.9,78.2)))*43758.5))discard; '+m)},o));

  const SKY=skyGL(LEVEL.env), DECK=v3(C(LEVEL.deck));
  // track ribbon: floor + two walls that are the spectrum analyser
  { const pos=[],dat=[],idx=[],nor=[], X=[[-10.2,2.6],[-8.4,0],[8.4,0],[10.2,2.6]], v=V();
    for(let i=0;i<N;i+=2){ const s=i*DS, t=timeAt(s); for(const [x,y] of X){ at(s,x,y,v); pos.push(v.x,v.y,v.z); nor.push(F.u.x,F.u.y,F.u.z); dat.push(x,y/2.6,s,t/BEAT); } if(i){ const b=pos.length/3-8; for(let k=0;k<3;k++)idx.push(b+k,b+k+1,b+k+4,b+k+1,b+k+5,b+k+4); } }
    const g=new T.BufferGeometry(); g.setAttribute('position',new T.Float32BufferAttribute(pos,3)); g.setAttribute('dat',new T.Float32BufferAttribute(dat,4)); g.setAttribute('normal',new T.Float32BufferAttribute(nor,3)); g.setIndex(idx);
    const m=new T.Mesh(g,mat('attribute vec4 dat; varying vec4 d; varying float z; varying vec3 wp,un; void main(){ d=dat; wp=position; un=normal; vec4 p=modelViewMatrix*vec4(position,1.); z=-p.z; gl_Position=projectionMatrix*p; }',SKY+`
      varying vec4 d; varying float z; varying vec3 wp,un;
      float ln(float v,float w){ float a=fwidth(v); return smoothstep(w+a,w,abs(v))*min(1.,w*3./a+.15); }
      float h(vec2 p){ return fract(sin(dot(p,vec2(12.9,78.2)))*43758.5); }
      void main(){ float ahead=d.z-uS; vec3 deck=${DECK}, c=deck*.09+uFog*.05;
        if(d.y>.02){ float cell=floor(d.z/3.); float lev=texture2D(uSpec,vec2(fract(cell*.0371),.5)).r; float on=step(d.y,lev*1.15+.06)*step(.18,fract(d.z/3.))*step(.25,fract(d.y*7.)); c+=uLine*on*(.16+.5*d.y*d.y); c+=uLine*smoothstep(.95,1.,d.y)*1.1; }
        else { vec2 tile=vec2(floor(d.x/1.4),floor(d.z/2.8)); float seam=step(.03,fract(d.x/1.4))*step(.02,fract(d.z/2.8)); c=(deck*(.10+.16*h(tile))+uFog*.07)*mix(.45,1.,seam);
          float b=d.w-floor(d.w+.5), br=d.w/4.-floor(d.w/4.+.5); c+=uLine*(ln(b*4.,.018)*.35+ln(br*16.,.09)*1.1);
          c+=uLine*.28*(ln(d.x-2.5,.03)+ln(d.x+2.5,.03)); c+=uLine*1.3*smoothstep(8.1,8.3,abs(d.x));
          float w=ahead-(1.-uBeat)*150.; c+=uLine*uBeat*.13*exp(-w*w/160.); c+=uHot*uHit*.2*exp(-abs(ahead-(1.-uHit)*220.)/14.);
          float e=8.4-abs(d.x), rough=.75+.25*h(floor(vec2(d.x*3.,d.z*.8))); float cell=floor(d.z/3.), lev=texture2D(uSpec,vec2(fract(cell*.0371),.5)).r; c+=uLine*step(e/4.2,lev*1.1)*step(.18,fract(d.z/3.))*step(.25,fract(e*1.7))*.13*exp(-e*.45)*rough;
          c+=uSun*rough*.2*exp(-pow(d.x+1.5*sin(d.z*.01),2.)/10.)*smoothstep(15.,220.,z); c*=.55+.45*step(.02,fract(d.z/22.4)); c+=vec3(.05)*step(fract((d.z+abs(d.x)*1.2)/44.8),.12)*step(6.4,abs(d.x))*step(abs(d.x),7.7); }
        if(d.y<.02){ vec3 vd=normalize(wp-cameraPosition), nn=normalize(un+vec3(vn(wp.xz*1.3)-.5,0.,vn(wp.zx*1.3+7.)-.5)*.05); float wet=smoothstep(.34,.62,vn(vec2(d.x*.16,d.z*.05))), fre=pow(1.-clamp(dot(-vd,nn),0.,1.),3.); c=mix(c,skyr(reflect(vd,nn)),(.05+.55*fre)*(.35+.65*wet)); }
        gl_FragColor=vec4(mix(c,uFog,fogOf(z)),1.); }`,{side:T.DoubleSide})); m.frustumCulled=false; sc.add(m); }
  scenery({T,sc,mat,LEVEL,S,BAR,END,fr,N,DS,at,basis,rnd,V,C,SKY});

  // hex arch on every bar, a floating city left and right
  const L=S(END+14);
  { const g=new T.TorusGeometry(17,.22,4,LEVEL.arch||6), n=Math.floor(END/BAR)+6, m=new T.InstancedMesh(g,mat('attribute float bt; varying float z,b; void main(){ b=bt; vec4 p=modelViewMatrix*instanceMatrix*vec4(position,1.); z=-p.z; gl_Position=projectionMatrix*p; }',
      'varying float z,b; void main(){ float near=exp(-abs(b-uT)*1.6); gl_FragColor=vec4(mix(uLine*(.22+.8*uBeat*near+.4*near),uFog,fogOf(z)),1.); }'),n), bt=[];
    for(let i=0;i<n;i++){ m.setMatrixAt(i,basis(S(i*BAR),0,4)); bt.push(i*BAR); } g.setAttribute('bt',new T.InstancedBufferAttribute(new Float32Array(bt),1)); m.frustumCulled=false; sc.add(m); }
  if(LEVEL.env==='city'||LEVEL.env==='tunnel'){ const n=LEVEL.env==='city'?1500:700, g=new T.BoxGeometry(1,1,1), id=new Float32Array(n), m=new T.InstancedMesh(g,mat(`attribute float id; varying vec3 w,nn,sz; varying float z,q; void main(){ q=id; sz=vec3(length(instanceMatrix[0]),length(instanceMatrix[1]),length(instanceMatrix[2])); w=(position+.5)*sz; nn=normal; vec4 p=modelViewMatrix*instanceMatrix*vec4(position,1.); z=-p.z; gl_Position=projectionMatrix*p; }`,`
      varying vec3 w,nn,sz; varying float z,q; float h(vec2 p){ return fract(sin(dot(p,vec2(41.3,289.1)))*45758.5); }
      void main(){ float side=abs(nn.x)>.5?w.z:w.x; float lev=texture2D(uSpec,vec2(fract(q*7.13),.5)).r; vec3 c=vec3(.004)+uFog*(.10+.25*w.y/sz.y);
        if(abs(nn.y)<.5){ float row=floor(w.y/3.); float lit=step(.80,h(vec2(row,q*91.))); float win=step(.62,fract(w.y/3.))*step(.12,fract(side/1.6)); c+=uLine*win*lit*(.12+.9*step(w.y/sz.y,lev)); c+=uLine*smoothstep(.25,.0,min(side,(abs(nn.x)>.5?sz.z:sz.x)-side))*.35*(.3+lev); c+=mix(uLine,uHot,step(.9,q))*smoothstep(1.2,0.,sz.y-w.y)*2.*uBeat; }
        gl_FragColor=vec4(mix(c,uFog,fogOf(z)),1.); }`),n), Q=new T.Quaternion(), Y=V(0,1,0);
    for(let i=0;i<n;i++){ const s=rnd()*L, sd=rnd()<.5?-1:1, off=26+Math.pow(rnd(),1.7)*170, k=fr[Math.min(N,Math.floor(s/DS))], h=(70+rnd()*rnd()*190)*(LEVEL.city||1), wd=6+rnd()*16, p=k.p.clone().addScaledVector(k.flat,sd*(off+wd)); p.y+=h/2-85; Q.setFromAxisAngle(Y,Math.atan2(-k.f.x,-k.f.z)); id[i]=rnd(); m.setMatrixAt(i,M4.compose(p,Q,V(wd,h,6+rnd()*22))); }
    g.setAttribute('id',new T.InstancedBufferAttribute(id,1)); m.frustumCulled=false; sc.add(m); }

  // billboards beside the track, and arrows before the turns
  const text=(w,h,f)=>{ const c=document.createElement('canvas'); c.width=w; c.height=h; f(c.getContext('2d'),w,h); const t=new T.CanvasTexture(c); t.colorSpace=T.SRGBColorSpace; t.anisotropy=8; return t; }, FONT='"Avenir Next Condensed","DIN Condensed","Roboto Condensed",sans-serif';
  if(LEVEL.env!=='void'){ const ads=[['DUB CHORDS','106'],['STAB','ON THE BEAT'],[String(LEVEL.bpm),'BPM'],['ECHO','ECHO ECHO'],LEVEL.key,[LEVEL.name,LEVEL.tag]].map(([a,b],i)=>text(1024,512,(g,w,h)=>{ const inv=i%2; g.fillStyle=inv?'#ff6a1a':'#070a0d'; g.fillRect(0,0,w,h); g.fillStyle=inv?'#0a0502':'#f3efe6'; g.textBaseline='middle'; g.font='italic 700 250px '+FONT; const k=Math.min(1,900/g.measureText(a).width); g.save(); g.translate(56,200); g.scale(k,1); g.fillText(a,0,0); g.restore(); g.font='700 92px '+FONT; g.fillStyle=inv?'#0a0502':'#ff6a1a'; g.fillText(b,60,400); g.fillRect(w-250,372,190,52); }));
    const arrow=d=>text(1024,256,(g,w,h)=>{ g.fillStyle='#070a0d'; g.fillRect(0,0,w,h); g.fillStyle='#ff6a1a'; for(let i=0;i<5;i++){ const x=60+i*190; g.beginPath(); const P=d>0?[[0,30],[80,30],[170,128],[80,226],[0,226],[90,128]]:[[170,30],[90,30],[0,128],[90,226],[170,226],[80,128]]; P.forEach(([a,b],k)=>k?g.lineTo(x+a,b):g.moveTo(x+a,b)); g.fill(); } }), arr=[arrow(-1),arrow(1)];
    const put=(tex,s,x,y,w,h,turn)=>{ const m=new T.Mesh(new T.PlaneGeometry(w,h),bent(new T.MeshBasicMaterial({map:tex,side:T.DoubleSide,color:C('#ffffff').multiplyScalar(.95)}))); basis(s,x,y,m.matrix); m.matrix.multiply(new T.Matrix4().makeRotationY(turn)); m.matrixAutoUpdate=false; const fr2=new T.Mesh(new T.BoxGeometry(w+1,h+1,.6),bent(new T.MeshBasicMaterial({color:'#0c1114'}))); fr2.position.z=-.5; m.add(fr2); m.frustumCulled=fr2.frustumCulled=false; m.matrixWorldNeedsUpdate=true; sc.add(m); };
    for(let b=1;b<34;b+=1.5){ const s=S((b+.37)*BAR), i=Math.round(b/1.5), k=Math.floor(s/DS), next=fr[Math.min(N,k+70)].f.dot(fr[k].flat); if(b>17&&b<20)continue; if(Math.abs(next)>.22&&i%2)put(arr[next>0?1:0],s+70,next>0?-19:19,8,20,5,next>0?.5:-.5); else put(ads[i%6],s,i%2?-25:25,11,24,12,i%2?.42:-.42); } }

  // sky (scenery.js)
const sky=new T.Mesh(new T.SphereGeometry(3000,48,32),mat('varying vec3 d; void main(){ d=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',SKY+'varying vec3 d; void main(){ gl_FragColor=vec4(skyc(normalize(d)),1.); }',{side:T.BackSide,depthWrite:false},true)); sky.renderOrder=-1; sky.frustumCulled=false; sc.add(sky);

  // one glowing arch per stab, visible all the way: the gaps between them ARE the rhythm. Nothing on the floor (owner 26 Dec: no squares).
  const n=NOTES.length, EX=NOTES.flatMap(k=>k.kind==='roll'?[1,2].map(j=>({t:k.t+j*DOT,x:k.x,z:1-j*.18})):[]), FK=NOTES.filter(k=>k.kind==='fork'), CALL=callsOf(LEVEL).flatMap(k=>k.kind==='fork'?[k,{t:k.t,x:LANE,hi:1}]:[k]), ALL=[...NOTES,...EX,...FK.map(k=>({t:k.t,x:LANE,hi:1})),...CALL], fk0=NOTES.length+EX.length, M=ALL.length, st=new Float32Array(M), stA=new T.InstancedBufferAttribute(st,1);
  const inst=(g,a)=>{ for(const [k,v] of Object.entries(a))g.setAttribute(k,v instanceof Float32Array?new T.InstancedBufferAttribute(v,1):v); return g; }, AT=()=>({nt:new Float32Array(ALL.map(k=>k.t)),ln:new Float32Array(ALL.map(k=>(k.kind==='fork'?-LANE:k.x)/LANE)),hi:new Float32Array(ALL.map(k=>k.kind==='high'?1:k.kind==='fork'?-.42:k.hi||0)),st:stA});
  const IV='uniform float uT; attribute float nt,ln,hi,st; varying vec2 v; varying float z,n,s,l,h; ', IC='v=uv; n=nt; s=st; l=ln; h=hi; ';
  const gates=new T.InstancedMesh(inst(new T.TorusGeometry(2.7,.17,6,30,Math.PI),AT()),mat(IV+`void main(){ `+IC+`float left=(nt-uT)/${BEAT.toFixed(5)}, near=1.-smoothstep(1.,3.5,left); float far=-(modelViewMatrix*instanceMatrix*vec4(0.,0.,0.,1.)).z; vec3 q=position+normal*clamp((far-14.)*.0034,0.,.42); q.y*=(.8+.35*near)*(1.+hi*.7); vec4 p=modelViewMatrix*instanceMatrix*vec4(q,1.); z=-p.z; gl_Position=projectionMatrix*p; }`,laneGL+`varying vec2 v; varying float z,n,s,l,h; void main(){ float left=(n-uT)/${BEAT.toFixed(5)}; vec3 c=mix(lc(l)*1.7,vec3(1.6),max(h,0.)*.55)*(1.+.8*exp(-abs(left)*3.)); if(s>.5&&s<1.5)c=vec3(1.3,1.1,.9); if(s>1.5)c=vec3(.03); if(s>2.5)c=vec3(.3+2.*exp(-abs(left)*4.)); gl_FragColor=vec4(mix(c,uFog,fogOf(z)*.45),1.); }`),M);
  function resetPads(){ st.fill(0); st.fill(3,M-CALL.length); stA.needsUpdate=true; } ALL.forEach((k,i)=>{ basis(S(k.t),k.kind==='fork'?-LANE:k.x,.13); if(k.z)M4.scale(tmp0.set(k.z,k.z,k.z)); gates.setMatrixAt(i,M4); });
  gates.frustumCulled=false; sc.add(gates);
  { const m=gates.material.clone(); m.uniforms=U; m.vertexShader=m.vertexShader.replace('q.y*=(','q.y*=-('); m.fragmentShader=m.fragmentShader.replace(/gl_FragColor=[^;]*;/,'gl_FragColor=vec4(c*.16*(1.-fogOf(z)),1.);'); Object.assign(m,{transparent:true,depthTest:false,depthWrite:false,blending:T.AdditiveBlending}); const q=new T.InstancedMesh(gates.geometry,m,M); q.instanceMatrix=gates.instanceMatrix; q.frustumCulled=false; sc.add(q); }

  // the rails: a ribbon of light you ride, with a mark on every dotted 1/8
  { const pos=[],dat=[],ix=[],lanes=[], v=V(); NOTES.forEach((n,id)=>{ if(n.kind!=='rail')return; let c=0; const s1=S(n.end); for(let s=S(n.t);s<=s1;s+=1.2){ const t=timeAt(s), x=railX(n,t); for(const e of [-1,1]){ at(s,x+e*1.7,.1,v); pos.push(v.x,v.y,v.z); dat.push(e,s,(t-n.t)/DOT,id); lanes.push(x/LANE); } if(c++){ const q=pos.length/3-4; ix.push(q,q+1,q+2,q+1,q+3,q+2); } } });
    const g=new T.BufferGeometry(); g.setAttribute('position',new T.Float32BufferAttribute(pos,3)); g.setAttribute('d',new T.Float32BufferAttribute(dat,4)); g.setAttribute('ln',new T.Float32BufferAttribute(lanes,1)); g.setIndex(ix);
    const m=new T.Mesh(g,mat('attribute float ln; varying float l; attribute vec4 d; varying vec4 w; varying float z; void main(){ w=d; l=ln; vec4 p=modelViewMatrix*vec4(position,1.); z=-p.z; gl_Position=projectionMatrix*p; }',laneGL+`varying float l; varying vec4 w; varying float z; void main(){ float on=step(abs(w.w-uRide),.5), x=abs(w.x), a=w.y-uS; float edge=smoothstep(.74,.86,x)*smoothstep(1.,.94,x), f=fract(w.z), mark=step(f,.16)*step(x,.7), flow=pow(fract(w.y/26.+uClock*2.6),5.)*step(x,.74);
      vec3 c=mix(lc(l)*.8,lc(l)*1.5+.15,on*smoothstep(60.,-4.,a)); c=c*(edge*1.5+mark*.12+.24+flow*(.35+on)); c+=on*lc(l)*exp(-abs(a)/7.)*(1.1-x)*1.4; gl_FragColor=vec4(c*(1.-fogOf(z*.6))*smoothstep(-26.,-3.,a),1.); }`,{transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide})); m.frustumCulled=false; sc.add(m); }

  // the guide: a line of light on the track that shows where to fly
  { const pos=[],dat=[],ix=[], v=V(), s1=S(NOTES[NOTES.length-1].t); let k=0, c=0; for(let s=S(NOTES[0].t-BEAT*4);s<=s1;s+=1.5){ const t=timeAt(s); while(k<NOTES.length-1&&NOTES[k+1].t<=t)k++; const a=NOTES[k], b=NOTES[k+1]||a; if(b.kind==='fork'||a.kind==='fork'){ c=0; continue; } const  g0=b.t-a.end, x=t<a.t?lerp(0,a.x,ss(a.t-BEAT*3,a.t-BEAT*.3,t)):t<a.end?railX(a,t):lerp(a.last*LANE,b.x,ss(a.end+g0*.12,b.t-g0*.18,t));
      for(const e of [-1,1]){ at(s,x+e*.42,.09,v); pos.push(v.x,v.y,v.z); dat.push(e,s); } if(c++){ const q=pos.length/3-4; ix.push(q,q+1,q+2,q+1,q+3,q+2); } }
    const g=new T.BufferGeometry(); g.setAttribute('position',new T.Float32BufferAttribute(pos,3)); g.setAttribute('d',new T.Float32BufferAttribute(dat,2)); g.setIndex(ix);
    const m=new T.Mesh(g,mat('attribute vec2 d; varying vec2 w; void main(){ w=d; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }','varying vec2 w; void main(){ float a=w.y-uS; float k=smoothstep(3.,14.,a)*smoothstep(190.,60.,a)*step(.42,fract(w.y/5.-abs(w.x)*.18-uClock*1.6)); gl_FragColor=vec4(uLine*k*.3,1.); }',{transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide})); m.frustumCulled=false; sc.add(m); }

  let OR=null;
  // the ship: lofted from cross-sections, hard edges
  const ship=new T.Group(), body=new T.Group(); ship.add(body); sc.add(ship);
  { const pm=new T.PMREMGenerator(gl), es=new T.Scene(), add=(c,x,y,z,w,h)=>{ const q=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({color:C(c).multiplyScalar(4),side:T.DoubleSide})); q.position.set(x,y,z); q.lookAt(0,0,0); es.add(q); }; add('#ffffff',0,8,2,10,3); add('#9fe8ff',-8,2,0,3,8); add('#ff8a4a',8,1,3,3,8); es.background=C('#0a0f14'); sc.environment=pm.fromScene(es,.03).texture;
    const hex=(w,h,y,x=0)=>[[-w,y],[-w*.5,y+h],[w*.5,y+h],[w,y],[w*.6,y-h*.6],[-w*.6,y-h*.6]].map(p=>[p[0]+x,p[1]]);
    const loft=(secs,m)=>{ const P=[], tri=(a,b,c)=>P.push(...a,...b,...c), K=secs[0][1].length, q=(i,k)=>[secs[i][1][k%K][0],secs[i][1][k%K][1],secs[i][0]]; for(let i=0;i<secs.length-1;i++)for(let k=0;k<K;k++){ tri(q(i,k),q(i+1,k),q(i,k+1)); tri(q(i,k+1),q(i+1,k),q(i+1,k+1)); } for(const e of [0,secs.length-1])for(let k=1;k<K-1;k++)tri(q(e,0),q(e,k),q(e,k+1)); const g=new T.BufferGeometry(); g.setAttribute('position',new T.Float32BufferAttribute(P,3)); g.computeVertexNormals(); const o=new T.Mesh(g,m); body.add(o); return o; };
    const white=new T.MeshStandardMaterial({color:'#e9e4d8',metalness:.25,roughness:.32,side:T.DoubleSide}), dark=new T.MeshStandardMaterial({color:'#14181c',metalness:.8,roughness:.35,side:T.DoubleSide}), or=OR=new T.MeshStandardMaterial({color:'#ff6a1a',emissive:'#ff5a10',emissiveIntensity:.5,roughness:.4,side:T.DoubleSide}), glass=new T.MeshStandardMaterial({color:'#05080a',metalness:1,roughness:.06});
    loft([[-4.4,hex(.1,.05,0)],[-2.6,hex(.42,.2,.02)],[-.6,hex(.8,.46,.05)],[1.1,hex(.86,.52,.08)],[2.1,hex(.6,.36,.1)]],white);
    for(const s of [-1,1]){ loft([[-3.3,hex(.05,.05,-.1,s*1.75)],[-1.9,hex(.3,.2,-.1,s*1.8)],[1.3,hex(.42,.34,-.08,s*1.9)],[2.5,hex(.3,.24,-.05,s*1.9)]],dark); loft([[-3.0,hex(.06,.02,.1,s*1.77)],[-1.7,hex(.18,.03,.14,s*1.8)],[1.2,hex(.2,.03,.28,s*1.9)]],or);
      loft([[-.9,[[s*.6,.05],[s*1.7,-.05],[s*1.7,-.16],[s*.6,-.12]]],[1.5,[[s*.7,.12],[s*1.8,.02],[s*1.8,-.12],[s*.7,-.1]]]],white);
      loft([[1.0,[[s*1.85,.2],[s*1.95,.2],[s*1.98,.3],[s*1.9,.3]]],[2.6,[[s*1.85,.2],[s*1.95,.2],[s*2.45,1.35],[s*2.38,1.35]]]],or); }
    const decal=(t,w,h,x,y,z,ry=0)=>{ const m=new T.Mesh(new T.PlaneGeometry(w,h).rotateX(-Math.PI/2),new T.MeshStandardMaterial({map:t,transparent:true,roughness:.5,polygonOffset:true,polygonOffsetFactor:-4,depthWrite:false})); m.position.set(x,y,z); m.rotation.y=ry; body.add(m); };
    const num=text(256,256,(g)=>{ g.fillStyle='#ff5a10'; g.fillRect(0,196,256,34); g.fillStyle='#14181c'; g.font='italic 700 170px '+FONT; g.textAlign='center'; g.textBaseline='middle'; g.fillText('106',124,100); });
    const pan=text(256,512,(g,w,h)=>{ g.strokeStyle='#14181ccc'; g.lineWidth=5; g.strokeRect(30,40,196,150); g.strokeRect(60,240,136,220); g.beginPath(); g.moveTo(30,190); g.lineTo(60,240); g.moveTo(226,190); g.lineTo(196,240); g.stroke(); g.fillStyle='#14181c'; for(let i=0;i<6;i++)g.fillRect(84,268+i*30,88,14); });
    for(const s of [-1,1])decal(num,.95,.95,s*1.2,.15,.75); decal(pan,.8,1.7,0,.61,1.2);
    const can=new T.Mesh(new T.SphereGeometry(.5,20,12),glass); can.scale.set(.72,.62,2.1); can.position.set(0,.42,-.5); body.add(can); }
  const flame=mat('uniform float uE,uHit,uClock; varying vec3 p; void main(){ p=position; vec3 q=position; q.z*=.6+uE*.5+uHit*1.6+.12*sin(uClock*70.); gl_Position=projectionMatrix*modelViewMatrix*vec4(q,1.); }','varying vec3 p; void main(){ float k=1.-p.z/4.; gl_FragColor=vec4(mix(uHot,vec3(1.,.9,.7),k*k)*k*k*(.8+.7*uHit),1.); }',{transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide});
  for(const [x,y,r,z] of [[0,.12,.34,2.1],[-1.9,-.04,.24,2.5],[1.9,-.04,.24,2.5]]){ const g=new T.ConeGeometry(r,4,14,1,true).rotateX(Math.PI/2).translate(0,0,2), m=new T.Mesh(g,flame); m.position.set(x,y,z); m.frustumCulled=false; body.add(m); }
  // three rivals beside the road: a streak lets you pull past them, a miss lets them back
  const or=OR, rivals=['#35c4ff','#c8ff3d','#ff4fa3'].map((c,i)=>{ const g=body.clone(true), M2=new Map(); g.traverse(o=>{ if(o.isMesh&&o.material.isMeshStandardMaterial){ if(!M2.has(o.material)){ const m=bent(o.material.clone()); if(o.material===or)m.color.set(c),m.emissive.set(c); M2.set(o.material,m); } o.material=M2.get(o.material); } o.frustumCulled=false; }); const h=new T.Group(); h.add(g); h.matrixAutoUpdate=false; sc.add(h); return {h,g,x:i%2?14.6:-14.6,from:[26,48,74][i],d:0}; });
  const lamp=new T.PointLight('#ff7a2b',14,20,1.6); lamp.position.set(0,.6,4); ship.add(lamp);
  const shade=new T.Mesh(new T.PlaneGeometry(6.5,9).rotateX(-Math.PI/2),mat('varying vec2 v; void main(){ v=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }','varying vec2 v; void main(){ float r=length((v-.5)*2.); gl_FragColor=vec4(0.,0.,0.,.75*smoothstep(1.,.2,r)); }',{transparent:true,depthWrite:false})); sc.add(shade);

  // two light trails
  const TN=46, trails=[-1.9,1.9].map(off=>{ const g=new T.BufferGeometry(), p=new Float32Array(TN*6), a=new Float32Array(TN*2), ix=[]; for(let i=0;i<TN;i++){ a[i*2]=a[i*2+1]=1-i/(TN-1); if(i<TN-1)ix.push(i*2,i*2+1,i*2+2,i*2+1,i*2+3,i*2+2); } g.setAttribute('position',new T.BufferAttribute(p,3)); g.setAttribute('a',new T.BufferAttribute(a,1)); g.setIndex(ix);
    const m=new T.Mesh(g,mat('attribute float a; varying float k; void main(){ k=a; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }','varying float k; void main(){ gl_FragColor=vec4(uHot*k*k*(.35+.5*uE+.6*uHit),1.); }',{transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide})); m.frustumCulled=false; sc.add(m); return {off,p,g}; }), hist=[];

  // echo rings: a hit throws one down the track, then one more on every dub delay repeat
  const rings=Array.from({length:40},()=>{ const m=new T.Mesh(new T.TorusGeometry(1,.035,5,6),bent(new T.MeshBasicMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,fog:false}))); m.visible=false; m.matrixAutoUpdate=false; m.frustumCulled=false; sc.add(m); return {m,t:-9}; }); let ri=0; const queue=[];
  // sparks
  const PN=2400, sp={p:new Float32Array(PN*3),v:new Float32Array(PN*3),b:new Float32Array(PN).fill(-99)}, sg=new T.BufferGeometry(); sg.setAttribute('position',new T.BufferAttribute(sp.p,3)); sg.setAttribute('vel',new T.BufferAttribute(sp.v,3)); sg.setAttribute('born',new T.BufferAttribute(sp.b,1)); let si=0;
  const sparks=new T.Points(sg,mat('uniform float uClock; attribute vec3 vel; attribute float born; varying float k; void main(){ float a=uClock-born; k=1.-a/1.1; vec4 p=modelViewMatrix*vec4(position+vel*(1.-exp(-a*1.5))/1.5,1.); gl_Position=k<0.?vec4(9.,9.,9.,1.):projectionMatrix*p; gl_PointSize=clamp(150.*k/-p.z,1.,6.); }','varying float k; void main(){ float r=length(gl_PointCoord-.5); if(r>.5)discard; gl_FragColor=vec4(mix(uHot,vec3(1.,.8,.55),k*k)*k*1.5,1.); }',{transparent:true,depthWrite:false,blending:T.AdditiveBlending})); sparks.frustumCulled=false; sc.add(sparks);
  // speed streaks
  { const q=420, p=[], e=[]; for(let i=0;i<q;i++){ const a=rnd()*6.283, r=11+rnd()*34, z=rnd()*240; for(const k of [0,1]){ p.push(Math.cos(a)*r,Math.abs(Math.sin(a))*r*.8+1,z); e.push(k); } } const g=new T.BufferGeometry(); g.setAttribute('position',new T.Float32BufferAttribute(p,3)); g.setAttribute('e',new T.Float32BufferAttribute(e,1));
    const m=new T.LineSegments(g,mat('uniform float uS,uE,uHit; attribute float e; varying float k; void main(){ vec3 p=position; p.z=mod(p.z+uS*1.25,240.)-225.; k=smoothstep(-225.,-60.,p.z)*(1.-e); p.z-=e*(3.+9.*uE+16.*uHit); gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.); }','varying float k; void main(){ gl_FragColor=vec4(mix(uLine,vec3(1.),.4)*k*(.10+.22*uE+.3*uHit),1.); }',{transparent:true,depthWrite:false,blending:T.AdditiveBlending})); m.frustumCulled=false; sc.add(m); ship.userData.streaks=m; }

  const comp=new EffectComposer(gl,new T.WebGLRenderTarget(4,4,{type:T.HalfFloatType,samples:4})), bloom=new UnrealBloomPass(new T.Vector2(1,1),.4,.5,.72), fx=new ShaderPass({uniforms:{tDiffuse:{value:null},hit:{value:0},flash:{value:0},time:{value:0},gone:{value:0},blur:{value:0},sun:{value:new T.Vector3()},sunc:{value:C(0)}},vertexShader:'varying vec2 v; void main(){ v=uv; gl_Position=vec4(position.xy,0.,1.); }',fragmentShader:`uniform sampler2D tDiffuse; uniform float hit,flash,time,gone,blur; uniform vec3 sun,sunc; varying vec2 v; void main(){ vec2 d=v-.5; float r=dot(d,d), a=(.004+.012*hit)*r*2.; vec3 c=vec3(0.); float j=fract(sin(dot(v,vec2(41.7,289.)))*4375.); for(int i=0;i<7;i++){ float k=(float(i)+j)/7.*blur*smoothstep(.05,.5,r); vec2 q=v-d*k; c+=vec3(texture2D(tDiffuse,q-d*a).r,texture2D(tDiffuse,q).g,texture2D(tDiffuse,q+d*a).b); } c/=7.; c*=1.-r*.9; float g=dot(c,vec3(.3,.6,.1)); c=mix(c,vec3(g)*.8,gone*.6); vec2 q=v-sun.xy; vec3 fl=sunc*sun.z; c+=fl*(.20*exp(-abs(q.y)*90.)*exp(-abs(q.x)*2.6)+.10*exp(-length(q)*7.)); vec2 gh=(v-.5)+(sun.xy-.5)*.55; c+=fl.bgr*.05*smoothstep(.09,.07,length(gh)); gh=(v-.5)+(sun.xy-.5)*1.1; c+=fl*.035*smoothstep(.16,.14,length(gh)); float lu=dot(c,vec3(.3,.6,.1)); c=mix(vec3(lu),c,1.14); c=mix(c,c*c*(3.-2.*c),.32); c+=(fract(sin(dot(v+fract(time),vec2(12.9,78.2)))*43758.5)-.5)*.03; gl_FragColor=vec4(c+flash,1.); }`});
  comp.addPass(new RenderPass(sc,cam)); comp.addPass(bloom); comp.addPass(new OutputPass()); comp.addPass(fx);
  let pr=old?old.info().pr:Math.min(devicePixelRatio,1.75), slow=0; const size=()=>{ gl.setPixelRatio(pr); gl.setSize(innerWidth,innerHeight,false); comp.setPixelRatio(pr); comp.setSize(innerWidth,innerHeight); cam.aspect=innerWidth/innerHeight; }; addEventListener('resize',size); size();

  let sea=null; sc.traverse(o=>{ if(o.userData.sea)sea=o; });
  let hit=0, flash=0, gone=0, boost=0, vx=0, lastX=0, clock=0, look=0; const cur=Object.fromEntries(Object.keys(LOOK[0]).map(k=>[k,LOOK[0][k].clone()])), eye=V(), aim=V(), uu=V(), tmp=V();
  const burst=(cnt,t,x,z=1)=>{ const s=S(t), v=speedAt(t); for(let j=0;j<cnt;j++){ at(s+1,x+(rnd()-.5)*5*z,.4+rnd()*2.5*z,tmp); sp.p.set([tmp.x,tmp.y,tmp.z],si*3); const a=rnd()*6.283, r=(8+rnd()*26)*z, fw=v*(.75+rnd()*.7); tmp.set(0,0,0).addScaledVector(F.f,fw).addScaledVector(F.r,Math.cos(a)*r).addScaledVector(F.u,Math.abs(Math.sin(a))*r); sp.v.set([tmp.x,tmp.y,tmp.z],si*3); sp.b[si]=clock; si=(si+1)%PN; } for(const a of ['position','vel','born'])sg.attributes[a].needsUpdate=true; };
  return {
    gl, dispose(){ removeEventListener('resize',size); sc.traverse(o=>{ o.geometry?.dispose(); for(const m of [].concat(o.material||[])){ m.map?.dispose(); m.dispose(); } o.dispose?.(); }); specT.dispose(); for(const q of comp.passes)q.dispose?.(); comp.dispose(); },
    spec, info:()=>({pr,geo:gl.info.memory.geometries,tex:gl.info.memory.textures,calls:gl.info.render.calls,tris:gl.info.render.triangles}),
    pos:()=>1+rivals.filter(q=>q.d>0).length, drop(){ flash=.85; boost=1.7; hit=1; for(let e=0;e<5;e++)queue.push({t:20*BAR+e*.09,g:3,x:0}); },
    reset(){ rivals.forEach(q=>q.d=q.from); resetPads(); queue.length=0; hit=boost=gone=0; }, flash(v){ flash=v; }, look(i){ look=i; },
    miss(i){ st[i]=2; if(NOTES[i].kind==='fork')st[fk0+FK.indexOf(NOTES[i])]=2; stA.needsUpdate=true; gone=1; },
    hit(i,q,t,echo){ const k=NOTES[i], pw=q==='perfect'?1:q==='good'?.6:.25; if(k.kind==='fork'){ const o=fk0+FK.indexOf(k); st[i]=k.lane<0?1:2; st[o]=k.lane<0?2:1; }else st[i]=1; stA.needsUpdate=true; hit=Math.max(hit,pw); boost=Math.min(1,boost+pw*.7);
      const roll=k.kind==='roll'; for(let e=0;e<(roll?8:6);e++)queue.push({t:t+e*DOT,g:pw*Math.pow(echo,roll?Math.max(0,e-2):e),x:k.x}); burst(Math.round(90*pw),t,k.x); },
    ride(i,t,x){ U.uRide.value=i; if(i>=0){ boost=Math.max(boost,.45); burst(3,t,x,.5); } },
    speed:t=>speedAt(t)*(1+boost*.22),
    draw(t,x,energy,dt,title){
      clock+=dt; slow=lerp(slow,dt>.022?1:0,.02); if(slow>.6&&pr>.6){ pr=Math.max(.6,pr*.8); slow=0; size(); }      // a weak computer gets fewer pixels, never a jerky track
      hit*=Math.exp(-dt*5); flash*=Math.exp(-dt*4); gone*=Math.exp(-dt*4); boost*=Math.exp(-dt*1.6);
      const s=S(t), b=t/BEAT, k=1-Math.exp(-dt*3); for(const q in cur)cur[q].lerp(LOOK[look][q],k);
      U.uT.value=t; U.uS.value=s; U.uClock.value=clock; U.uBeat.value=Math.pow(1-(b-Math.floor(b)),2.2); U.uE.value=energy; U.uHit.value=hit; const bb=t/BAR, lit=title?1:1-.94*ss(18.85,19.02,bb)*(1-ss(19.97,20,bb)); U.uFog.value.copy(cur.fog).multiplyScalar(lit); U.uSky.value.copy(cur.sky).multiplyScalar(lit); U.uLine.value.copy(cur.line).multiplyScalar(lit); U.uSun.value.copy(cur.sun).multiplyScalar(lit); sc.fog.color.copy(U.uFog.value); if(sea){ sea.position.x=F.p.x; sea.position.z=F.p.z; } specT.needsUpdate=true;
      const nv=(x-lastX)/Math.max(dt,.001); lastX=x; vx=lerp(vx,cl(nv,-40,40),1-Math.exp(-dt*12));
      ship.matrixAutoUpdate=false; basis(s,x,1.25+.14*Math.sin(clock*2.3),ship.matrix); ship.matrixWorldNeedsUpdate=true; body.rotation.set(-boost*.05,-vx*.012,-vx*.024+Math.sin(clock*1.7)*.02); ship.userData.streaks.matrixAutoUpdate=false; basis(s,0,0,ship.userData.streaks.matrix); ship.userData.streaks.matrixWorldNeedsUpdate=true;
      rivals.forEach((q,i)=>{ if(!title)q.d=Math.max(-26,Math.min(q.from,q.d+dt*(energy>.12?-(2+energy*9):energy<.03&&t>BAR*2?2.5:0))); else q.d=[12,-7,26][i]; basis(s+q.d,q.x+.7*Math.sin(clock*.9+i*2),4.4+.5*Math.sin(clock*1.3+i),q.h.matrix); q.h.matrixWorldNeedsUpdate=true; q.g.rotation.z=.12*Math.cos(clock*.9+i*2)+(q.x>0?.12:-.12); });
      shade.matrixAutoUpdate=false; basis(s,x,.06,shade.matrix); shade.matrixWorldNeedsUpdate=true;
      hist.unshift({s,x}); if(hist.length>240)hist.pop(); for(const tr of trails){ let h=0; for(let i=0;i<TN;i++){ const q=s-2.6-i*1.1; while(h<hist.length-1&&hist[h].s>q)h++; const A=hist[h], B=hist[Math.max(0,h-1)], X=(B.s>A.s?lerp(A.x,B.x,cl((q-A.s)/(B.s-A.s))):A.x)+tr.off; for(const e of [0,1]){ at(q,X+(e?.07:-.07),1.2,tmp); tr.p.set([tmp.x,tmp.y,tmp.z],(i*2+e)*3); } } tr.g.attributes.position.needsUpdate=true; }
      for(let i=queue.length-1;i>=0;i--)if(queue[i].t<=t){ const q=queue.splice(i,1)[0], r=rings[ri++%rings.length]; r.t=t; r.s=s; r.g=q.g; r.x=q.x; r.m.visible=true; }
      for(const r of rings)if(r.m.visible){ const a=t-r.t, l=1-a/1.3; if(l<=0||a<0){ r.m.visible=false; continue; } const z=3+13*(1-Math.exp(-a*4)); basis(r.s+16+a*(speedAt(t)+90),r.x*l,1.5+z*.18,r.m.matrix); r.m.matrix.scale(tmp.set(z,z,z)); r.m.matrixWorldNeedsUpdate=true; r.m.material.color.copy(HOT).lerp(cur.sun,1-l).multiplyScalar(.42*l*l*r.g); }
      const tall=innerWidth<innerHeight, bk=title?9:(tall?13:10.5)+boost*1.4+energy*1.6; if(title){ U.uWave.value=0; const a=clock*.22; at(s-Math.cos(a)*8.5,x+Math.sin(a)*7.5-1,2.3+Math.sin(a*.7)*.8,eye); at(s+3,x-3.5,1.6,aim); }
      else { at(s-bk,x*(tall?.72:.4),(tall?7.4:5.8)-boost*.4,eye); at(s+(tall?26:24),x*(tall?.6:.28),tall?2.6:2.2,aim); U.uWave.value=tall?.0024:.0021; const j=hit*.16; eye.x+=(Math.random()-.5)*j; eye.y+=(Math.random()-.5)*j; }
      frame(s-4); cam.up.copy(uu.copy(F.u)); cam.position.copy(eye); cam.lookAt(aim); cam.fov=title?66:(tall?78:64)+(speedAt(t)-80)*.07+boost*9+energy*9; cam.updateProjectionMatrix(); sky.position.copy(eye); cam.updateMatrixWorld(); tmp.set(...SUN[LEVEL.env]).normalize().multiplyScalar(900).add(eye).project(cam); fx.uniforms.sun.value.set(tmp.x*.5+.5,tmp.y*.5+.5,LEVEL.env==='tunnel'||tmp.z>1?0:cl(1.25-Math.max(Math.abs(tmp.x),Math.abs(tmp.y)))*lit); fx.uniforms.sunc.value.copy(cur.sun);
      bloom.strength=.34+.08*energy+.12*hit; fx.uniforms.hit.value=hit; fx.uniforms.flash.value=flash; fx.uniforms.time.value=clock%10; fx.uniforms.gone.value=gone; fx.uniforms.blur.value=title?.03:.04+(speedAt(t)-70)*.0009+boost*.08+energy*.04; comp.render(); }
  };
}
