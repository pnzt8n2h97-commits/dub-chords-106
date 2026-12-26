// The website's copies only: @VERSION@ becomes the version in plugin-version.txt.
import { readFileSync, writeFileSync } from 'node:fs';
const dir = process.argv[2], version = readFileSync(dir + '/plugin-version.txt', 'utf8').trim();
const edit = (file, pairs) => { let s = readFileSync(dir + '/' + file, 'utf8'); for (const [a, b] of pairs) { if (!s.includes(a)) throw new Error(file + ': not found: ' + a); s = s.replaceAll(a, b); } writeFileSync(dir + '/' + file, s); };
edit('welcome.html', [['@VERSION@', version]]); edit('beta.html', [['@VERSION@', version]]);
if (!readFileSync(dir + '/beta.html', 'utf8').includes('<h3>' + version + ' <em>Latest</em>')) throw new Error('beta.html: What\'s new has no entry for ' + version);

// The app info Google reads on the front page. Added here and not in index.html, because the app builds read that file too.
const app = JSON.parse(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/.exec(readFileSync(dir + '/welcome.html', 'utf8'))[1]);
edit('index.html', [['</head>', '<script type="application/ld+json">' + JSON.stringify(app) + '</script>\n</head>']]);
