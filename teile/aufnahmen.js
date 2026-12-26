/* Seite „Aufnahmen“: alles, was gesprochen wurde */
import * as lager from './lager.js?v=20261226-183216';
import { Welle, pegelVon, ziehbar } from './welle.js?v=20261226-183216';
import { kern, spieler, erweitert, spiele, halt } from './kern.js?v=20261226-183216';
import { schneide } from './schnitt.js?v=20261226-183216';
import { nimmText } from './sprechen.js?v=20261226-183216';
import { oeffneGeraet } from './blatt.js?v=20261226-183216';
import { oeffneAusgabe } from './ausgabe.js?v=20261226-183216';
import { RATE, $, el, uhr, lang, reihe, setze, melde, frage, sichern, zahl, knopf } from './helfer.js?v=20261226-183216';

let offen = null, welle = null;
export async function zeigeAufnahmen() {
  const a = await lager.alle('aufnahmen').catch(() => []), l = $('#aufliste'), ganz = a.reduce((s, x) => s + x.dauer, 0), heute = new Date().toDateString(), gestern = new Date(Date.now() - 864e5).toDateString();
  setze($('#aufkopf'), a.length ? zahl(a.length, 'Aufnahme', 'Aufnahmen') : 'Noch keine Aufnahme'); setze($('#aufneben'), a.length ? 'Zusammen ' + lang(ganz) + '.' : 'Alles, was du sprechen lässt, landet hier.'); welle = null; l.replaceChildren();
  for (const x of a) {
    const d = new Date(x.angelegt), tag = d.toDateString() === heute ? 'heute' : d.toDateString() === gestern ? 'gestern' : d.toLocaleDateString('de-DE', { day: 'numeric', month: 'long' }), r = el('div', 'eintrag'), h = el('button', 'hoer'), n = el('button', 'name'), kasten = el('div'); h.setAttribute('aria-label', 'Abspielen: ' + x.titel); h.dataset.q = 'auf:' + x.id; h.onclick = () => spieleAufnahme(x);
    n.append(el('b', '', x.titel), el('span', '', reihe(x.stimmen) + ', ' + tag + ' ' + d.toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' }))); n.setAttribute('aria-expanded', offen === x.id); n.onclick = () => { offen = offen === x.id ? null : x.id; zeigeAufnahmen(); }; r.append(h, n, el('span', 'rechts', uhr(x.dauer))); kasten.append(r);
    if (offen === x.id) {
      const o = el('div', 'offen'), fuell = el('div', 'fuell'), w = el('div', 'wellen'), c = el('canvas'), t = el('div', 'volltext', x.text), tun = el('div', 'tun'), ton = async () => { const y = await lager.eins('toene', x.id); if (!y) throw new Error('Ton fehlt'); return y.x; }; w.append(c); const ow = welle = new Welle(c, () => ({ pegel: x.pegel, dauer: x.dauer, ort: kern.quelle === 'auf:' + x.id ? spieler.zeit : 0 }), fuell); ziehbar(w, () => x.dauer, s => spieleAufnahme(x, s));
      if (erweitert()) tun.append(knopf('Sichern', () => oeffneAusgabe({ titel: x.titel, ton, zeiten: x.zeiten || [], dauer: x.dauer }), '')); else tun.append(knopf('MP3', async b => sichern('mp3', await ton(), x.titel, b), ''), knopf('WAV', async b => sichern('wav', await ton(), x.titel, b), ''));
      if (erweitert()) tun.append(knopf('Bearbeiten', async () => { halt(); schneide({ x: await ton(), rate: RATE, kopf: 'Aufnahme bearbeiten', ja: 'Als neue Aufnahme sichern', nimm: async y => { const id = 'a' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5); await lager.lege('toene', { id, x: y }); await lager.lege('aufnahmen', { ...x, id, titel: x.titel.replace(/[.!?]?(?:, bearbeitet)?$/, '') + ', bearbeitet', dauer: y.length / RATE, angelegt: Date.now(), pegel: pegelVon(y), grenzen: x.grenzen.slice(0, 1), zeiten: [] }); offen = id; zeigeAufnahmen(); } }); }, ''));
      tun.append(knopf('Umbenennen', async () => { const a = await frage({ text: 'Name der Aufnahme', ja: 'Sichern', feld: x.titel, max: 90 }); if (a.wahl === 'ja' && a.feld) { x.titel = a.feld; await lager.lege('aufnahmen', x); zeigeAufnahmen(); } }, ''), knopf('Text übernehmen', () => { nimmText(x.text); location.hash = 'sprechen'; }, ''), knopf('Löschen', async () => { if ((await frage({ text: 'Aufnahme löschen?', mehr: 'Das lässt sich nicht rückgängig machen.' })).wahl !== 'ja') return; if (kern.quelle === 'auf:' + x.id) spieler.halt(); await lager.weg('aufnahmen', x.id); await lager.weg('toene', x.id); offen = null; zeigeAufnahmen(); }, '')); o.append(fuell, r, w, t, tun); kasten.append(o); requestAnimationFrame(() => ow.male());
    }
    l.append(kasten);
  }
  if (!a.length) { const s = el('div', 'leer'), b = el('button', 'neben', 'Text schreiben'); b.onclick = () => { location.hash = 'sprechen'; }; s.append(el('p', '', 'Du kannst sie später nochmal anhören, als MP3 sichern oder den Text wieder übernehmen.'), b); l.append(s); }
  l.append(knopf('Sprachmodell und Speicher', oeffneGeraet, 'link unten')); spieler.dispatchEvent(new Event('stand'));
}
async function spieleAufnahme(x, ab) {
  const q = 'auf:' + x.id; spieler.wecke().catch(() => {}); if (kern.quelle !== q) { const t = await lager.eins('toene', x.id); if (!t) { melde('Der Ton zu dieser Aufnahme fehlt.'); return; } await spiele(q, t.x, ab ?? 0); } else if (ab !== undefined) spieler.an ? spieler.springe(ab) : spiele(q, null, ab); else spieler.an ? spieler.halt() : spiele(q, null, undefined);
}
export function aufnahmenAn() { let bild; const takt = () => { cancelAnimationFrame(bild); if (!kern.quelle?.startsWith('auf:')) return; welle?.male(); if (spieler.an) bild = requestAnimationFrame(takt); }; spieler.addEventListener('stand', takt); }
