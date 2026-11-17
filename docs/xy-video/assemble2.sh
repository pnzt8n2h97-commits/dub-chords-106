#!/bin/bash
# ./assemble2.sh <main frames dir> <intro cards dir> <outro cards dir> <audio.wav> <out.mp4>
# The cards (alpha PNG) fade over the live video: intro over the first 2 bars, outro over the last 2 bars. One continuous audio track, no restart.
set -e
M="$1"; I="$2"; O="$3"; A="$4"; OUT="$5"
NM=$(ls "$M" | wc -l); L=$(python3 -c "print($NM/30)"); ST=$(python3 -c "print($NM/30-$(ls "$O" | wc -l)/30)")
ffmpeg -y -loglevel error -framerate 30 -i "$M/f%04d.png" -framerate 30 -i "$I/f%04d.png" -framerate 30 -i "$O/f%04d.png" -i "$A" \
 -filter_complex "[0:v][1:v]overlay=eof_action=pass:format=auto[a];[2:v]setpts=PTS+$ST/TB[o];[a][o]overlay=eof_action=pass:format=auto,format=yuv420p[v]" \
 -map "[v]" -map 3:a -t $L -c:v libx264 -crf 20 -c:a aac -b:a 192k "$OUT"
ls -la "$OUT"
