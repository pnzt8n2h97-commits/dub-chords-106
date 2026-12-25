// The website's copies only: @VERSION@ becomes the version in plugin-version.txt.
import { readFileSync, writeFileSync } from 'node:fs';
const dir = process.argv[2], version = readFileSync(dir + '/plugin-version.txt', 'utf8').trim();
const edit = (file, pairs) => { let s = readFileSync(dir + '/' + file, 'utf8'); for (const [a, b] of pairs) { if (!s.includes(a)) throw new Error(file + ': not found: ' + a); s = s.replaceAll(a, b); } writeFileSync(dir + '/' + file, s); };
edit('welcome.html', [['@VERSION@', version]]); edit('beta.html', [['@VERSION@', version]]);
if (!readFileSync(dir + '/beta.html', 'utf8').includes('<h3>' + version + ' <em>Latest</em>')) throw new Error('beta.html: What\'s new has no entry for ' + version);
