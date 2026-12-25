#!/bin/sh
# Vercel build (vercel.json buildCommand): copy only the site files into public/, then strip the developer notes.
# Addresses (25 Dec 2026): / = main.html (what it is + the manual), /play = index.html (the synth), /beta = beta.html (downloads + what's new).
# The synth's file stays index.html here: the app, the plugin and the Android build all read it under that name.
set -e
rm -rf public && mkdir public
cp -R beta.html beta-synth.jpg beta-main.jpg beta-loop.mp4 beta-phone.mp4 beta-tape-dub.m4a drum-samples.js sw.js manifest.webmanifest icons img plugin-version.txt robots.txt sitemap.xml public/
cp index.html public/play.html
cp main.html public/index.html
node deploy/routes.mjs public
for f in index.html play.html beta.html sw.js drum-samples.js; do node deploy/strip_notes.mjs public/$f public/$f; done
