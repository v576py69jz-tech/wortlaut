/* Vor jedem Hochladen: node werkzeug/stand.mjs
   Schreibt Datum und Uhrzeit in index.html und sw.js. Geräte holen sich daran die neue Fassung. */
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const w = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), t = Object.fromEntries(new Intl.DateTimeFormat('de-DE', { timeZone: 'Europe/Berlin', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit' }).formatToParts(new Date()).map(p => [p.type, p.value]));
const aendere = (d, r, neu) => { const p = path.join(w, d), s = fs.readFileSync(p, 'utf8'); if (!r.test(s)) throw new Error('Stelle fehlt in ' + d); fs.writeFileSync(p, s.replace(r, neu)); };
aendere('sw.js', /const STAND = '[^']*'/, `const STAND = '${t.year}${t.month}${t.day}-${t.hour}${t.minute}${t.second}'`);
aendere('index.html', /<span id="stand">[^<]*<\/span>/, `<span id="stand">Stand ${t.day}.${t.month}.${t.year}, ${t.hour}:${t.minute} Uhr</span>`);
console.log(`Stand ${t.day}.${t.month}.${t.year}, ${t.hour}:${t.minute}`);
