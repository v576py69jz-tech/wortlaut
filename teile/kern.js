/* Gemeinsamer Stand der Oberfläche: Einstellungen, Stimmen, Abspieler. Jede Seite greift hierauf zu. */
import { FERTIG, fuerMotor, sprache } from '../motor/stimmen.js?v=20261226-145741';
import { PAKETE, fehlt, groesse } from '../motor/laden.js?v=20261226-145741';
import { kennung } from '../motor/stueck.js?v=20261226-145741';
import { sprechbar, leseAussprache } from '../motor/text.js?v=20261226-145741';
import * as lager from './lager.js?v=20261226-145741';
import { Klang, Spieler } from './spieler.js?v=20261226-145741';
import { sicher, vorrang, belegt, abbrechen, platzFuer } from './motoren.js?v=20261226-145741';
import { RATE, mb, melde, frage, wach, deute } from './helfer.js?v=20261226-145741';

export const z = lager.merke(), spieler = new Spieler(), kern = { eigene: [], fehlend: { fertig: 0, eigen: 0, klonen: 0 }, quelle: null, rechnet: null, band: null, sag: null };
export const merken = () => lager.sichere(z);
export const erweitert = () => z.modus === 'erweitert';
export const findeStimme = id => FERTIG.find(s => s.id === id) || kern.eigene.find(s => s.id === id);
export const stimme = id => findeStimme(id) || FERTIG[1];
export const PROBE = 'Hallo, das bin ich. So klinge ich, wenn ich dir etwas vorlese.';

/* Auto: Wortlaut entscheidet selbst. Erweitert: Es gilt, was eingestellt ist. Die Aussprache-Liste gilt immer. */
export function einstellung(text = '') {
  const e = erweitert() ? { ...z.e } : { ...lager.VORGABE, aussprache: z.e.aussprache, qualitaet: 'auto' };
  if (e.sprache === 'auto') e.sprache = sprache(text);
  /* Rechnet das Gerät schnell genug, gibt es im Auto-Modus gleich die feine Qualität */
  if (e.qualitaet === 'auto') e.qualitaet = z.takt && z.takt < .035 ? 'fein' : 'normal'; return e;
}
const SCHRITTE = { schnell: 5, normal: 8, fein: 16 };
export function merkeTakt(art, qualitaet, rechnen, ton) { if (art !== 'fertig' || ton < 4) return; const t = rechnen / ton / SCHRITTE[qualitaet]; z.takt = z.takt ? z.takt * .6 + t * .4 : t; merken(); }
/* Ein Sprechstück, wie es der Motor braucht */
export const zumMotor = (nr, text, v, e) => ({ nr, text, stimme: v.stimme, hoehe: v.hoehe, tempo: v.tempo * e.tempo, klang: v.klang, laut: v.laut, fx: v.fx, ausdruck: v.ausdruck });
export const abdruck = id => { const s = findeStimme(id); return s ? { abdruck: s.abdruck, anlauf: s.anlauf } : null; };
export async function pruefeModelle() { try { for (const a of ['fertig', 'eigen', 'klonen']) kern.fehlend[a] = groesse(await fehlt(PAKETE[a])); } catch {} }

/* Alles still: Aufnahme, Hörprobe, Stück */
export function halt() { spieler.halt(); kern.band?.halt(); }
export function spiele(q, x16, ab) { kern.band?.halt(); if (kern.quelle !== q || !spieler.klang) { spieler.setze(x16 instanceof Klang ? x16 : Klang.aus(x16, RATE)); kern.quelle = q; } return spieler.spiele(ab); }
/* Jeder Abspielknopf trägt in data-q, was er spielt. So zeigen alle Seiten dasselbe. */
export function zeigeHoerer() { for (const h of document.querySelectorAll('[data-q]')) { h.toggleAttribute('data-an', kern.quelle === h.dataset.q && spieler.an); h.toggleAttribute('data-warte', kern.rechnet === h.dataset.q); } }
spieler.addEventListener('stand', zeigeHoerer);

/* Einen Satz in einer Stimme hören. Einmal Berechnetes bleibt liegen. */
const zuletzt = new Map();
export async function hoer(q, text, v, { behalten = false, sag = kern.sag || (() => {}) } = {}) {
  if (kern.quelle === q && spieler.an) { spieler.halt(); return; }
  if (kern.rechnet) { if (kern.rechnet === q) { abbrechen(); return; } abbrechen(); await new Promise(r => setTimeout(r, 60)); for (let i = 0; i < 40 && kern.rechnet; i++) await new Promise(r => setTimeout(r, 60)); }
  halt(); spieler.wecke().catch(() => {}); const id = kennung(JSON.stringify([v, text])); let x = zuletzt.get(id) || (await lager.eins('proben', id).catch(() => null))?.x;
  if (!x) {
    if (belegt()) { melde('Es wird gerade noch etwas anderes berechnet.'); return; }
    await pruefeModelle(); const fehl = kern.fehlend[v.art];
    if (fehl > 2e6 && (await frage({ text: 'Einmal ' + mb(fehl) + ' MB laden?', mehr: v.art === 'fertig' ? 'Danach kannst du alle fertigen Stimmen ohne Internet nutzen.' : 'Danach kannst du eigene Stimmen ohne Internet nutzen.', ja: 'Laden' })).wahl !== 'ja') return;
    spieler.wecke().catch(() => {}); kern.rechnet = q; zeigeHoerer(); wach(true);
    try {
      await vorrang(async () => { platzFuer(v.art); const e = { ...lager.VORGABE, sprache: sprache(text), qualitaet: 'normal' }; await sicher(v.art, { tun: 'sprechen', stuecke: [zumMotor(0, sprechbar(text, e.sprache, leseAussprache(z.e.aussprache)), v, e)], stimmen: v.art === 'eigen' ? { [v.stimme]: abdruck(v.stimme) } : {}, e }, d => { if (d.art === 'laden' && d.alles > 2e6) sag(d.da >= d.alles ? 'Das Sprachmodell wird vorbereitet.' : 'Noch ' + mb(d.alles - d.da) + ' MB laden.'); else if (d.art === 'bereit') sag(''); else if (d.art === 'teil') x = d.pcm; }); });
      if (x) { zuletzt.set(id, x); if (zuletzt.size > 24) zuletzt.delete(zuletzt.keys().next().value); if (behalten) lager.lege('proben', { id, x, angelegt: Date.now() }).catch(() => {}); }
    } catch (e) { if (e.name !== 'AbortError') { const f = deute(e); melde(f.kopf + '. ' + f.text); } }
    finally { kern.rechnet = null; wach(false); sag(''); zeigeHoerer(); pruefeModelle(); }
  }
  if (x) { kern.quelle = null; await spiele(q, x); }
}
export const hoerStimme = (s, text) => hoer('stimme:' + s.id, text || s.probe || PROBE, fuerMotor(s), { behalten: !text });
