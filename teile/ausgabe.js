/* Sichern im Modus Erweitert: MP3 in drei Güten, WAV, Untertitel, Text mit Zeiten, Abschnitte einzeln */
import { wav } from '../motor/klang.js?v=20261226-215446';
import { srt, vtt, textbuch } from '../motor/untertitel.js?v=20261226-215446';
import { packe } from '../motor/zip.js?v=20261226-215446';
import { alsMp3 } from './motoren.js?v=20261226-215446';
import { z, merken } from './kern.js?v=20261226-215446';
import { kacheln } from './pult.js?v=20261226-215446';
import { RATE, $, el, mb, knopf, melde, setze, uebergib, dateiname, lang } from './helfer.js?v=20261226-215446';

/* Eine Zeile zum Antippen. tu(sag) liefert { blob, name } oder nichts. Ein zweites Tippen teilt dieselbe Datei nochmal. */
export function sicherZeile(name, neben, tu) { const b = el('button', 'zeile'), n = el('span', '', neben); let datei = null; b.type = 'button'; b.append(el('b', '', name), n); b.vergiss = () => { datei = null; }; b.stand = t => { neben = t; setze(n, t); }; b.onclick = async () => { if (b.disabled) return; b.disabled = true; try { datei ||= await (setze(n, 'Moment'), tu(t => setze(n, t))); if (datei && !await uebergib(datei.blob, datei.name)) melde('Tippe nochmal, dann ist die Datei bereit.'); } catch (e) { console.error(e); datei = null; melde('Die Datei ließ sich nicht erstellen.'); } finally { b.disabled = false; setze(n, neben); } }; return b; }
export const textBlob = t => new Blob(['\uFEFF' + t], { type: 'text/plain' });
export function untertitelZeilen(name, zeiten) { const n = dateiname(name), rollen = zeiten.some(x => x.rolle); return [sicherZeile('Untertitel für Videos', 'SRT', async () => ({ blob: textBlob(srt(zeiten, rollen)), name: n + '.srt' })), sicherZeile('Untertitel für Webseiten', 'VTT', async () => ({ blob: new Blob([vtt(zeiten, rollen)], { type: 'text/vtt' }), name: n + '.vtt' })), sicherZeile('Text mit Zeiten', 'TXT', async () => ({ blob: textBlob(textbuch(zeiten)), name: n + ' mit Zeiten.txt' }))]; }
export function oeffneAusgabe({ titel, ton, zeiten = [], dauer }) {
  const d = $('#rblatt'), f = d.querySelector('form'), mitte = el('div', 'rollenmitte'), n = dateiname(titel), h = el('h2', '', 'Aufnahme sichern'); h.id = 'rname'; const groesse = () => mb(dauer * z.kbit * 125) + ' MB', mp3 = sicherZeile('MP3', groesse(), async () => ({ blob: await alsMp3(await ton(), RATE, titel, z.kbit), name: n + '.mp3' }));
  const guete = el('div', 'block'); guete.append(el('h3', '', 'Güte der MP3'), kacheln([['128', '128 kbit/s, klein'], ['192', '192 kbit/s'], ['320', '320 kbit/s, beste']], String(z.kbit), k => { z.kbit = Number(k); merken(); mp3.vergiss(); mp3.stand(groesse()); })); const zeilen = el('div', 'zeilen');
  zeilen.append(mp3, sicherZeile('WAV, ohne Verlust', mb(dauer * RATE * 2) + ' MB', async () => ({ blob: new Blob([wav(await ton(), RATE)], { type: 'audio/wav' }), name: n + '.wav' })), ...(zeiten.length ? untertitelZeilen(titel, zeiten) : []));
  if (zeiten.length > 1) zeilen.append(sicherZeile('Abschnitte einzeln', 'ZIP', async sag => { const x = await ton(), teile = []; for (const [i, s] of zeiten.entries()) { sag(`${i + 1} von ${zeiten.length}`); const y = x.slice(Math.round(s.von * RATE), Math.round(s.bis * RATE)), b = await alsMp3(y, RATE, s.roh.slice(0, 60), z.kbit); teile.push({ name: dateiname(String(i + 1).padStart(3, '0') + ' ' + (s.rolle ? s.rolle + ' ' : '') + s.roh.split(' ').slice(0, 6).join(' ')) + '.mp3', teile: [new Uint8Array(await b.arrayBuffer())] }); } return { blob: new Blob(packe(teile), { type: 'application/zip' }), name: n + '.zip' }; }));
  mitte.append(h, el('p', 'leise', lang(dauer) + ', 44,1 kHz.'), guete, zeilen); const fuss = el('div', 'blattfuss eins'); fuss.append(knopf('Fertig', () => d.close('weg'), 'wichtig')); f.replaceChildren(mitte, fuss); d.showModal();
}
