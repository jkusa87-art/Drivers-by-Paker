'use strict';
// Składa renderer/i18n.js z tools/i18n.txt i pilnuje, by każdy tekst miał 14 języków (node tools/i18n.js [--check]).
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..', 'desktop'), file = path.join(root, 'renderer', 'i18n.js');
const rows = fs.readFileSync(path.join(__dirname, 'i18n.txt'), 'utf8').trim().split('\n');
const bad = [];
const keys = new Set(rows.map((r) => { const f = r.split('|'); if (f.length !== 14 || f.some((x) => !x.trim())) bad.push(`${f.length} kolumn: ${f[0]}`);
  const ph = (s) => (s.match(/\{\d\}/g) || []).sort().join(); f.forEach((x) => { if (ph(x) !== ph(f[0])) bad.push(`znaczniki: ${f[0]} -> ${x}`); }); return f[0]; }));
const read = (f) => fs.readFileSync(path.join(root, f), 'utf8');
const need = new Set();
const js = read('renderer/app.js') + read('renderer/schema.js');
for (const m of js.matchAll(/(?:\bT|[wW]ork)\((?:[\w.]+(?: === 'download')? \? )?'([^']+)'(?: : '([^']+)')?/g)) { need.add(m[1]); if (m[2]) need.add(m[2]); }
for (const k of ['guard', 'other']) need.delete(k);
for (const m of js.matchAll(/sideWork\('\w+', '([^']+)'/g)) need.add(m[1]);
const html = read('renderer/index.html').replace(/<(script|style)[\s\S]*?<\/\1>/g, '').replace(/<(\w+)[^>]*data-notr[^>]*>[^<]*<\/\1>/g, '');
for (const m of html.matchAll(/>([^<]+)</g)) if (/\p{L}/u.test(m[1])) need.add(m[1].trim().replace(/\s+/g, ' '));
for (const m of html.matchAll(/(?:placeholder|title|aria-label)="([^"]+)"/g)) if (m[1] !== 'Language') need.add(m[1]);
for (const f of ['main.js', 'lib/run.js', 'lib/pack.js']) for (const m of read(f).matchAll(/(?:new Error\(|return |error = )'([A-ZŻŹĆŚŁ][^']*\.)'/g)) need.add(m[1]);
for (const f of ['scan.ps1', 'undo.ps1']) for (const m of read('lib/ps/' + f).matchAll(/Emit 'error' '([^']+)'/g)) need.add(m[1]);
for (const k of need) if (!keys.has(k)) bad.push(`brak tłumaczenia: ${k}`);
if (bad.length) { console.error(bad.join('\n')); process.exit(1); }
const src = fs.readFileSync(path.join(__dirname, 'i18n-engine.js'), 'utf8').replace('/*RAW*/', () => JSON.stringify(rows.join('\n')));
if (process.argv.includes('--check')) { if (src !== fs.readFileSync(file, 'utf8')) { console.error('i18n.js nieaktualny: uruchom node tools/i18n.js'); process.exit(1); } } else fs.writeFileSync(file, src);
console.log(`i18n: ${rows.length} tekstów × 14 języków, użytych ${need.size}`);
