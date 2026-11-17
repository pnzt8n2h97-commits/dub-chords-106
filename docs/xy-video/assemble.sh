#!/bin/bash
# ./assemble.sh <intro frames dir> <main frames dir> <outro frames dir> <audio.webm> <out.mp4>
# intro (3.6 s) + main + outro (4.5 s); the audio under the cards is the demo's own audio (first / last seconds of the take).
set -e
I="$1"; M="$2"; O="$3"; A="$4"; OUT="$5"
NM=$(ls "$M" | wc -l); LEN=$(python3 -c "print($NM/30)")
ffmpeg -y -loglevel error -framerate 30 -i "$I/f%04d.png" -framerate 30 -i "$M/f%04d.png" -framerate 30 -i "$O/f%04d.png" -i "$A" \
 -filter_complex "[0:v][1:v][2:v]concat=n=3:v=1:a=0[v];[3:a]atrim=0:3.6,asetpts=PTS-STARTPTS,afade=t=in:d=0.6[a0];[3:a]atrim=0:$LEN,asetpts=PTS-STARTPTS[a1];[3:a]atrim=$(python3 -c "print($LEN-4.5)"):$LEN,asetpts=PTS-STARTPTS,afade=t=out:st=3.9:d=0.6[a2];[a0][a1][a2]concat=n=3:v=0:a=1[a]" \
 -map "[v]" -map "[a]" -c:v libx264 -pix_fmt yuv420p -crf 20 -c:a aac -b:a 160k "$OUT"
ls -la "$OUT"
