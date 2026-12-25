// The website's copies only: the synth's own address becomes /play, and @VERSION@ becomes the version in plugin-version.txt.
import { readFileSync, writeFileSync } from 'node:fs';
const dir = process.argv[2], version = readFileSync(dir + '/plugin-version.txt', 'utf8').trim();
const edit = (file, pairs) => { let s = readFileSync(dir + '/' + file, 'utf8'); for (const [a, b] of pairs) { if (!s.includes(a)) throw new Error(file + ': not found: ' + a); s = s.replaceAll(a, b); } writeFileSync(dir + '/' + file, s); };
edit('play.html', [['<link rel="canonical" href="https://dubchords106.com/">', '<link rel="canonical" href="https://dubchords106.com/play">'], ['<meta property="og:url" content="https://dubchords106.com/">', '<meta property="og:url" content="https://dubchords106.com/play">'], ['<title>Dub Chords 106 – Free Juno-style dub chord synth, play online</title>', '<title>Play Dub Chords 106 online: free Juno-style dub synth</title>']]);
edit('sw.js', [["'./', 'index.html'", "'./', 'play'"], ["caches.match('index.html')", "caches.match('play')"], ['dub-chords-106-v3', 'dub-chords-106-v4']]);
edit('manifest.webmanifest', [['"start_url": "./"', '"id": "/", "start_url": "/play"']]);
edit('index.html', [['@VERSION@', version]]); edit('beta.html', [['@VERSION@', version]]);
if (!readFileSync(dir + '/beta.html', 'utf8').includes('<h3>' + version + ' <em>Latest</em>')) throw new Error('beta.html: What\'s new has no entry for ' + version);
