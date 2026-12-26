// The levels: one song each. rows = 32 bars of 16 steps. The groove is the dub dotted 1/8: a gate every 3 steps, rolling over the beat (never triplets: owner 26 Dec).
//   L C R = a gate in that lane    7 8 9 = a high gate (the chord turned upwards)    1 2 3 = a dub throw: one gate, three stabs, a dotted 1/8 apart
//   L==== = a rail to ride, it can run into the next bar; l c r inside it = it bends to that lane and plays the next chord shape
//   dub = the deep ones: one slow filter, always half echo, a rail stays on its chord
//   env = which world (scenery.js), circuit = the shape of the road, tunnels = [from bar, to bar], deck / rock = colours
// side / near = the shortest time (s) allowed for a two-lane / one-lane move. music = what render/make-music.js records.
// Call and answer (owner 26 Dec): a row with ? in front is played by the synth, then you fly the same row.
// Easy to learn (owner 26 Dec): a part is 8 bars with ONE rhythm, mirrored left / right, and every 4th bar is a rail.
const FLIP={L:'R',R:'L',l:'r',r:'l',1:'3',3:'1',7:'9',9:'7'}, flip=s=>[...s].map(c=>FLIP[c]||c).join(''),
  slow=(a,rail)=>[a,a,flip(a),rail,a,a,flip(a),rail],      // the easy level changes sides every two bars
  part=(a,rail,jam)=>jam?[a,flip(a),a,rail,jam,jam,jam,flip(rail)]:[a,flip(a),a,rail,flip(a),a,flip(a),flip(rail)], call=p=>['?'+p[0],...p],
  JAM='Y..Y..Y.........';      // Y = two arches side by side, both right: left plays the chord deep and dark, right high and bright (owner 26 Dec: "make the music")
const X='................', r=(...a)=>[X,'?'+a[0],...a,X],
  // the deep dub levels: one figure of three stabs, long rails, two arches side by side in the same rhythm
  deepRows=a=>{ const y=[...a].map(c=>c==='.'?c:'Y').join(''), R='R=====c=====....', L='L=====c=====r==='; return r(...part(a,R),...ask(part(a,L,y)),'L=======c=======',...call(part(a,L,y)),'1.......3.......','1.......C.......','L==============='); },
  ask=p=>['?'+p[1],...p.slice(1)]; export const slug=l=>l.name.toLowerCase().replace(/ /g,'-');
