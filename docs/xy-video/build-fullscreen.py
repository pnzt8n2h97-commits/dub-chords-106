#!/usr/bin/env python3
"""python3 build-fullscreen.py <take dir> <out frames dir>
Full-screen horizontal: the real 1728x1117 MacBook Pro screen fills the 1920x1080 frame (no mock-up). Output frame i = output time i/30 s from the first chord (audio master)."""
import json,sys,subprocess,os,bisect
take,out=sys.argv[1],sys.argv[2];os.makedirs(out,exist_ok=True)
log=json.load(open(take+'/log.json'));meta=json.load(open(take+'/meta.json'));V=float(os.environ.get('VSHIFT','-0.11'))
ts=[x['t'] for x in log];N=round(meta['total']*30)
with open(out+'/list.txt','w') as f:
    for i in range(N):
        tl=meta['onsetLog']+i/30+V;j=max(0,bisect.bisect_right(ts,tl)-1)
        f.write(f"file '{take}/s/{log[j]['i']:05d}.jpg'\nduration {1/30:.6f}\n")
subprocess.run(['ffmpeg','-y','-loglevel','error','-f','concat','-safe','0','-i',out+'/list.txt','-vf','fps=30,scale=-2:1080:flags=lanczos,pad=1920:1080:(ow-iw)/2:0:color=#15161a,setsar=1','-frames:v',str(N),out+'/f%04d.png'],check=True)
os.remove(out+'/list.txt');print(N,'frames')
