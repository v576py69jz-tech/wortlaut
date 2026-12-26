/* Gemeinsamer Stand der Oberfläche: Einstellungen, Stimmen, Abspieler. Jede Seite greift hierauf zu. */
import { FERTIG, QWEN_SPRACHEN, fuerMotor, sprache, stelleModell, istQwen } from '../motor/stimmen.js?v=20261227-000116';
import { mischeKette } from '../motor/klang.js?v=20261227-000116';
import { kennung } from '../motor/stueck.js?v=20261227-000116';
import { sprechbar, leseAussprache } from '../motor/text.js?v=20261227-000116';
import * as lager from './lager.js?v=20261227-000116';
import { Klang, Spieler } from './spieler.js?v=20261227-000116';
import { vorrang, belegt, abbrechen } from './motoren.js?v=20261227-000116';
import { kern, pruefeModelle, zuLaden, sprecheMit } from './vorbild.js?v=20261227-000116';
import { RATE, gross, melde, frage, wach, deute } from './helfer.js?v=20261227-000116';

export const z = lager.merke(), spieler = new Spieler(); export { kern, pruefeModelle, zuLaden, sprecheMit }; stelleModell(z.modell);
export const merken = () => lager.sichere(z);
export const erweitert = () => z.modus === 'erweitert';
export const findeStimme = id => FERTIG.find(s => s.id === id) || kern.eigene.find(s => s.id === id);
export const stimme = id => findeStimme(id) || FERTIG.find(s => s.id === 'F1');
export const PROBE = 'Hallo, das bin ich. So klinge ich, wenn ich dir etwas vorlese.';

/* In der Stufe „Schnell“ rechnet das kleine Modell gröber, solange niemand die Schritte selbst eingestellt hat */
export const guete = e => z.guete === 'schnell' && !istQwen() && !e.schritte && ['normal', 'auto'].includes(e.qualitaet) ? 'schnell' : e.qualitaet;
/* Auto: Wortlaut entscheidet selbst. Erweitert: Es gilt, was eingestellt ist. Die Aussprache-Liste gilt immer. */
export function einstellung(text = '') {
  /* einzeln: Jeder Satz wird ein eigener Abschnitt, damit man ihn einzeln einstellen kann */
  const e = erweitert() ? { ...z.e, einzeln: true } : { ...lager.VORGABE, aussprache: z.e.aussprache, qualitaet: 'auto' };
  if (e.sprache === 'auto') e.sprache = sprache(text);
  /* Rechnet das Gerät schnell genug, gibt es im Auto-Modus gleich die feine Qualität */
  e.qualitaet = guete(e); if (istQwen() && !e.schritte) e.qualitaet = 'normal'; if (e.qualitaet === 'auto') e.qualitaet = z.takt && z.takt < .035 ? 'fein' : 'normal'; return e;
}
const SCHRITTE = { schnell: 5, normal: 8, fein: 16 };
export function merkeTakt(art, qualitaet, rechnen, ton) { if (art !== 'fertig' || ton < 4) return; const t = rechnen / ton / SCHRITTE[qualitaet]; z.takt = z.takt ? z.takt * .6 + t * .4 : t; merken(); }
/* Ein Sprechstück, wie es der Motor braucht */
export const zumMotor = (nr, text, v, e, start) => ({ nr, text, start, stimme: v.stimme, hoehe: v.hoehe, tempo: v.tempo * e.tempo, klang: v.klang, laut: v.laut, fx: v.fx, natur: v.natur, ausdruck: v.ausdruck ?? (e.ausdruckE || undefined), leben: Math.max(.55, Math.min(1.3, (v.leben ?? 1) * (e.leben ?? 1))), kette: mischeKette(v.kette, e.kette) });

/* Alles still: Aufnahme, Hörprobe, Stück */
export function halt() { spieler.halt(); kern.band?.halt(); }
export function spiele(q, x16, ab) { kern.band?.halt(); if (kern.quelle !== q || !spieler.klang) { spieler.setze(x16 instanceof Klang ? x16 : Klang.aus(x16, RATE)); kern.quelle = q; } return spieler.spiele(ab); }
/* Jeder Abspielknopf trägt in data-q, was er spielt. So zeigen alle Seiten dasselbe. */
export function zeigeHoerer() { for (const h of document.querySelectorAll('[data-q]')) { h.toggleAttribute('data-an', kern.quelle === h.dataset.q && spieler.an); h.toggleAttribute('data-warte', kern.rechnet === h.dataset.q); } }
spieler.addEventListener('stand', zeigeHoerer); spieler.addEventListener('panne', () => melde('Der Ton startet nicht. Tipp nochmal auf Abspielen. Hilft das nicht, schließ Wortlaut ganz und öffne es neu.'));

