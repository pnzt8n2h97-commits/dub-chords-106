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
from PIL import Image
import numpy as np
yy,xx=np.mgrid[0:1080,0:1920];bg=np.zeros((1080,1920,3),float)+[21,22,26]
for cx,col in ((0,(242,182,50)),(1920,(79,227,214))):      # delay amber (left) and reverb teal (right) glows
    a=np.clip(1-np.hypot((xx-cx)/900,(yy-540)/760),0,1)**1.6*.34;bg=bg*(1-a[...,None])+np.array(col)*a[...,None]
Image.fromarray(bg.astype('uint8')).save(out+'/bg.png')
subprocess.run(['ffmpeg','-y','-loglevel','error','-f','concat','-safe','0','-i',out+'/list.txt','-loop','1','-framerate','30','-i',out+'/bg.png','-filter_complex','[0:v]fps=30,crop=1600:1117:64:0,scale=-2:1080:flags=lanczos,setsar=1[s];[1:v][s]overlay=(W-w)/2:0:shortest=1:format=auto,setsar=1','-frames:v',str(N),out+'/f%04d.png'],check=True)
os.remove(out+'/list.txt');print(N,'frames')
