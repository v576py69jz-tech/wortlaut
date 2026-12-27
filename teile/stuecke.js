/* Seite „Stücke“: Dokument laden, Rollen besetzen, das ganze Stück vertonen, anhören und sichern */
import { gliedere, rollenVon, besetze, faerbe, vorschlaege, bildText, ablauf, dauerVon, ohneRegie } from '../motor/stueck.js?v=20261227-133605';
import { ausPdf, ausWord, ausText, entziffere } from '../motor/dokument.js?v=20261227-133605';
import { fuerMotor, artFuer, grundtonVon, hoehenWort, sprache } from '../motor/stimmen.js?v=20261227-133605';
import { packe } from '../motor/zip.js?v=20261227-133605';
import * as lager from './lager.js?v=20261227-133605';
import { vertoner, vorhanden } from './vertoner.js?v=20261227-133605';
import { BandSpieler, bytes, BILD, alsBilder } from './bandspieler.js?v=20261227-133605';
import { maleStimmbild, maleBand, ziehbar } from './welle.js?v=20261227-133605';
import { mp3Kopf } from './motoren.js?v=20261227-133605';
import { z, kern, spieler, erweitert, guete, stimme, findeStimme, hoer, pruefeModelle, zuLaden as bytesFuer, zeigeHoerer } from './kern.js?v=20261227-133605';
import { oeffneBlatt } from './blatt.js?v=20261227-133605';
import { feinText } from './sprechen.js?v=20261227-133605';
import { bildVon } from './stimmseite.js?v=20261227-133605';
import { fach, kettenRegler, kettenText, stimmungText, Schritte } from './pult.js?v=20261227-133605';
import { zeigeZeile, aendereSzene, heileToene } from './regiebuch.js?v=20261227-133605';
import { sicherZeile, untertitelZeilen } from './ausgabe.js?v=20261227-133605';
import { liesSicherung } from './sicherung.js?v=20261227-133605';
import { $, el, uhr, komma, mb, gross, setze, melde, frage, deute, reihe, uebergib, dateiname, knopf, regler, auswahl, haken, waehleDatei, zahl, Satz } from './helfer.js?v=20261227-133605';

const band = kern.band = new BandSpieler(), minuten = s => s < 1.5 ? '1 Sekunde' : s < 90 ? Math.max(1, Math.round(s)) + ' Sekunden' : Math.round(s / 60) + ' Minuten', VORGABE = { ...lager.VORGABE, pauseWechsel: .45 };
let akt = null, reiter = 'rollen', panne = null, fertigeDatei = null, beruehrt = 0;

/* ---------- Liste ---------- */
export async function zeigeStuecke() {
  const a = await lager.alle('stuecke').catch(() => []), l = $('#sliste'); setze($('#skopf'), a.length ? zahl(a.length, 'Stück', 'Stücke') : 'Noch kein Stück'); setze($('#sneben'), a.length ? 'Die gefüllte Fläche ist schon vertont.' : 'Lade ein Anspiel, Hörspiel oder Theaterstück. Wortlaut erkennt die Rollen, sucht Stimmen aus und spricht alles.'); l.replaceChildren();
  for (const s of a) { const r = el('div', 'eintrag stueckzeile'), n = el('button', 'name'), m = knopf('Ändern', () => aendereStueck(s), 'link'), an = vertoner.laeuft(s.id); r.style.setProperty('--anteil', s.fertig || 0); n.append(el('b', '', s.titel), el('span', '', [zahl(s.st.rollen.length, 'Rolle', 'Rollen'), s.st.szenen.length > 1 ? s.st.szenen.length + ' Szenen' : '', minuten(s.dauer || 0), an ? 'wird gerade vertont' : ''].filter(Boolean).join(', '))); n.onclick = () => { location.hash = 'stueck-' + s.id; }; r.append(n, m); l.append(r); }
  if (!a.length) { const d = el('div', 'leer'); d.append(el('p', '', 'Es liest PDF, Word und einfachen Text. Am besten steht vor jeder Zeile, wer spricht. Das Dokument bleibt auf diesem Gerät.'), knopf('Text einfügen', textEinfuegen)); l.append(d); } else l.append(knopf('Text einfügen', textEinfuegen, 'link unten'));
}
async function aendereStueck(s) {
  const a = await frage({ text: 'Titel des Stücks', ja: 'Sichern', nein: 'Löschen', feld: s.titel, max: 90 }); if (a.wahl === 'ja' && a.feld) { s.titel = a.feld; await lager.lege('stuecke', s); }
  else if (a.wahl === 'nein' && (await frage({ text: 'Stück löschen?', mehr: 'Text, Besetzung und Vertonung sind danach weg.' })).wahl === 'ja') { if (vertoner.laeuft(s.id)) vertoner.halt(); if (band.ist(s.id)) band.halt(); await lager.weg('stuecke', s.id); for (const l of ['zeilen', 'toene']) await lager.wegMit(l, await lager.schluessel(l, s.id + ':')); if (akt?.s.id === s.id) akt = null; } zeigeStuecke();
}

