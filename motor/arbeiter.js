/* Rechnet im Hintergrund, damit die Oberfläche flüssig bleibt. Je Modell läuft ein eigener Arbeiter:
   Wird er beendet, ist auch sein Speicher wieder frei. */
import * as ort from '../fremd/ort/ort.wasm.min.mjs';
import { Fertig } from './fertig.js?v=20261226-135021';
import { Eigen } from './eigen.js?v=20261226-135021';
import { zufall } from './zufall.js?v=20261226-135021';
import { umrechnen, zuschneiden, angleichen, tempo, zu16, stille, vorlage } from './klang.js?v=20261226-135021';

const frage = new URL(import.meta.url).searchParams, art = new URL(self.location.href).searchParams.get('motor') || frage.get('motor') || 'fertig', kerne = Number(new URL(self.location.href).searchParams.get('kerne')) || 1;
ort.env.wasm.wasmPaths = new URL('../fremd/ort/', import.meta.url).href; ort.env.wasm.numThreads = self.crossOriginIsolated ? kerne : 1; ort.env.logLevel = 'error';
const RATE = 44100, genau = (new URL(self.location.href).searchParams.get('genau') || '').split(',').filter(Boolean), motor = art === 'eigen' ? new Eigen(ort, genau) : new Fertig(ort);
const SCHRITTE = { fertig: { schnell: 5, normal: 8, fein: 16 }, eigen: { schnell: 1, normal: 2, fein: 4 } };
let lauf = null;

class Abbruch extends Error {}
/* Kurz Luft holen, damit „Abbrechen“ ankommt */
const luft = (() => { const k = new MessageChannel(), w = []; k.port1.onmessage = () => w.shift()?.(); return () => new Promise(r => { w.push(r); k.port2.postMessage(0); }); })();

async function sprechen(m, l) {
  const { e, stuecke } = m, sag = (x, t) => postMessage({ id: m.id, ...x }, t || []), pruefe = async () => { await luft(); if (l.aus) throw new Abbruch(); };
  await motor.lade((da, alles) => sag({ art: 'laden', da, alles }), l.ab.signal); await pruefe(); sag({ art: 'bereit' });
  const rng = zufall(e.start ?? (Math.random() * 2 ** 32));
  for (let k = 0; k < stuecke.length; k++) {
    const s = stuecke[k], opt = { stimme: art === 'eigen' ? { id: s.stimme, abdruck: m.stimmen[s.stimme] } : s.stimme, sprache: e.sprache, schritte: SCHRITTE[art][e.qualitaet] || SCHRITTE[art].normal, ausdruck: e.ausdruck, tempo: e.tempo, zufall: rng, kalt: e.kalt };
    let { pcm, rate } = await motor.sprich(s.text, opt, a => sag({ art: 'schritt', nr: s.nr, anteil: a }), pruefe);
    if (art === 'eigen') pcm = tempo(pcm, rate, e.tempo);
    let x = angleichen(zuschneiden(umrechnen(pcm, rate, RATE), RATE), RATE); if (!x.length) x = stille(.1, RATE);
    const y = zu16(x); sag({ art: 'teil', nr: s.nr, pcm: y, notiz: motor.notiz }, [y.buffer]);
  }
  sag({ art: 'fertig' });
}
async function klonen(m, l) {
  const sag = (x, t) => postMessage({ id: m.id, ...x }, t || []);
  await motor.lade((da, alles) => sag({ art: 'laden', da, alles }), l.ab.signal, true); sag({ art: 'bereit' }); await luft(); if (l.aus) throw new Abbruch();
  const v = vorlage(umrechnen(m.pcm, m.rate, 24000), 24000), { daten, breite, laenge } = await motor.hoere(v); const probe = zu16(v);
  sag({ art: 'geklont', abdruck: daten, breite, laenge, vorlage: probe }, [daten.buffer, probe.buffer]);
}
onmessage = async ({ data: m }) => {
  if (m.tun === 'abbrechen') { if (lauf?.id === m.id) { lauf.aus = true; lauf.ab.abort(); } return; }
  if (m.tun === 'info') { postMessage({ id: m.id, art: 'info', isoliert: self.crossOriginIsolated, kerne: ort.env.wasm.numThreads }); return; }
  const l = lauf = { id: m.id, aus: false, ab: new AbortController() };
  try { await (m.tun === 'klonen' ? klonen(m, l) : sprechen(m, l)); }
  catch (e) { if (l.aus || e instanceof Abbruch || e?.name === 'AbortError') postMessage({ id: m.id, art: 'abgebrochen' }); else { console.error(e); postMessage({ id: m.id, art: 'fehler', name: e?.name || 'Error', text: String(e?.message || e), status: e?.status }); } }
};
