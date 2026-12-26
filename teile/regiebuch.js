/* Regiebuch (Modus Erweitert): eine Zeile sprechen lassen, wie sie gemeint ist, Geräusche und Musik als Tondatei,
   einfügen, verschieben, Szenen teilen. b: { akt, geaendert(), reihenfolge() } kommt von der Seite „Stücke“. */
import { ablauf, kennung } from '../motor/stueck.js?v=20261226-224005';
import * as lager from './lager.js?v=20261226-224005';
import { mp3Teil } from './motoren.js?v=20261226-224005';
import { ausDatei } from './mikro.js?v=20261226-224005';
import { schneide } from './schnitt.js?v=20261226-224005';
import { stellenRegler, stimmungText, fach } from './pult.js?v=20261226-224005';
import { kern, spieler, stimme, hoer, spiele, zeigeHoerer } from './kern.js?v=20261226-224005';
import { RATE, $, el, komma, uhr, setze, melde, frage, knopf, regler, auswahl, waehleDatei, wachse } from './helfer.js?v=20261226-224005';

const ARTEN = { regie: 'Regieanweisung, wird nicht gesprochen', ton: 'Geräusch', musik: 'Musik', still: 'Pause', auf: 'Auftritt', ab: 'Abgang' };
/* ---------- Tondateien ---------- */
const tonKennung = k => kennung(JSON.stringify(k)), tonId = (s, k) => s.id + ':' + k.id;
async function presse(akt, k, x) { const { b, n } = await mp3Teil(x.slice(), RATE), key = tonKennung(k); await lager.lege('zeilen', { id: `${akt.s.id}:${key}:${n}`, b }); akt.da.set(key, n); }
/* Beim Öffnen: fehlende MP3-Teile neu packen, verwaiste Töne wegräumen */
export async function heileToene(akt) {
  const da = new Set(await lager.schluessel('toene', akt.s.id + ':').catch(() => [])); for (const z of akt.s.st.zeilen) if (z.klang) { const id = tonId(akt.s, z.klang); if (!da.delete(id)) { if (!akt.da.has(tonKennung(z.klang))) delete z.klang; continue; } if (!akt.da.has(tonKennung(z.klang))) { const t = await lager.eins('toene', id); if (t) await presse(akt, z.klang, t.x); else delete z.klang; } } if (da.size) lager.wegMit('toene', [...da]).catch(() => {});
}
async function bearbeiteTon(b, x, z, name) {
  schneide({ x, rate: RATE, kopf: name, ja: 'Ins Stück legen', nimm: async y => { const { akt } = b, k = { id: Date.now().toString(36) + Math.random().toString(36).slice(2, 5), name, sek: Math.round(y.length / RATE * 100) / 100 }; try { await lager.lege('toene', { id: tonId(akt.s, k), x: y }); await presse(akt, k, y); } catch (e) { console.error(e); melde('Der Ton ließ sich nicht speichern.'); return; } z.klang = k; await b.geaendert(); } });
}

/* ---------- Szenen ---------- */
/* Szenen ohne Zeilen fallen weg */
export function raeumeSzenen(st) { for (let i = st.szenen.length - 1; i >= 0; i--) if (st.szenen.length > 1 && !st.zeilen.some(z => z.s === i)) { st.szenen.splice(i, 1); for (const z of st.zeilen) if (z.s > i) z.s--; } }
export async function aendereSzene(b, i) {
  const { st } = b.akt.s, a = await frage({ text: 'Titel der Szene', ja: 'Sichern', nein: i ? 'Auflösen' : 'Abbrechen', feld: st.szenen[i].titel || '', max: 90 }); if (a.wahl === 'ja' && a.feld) { st.szenen[i].titel = a.feld; await b.geaendert(); }
  else if (a.wahl === 'nein' && i && (await frage({ text: 'Szene auflösen?', mehr: 'Ihre Zeilen gehören dann zur Szene davor.', ja: 'Auflösen' })).wahl === 'ja') { for (const z of st.zeilen) if (z.s >= i) z.s--; st.szenen.splice(i, 1); await b.geaendert({ rollen: true }); }
}