export const LEVELS=[
{name:'LOW TIDE',env:'sea',deck:'#8a96a0',circuit:{yaw:[[.62,330,0],[.2,150,1]],hill:[[.07,190,0]]},tunnels:[[14.2,15.6]],arch:40,bend:.7,city:.55,tag:'EASY',bpm:112,speed:.7,key:['C MINOR','SEVEN'],chords:[[48,55,58,63],[53,56,60,63],[44,51,55,60],[55,58,62,65]],side:.9,near:.5,
 stabs:[['Tape Skank',{dFb:.45,dMix:.3}],['Rhodes Skank',{dFb:.45,dMix:.3}],['Echo Skank',{dFb:.5,dMix:.35}]],
 music:{kit:'Roots Dub Kit',kick:'x...x...x...x...',hats:'..x...x...x...x.',clap:'........x.......',bass:['Dub Sine',['C2','F1','Ab1','G1'],[0,6,8,14]],pad:'Deepchord Fog'},
 look:[{fog:'#2b6a7c',sky:'#0a2440',line:'#6ff5e4',sun:'#ffb27a'},{fog:'#7a3f56',sky:'#1d1238',line:'#ffa0b8',sun:'#ffc48a'},{fog:'#175a86',sky:'#06183c',line:'#6fd0ff',sun:'#ffe0b0'}],
 rows:r(
  ...slow('L.....L.........','R=======........'),
  ...ask(slow('L.....L.........','R=======........')),
  'L=======c=======',
  ...call(part('L..L........C...','L=====c=====....',JAM)), '7..7............','3...............',
  'L===============')},
{name:'THREE MILE DUB',env:'hills',deck:'#5d6150',rock:'#6f7a3c',circuit:{yaw:[[.36,210,0],[.12,90,2]],hill:[[.13,130,0]]},arch:3,bend:.9,city:.8,tag:'ROLLING',bpm:104,speed:.74,key:['G MINOR','DOTTED'],chords:[[55,58,62,65],[48,55,58,63],[51,55,58,62],[50,53,57,60]],side:.75,near:.38,
 stabs:[['Skank Organ',{dFb:.45,dMix:.3}],['Melodica Chord',{dFb:.45,dMix:.35}],['Tape Skank',{dFb:.5,dMix:.4}]],
 music:{kit:'Steppers Dub Kit',kick:'x...x...x...x...',hats:'..x..x..x..x..x.',clap:'........x.......',bass:['Dub Sine',['G1','C2','Eb2','D2'],[0,3,6,11]],pad:'Faded Tape'},
 look:[{fog:'#6f7f4a',sky:'#1f3b34',line:'#c8ff5a',sun:'#fff0b0'},{fog:'#3f7a68',sky:'#0c2c34',line:'#5affc8',sun:'#ffe9a8'},{fog:'#a8763c',sky:'#3a1f2c',line:'#ffd060',sun:'#ffd9a0'}],
 rows:r(
  ...part('L..L.....R......','C===========....'),
  ...ask(part('L..L.....R......','R=====c=====....',JAM)),
  'L=======c=======',
  ...call(part('L..L..C.....9...','R=====c=====....',JAM)), '2.......2.......','L.....R.........',
  'L===============')},
{name:'GLASS HARBOUR',env:'city',deck:'#3c4a5e',circuit:{yaw:[[.42,125,0]],hill:[[.05,110,0]]},tunnels:[[6.1,7.7],[25.1,26.7]],arch:4,bend:1.1,city:1,tag:'MEDIUM',bpm:118,speed:.8,key:['A MINOR','NINE'],chords:[[57,60,64,67],[53,57,60,64],[50,57,60,65],[52,55,59,62]],stabChords:[[60,64,67,71],[57,60,64,67],[60,64,65,69],[59,62,64,67]],side:.7,near:.38,
 stabs:[['Detroit Chord',{dFb:.4,dMix:.25}],['Piano Skank',{dFb:.45,dMix:.3}],['Neon Stab',{dFb:.5,dMix:.35}]],
 music:{kit:'Deep House Kit',kick:'x...x...x...x...',hats:'..x...x...x..xx.',clap:'....x.......x...',bass:['Dub Sine',['A1','F1','D2','E2'],[0,3,7,10,14]],pad:'Night Ride'},
 look:[{fog:'#43182c',sky:'#0d0616',line:'#ff6f9f',sun:'#ffd0b8'},{fog:'#10344e',sky:'#040c1c',line:'#7fd0ff',sun:'#e6f6ff'},{fog:'#4a1024',sky:'#100314',line:'#ff3d7e',sun:'#ffc2a0'}],
 rows:r(
  ...part('L..L..C.........','C===========....'),
  ...ask(part('L..C..R.........','R=====c=====....',JAM)),
  'L=======c=======',
  ...call(part('L..C..R.....9...','R=====c=====....',JAM)), '1.......3.......','1.......C.......',
  'L===============')},
{name:'OBSIDIAN',env:'tunnel',deck:'#30343c',circuit:{yaw:[[.5,240,2],[.1,70,0]],hill:[[.1,150,1]],roll:[[.55,170,0]]},tunnels:[[-1,8.6],[10,17.4],[21.2,28.6]],arch:6,bend:1,city:1.2,tag:'HARD · DEEP DUB',bpm:124,speed:.88,key:['F MINOR','TWO CHORDS'],
 one:{roots:['F1','F1','Bb1','Bb1'],steps:[0,3,10],song:'obsidian-two-chords'},      // deep dub (owner 26 Dec): one chord was too repetitive, so two: Fm9 and Bbm9, two bars each
 chords:[[53,56,60,63],[53,56,60,63],[53,58,61,68],[53,58,61,68]],stabChords:[[56,60,63,67],[56,60,63,67],[56,61,65,72],[56,61,65,72]],side:.6,near:.36,
 stabs:[['Basic stab',{fc:160,famt:4.2,o1w:'square',o1l:.7,o2o:0,dFb:.5,dMix:.35,rMix:.35}],['Obsidian',{fc:150,famt:4.2,div:'Dotted 1/8',dFb:.5,dMix:.45,rMix:.4}],['Basic stab',{fc:160,famt:4.2,div:'Dotted 1/8',dFb:.5,dMix:.5,dTone:1200,rMix:.4}]],
 look:[{fog:'#0a3438',sky:'#02080c',line:'#3ff0e0',sun:'#b8fff4'},{fog:'#3a120a',sky:'#0b0405',line:'#ff5a3a',sun:'#ffc08a'},{fog:'#14245a',sky:'#03040f',line:'#6f9dff',sun:'#d3e0ff'}],
 rows:r(
  ...part('L..C.....R......','R=====c=====....'),
  ...ask(part('L..C.....R......','L=====c=====r===',JAM)),
  'L=======c=======',
  ...call(part('L..C..R..9......','L=====c=====r===',JAM)), '1.......3.......','1.......C.......',
  'L===============')},
{name:'RED SHIFT',env:'canyon',deck:'#6b5448',rock:'#a34a2c',circuit:{yaw:[[.5,165,0],[.1,70,2]],hill:[[.12,130,1]]},tunnels:[[12.2,13.6]],arch:5,bend:1.35,city:1,tag:'HARDER',bpm:130,speed:1.05,key:['D MINOR','SEVEN'],chords:[[50,53,57,60],[50,53,57,60],[46,53,57,62],[45,52,55,60]],side:.45,near:.3,
 stabs:[['Warehouse',{dFb:.4,dMix:.25}],['Tar Stab',{fc:200,dFb:.5,dMix:.35}],['Berlin Minor',{dFb:.5,dMix:.4}]],
 music:{kit:'Warehouse Techno Kit',kick:'x...x...x...x...',hats:'x.xxx.xxx.xxx.xx',clap:'....x.......x..x',bass:['Dub Sine',['D2','D2','Bb1','A1'],[2,3,6,7,10,11,14,15]],pad:'Cold Room'},
 look:[{fog:'#9a5a3c',sky:'#2a1420',line:'#ffc890',sun:'#ffe2c0'},{fog:'#8a2c1c',sky:'#1c0410',line:'#ff5a40',sun:'#ffb48a'},{fog:'#7a6a34',sky:'#14200c',line:'#d8ff5a',sun:'#fff4c0'}],
 rows:r(
  ...part('L..C..R.....R...','R=====c=====....'),
  ...ask(part('L..C..R..C......','L==c==r==c===...',JAM)),
  'L=======c=======',
  ...call(part('L..C..R.....7...','L==c==r==c===...',JAM)), '1.......3.......','1.......3.......',
  'L===============')},
{name:'BLACK SUN',env:'space',deck:'#8c8c94',circuit:{yaw:[[.5,190,1]],hill:[[.11,140,0]],spins:[9.3,17.4]},arch:3,bend:1.2,city:1.5,tag:'INSANE',bpm:138,speed:1.15,key:['E♭ MINOR','SEVEN'],chords:[[51,54,58,61],[47,54,58,63],[44,51,54,59],[46,53,56,61]],side:.42,near:.28,
 stabs:[['Onyx',{dFb:.4,dMix:.25}],['Raven',{dFb:.5,dMix:.35}],['Smoke Stab',{dFb:.5,dMix:.4}]],
 music:{kit:'909 Hard Kit',kick:'x...x...x...x...',hats:'..x...x...x..xx.',clap:'....x.......x...',bass:['Dub Sine',['Eb2','B1','Ab1','Bb1'],[2,3,6,8,11,14]],pad:'Iron Hum'},
 look:[{fog:'#2a2a3a',sky:'#020205',line:'#f4f1ff',sun:'#ffffff'},{fog:'#4a0a2a',sky:'#050108',line:'#ff2a65',sun:'#ffc0d0'},{fog:'#083a5a',sky:'#01040c',line:'#28d8ff',sun:'#d8f8ff'}],
 rows:r(
  ...part('L..C..R..C......','L==c==r==c===...'),
  ...ask(part('L...R...L.......','R==c==l==c===...',JAM)),
  'L=======c=======',
  ...call(part('L..C..9..C......','L==c==r==c===...',JAM)), '1.......3.......','1.......3.......',
  'L===============')},
{name:'CONCRETE',env:'concrete',dub:1,deck:'#55585c',circuit:{yaw:[[.3,150,0],[.2,95,1]],hill:[[.05,120,0]]},tunnels:[[10.6,12.6]],arch:4,bend:1,city:1,tag:'DEEP · ONE CHORD',bpm:124,speed:.85,key:['F MINOR','ONE CHORD'],
 one:{roots:['F1','F1','F1','F1'],steps:[3,7,10,14],song:'concrete'},chords:[[53,56,60,63],[53,56,60,63],[53,56,60,63],[53,56,60,63]],stabChords:[[53,56,60,63],[53,56,60,63],[53,56,60,63],[51,56,60,67]],side:.6,near:.36,
 stabs:[0,1,2].map(()=>['Basic stab',{fc:150,famt:3.6,o1w:'square',o1l:.7,o2o:0,div:'Dotted 1/8',dFb:.5,dMix:.5,dTone:900,rMix:.45}]),
 look:[{fog:'#4a4e52',sky:'#0c0d0f',line:'#e8eef2',sun:'#ffffff'},{fog:'#34302f',sky:'#070606',line:'#ff3b24',sun:'#ffd9cc'},{fog:'#8f969b',sky:'#2a2d30',line:'#ffffff',sun:'#ffffff'}],
 rows:deepRows('...L..C....R....')},
{name:'WHITE NIGHT',env:'ice',dub:1,deck:'#8fa3b0',circuit:{yaw:[[.6,360,0],[.1,90,1]],hill:[[.13,160,0]]},tunnels:[],arch:40,bend:1,city:1,tag:'DEEP · COLD',bpm:120,speed:.85,key:['E MINOR','NINE'],
 one:{roots:['E1','E1','E1','E1'],steps:[2,8,11],song:'white-night'},chords:Array(4).fill([52,55,59,62]),stabChords:[[52,55,59,66],[52,55,59,66],[52,57,60,64],[52,55,59,66]],side:.5,near:.38,
 stabs:[0,1,2].map(()=>['Obsidian',{fc:170,famt:3.8,div:'Dotted 1/8',dFb:.5,dMix:.5,dTone:1500,rMix:.5}]),
 look:[{fog:'#1d4152',sky:'#030a14',line:'#6fffc8',sun:'#c9fff0'},{fog:'#3a2a5c',sky:'#070414',line:'#c07bff',sun:'#8fffe0'},{fog:'#2b5f6e',sky:'#04121c',line:'#a8ffe0',sun:'#ffffff'}],
 rows:deepRows('..L...C.....R...')},
{name:'ABYSS',env:'abyss',dub:1,deck:'#2f4a4e',circuit:{yaw:[[.42,200,1],[.12,80,0]],hill:[[.16,210,2]],roll:[[.35,140,0]]},tunnels:[],arch:40,bend:1,city:1,tag:'DEEPEST',bpm:116,speed:.82,key:['G MINOR','SEVEN'],
 one:{roots:['G1','G1','G1','G1'],steps:[3,6,12],song:'abyss'},chords:Array(4).fill([55,58,62,65]),stabChords:[[50,55,58,65],[50,55,58,65],[51,55,58,62],[50,55,58,65]],side:.5,near:.38,
 stabs:[0,1,2].map(()=>['Tar Stab',{fc:150,famt:3.4,div:'Dotted 1/4',dFb:.5,dMix:.5,dTone:1000,rMix:.55}]),
 look:[{fog:'#0b3f4a',sky:'#02141c',line:'#3fe8ff',sun:'#b8f6ff'},{fog:'#1a2360',sky:'#040620',line:'#ff6fd8',sun:'#b0c4ff'},{fog:'#0d5a50',sky:'#021a18',line:'#8dffb0',sun:'#e0fff0'}],
 rows:deepRows('...L.....C..R...')},
{name:'FURNACE',env:'furnace',dub:1,deck:'#3a3230',circuit:{yaw:[[.5,170,0],[.1,80,1]],hill:[[.1,140,2]]},tunnels:[[6.1,7.7],[25.1,26.7]],arch:5,bend:1,city:1,tag:'HARD · HOT',bpm:130,speed:.95,key:['A MINOR','SEVEN'],
 one:{roots:['A1','A1','A1','A1'],steps:[2,6,10,14],song:'furnace'},chords:Array(4).fill([57,60,64,67]),stabChords:[[52,57,60,67],[52,57,60,67],[52,57,60,67],[53,57,60,64]],side:.5,near:.34,want:{clap:-30,hats:-33},
 stabs:[0,1,2].map(()=>['Cinder',{fc:190,famt:3.8,div:'Dotted 1/8',dFb:.5,dMix:.5,dTone:1300,rMix:.4}]),
 look:[{fog:'#2e1006',sky:'#070302',line:'#ff7a1f',sun:'#ffc27a'},{fog:'#3a0a0c',sky:'#080203',line:'#ff3320',sun:'#ff9a5a'},{fog:'#8a4416',sky:'#1c0a04',line:'#fff0c4',sun:'#fff4dc'}],
 rows:deepRows('L..C..R.........')},
{name:'BLACKOUT',env:'void',dub:1,deck:'#20222a',circuit:{yaw:[[.09,420,0]],hill:[[.05,240,1]]},tunnels:[],arch:40,bend:.8,city:1,tag:'THE LAST ONE',bpm:122,speed:.95,key:['C MINOR','NINE'],air:'Choir Fog',
 one:{roots:['C2','C2','C2','C2'],steps:[3,6,11],song:'blackout'},chords:Array(4).fill([48,55,58,63]),stabChords:[[55,58,62,63],[55,58,62,63],[53,56,60,63],[55,58,62,63]],side:.5,near:.36,want:{clap:-30,air:-26},
 stabs:[0,1,2].map(()=>['Void',{fc:160,famt:3.8,div:'Dotted 1/8',dFb:.5,dMix:.5,dTone:1200,rMix:.55}]),
 look:[{fog:'#06080e',sky:'#010205',line:'#dfe9ff',sun:'#ffffff'},{fog:'#0a0618',sky:'#020108',line:'#8a6cff',sun:'#c8b8ff'},{fog:'#33203c',sky:'#07040c',line:'#ffe2a0',sun:'#fff2d8'}],
 rows:deepRows('..L.....C..R....')},
];
