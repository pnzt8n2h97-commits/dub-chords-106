// The rules, and the level that is on (?level=1..9). No drawing in here (test: node test.mjs)
import {LEVELS,slug} from './levels.js';
export {LEVELS,slug};
// these change when a level melts into the next one (load); everybody who imports them sees the new values
export let LV,LEVEL,BPM,BEAT,STEP,BAR,DOT,END,NOTES; export const BARS=32;
export function load(n){ LV=Math.max(1,Math.min(LEVELS.length,Math.round(+n)||1)); LEVEL=LEVELS[LV-1]; BPM=LEVEL.bpm; BEAT=60/BPM; STEP=BEAT/4; BAR=BEAT*4; DOT=BEAT*.75; END=BARS*BAR; NOTES=notesOf(LEVEL); }
const LANES={L:-1,C:0,R:1,l:-1,c:0,r:1,1:-1,2:0,3:1,7:-1,8:0,9:1,Y:-1};
export function notesOf(l,call=false){ const out=[], bar=240/l.bpm; let ride=null;
  l.rows.forEach((r,b)=>{ if((r[0]==='?')!==call){ ride=null; return; } r=r.replace('?',''); const g=r.length; [...r].forEach((c,k)=>{ const t=(b+k/g)*bar;
    if('=lcr'.includes(c)){ if(!ride)throw new Error(l.name+' bar '+(b+1)+': rail without a start'); if(c!=='=')ride.pts.push({t,lane:LANES[c]}); ride.kind='rail'; ride.end=(b+(k+1)/g)*bar; ride.last=ride.pts.at(-1).lane; return; }
    ride=null; if(c==='.')return; const lane=LANES[c], n={t,bar:b,cell:k,grid:g,lane,x:lane*LANE,kind:'123'.includes(c)?'roll':'789'.includes(c)?'high':c==='Y'?'fork':'stab',end:t,last:lane,pts:[{t,lane}]}; out.push(n); if('LCR'.includes(c))ride=n; }); });
  return out; }
export const LANE=5;
// a rail: which lane it is in at time t, and the smooth line you see
export const railLane=(n,t)=>{ let a=n.pts[0]; for(const p of n.pts)if(p.t<=t)a=p; return a.lane; };
export const railX=(n,t)=>{ let x=n.pts[0].lane*LANE; for(let i=1;i<n.pts.length;i++){ const p=n.pts[i], k=Math.max(0,Math.min(1,(t-(p.t-.22))/.3)); x+=(p.lane*LANE-x)*k*k*(3-2*k); } return x; };
export const onRail=(n,t,lane,x)=>Math.abs(x-railX(n,t))<3.3||lane===railLane(n,t-.3)||lane===railLane(n,t+.3);
// the chords a note plays: [seconds after its start, notes, length]. High = turned upwards; a rail starts a new shape at every bend and every bar line (or at the bend just after it, so the dotted groove rolls on).
export const climb=(c,n)=>{ c=[...c].sort((a,b)=>a-b); while(n-->0)c.push(c.shift()+12); return c; };      // the same chord, one note higher on every bend of a rail
export const deep=c=>{ c=[...c].sort((a,b)=>a-b); return [c[3]-12,c[0],c[1],c[2]].sort((a,b)=>a-b); };
export const up=c=>[c[2],c[3],c[0]+12,c[1]+12].sort((a,b)=>a-b);
export function chordsOf(l,n){ const beat=60/l.bpm, bar=beat*4, c=b=>(l.stabChords||l.chords)[b%4];
  if(n.kind==='roll')return [0,1,2].map(k=>[k*beat*.75,k===2?up(c(n.bar)):c(n.bar),0]); if(n.kind==='fork')return [[0,n.lane<0?deep(c(n.bar)):climb(c(n.bar),2),0]]; if(n.kind==='high')return [[0,up(c(n.bar)),0]]; if(n.kind==='stab')return [[0,c(n.bar),0]];
  const cuts=[...new Set([...n.pts.map(p=>p.t),...Array.from({length:4},(_,k)=>(n.bar+1+k)*bar).filter(b=>!n.pts.some(p=>p.t>b-.01&&p.t<b+beat*.6))].filter(t=>t<n.end-.01).map(t=>+t.toFixed(5)))].sort((a,b)=>a-b);
  return cuts.map((t,i)=>{ const b=Math.floor(t/bar+.001), bend=n.pts.filter(p=>p.t<=t+.001).length-1; return [Math.max(0,t-n.t),climb(c(b),l.dub?0:bend),(cuts[i+1]??n.end)-t]; }); }
export const callsOf=l=>notesOf(l,true);
// how well the ship (at x) goes through a gate: the middle, the edge, or past it
export const judge=(n,x)=>{ const d=Math.abs(x-n.x); return d<1.8?'perfect':d<4?'good':'miss'; };
export const afterMiss=combo=>Math.max(0,(Math.min(3,Math.floor(combo/8))-1)*8);      // a miss costs one effect, not all three
export const GRACE=.13;      // seconds: a bit early or late into (or out of) the lane still counts
export const mult=c=>Math.min(4,1+Math.floor(c/8));
export const POINTS={perfect:300,good:150};
export const grade=a=>a>=.95?'S':a>=.85?'A':a>=.7?'B':a>=.5?'C':'D';
export const section=b=>b<10?0:b<20?1:2;
load(new URLSearchParams(globalThis.location?.search||'').get('level'));
