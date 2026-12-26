#!/bin/sh
# Vercel build (vercel.json buildCommand): copy only the site files into public/, then strip the developer notes.
# Addresses: / = index.html (the synth), /welcome = welcome.html (what it is + the manual), /beta = beta.html (downloads + what's new), /3d = 3d.html (the 3D studio, runs index.html inside).
set -e
rm -rf public && mkdir public
cp -R index.html welcome.html beta.html 3d.html studio3d beta-synth.jpg beta-main.jpg beta-loop.mp4 beta-phone.mp4 beta-tape-dub.m4a drum-samples.js sw.js manifest.webmanifest icons img plugin-version.txt robots.txt sitemap.xml public/
node deploy/version.mjs public
for f in index.html welcome.html beta.html sw.js drum-samples.js; do node deploy/strip_notes.mjs public/$f public/$f; done
rm -f public/studio3d/*.md
node --input-type=module -e "import { stripJs } from './deploy/strip_notes.mjs'; import fs from 'node:fs'; for (const f of ['studio','gear','hands','host','parts','scan']) { const p = 'public/studio3d/' + f + '.js'; fs.writeFileSync(p, stripJs(fs.readFileSync(p, 'utf8'))) }"