/* ---------- Eine Zeile ---------- */
export function zeigeZeile(b, nr, neu = false) {
  const { s } = b.akt, { st: stueck } = s, z = stueck.zeilen[nr], rede = z.a === 'rede', d = $('#rblatt'), f = d.querySelector('form'), st = structuredClone(z.st || {}), kopf = el('div', 'rollenkopf'), h = el('h2'), p = el('p'), mitte = el('div', 'rollenmitte'), zeile = el('div', 'spieler'), spiel = el('button', 'spiel'), wie = el('span', 'zeit'); let r = z.r, art = z.a, getan = false; h.id = 'rname'; spiel.type = 'button'; spiel.dataset.q = 'zeile:' + nr; spiel.setAttribute('aria-label', 'Anhören');
  const ort = stueck.szenen.length > 1 ? stueck.szenen[z.s].titel : s.titel, feld = el('div', 'feld'), l = el('label', '', rede ? 'Text' : 'Was passiert hier?'), t = el('textarea'); l.htmlFor = t.id = 'zeilentext'; t.rows = rede ? 3 : 1; t.value = z.t; t.oninput = () => { wachse(t); zeig(); }; feld.append(l, t); if (rede) feld.append(el('p', '', 'In Klammern geht auch Regie mitten im Satz: (leise), (wütend), (Pause).')); setze(p, neu ? 'Neu in ' + ort + '.' : ort + '.');
  const nimm = () => { const text = t.value.trim(); if (!text && (rede || art !== 'still')) { if (neu) { stueck.zeilen.splice(nr, 1); return false; } if (rede) return false; } z.t = text || (art === 'still' ? 'Pause' : z.t); if (rede) z.r = r; else { z.a = art; if (art !== 'ton' && art !== 'musik') delete z.klang; } const leer = !Object.keys(st).some(k => k !== 'von'); if (leer) delete z.st; else z.st = st; return true; };
  const zu = async danach => { getan = true; d.close('weg'); const gut = nimm(); if (gut || !neu) await b.geaendert({ rollen: true }); if (gut || !neu) await danach?.(); }, stopp = () => { if (/^zeile:/.test(kern.quelle || '')) spieler.halt(); };
  const probe = () => ablauf({ ...stueck, ansagen: false, szenen: [stueck.szenen[z.s]], zeilen: [{ ...z, r, t: t.value, st }] }, s.wahl, b.akt.e, stimme).filter(x => x.r), hoeren = () => { const a = probe(); if (!a.length) { melde(s.wahl[r] ? 'Schreib erst einen Text.' : 'Diese Rolle bekommt erst beim Übernehmen eine Stimme.'); return; } hoer(spiel.dataset.q, a, a[0].v, { e: b.akt.e, id: a.map(x => x.k).join(), sag: x => x ? setze(wie, x) : zeig() }); };
  const zeig = () => { setze(h, rede ? r : ARTEN[art].split(',')[0]); setze(wie, rede ? stimmungText(st) || 'wie im Text' : z.klang ? z.klang.name + ', ' + uhr(z.klang.sek) : ''); zeile.hidden = !rede && !z.klang; };
  if (rede) {
    spiel.onclick = hoeren; const wer = auswahl({ name: 'Wer spricht?', werte: [...b.reihenfolge().map(y => [y.name, y.name]), ...(b.reihenfolge().some(y => y.name === r) ? [] : [[r, r]]), ['+', 'Neue Rolle']], wert: r, nach: async v => { if (v === '+') { const a = await frage({ text: 'Name der neuen Rolle', ja: 'Anlegen', feld: '', max: 40 }); if (a.wahl !== 'ja' || !a.feld) { wer.setze(r); return; } r = a.feld; const o = el('option', '', r); o.value = r; wer.querySelector('select').prepend(o); wer.setze(r); } else r = v; zeig(); } });
    mitte.append(feld, wer, ...stellenRegler(st, { nach: zeig, hoeren }));
  } else {
    const ton = el('div', 'block'), pause = regler({ name: 'Stille an dieser Stelle', min: -.1, max: 10, schritt: .1, wert: st.pause ?? (z.a === 'still' ? z.p ?? 1.5 : -.1), norm: -.1, sag: v => v < 0 ? 'von selbst' : v ? komma(v) + ' Sekunden' : 'keine', nach: v => { if (v < 0) delete st.pause; else st.pause = Math.round(v * 10) / 10; } }), lies = async () => (await lager.eins('toene', tonId(s, z.klang)))?.x;
    spiel.onclick = async () => { if (kern.quelle === spiel.dataset.q && spieler.an) { spieler.halt(); return; } spieler.wecke().catch(() => {}); const x = await lies(); if (x) { kern.quelle = null; spiele(spiel.dataset.q, x, 0); } };
    const waehle = async () => { const datei = await waehleDatei('audio/*,video/mp4,.mp3,.m4a,.wav,.ogg,.flac'); if (!datei) return; try { const { pcm } = await ausDatei(datei); getan = true; d.close('weg'); if (nimm() || !neu) await bearbeiteTon(b, pcm, z, datei.name.replace(/\.[^.]+$/, '').slice(0, 60)); if (neu) await b.geaendert(); } catch (e) { console.error(e); melde(e.name === 'Satz' ? e.message : 'Diese Datei kann ich nicht lesen. Nimm am besten MP3, M4A oder WAV.'); } };
    const zeigTon = () => { ton.hidden = art !== 'ton' && art !== 'musik'; pause.hidden = !!z.klang && !ton.hidden; ton.replaceChildren(el('h3', '', 'Tondatei'), ...(z.klang ? [knopf('Zuschneiden und anpassen', async () => { const x = await lies(); if (!x) return; getan = true; d.close('weg'); nimm(); await bearbeiteTon(b, x, z, z.klang.name); }), knopf('Andere Datei', waehle), knopf('Tondatei entfernen', () => { stopp(); delete z.klang; zeigTon(); zeig(); })] : [el('p', 'leise', 'Sie wird an dieser Stelle abgespielt, danach geht der Text weiter. Ohne Datei bleibt es kurz still.'), knopf('Tondatei wählen', waehle)])); };
    mitte.append(auswahl({ name: 'Art', werte: Object.entries(ARTEN).filter(([k]) => k !== 'auf' && k !== 'ab' || k === z.a), wert: art, nach: v => { art = v; zeigTon(); zeig(); } }), feld, ton, pause); zeigTon();
  }
  /* Einfügen und verschieben */
  const dazu = (a, t0) => () => zu(() => { stueck.zeilen.splice(nr + 1, 0, { s: z.s, a, t: t0, ...(a === 'rede' ? { r: r || stueck.zeilen.slice(0, nr).findLast?.(x => x.a === 'rede')?.r || b.reihenfolge()[0]?.name || 'Erzähler' } : {}) }); zeigeZeile(b, nr + 1, true); }), schieb = o => () => zu(async () => { const m = stueck.zeilen[nr + o]; if (!m) return; if (m.s !== z.s) z.s = m.s; else { stueck.zeilen[nr + o] = z; stueck.zeilen[nr] = m; } raeumeSzenen(stueck); await b.geaendert({ rollen: true }); }), reihe = el('div', 'wolke'), tu = (t, f) => { const k = el('button', '', t); k.type = 'button'; k.onclick = f; reihe.append(k); };
  tu('Zeile danach', dazu('rede', '')); tu('Geräusch danach', dazu('ton', '')); tu('Musik danach', dazu('musik', '')); tu('Pause danach', dazu('still', 'Pause')); if (nr) tu('Nach oben', schieb(-1)); if (nr < stueck.zeilen.length - 1) tu('Nach unten', schieb(1));
  if (nr && stueck.zeilen[nr - 1].s === z.s) tu('Neue Szene ab hier', () => zu(async () => { const i = z.s; stueck.szenen.splice(i + 1, 0, { titel: 'Szene ' + (i + 2), besetzung: [] }); for (let k = nr; k < stueck.zeilen.length; k++) stueck.zeilen[k].s++; if (stueck.szenen.length === 2 && /^(?:Text)?$/.test(stueck.szenen[0].titel || '')) stueck.szenen[0].titel = 'Anfang'; await b.geaendert({ rollen: true }); await aendereSzene(b, i + 1); })); tu(rede ? 'Zeile löschen' : 'Löschen', async () => { getan = true; d.close('weg'); stueck.zeilen.splice(nr, 1); raeumeSzenen(stueck); await b.geaendert({ rollen: true }); });
  if (!neu) mitte.append(fach('Einfügen und verschieben', [reihe]));
  zeile.append(spiel, wie); kopf.append(h, p, zeile); const fuss = el('div', 'blattfuss'); fuss.append(knopf('Abbrechen', () => d.close('weg')), knopf('Übernehmen', () => zu(), 'wichtig')); f.replaceChildren(kopf, mitte, fuss); zeig(); d.showModal(); mitte.scrollTop = 0; wachse(t); if (neu) t.focus(); zeigeHoerer();
  d.addEventListener('close', () => { stopp(); if (neu && !getan) stueck.zeilen.splice(nr, 1); }, { once: true });
}
