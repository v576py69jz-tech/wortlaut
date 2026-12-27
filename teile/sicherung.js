/* Alles in eine Datei und wieder zurück, damit Stimmen und Stücke von einem Gerät aufs andere kommen.
   Aufbau: „WORTLAUT1“, Länge des Verzeichnisses (4 Bytes), Verzeichnis (JSON), dann die Rohdaten hintereinander. */
import * as lager from './lager.js?v=20261227-133605';
import { z, kern, merken } from './kern.js?v=20261227-133605';
import { sicherZeile } from './ausgabe.js?v=20261227-133605';
import { $, el, mb, melde, frage, knopf, haken, waehleDatei, zahl, reihe } from './helfer.js?v=20261227-133605';

const MARKE = 'WORTLAUT1', FELD = { Int16Array, Uint8Array, Float32Array, Int32Array, Uint16Array, Uint32Array, Float64Array, Int8Array };
/* Zahlenfelder wandern in die Rohdaten, im Verzeichnis bleibt, wo sie liegen */
export class Packer {
  constructor() { this.teile = []; this.wo = 0; }
  nimm(x) {
    if (x instanceof ArrayBuffer) return { $: 'ArrayBuffer', ...this.#lege(new Uint8Array(x)) }; if (ArrayBuffer.isView(x)) { const art = x.constructor.name; return FELD[art] ? { $: art, ...this.#lege(new Uint8Array(x.buffer, x.byteOffset, x.byteLength)) } : null; }
    if (Array.isArray(x)) return x.map(y => this.nimm(y)); if (x && typeof x === 'object') return Object.fromEntries(Object.entries(x).map(([k, v]) => [k, this.nimm(v)])); return x;
  }
  /* Als Blob liegen die Daten nicht mehr im Arbeitsspeicher der Seite */
  #lege(b) { const o = this.wo; this.teile.push(new Blob([b])); this.wo += b.length; return { o, n: b.length }; }
  fertig(verzeichnis) { const j = new TextEncoder().encode(JSON.stringify(verzeichnis)), l = new Uint8Array(4); new DataView(l.buffer).setUint32(0, j.length); return new Blob([MARKE, l, j, ...this.teile], { type: 'application/octet-stream' }); }
}
export async function oeffne(datei) {
  const k = new Uint8Array(await datei.slice(0, MARKE.length + 4).arrayBuffer()); if (String.fromCharCode(...k.subarray(0, MARKE.length)) !== MARKE) return null; const n = new DataView(k.buffer).getUint32(MARKE.length), ab = MARKE.length + 4 + n, v = JSON.parse(await datei.slice(MARKE.length + 4, ab).text());
  const hol = async x => { if (Array.isArray(x)) { const a = []; for (const y of x) a.push(await hol(y)); return a; } if (!x || typeof x !== 'object') return x; if (x.$ && Number.isFinite(x.o) && Number.isFinite(x.n)) { if (ab + x.o + x.n > datei.size) throw new Error('Datei ist unvollständig'); const b = await datei.slice(ab + x.o, ab + x.o + x.n).arrayBuffer(); return x.$ === 'ArrayBuffer' ? b : new FELD[x.$](b); } const o = {}; for (const [k, y] of Object.entries(x)) if (k !== '__proto__') o[k] = await hol(y); return o; };
  return { v, hol };
}
async function packe({ stuecke, ton, aufnahmen }, sag) {
  const p = new Packer(), v = { wann: Date.now(), einstellungen: { rollen: z.rollen, vorlagen: z.vorlagen, aussprache: z.e.aussprache }, lager: {} }, dazu = async (l, ids, was) => { const a = v.lager[l] ||= []; for (const [i, id] of ids.entries()) { if (i % 25 === 0) sag(was + (ids.length > 50 ? ' ' + Math.round(i / ids.length * 100) + ' %' : '')); const x = await lager.eins(l, id); if (x) a.push(p.nimm(x)); } };
  await dazu('stimmen', await lager.schluessel('stimmen', ''), 'Stimmen'); if (stuecke) { const s = await lager.schluessel('stuecke', ''); await dazu('stuecke', s, 'Stücke'); await dazu('toene', (await lager.schluessel('toene', 's')).filter(k => k.includes(':')), 'Geräusche'); if (ton) await dazu('zeilen', await lager.schluessel('zeilen', ''), 'Vertonung'); } if (aufnahmen) { const a = await lager.schluessel('aufnahmen', ''); await dazu('aufnahmen', a, 'Aufnahmen'); await dazu('toene', a, 'Aufnahmen'); }
  sag('Moment'); return p.fertig(v);
}
async function sichereAlles() {
  const [st, au, ei] = await Promise.all(['stuecke', 'aufnahmen', 'stimmen'].map(l => lager.schluessel(l, '').catch(() => []))), d = $('#rblatt'), f = d.querySelector('form'), mitte = el('div', 'rollenmitte'), h = el('h2', '', 'Alles sichern'), was = { stuecke: st.length > 0, ton: false, aufnahmen: false }; h.id = 'rname'; if (!st.length && !au.length && !ei.length) { melde('Hier gibt es noch nichts zu sichern.'); return; }
  const los = sicherZeile('Sicherung erstellen', '', async sag => { const b = await packe(was, sag); los.stand(mb(b.size) + ' MB'); return { blob: b, name: 'Wortlaut ' + new Date().toLocaleDateString('de-DE') + '.wortlaut' }; }), neu = () => los.vergiss(), zeilen = el('div', 'zeilen'); zeilen.append(los);
  const ton = haken({ text: 'Auch den fertigen Ton der Stücke. Die Datei wird dann groß, dafür muss das andere Gerät nichts neu rechnen.', an: false, nach: v => { was.ton = v; neu(); } }); ton.hidden = !st.length;
  mitte.append(h, el('p', 'leise', ei.length ? zahl(ei.length, 'eigene Stimme ist', 'eigene Stimmen sind') + ' immer dabei. Gib die Datei nur Leuten, denen du auch die Stimmen geben würdest.' : 'Einstellungen und Aussprache sind immer dabei.'), ...(st.length ? [haken({ text: zahl(st.length, 'Stück', 'Stücke') + ' mit Besetzung und Regie', an: true, nach: v => { was.stuecke = v; ton.hidden = !v; neu(); } }), ton] : []), ...(au.length ? [haken({ text: zahl(au.length, 'Aufnahme', 'Aufnahmen') + ' mit Ton', an: false, nach: v => { was.aufnahmen = v; neu(); } })] : []), zeilen); const fuss = el('div', 'blattfuss eins'); fuss.append(knopf('Fertig', () => d.close('weg'), 'wichtig')); f.replaceChildren(mitte, fuss); $('#einstell').close(); d.showModal();
}
export async function liesSicherung(datei) {
  let s; try { s = await oeffne(datei); } catch (e) { console.error(e); } if (!s) { melde('Das ist keine Sicherung von Wortlaut.'); return false; }
  const l = s.v.lager || {}, teile = [[l.stimmen, 'Stimme', 'Stimmen'], [l.stuecke, 'Stück', 'Stücke'], [l.aufnahmen, 'Aufnahme', 'Aufnahmen']].filter(x => x[0]?.length).map(([a, e, m]) => zahl(a.length, e, m)); if ((await frage({ text: 'Sicherung einlesen?', mehr: (teile.length ? reihe(teile) + ' vom ' : 'Einstellungen vom ') + new Date(s.v.wann || Date.now()).toLocaleDateString('de-DE') + '. Was du hier schon hast, bleibt. Gleiches wird ersetzt.', ja: 'Einlesen' })).wahl !== 'ja') return false;
  melde('Wird eingelesen.'); try { for (const n of ['stimmen', 'toene', 'zeilen', 'stuecke', 'aufnahmen']) for (const x of l[n] || []) { const y = await s.hol(x); if (typeof y?.id === 'string') await lager.lege(n, y); } } catch (e) { console.error(e); melde(e?.name === 'QuotaExceededError' ? 'Auf diesem Gerät ist nicht genug Platz.' : 'Die Sicherung ist beschädigt. Ein Teil wurde eingelesen.'); return false; }
  const e = s.v.einstellungen || {}; z.rollen = { ...e.rollen, ...z.rollen }; const namen = new Set(z.vorlagen.map(x => x.name)); z.vorlagen.push(...(e.vorlagen || []).filter(x => x?.name && !namen.has(x.name))); const da = new Set(z.e.aussprache.split('\n').map(x => x.split('=')[0].trim())); z.e.aussprache = [z.e.aussprache, ...(e.aussprache || '').split('\n').filter(x => x.includes('=') && !da.has(x.split('=')[0].trim()))].filter(Boolean).join('\n'); merken();
  kern.eigene = await lager.alle('stimmen'); dispatchEvent(new Event('eingelesen')); dispatchEvent(new Event('hashchange')); melde('Eingelesen: ' + (teile.length ? reihe(teile) : 'Einstellungen') + '.'); return true;
}
export function sicherungAn() { $('#sicherung').onclick = sichereAlles; $('#einlesen').onclick = async () => { const f = await waehleDatei(''); if (f && await liesSicherung(f)) $('#einstell').close(); }; }