/* ---------- Dokument lesen ---------- */
async function lies(datei) {
  const e = (datei.name.match(/\.([^.]+)$/)?.[1] || '').toLowerCase(), daten = new Uint8Array(await datei.arrayBuffer()), kopf = String.fromCharCode(...daten.subarray(0, 4));
  if (kopf === '%PDF') { const pdf = await import('../fremd/pdf/pdf.min.mjs'); pdf.GlobalWorkerOptions.workerSrc = new URL('../fremd/pdf/pdf.worker.min.mjs', import.meta.url).href; const a = await ausPdf(pdf, daten, (n, von) => setze($('#sneben'), 'Seite ' + n + ' von ' + von + ' wird gelesen.')); if (a.reduce((s, p) => s + p.t.length, 0) < 40) throw new Satz('Nur Bilder', 'In diesem PDF steckt kein Text, es ist wahrscheinlich eingescannt. Nimm das Original als Word oder PDF.'); return a; }
  if (e === 'docx' || (kopf.startsWith('PK') && e === '')) return ausWord(daten); if (/^(doc|pages|odt|rtf|pptx?|key|xlsx?|epub)$/.test(e) || kopf.startsWith('PK')) throw new Satz('Das kann ich nicht lesen', 'Speichere das Dokument als PDF oder Word (.docx) und lade es nochmal.'); if (/^image\//.test(datei.type) || /^(jpe?g|png|heic|webp)$/.test(e)) throw new Satz('Das ist ein Bild', 'Ich brauche den Text als PDF, Word oder Textdatei.');
  return ausText(entziffere(daten));
}
export async function nimmDokument(datei) {
  setze($('#skopf'), 'Wird gelesen'); setze($('#sneben'), datei.name); $('#ladestueck').disabled = true;
  try { await lege(await lies(datei), datei.name); } catch (e) { const f = e.name === 'Satz' ? { kopf: e.kopf, text: e.message } : (console.error(e), { kopf: 'Das ging nicht', text: 'Die Datei ließ sich nicht lesen. Speichere sie als PDF oder Word (.docx) und versuch es nochmal.' }); await zeigeStuecke(); setze($('#skopf'), f.kopf); setze($('#sneben'), f.text); } finally { $('#ladestueck').disabled = false; }
}
async function textEinfuegen() { const a = await frage({ text: 'Text einfügen', mehr: 'Schreib vor jede Zeile, wer spricht, zum Beispiel „Anna: Komm rein!“.', ja: 'Weiter', lang: '' }); if (a.wahl === 'ja' && a.feld) try { await lege(ausText(a.feld), ''); } catch (e) { console.error(e); melde('Damit kann ich nichts anfangen.'); } }
async function lege(absaetze, name) {
  const st = gliedere(absaetze, name); if (!st.rollen.length) throw new Satz('Kein Text gefunden', 'In diesem Dokument steht nichts, was man sprechen könnte.');
  const s = { id: 's' + Date.now().toString(36), titel: (st.titel || reihe(st.rollen.filter(r => !r.bild.erz).slice(0, 3).map(r => r.name)) || 'Ohne Titel').slice(0, 90), angelegt: Date.now(), st, wahl: besetze(st.rollen), farben: faerbe(st.rollen), sprache: sprache(st.zeilen.filter(x => x.a === 'rede').slice(0, 60).map(x => x.t).join(' ')), e: { ...VORGABE, aussprache: z.e.aussprache }, ansagen: false, fertig: 0 };
  s.dauer = ablauf({ ...st, ansagen: false }, s.wahl, wirksam(s), stimme).reduce((x, y) => x + dauerVon(y, s.e) + y.pause, 0); await lager.lege('stuecke', s); reiter = 'rollen'; location.hash = 'stueck-' + s.id; navigator.storage?.persist?.().catch(() => {});
}

/* ---------- Ein Stück ---------- */
/* Die Aussprache-Liste gilt überall, alles andere je Stück */
const wirksam = s => ({ ...s.e, qualitaet: guete(s.e), aussprache: z.e.aussprache, sprache: s.e.sprache === 'auto' ? s.sprache || 'de' : s.e.sprache });
const ganzDa = () => akt.teile.every((_, i) => da(i)), da = i => { const s = akt.teile[i]; return s.stumm || akt.da.has(s.k); };
function rechne() {
  const { s } = akt, vor = akt.teile?.[band.ist(s.id) ? band.i : 0]; let ersatz = null; for (const r of s.st.rollen) { const w = s.wahl[r.name]; if (!w || !w.bau && !findeStimme(w.id)) { ersatz ||= besetze(s.st.rollen); const v = ersatz[r.name], belegt = new Set(s.st.rollen.filter(x => x !== r).map(x => s.wahl[x.name]?.id)); s.wahl[r.name] = belegt.has(v.id) && !v.bau ? { id: (vorschlaege(r, 12).find(x => !belegt.has(x.id)) || v).id } : v; } s.farben[r.name] ||= '#A79C82'; }
  akt.e = wirksam(s); akt.teile = ablauf({ ...s.st, ansagen: s.ansagen }, s.wahl, akt.e, stimme); messe(); if (vor && band.ist(s.id)) { const i = akt.teile.findIndex(x => x.z === vor.z); band.halt(); band.i = Math.max(0, i); band.t = 0; } band.strecke = null; if (band.ist(s.id) || !band.an) band.setze({ id: s.id, titel: s.titel, teile: akt.teile, da: akt.da, szenen: s.st.szenen }); fertigeDatei = null;
}
/* Zeiten: gemessen, wo es schon Ton gibt, sonst geschätzt */
function messe() {
  const sz = akt.szenen = akt.s.st.szenen.map((x, i) => ({ i, titel: x.titel, sek: 0, von: -1, bis: -1, offen: 0, stuecke: [] })); let ganz = 0, fertig = 0;
  akt.teile.forEach((x, i) => { x.nr = i; const n = akt.da.get(x.k); x.sek = !x.stumm && n ? n * BILD : dauerVon(x, akt.s.e) * (x.stumm ? 1.15 : 1); const s = sz[x.s], ok = da(i); if (s.von < 0) s.von = i; s.bis = i; s.stuecke.push({ von: s.sek, bis: s.sek + x.sek, farbe: akt.s.farben[x.r] || '#DDE7E4', da: ok, stumm: x.stumm }); x.ab = s.sek; s.sek += x.sek + x.pause; if (!ok) s.offen++; ganz += x.sek + x.pause; if (ok) fertig += x.sek + x.pause; }); akt.ganz = ganz; akt.fertig = ganz ? fertig / ganz : 0;
}
async function sichere() { const s = akt.s; s.dauer = akt.ganz; s.fertig = Math.round(akt.fertig * 1000) / 1000; await lager.lege('stuecke', s).catch(e => { console.error(e); melde('Die Änderung ließ sich nicht speichern.'); }); }
export async function zeigeStueck(id) {
  if (akt?.s.id !== id) { const s = await lager.eins('stuecke', id).catch(() => null); if (!s) { location.hash = 'stuecke'; return; } s.e = { ...VORGABE, ...s.e }; const neu = { s, da: vertoner.laeuft(id) ? vertoner.job.da : await vorhanden(id), schritte: new Schritte(25) }; await heileToene(neu); akt = neu; akt.stabil = foto(); panne = null; if (location.hash !== '#stueck-' + id) return; rechne(); if (akt.fertig > .02 && reiter === 'rollen') reiter = 'szenen'; if (!akt.fertig) reiter = 'rollen'; }
  await pruefeModelle(); kern.sag = null; buehne(); zeigeInhalt();
}
const hier = () => akt && !$('#stueck').hidden, jetzt = () => band.ist(akt.s.id) ? band.i : 0, szeneJetzt = () => akt.szenen[akt.teile[jetzt()]?.s ?? 0], ortJetzt = () => { const x = akt.teile[jetzt()]; return x ? x.ab + (band.ist(akt.s.id) ? Math.min(band.t, x.sek + x.pause) : 0) : 0; };
const szTitel = s => s?.titel || akt.s.titel;

/* Bytes, die für den Rest noch geladen werden müssen */
const zuLaden = () => bytesFuer(akt.teile.filter((x, i) => !da(i) && x.v.art).map(x => x.v));
/* Oben: was los ist, das Band der Szene, der Spieler */
function buehne() {
  if (!hier() || !akt.teile) return; const { s } = akt, j = vertoner.laeuft(s.id) ? vertoner.job : null, spielt = band.ist(s.id) && band.an, x = akt.teile[jetzt()], sz = szeneJetzt(), alles = ganzDa(), proz = Math.floor(akt.fertig * 100), laden = zuLaden(); let a, b, anteil = akt.fertig;
  if (panne) { a = panne.kopf; b = panne.text; } else if (j?.laden) { a = j.laden.da >= j.laden.alles ? 'Gleich geht es los' : 'Noch ' + gross(j.laden.alles - j.laden.da); b = j.laden.da >= j.laden.alles ? 'Das Sprachmodell wird vorbereitet.' : 'Das Sprachmodell wird einmal geladen. Danach geht es ohne Internet.'; anteil = j.laden.da / j.laden.alles; }
  else if (j?.vorbild) { a = 'Gleich geht es los'; b = j.vorbild.von > 1 ? 'Stimme ' + j.vorbild.n + ' von ' + j.vorbild.von + ' wird vorbereitet.' : 'Die Stimme wird vorbereitet.'; }
  else if (j) { const r = vertoner.rest(); a = r === null ? 'Gleich geht es los' : 'Noch ' + minuten(r); b = proz + ' % sind vertont. Du kannst schon reinhören.'; } else if (!akt.teile.length) { a = 'Kein Text'; b = erweitert() && akt.schritte.da ? 'Mit Rückgängig holst du die Zeilen zurück.' : 'In diesem Stück steht nichts mehr.'; } else { a = minuten(akt.ganz); b = alles ? 'Alles ist vertont.' : akt.fertig > .001 ? proz + ' % sind vertont.' : (s.st.szenen.length > 1 ? s.st.szenen.length + ' Szenen und ' : '') + zahl(s.st.rollen.length, 'Rolle', 'Rollen') + '. So lang wird es ungefähr.'; }
  if (spielt && !panne) b = band.wartet ? 'Diese Stelle ist gleich fertig.' : x?.r ? x.r + (x.stumm ? ', das bist du' : ', gesprochen von ' + (x.chor ? 'mehreren Stimmen' : stimme(s.wahl[x.r].id).name)) : x?.klang ? x.roh || x.klang.name : 'Ansage';
  $('#buehne').classList.toggle('fehler', !!panne); setze($('#btitel span'), s.titel); setze($('#bkopf'), a); setze($('#bneben'), b); $('#bpegel').style.transform = `scaleX(${anteil})`; setze($('#bsname'), szTitel(sz)); setze($('#bzeit'), uhr(ortJetzt()) + ' / ' + uhr(sz?.sek || 0)); const k = $('#bspiel'); k.toggleAttribute('data-an', spielt && !band.wartet); k.toggleAttribute('data-warte', spielt && band.wartet); k.setAttribute('aria-label', spielt ? 'Anhalten' : 'Abspielen'); k.classList.toggle('haupt', alles || !!j);
  $('#bvor').hidden = $('#bnach').hidden = s.st.szenen.length < 2; $('#bsichern').hidden = akt.fertig < .001; const v = $('#vertonen'); v.hidden = alles && !j; setze(v, j ? 'Vertonen anhalten' : panne ? 'Nochmal versuchen' : laden > 2e6 ? 'Einmal laden und vertonen (' + gross(laden) + ')' : akt.fertig > .001 ? 'Weiter vertonen' : 'Alles vertonen'); v.classList.toggle('ruhig', !!j); setze($('#bfeinstand'), feinText(s.e)); const w = $('#band'); w.setAttribute('aria-valuemax', Math.round(sz?.sek || 0)); w.setAttribute('aria-valuenow', Math.round(ortJetzt())); w.setAttribute('aria-valuetext', uhr(ortJetzt()) + ' von ' + uhr(sz?.sek || 0) + (x?.r ? ', ' + x.r : '')); maleOben();
}
const maleOben = () => { const s = szeneJetzt(); if (s) maleBand($('#band canvas'), s.stuecke, { ort: ortJetzt(), sek: s.sek }); };
function spieleAb(i, t = 0) { if (i < 0 || !akt.teile[i]) return; spieler.halt(); if (!band.ist(akt.s.id)) { band.halt(); band.setze({ id: akt.s.id, titel: akt.s.titel, teile: akt.teile, da: akt.da, szenen: akt.s.st.szenen }, i); } if (!da(i) && !vertoner.laeuft(akt.s.id)) vertone(i); band.spiele(i, t); }
async function vertone(ab) {
  const s = akt.s; panne = null; await pruefeModelle(); if (vertoner.job && !vertoner.laeuft(s.id)) { if ((await frage({ text: 'Dieses Stück zuerst?', mehr: 'Gerade wird noch ein anderes vertont. Es bleibt liegen, du kannst es später fortsetzen.', ja: 'Dieses zuerst' })).wahl !== 'ja') return; }
  vertoner.start(s.id, akt.teile, akt.da, akt.e, ab ?? jetzt()); buehne();
}
/* Nach jeder Änderung: neu planen, sichern, und wenn gerade vertont wird, damit weitermachen */
const foto = () => { const { st, wahl, farben } = akt.s; return JSON.stringify({ zeilen: st.zeilen, szenen: st.szenen, wahl, farben }); };
async function geaendert({ rollen = false, zurueck = false } = {}) {
  const lief = vertoner.laeuft(akt.s.id), voll = !vertoner.job && ganzDa(), jetztBild = foto(); if (lief) vertoner.halt(); if (!zurueck && jetztBild !== akt.stabil) akt.schritte.merke(akt.stabil); if (rollen) { akt.s.st.rollen = rollenVon(akt.s.st); akt.s.farben = { ...faerbe(akt.s.st.rollen), ...akt.s.farben }; } rechne(); akt.stabil = foto(); await sichere(); if (!ganzDa() && (lief || voll && zuLaden() < 2e6)) await vertone(jetzt()); buehne(); zeigeInhalt();
}
async function rueckgaengig() { const t = akt.schritte.zurueck(); if (!t) return; const { zeilen, szenen, wahl, farben } = JSON.parse(t); Object.assign(akt.s.st, { zeilen, szenen }); Object.assign(akt.s, { wahl, farben }); await geaendert({ rollen: true, zurueck: true }); }
const buch = { get akt() { return akt; }, geaendert, reihenfolge: () => reihenfolge() };

/* ---------- Unten: Rollen, Szenen, Text ---------- */
function zeigeInhalt() {
  if (!hier()) return; $('#rueckgaengig').hidden = !akt.schritte.da; for (const b of document.querySelectorAll('[data-reiter]')) { const an = b.dataset.reiter === reiter; b.setAttribute('aria-selected', an); b.tabIndex = an ? 0 : -1; } const l = $('#bliste'), oben = l.dataset.art === reiter ? l.scrollTop : 0; l.dataset.art = reiter; l.replaceChildren(...{ rollen: rollenListe, szenen: szenenListe, text: textListe }[reiter]()); l.scrollTop = oben; if (oben < 4) $('#buehne').classList.remove('klein'); zeigeHoerer(); requestAnimationFrame(maleListe); markiere(true);
}
function bedarf(rollen) { const z = { e: 0, m: 0, w: 0, k: 0, u: 0 }; for (const r of rollen) if (!(r.echo && r.wie)) z[r.bild.erz ? 'e' : r.bild.alter === 'kind' ? 'k' : r.bild.g === '?' ? 'u' : r.bild.g]++; const a = [z.e && zahl(z.e, 'Erzähler', 'Erzähler'), z.m && zahl(z.m, 'Mann', 'Männer'), z.w && zahl(z.w, 'Frau', 'Frauen'), z.k && zahl(z.k, 'Kind', 'Kinder'), z.u && zahl(z.u, 'weitere Stimme', 'weitere Stimmen')].filter(Boolean); return a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' und ' + a.at(-1); }
const reihenfolge = () => [...akt.s.st.rollen].sort((a, b) => b.sek - a.sek), wieKlingt = r => { const w = akt.s.wahl[r.name], s = stimme(w.id); return bildVon(s, { ...w, fx: (w.fx || '') + (r.echo ? 'h' : ''), laut: (w.laut || 0) + (/flüsternd|leise/.test(r.bild.toene[0] || '') ? -4 : /laut|zornig/.test(r.bild.toene[0] || '') ? 3 : 0) }); };
function rollenListe() {
  const a = reihenfolge(), max = a[0]?.anteil || 1, kopf = el('p', 'bedarf', 'Das Stück braucht ' + bedarf(a) + '. Alle sind schon besetzt, tippe auf eine Rolle, um die Stimme zu ändern.');
  return [kopf, ...a.map(r => { const w = akt.s.wahl[r.name], d = el('div', 'eintrag rolle'), b = el('button', 'kachel'), c = el('canvas'), n = el('button', 'name'); d.style.setProperty('--anteil', r.anteil / max); b.dataset.q = 'part:' + r.name; b.setAttribute('aria-label', r.name + ' anhören'); b.onclick = () => hoerRolle(r); c.dataset.rolle = r.name; b.append(c); n.append(el('b', '', r.name), el('span', '', bildText(r.bild))); n.onclick = () => zeigeRolle(r.name); d.append(b, n, el('span', 'rechts', w.stumm ? 'Du' : stimme(w.id).name)); return d; })];
}
function szenenListe() { const max = Math.max(...akt.szenen.map(s => s.sek), 1); return akt.szenen.filter(s => s.von >= 0).map(s => { const b = el('button', 'szene'), t = el('span', 'szenentitel'), c = el('canvas'); b.dataset.szene = s.i; t.append(el('b', '', szTitel(s)), el('span', '', uhr(s.sek))); c.style.width = Math.max(4, s.sek / max * 100) + '%'; b.append(t, c); b.onclick = () => band.ist(akt.s.id) && band.an && akt.teile[band.i]?.s === s.i ? band.halt() : spieleAb(s.von); return b; }); }
const NAMEN = { auf: 'Auftritt: ', ab: 'Abgang: ', regie: '', ton: 'Geräusch: ', musik: 'Musik: ', still: '' }, SAGT = /(?:^|\s)(?:auf|ab|kommt|kommen|geht|gehen|tritt|treten|erscheint|erscheinen|weg|verlässt|verlassen)(?:\s|$)/i;
function textListe() {
  const { st } = akt.s, aus = [], erste = new Map(); akt.teile.forEach((x, i) => { if (x.r && !erste.has(x.z)) erste.set(x.z, i); }); let szene = -1;
  st.zeilen.forEach((x, nr) => {
    if (x.s !== szene) { szene = x.s; if (st.szenen[szene].titel || erweitert()) { const h = el('h3', 'tszene', erweitert() ? undefined : st.szenen[szene].titel); if (erweitert()) { const i = szene, b = el('button', '', st.szenen[i].titel || 'Szene benennen'); b.onclick = () => aendereSzene(buch, i); h.append(b); } aus.push(h); } }
    if (x.a !== 'rede') { const t = (/^a/.test(x.a) && SAGT.test(x.t) ? '' : NAMEN[x.a]) + x.t, e = el(erweitert() ? 'button' : 'p', 'tregie', t); e.dataset.z = nr; if (x.klang) e.append(el('span', 'wie', x.klang.name + ', ' + uhr(x.klang.sek))); if (erweitert()) e.onclick = () => zeigeZeile(buch, nr); aus.push(e); return; } const d = el('div', 'trede'), c = el('button', 'chip', x.r), t = el('button', 'ttext'); d.dataset.z = nr; c.style.background = akt.s.farben[x.r]; c.onclick = () => erweitert() ? zeigeZeile(buch, nr) : zeigeRolle(x.r); c.setAttribute('aria-label', x.r + (erweitert() ? ', Zeile ändern' : ', Rolle ansehen'));
    for (const s of x.t.split(/([\[(][^\])]*[\])])/)) if (s) t.append(/^[\[(]/.test(s) ? el('i', '', s) : s); const w = erweitert() && stimmungText(x.st); if (w) t.append(el('span', 'wie', w)); t.onclick = () => spieleAb(erste.get(nr) ?? -1); if (!erste.has(nr)) t.disabled = true; d.append(c, t); aus.push(d);
  }); return aus;
}
function maleListe() {
  if (!hier()) return; if (reiter === 'rollen') for (const c of $('#bliste').querySelectorAll('canvas[data-rolle]')) { const r = akt.s.st.rollen.find(x => x.name === c.dataset.rolle); if (r) maleStimmbild(c, wieKlingt(r), akt.s.farben[r.name]); }
  if (reiter === 'szenen') for (const b of $('#bliste').querySelectorAll('[data-szene]')) { const s = akt.szenen[b.dataset.szene]; maleBand(b.querySelector('canvas'), s.stuecke, { sek: s.sek }); }
}
/* Zeigt, wo gerade gespielt wird. Wer selbst scrollt, wird ein paar Sekunden in Ruhe gelassen. */
function markiere(sofort) {
  if (!hier()) return; const l = $('#bliste'), an = band.ist(akt.s.id) && (band.an || band.i || band.t), x = akt.teile[jetzt()]; l.querySelectorAll('.jetzt').forEach(e => e.classList.remove('jetzt')); if (!an || !x) return; const e = reiter === 'text' ? l.querySelector(`[data-z="${x.z}"]`) : reiter === 'szenen' ? l.querySelector(`[data-szene="${x.s}"]`) : null; if (!e) return; e.classList.add('jetzt'); if (reiter === 'text' && (sofort || performance.now() - beruehrt > 5000)) { const o = e.offsetTop - l.offsetTop - l.clientHeight * .3; l.scrollTo({ top: o, behavior: sofort || matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' }); }
}
const satzVon = r => { const a = akt.s.st.zeilen.filter(x => x.a === 'rede' && x.r === r.name).map(x => ohneRegie(x.t)).filter(t => t.length > 3); return (a.find(t => t.length > 40 && t.length < 150) || a.sort((x, y) => Math.abs(x.length - 80) - Math.abs(y.length - 80))[0] || 'Hallo.').slice(0, 220).replace(/\s\S*$/, m => /[.!?…“"]$/.test(m) ? m : m + '.'); };
const hoerRolle = (r, w = akt.s.wahl[r.name], q = 'part:' + r.name, sag = t => t ? setze($('#bneben'), t) : buehne()) => hoer(q, satzVon(r), fuerMotor(stimme(w.id), {}, { ...w, fx: (w.fx || '') + (r.echo ? 'h' : '') }, artFuer(stimme(w.id), akt.e?.sprache)), { sag });

/* ---------- Rolle und Zeile ändern ---------- */
function zeigeRolle(name) {
  const r = akt.s.st.rollen.find(x => x.name === name), d = $('#rblatt'), f = d.querySelector('form'); if (!r) return; const w = { ...akt.s.wahl[name] }, b = r.bild, kopf = el('div', 'rollenkopf'), spiel = el('button', 'spiel'), c = el('canvas'), h = el('h2', '', name), p = el('p'); h.id = 'rname'; spiel.type = 'button'; spiel.dataset.q = 'part:' + name; spiel.setAttribute('aria-label', name + ' anhören'); const sag = t => t ? setze(p, t) : zeig(); spiel.onclick = () => hoerRolle(r, w, 'part:' + name, sag); const wellen = el('div', 'stimmbild'); wellen.append(spiel, c); kopf.append(h, p, wellen);
  let neuerName = name, mit = ''; const hz = () => grundtonVon(stimme(w.id)) * 2 ** ((w.hoehe || 0) / 12) || null, zeig = () => { setze(p, `${bildText(b)}. ${zahl(r.zeilen, 'Einsatz', 'Einsätze')}${akt.s.st.szenen.length > 1 ? ' in ' + zahl(r.szenen.length, 'Szene', 'Szenen') : ''}, ${komma(r.anteil * 100, r.anteil < .01 ? 1 : 0)} % der Sprechzeit.`); maleStimmbild(c, { ...bildVon(stimme(w.id), { ...w, fx: (w.fx || '') + (r.echo ? 'h' : '') }) }, akt.s.farben[name]); for (const e of f.querySelectorAll('.wer')) { const an = e.dataset.id === w.id; e.classList.toggle('ist', an); e.querySelector('.name').toggleAttribute('aria-current', an); } };
  const liste = el('div', 'werliste'), zeile = s => { const e = el('div', 'eintrag wer'), a = el('button', 'hoer'), n = el('button', 'name'); a.type = n.type = 'button'; e.dataset.id = s.id; a.dataset.q = 'wer:' + s.id; a.setAttribute('aria-label', s.name + ' anhören'); a.onclick = () => hoerRolle(r, { ...w, id: s.id, hoehe: s.id === w.id ? w.hoehe : 0 }, 'wer:' + s.id, sag); n.append(el('b', '', s.name), el('span', '', s.wie || 'eigene Stimme')); n.onclick = () => { if (w.id !== s.id) { w.id = s.id; w.hoehe = 0; hoch?.setze(0); } zeig(); }; e.append(a, n); return e; };
  const passend = vorschlaege(r, 5), alle = [stimme(w.id), ...kern.eigene.filter(s => s.id !== w.id).slice(0, 4), ...passend.filter(s => s.id !== w.id)]; liste.append(el('h3', '', 'Diese Stimmen passen'), ...alle.map(zeile), knopf('Alle Stimmen', () => { nimm(false); kern.waehlt = { kopf: 'Wer spricht ' + name + '?', hinweis: 'Zum Anhören sagt jede Stimme einen Satz von ' + name + '.', jetzt: w.id, probe: satzVon(r), zurueck: 'stueck-' + akt.s.id, nimm: async id => { akt.s.wahl[name] = { ...akt.s.wahl[name], id, hoehe: 0 }; await geaendert(); } }; d.close('weg'); location.hash = 'stimmen'; }));
  const mitte = el('div', 'rollenmitte'); mitte.append(liste, haken({ text: 'Diese Rolle spreche ich selbst. Statt der Stimme bleibt eine Pause.', an: !!w.stumm, nach: v => { w.stumm = v; } })); let hoch = null;
  if (erweitert()) {
    const vz = v => (v > 0 ? '+' : '') + komma(v), kette = w.kette ||= {}, zug = (n, min, max, schritt, k, norm, sag) => regler({ name: n, min, max, schritt, wert: w[k] ?? norm, sag, norm, nach: v => { if (v === norm) delete w[k]; else w[k] = v; zeig(); } }), FX = [['', 'Ohne'], ['f', 'Flüstern'], ['h', 'Nachhall, wie Gedanken'], ['r', 'Funkgerät'], ['b', 'Roboter']]; hoch = zug('Höhe', -5, 5, .1, 'hoehe', 0, v => v ? vz(v) + (Math.abs(v) === 1 ? ' Halbton' : ' Halbtöne') : 'wie die Stimme');
    const n = el('div', 'feld'), l = el('label', '', 'Name der Rolle'), i = el('input'); i.type = 'text'; i.maxLength = 40; i.value = name; l.htmlFor = i.id = 'rollenname'; i.oninput = () => { neuerName = i.value.trim(); }; n.append(l, i);
    mitte.append(fach('Sprechweise', [hoch, zug('Tempo', .7, 1.4, .02, 'tempo', 1, v => v === 1 ? 'normal' : komma(v, 2) + '-fach'), zug('Lautstärke', -8, 5, .5, 'laut', 0, v => v ? vz(v) + ' dB' : 'normal')], { stand: () => [w.hoehe ? vz(w.hoehe) : '', w.tempo && w.tempo !== 1 ? komma(w.tempo, 2) + '-fach' : ''].filter(Boolean).join(', ') }),
      fach('Klangfarbe', [zug('Hell oder dunkel', -1, 1, .1, 'klang', 0, v => v < -.1 ? 'dunkler' : v > .1 ? 'heller' : 'wie die Stimme'), ...kettenRegler(kette, () => zeig(), ['koerper', 'hauch', 'rau', 'zittern', 'bass', 'mitte', 'hoehen'])], { stand: () => kettenText({ ...kette, raum: 0, dichte: 0 }) }),
      fach('Raum und Effekt', [...kettenRegler(kette, () => zeig(), ['raum', 'dichte']), auswahl({ name: 'Effekt', werte: FX, wert: w.fx || '', nach: v => { w.fx = v; zeig(); } })], { stand: () => w.fx ? FX.find(x => x[0] === w.fx)?.[1].split(',')[0] : kette.raum ? 'Raum' : '' }),
      fach('Rolle', [n, auswahl({ name: 'Gehört eigentlich zu', werte: [['', 'Eigene Rolle'], ...reihenfolge().filter(x => x.name !== name).map(x => [x.name, x.name])], wert: '', nach: v => { mit = v; } })]));
  }
  const nimm = async zeigen => { if (w.kette && !Object.keys(w.kette).length) delete w.kette; const ziel = mit || (neuerName && neuerName !== name ? neuerName : ''), vorher = JSON.stringify(akt.s.wahl[name]); if (ziel) { for (const x of akt.s.st.zeilen) if (x.r === name) x.r = ziel; if (!akt.s.wahl[ziel]) { akt.s.wahl[ziel] = w; akt.s.farben[ziel] = akt.s.farben[name]; } delete akt.s.wahl[name]; delete akt.s.farben[name]; await geaendert({ rollen: true }); } else if (JSON.stringify(w) !== vorher) { akt.s.wahl[name] = w; if (zeigen !== false) await geaendert(); } };
  const fuss = el('div', 'blattfuss'), nein = knopf('Abbrechen', () => d.close('weg')), ja = knopf('Übernehmen', () => { d.close('weg'); nimm(); }, 'wichtig'); fuss.append(nein, ja); f.replaceChildren(kopf, mitte, fuss); d.showModal(); mitte.scrollTop = 0; requestAnimationFrame(zeig); zeig(); zeigeHoerer(); d.addEventListener('close', () => { if (/^(wer|part):/.test(kern.quelle || '')) spieler.halt(); }, { once: true });
}
/* ---------- Sichern ---------- */
/* Wann wer was sagt, passend zur MP3 des ganzen Stücks */
function zeitplan() { const aus = []; let o = 0; akt.teile.forEach((x, i) => { if (!da(i)) return; const n = (x.stumm ? alsBilder(x.sek) : akt.da.get(x.k)) * BILD, w = { von: o, bis: o + n, roh: x.klang ? '[' + x.roh + ']' : x.roh || x.text, rolle: x.r || '' }, v = aus.at(-1); if (v && v.z === x.z && v.rolle === w.rolle) { v.bis = w.bis; v.roh += ' ' + w.roh; } else aus.push({ ...w, z: x.z }); o += n + alsBilder(x.pause) * BILD; }); return aus; }
async function zeilenEinzeln(sag) { const { s, teile } = akt, aus = []; for (let a = 0; a < teile.length;) { let b = a; while (b + 1 < teile.length && teile[b + 1].z === teile[a].z && teile[b + 1].r === teile[a].r) b++; const x = teile[a]; let ok = !x.stumm; for (let i = a; i <= b; i++) ok &&= da(i); if (ok) { if (aus.length % 20 === 0) sag(Math.round(a / teile.length * 100) + ' %'); const text = teile.slice(a, b + 1).map(y => y.roh || y.text).join(' '); aus.push({ name: dateiname(String(aus.length + 1).padStart(4, '0') + ' ' + (x.r || 'Ton') + ' ' + ohneRegie(text).split(' ').slice(0, 6).join(' ')) + '.mp3', teile: [await mp3Kopf((x.r ? x.r + ': ' : '') + text.slice(0, 60)), ...await bytes(s.id, teile, akt.da, a, b, false)] }); } a = b + 1; } return { blob: new Blob(packe(aus), { type: 'application/zip' }), name: dateiname(s.titel) + ', Zeilen.zip' }; }
async function sichernFragen() {
  const { s } = akt, d = $('#rblatt'), f = d.querySelector('form'), sz = szeneJetzt(), alles = ganzDa(), mitte = el('div', 'rollenmitte'), h = el('h2', '', erweitert() ? 'Stück sichern' : 'Als MP3 sichern'), p = el('p', '', alles ? 'Das ganze Stück dauert ' + minuten(akt.ganz) + '.' : Math.floor(akt.fertig * 100) + ' % sind vertont. Es kommt nur mit, was fertig ist.'), los = (t, neben, tu) => { const b = el('button', 'zeile'); b.type = 'button'; b.append(el('b', '', t), el('span', '', neben)); b.onclick = () => tu(b.querySelector('span')); return b; }; h.id = 'rname';
  const groesse = n => mb(n * 16000) + ' MB', a = [los('Ganzes Stück', groesse(akt.ganz * akt.fertig), n => gib('alles', n))]; if (akt.s.st.szenen.length > 1) a.push(los('Alle Szenen einzeln', 'ZIP', n => gib('zip', n)), los(szTitel(sz), groesse(sz.sek), n => gib(sz.i, n))); const zeilen = el('div', 'zeilen'); zeilen.append(...a, ...(erweitert() ? [sicherZeile('Jede Zeile einzeln', 'ZIP', zeilenEinzeln), ...untertitelZeilen(s.titel, zeitplan())] : [])); mitte.append(h, p, zeilen); const fuss = el('div', 'blattfuss eins'); fuss.append(knopf('Fertig', () => d.close('weg'), 'wichtig')); f.replaceChildren(mitte, fuss); d.showModal();
}
async function gib(was, neben) {
  const alt = neben.textContent, { s } = akt, name = dateiname(s.titel); if (fertigeDatei?.was === was) { if (!await uebergib(fertigeDatei.blob, fertigeDatei.name)) melde('Tippe nochmal, dann ist die Datei bereit.'); return; }
  try {
    /* Nur zusammenhängend Fertiges, Lücken werden ausgelassen */
    const szene = async i => { const x = akt.szenen[i], aus = []; if (x.von < 0) return aus; let a = -1; for (let k = x.von; k <= x.bis + 1; k++) { const ok = k <= x.bis && da(k); if (ok && a < 0) a = k; if (!ok && a >= 0) { aus.push(...await bytes(s.id, akt.teile, akt.da, a, k - 1)); a = -1; } } return aus; };
    let blob, datei; if (was === 'zip') { const teile = []; for (const x of akt.szenen) { setze(neben, `${x.i + 1} von ${akt.szenen.length}`); const b = await szene(x.i); if (b.length) teile.push({ name: dateiname(String(x.i + 1).padStart(2, '0') + ' ' + szTitel(x)) + '.mp3', teile: [await mp3Kopf(szTitel(x)), ...b] }); } blob = new Blob(packe(teile), { type: 'application/zip' }); datei = name + '.zip'; }
    else { const teile = [await mp3Kopf(was === 'alles' ? s.titel : szTitel(akt.szenen[was]))]; for (const x of was === 'alles' ? akt.szenen : [akt.szenen[was]]) { setze(neben, was === 'alles' ? `${x.i + 1} von ${akt.szenen.length}` : 'Moment'); teile.push(new Blob(await szene(x.i))); } blob = new Blob(teile, { type: 'audio/mpeg' }); datei = (was === 'alles' ? name : dateiname(szTitel(akt.szenen[was]))) + '.mp3'; }
    fertigeDatei = { was, blob, name: datei }; if (!await uebergib(blob, datei)) melde('Tippe nochmal, dann ist die Datei bereit.');
  } catch (e) { console.error(e); melde('Die Datei ließ sich nicht erstellen.'); } finally { setze(neben, alt); }
}

/* ---------- Ereignisse ---------- */
export function stueckVerlassen() { if (akt) sichere(); }
export const maleStueck = () => { if (hier()) { maleOben(); maleListe(); } };
export function stueckeAn() {
  const DATEIEN = '.pdf,.docx,.txt,.md,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,text/plain'; $('#ladestueck').onclick = async () => { const f = await waehleDatei(DATEIEN); if (f) nimmDokument(f); };
  /* Auf Mac und iPad: Datei einfach auf die Seite ziehen */
  addEventListener('dragover', e => { if (e.dataTransfer?.types.includes('Files')) { e.preventDefault(); document.body.classList.add('zieht'); } }); addEventListener('dragleave', e => { if (!e.relatedTarget) document.body.classList.remove('zieht'); }); addEventListener('drop', e => { document.body.classList.remove('zieht'); const f = e.dataTransfer?.files?.[0]; if (!f) return; e.preventDefault(); if (/\.wortlaut$/i.test(f.name)) { liesSicherung(f); return; } if (/^(audio|video)\//.test(f.type)) { melde('Eine Stimme aus einer Datei klonst du unter Stimmen.'); return; } location.hash = 'stuecke'; setTimeout(() => nimmDokument(f), 60); });
  addEventListener('eingelesen', () => { vertoner.halt(); band.halt(); akt = null; });
  $('#vertonen').onclick = () => { if (vertoner.laeuft(akt.s.id)) vertoner.halt(); else vertone(); }; $('#bsichern').onclick = sichernFragen; $('#bspiel').onclick = () => band.ist(akt.s.id) && band.an ? band.halt() : spieleAb(jetzt(), band.ist(akt.s.id) ? band.t : 0); $('#bvor').onclick = () => spieleAb(band.ist(akt.s.id) ? band.szene(-1) : 0); $('#bnach').onclick = () => { if (!band.ist(akt.s.id)) band.setze({ id: akt.s.id, titel: akt.s.titel, teile: akt.teile, da: akt.da, szenen: akt.s.st.szenen }); spieleAb(band.szene(1)); };
  $('#rueckgaengig').onclick = rueckgaengig; $('#bfein').onclick = () => { const vorher = JSON.stringify([akt.s.e, akt.s.ansagen]); oeffneBlatt({ e: akt.s.e, stueck: akt.s, nach: () => { if (JSON.stringify([akt.s.e, akt.s.ansagen]) !== vorher) return geaendert(); } }); };
  const reiterAn = document.querySelectorAll('[data-reiter]'); reiterAn.forEach((b, i) => { b.onclick = () => { reiter = b.dataset.reiter; zeigeInhalt(); }; b.onkeydown = e => { const d = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (d) { const n = reiterAn[(i + d + reiterAn.length) % reiterAn.length]; n.click(); n.focus(); } }; });
  for (const a of ['pointerdown', 'wheel', 'touchmove']) $('#bliste').addEventListener(a, () => { beruehrt = performance.now(); }, { passive: true });
  /* Beim Lesen auf dem Handy macht die Bühne Platz */
  $('#bliste').addEventListener('scroll', () => { const o = $('#bliste').scrollTop, b = $('#buehne'); if (o > 90) b.classList.add('klein'); else if (o < 4) b.classList.remove('klein'); }, { passive: true });
  const zu = t => { const s = szeneJetzt(); if (!s) return; let i = s.von; while (i < s.bis && akt.teile[i + 1].ab <= t) i++; return [i, Math.max(0, t - akt.teile[i].ab)]; }; let ziel = null; ziehbar($('#band'), () => szeneJetzt()?.sek || 1, t => { ziel = zu(t); if (ziel && !band.an) { if (!band.ist(akt.s.id)) band.setze({ id: akt.s.id, titel: akt.s.titel, teile: akt.teile, da: akt.da, szenen: akt.s.st.szenen }); [band.i, band.t] = ziel; buehne(); markiere(); } }, () => { if (ziel && band.an) spieleAb(...ziel); ziel = null; });
  $('#band').onkeydown = e => { const d = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (d) { e.preventDefault(); const i = Math.max(0, Math.min(akt.teile.length - 1, jetzt() + d)); if (band.an) spieleAb(i); else { if (!band.ist(akt.s.id)) band.setze({ id: akt.s.id, titel: akt.s.titel, teile: akt.teile, da: akt.da, szenen: akt.s.st.szenen }); band.i = i; band.t = 0; buehne(); markiere(); } } if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); $('#bspiel').click(); } };
  addEventListener('keydown', e => { if (e.key === ' ' && hier() && e.target === document.body && !document.querySelector('dialog[open]')) { e.preventDefault(); $('#bspiel').click(); } });
  band.addEventListener('stand', () => { if (akt) { buehne(); markiere(); } }); band.addEventListener('stueck', () => { if (akt) { buehne(); markiere(); } }); band.addEventListener('takt', () => { if (hier() && band.ist(akt.s.id)) { setze($('#bzeit'), uhr(ortJetzt()) + ' / ' + uhr(szeneJetzt()?.sek || 0)); maleOben(); } });
  vertoner.addEventListener('stand', buehneFalls); let sammel; vertoner.addEventListener('neu', ({ detail }) => { if (akt?.s.id !== detail.id) return; fertigeDatei = null; clearTimeout(sammel); sammel = setTimeout(() => { if (akt?.s.id !== detail.id) return; messe(); if (hier()) { buehne(); if (reiter === 'szenen') { for (const b of $('#bliste').querySelectorAll('[data-szene]')) setze(b.querySelector('.szenentitel span'), uhr(akt.szenen[b.dataset.szene].sek)); maleListe(); } } band.neu(); }, 30); });
  vertoner.addEventListener('ende', async ({ detail }) => { if (akt?.s.id === detail.id) { if (detail.fehler) panne = deute(detail.fehler); else if (detail.offen) panne = { kopf: 'Fast fertig', text: zahl(detail.offen, 'Stelle ging', 'Stellen gingen') + ' nicht. Versuch es nochmal oder ändere den Text dort.' }; messe(); await sichere(); await pruefeModelle(); if (ganzDa()) { const gut = new Set(akt.teile.map(x => x.k)); /* Frühere Fassungen bleiben eine Weile liegen, damit Rückgängig sofort geht */ if ([...akt.da.keys()].filter(k => !gut.has(k)).length > 150) { lager.schluessel('zeilen', detail.id + ':').then(a => lager.wegMit('zeilen', a.filter(x => !gut.has(x.split(':')[1])))).catch(() => {}); for (const k of akt.da.keys()) if (!gut.has(k)) akt.da.delete(k); } if (!hier()) melde(akt.s.titel + ' ist fertig vertont.'); } if (hier()) { buehne(); maleListe(); } } });
  new ResizeObserver(maleStueck).observe($('#band'));
}
const buehneFalls = () => { if (akt && hier()) buehne(); };
