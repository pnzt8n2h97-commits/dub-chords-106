#!/bin/sh
# Vercel build (vercel.json buildCommand): copy only the site files into public/, then strip the developer notes.
set -e
rm -rf public && mkdir public
cp docs/stab-listen.html public/listen.html 2>/dev/null || true
cp -R beta.html beta-synth.jpg beta-main.jpg beta-loop.mp4 beta-phone.mp4 beta-tape-dub.m4a index.html drum-samples.js sw.js manifest.webmanifest icons plugin-version.txt public/
for f in index.html beta.html sw.js drum-samples.js; do node deploy/strip_notes.mjs public/$f public/$f; done
