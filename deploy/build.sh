#!/bin/sh
# Vercel build (vercel.json buildCommand): copy only the site files into public/, then strip the developer notes.
# Addresses: / = index.html (the synth), /welcome = welcome.html (what it is + the manual), /beta = beta.html (downloads + what's new).
set -e
rm -rf public && mkdir public
cp -R index.html welcome.html beta.html beta-synth.jpg beta-main.jpg beta-loop.mp4 beta-phone.mp4 beta-tape-dub.m4a drum-samples.js sw.js manifest.webmanifest icons img plugin-version.txt robots.txt sitemap.xml public/
node deploy/version.mjs public
for f in index.html welcome.html beta.html sw.js drum-samples.js; do node deploy/strip_notes.mjs public/$f public/$f; done