const verbinde = (teile, st) => { const da = teile.map((x, i) => [x, Math.round((st && i < teile.length - 1 ? st[i].pause || 0 : 0) * RATE)]).filter(x => x[0]); if (da.length < 2) return da[0]?.[0]; const y = new Int16Array(da.reduce((s, [x, p]) => s + x.length + p, 0)); let o = 0; for (const [x, p] of da) { y.set(x, o); o += x.length + p; } return y; };
/* Einen Satz in einer Stimme hören. Einmal Berechnetes bleibt liegen. */
const zuletzt = new Map();
/* text darf auch eine Liste von Sprechstücken sein: [{ text, v, start, pause, chor }], sie werden aneinandergehängt.
   schon: text ist fertig aufbereitet. karte und id: wohin der Ton gelegt wird, statt in die Hörproben. */
export async function hoer(q, text, v, { behalten = false, sag = kern.sag || (() => {}), schon = false, e: eigen, start, id: fest, karte = zuletzt } = {}) {
  if (kern.quelle === q && spieler.an) { spieler.halt(); return; }
  if (kern.rechnet) { if (kern.rechnet === q) { abbrechen(); return; } abbrechen(); await new Promise(r => setTimeout(r, 60)); for (let i = 0; i < 40 && kern.rechnet; i++) await new Promise(r => setTimeout(r, 60)); }
  halt(); spieler.wecke().catch(() => {}); const id = fest || kennung(JSON.stringify([v, text])); let x = karte.get(id) || (fest ? null : (await lager.eins('proben', id).catch(() => null))?.x);
  if (!x) {
    if (belegt()) { melde('Es wird gerade noch etwas anderes berechnet.'); return; }
    await pruefeModelle(); const fehl = zuLaden(Array.isArray(text) ? text.map(y => y.v) : [v]);
    if (fehl > 2e6 && (await frage({ text: 'Einmal ' + gross(fehl) + ' laden?', mehr: v.art === 'qwen' ? 'Das ist das Sprachmodell Qwen3-TTS, am besten im WLAN. Danach spricht es ohne Internet.' : v.art === 'fertig' ? 'Danach kannst du alle fertigen Stimmen ohne Internet nutzen.' : 'Danach kannst du eigene Stimmen ohne Internet nutzen.', ja: 'Laden' })).wahl !== 'ja') return;
    spieler.wecke().catch(() => {}); kern.rechnet = q; zeigeHoerer(); wach(true); const gleich = 'Die Hörprobe wird gesprochen. Beim ersten Mal dauert das ein paar Sekunden.'; sag(gleich);
    try {
      await vorrang(async () => { const st = Array.isArray(text) ? text : null, wo = st || v.art === 'eigen' ? 'de' : sprache(text), e = eigen || { ...lager.VORGABE, sprache: v.art === 'qwen' && !QWEN_SPRACHEN.includes(wo) ? 'de' : wo, qualitaet: 'normal' }, teile = []; if (v.art === 'qwen' && start == null && !st) start = parseInt(kennung(text).slice(0, 6), 36); await sprecheMit(v.art, st ? st.map((y, i) => ({ ...zumMotor(i, y.text, y.v, e, y.start), chor: y.chor })) : [zumMotor(0, schon ? text : sprechbar(text, e.sprache, leseAussprache(z.e.aussprache)), v, e, start)], e, d => { if (d.art === 'laden' && d.alles > 2e6) sag(d.da >= d.alles ? 'Das Sprachmodell wird vorbereitet.' : 'Noch ' + gross(d.alles - d.da) + ' laden.'); else if (d.art === 'bereit') sag(gleich); else if (d.art === 'teil') teile[d.nr] = d.pcm; }); x = verbinde(teile, st); });
      if (x) { karte.set(id, x); if (karte === zuletzt && zuletzt.size > 24) zuletzt.delete(zuletzt.keys().next().value); if (behalten) lager.lege('proben', { id, x, angelegt: Date.now() }).catch(() => {}); }
    } catch (e) { if (e.name !== 'AbortError') { const f = deute(e); melde(f.kopf + '. ' + f.text); } }
    finally { kern.rechnet = null; wach(false); sag(''); zeigeHoerer(); pruefeModelle(); }
  }
  if (x) { kern.quelle = null; await spiele(q, x); }
}
export const hoerStimme = (s, text) => hoer('stimme:' + s.id, text || s.probe || PROBE, fuerMotor(s), { behalten: !text });
