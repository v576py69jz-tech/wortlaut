/* Rechnet im Hintergrund, damit die Oberfläche flüssig bleibt. Je Modell läuft ein eigener Arbeiter:
   Wird er beendet, ist auch sein Speicher wieder frei. */
import * as ort from '../fremd/ort/ort.wasm.min.mjs';
import { Fertig } from './fertig.js?v=20261227-000116';
import { Eigen } from './eigen.js?v=20261227-000116';
import { Qwen } from './qwen.js?v=20261227-000116';
import { zufall } from './zufall.js?v=20261227-000116';
import { umrechnen, zuschneiden, angleichen, tempo, zu16, stille, vorlage, grundton, hoeheRate, hall, funk, fluestern, mische, faerbung, blech, formeKette, raum } from './klang.js?v=20261227-000116';

/* Die Angaben stehen im Namen, denn die Adresse eines verpackten Arbeiters kann keine tragen */
const f = new URLSearchParams(self.name.split('?')[1] || ''), art = f.get('motor') || 'fertig', kerne = Number(f.get('kerne')) || 1, sparsam = f.has('sparsam'), ORT = new URL('../fremd/ort/', import.meta.url).href;
ort.env.wasm.wasmPaths = f.has('ort') ? { mjs: f.get('ort'), wasm: ORT + 'ort-wasm-simd-threaded.wasm' } : ORT; ort.env.wasm.numThreads = self.crossOriginIsolated ? kerne : 1; ort.env.logLevel = 'error';
const RATE = 44100, genau = (f.get('genau') || '').split(',').filter(Boolean), motor = art === 'qwen' ? new Qwen(self.crossOriginIsolated ? kerne : 1, sparsam, { helfer: f.get('helfer'), voll: f.has('voll'), schlicht: f.has('schlicht') }) : art === 'eigen' ? new Eigen(ort, genau) : new Fertig(ort);
/* Bei eigenen Stimmen bringen mehr Schritte nichts (gemessen), bei den fertigen schon */
const SCHRITTE = { fertig: { schnell: 5, normal: 8, fein: 16 }, eigen: { schnell: 1, normal: 1, fein: 1 }, qwen: { normal: 1 } };
let lauf = null;
/* Was Qwen gesprochen hat, bleibt eine Weile roh liegen: Tempo, Stimmung und Klang lassen sich dann ändern, ohne neu zu sprechen */
const roh = new Map(); let rohSek = 0;
async function ausQwen(s, opt, melde, pruefe) {
  const k = [opt.stimme.id, opt.sprache, s.start, s.text].join('|'), alt = s.start != null && roh.get(k); if (alt) { roh.delete(k); roh.set(k, alt); return alt; }
  const r = await motor.sprich(s.text, opt, melde, pruefe); if (s.start != null) { roh.set(k, r); rohSek += r.dauer; for (const [a, b] of roh) { if (rohSek < (sparsam ? 90 : 420)) break; roh.delete(a); rohSek -= b.dauer; } } return r;
}

class Abbruch extends Error {}
/* Kurz Luft holen, damit „Abbrechen“ ankommt */
const luft = (() => { const k = new MessageChannel(), w = []; k.port1.onmessage = () => w.shift()?.(); return () => new Promise(r => { w.push(r); k.port2.postMessage(0); }); })();

async function sprechen(m, l) {
  const { e, stuecke } = m, sag = (x, t) => postMessage({ id: m.id, ...x }, t || []), pruefe = async () => { await luft(); if (l.aus) throw new Abbruch(); };
  await motor.lade((da, alles) => sag({ art: 'laden', da, alles }), l.ab.signal); await pruefe(); sag({ art: 'bereit' });
  const rng = zufall(e.start ?? (Math.random() * 2 ** 32));
  for (const s of stuecke) {
    const eigen = art !== 'fertig', wahl = s.chor?.length > 1 && !eigen ? s.chor : [{ id: s.stimme, hoehe: s.hoehe }], teile = []; let dauer = 0;
    for (const [n, v] of wahl.entries()) {
      const h = v.hoehe || 0, t = (s.tempo ?? e.tempo) / 2 ** (h / 12), opt = { stimme: eigen ? { id: v.id, ...m.stimmen[v.id] } : v.id, sprache: e.sprache, schritte: art === 'fertig' && e.schritte || SCHRITTE[art][e.qualitaet] || SCHRITTE[art].normal, leben: s.leben ?? e.leben ?? 1, ausdruck: s.ausdruck ?? e.ausdruck ?? .3, tempo: t, zufall: s.start == null ? rng : zufall(s.start), probe: e.probe, dauer: n && dauer * 2 ** (h / 12) };
      const r = await (art === 'qwen' ? (...x) => ausQwen(s, ...x) : (...x) => motor.sprich(s.text, ...x))(opt, a => sag({ art: 'schritt', nr: s.nr, anteil: (n + a) / wahl.length }), pruefe); if (!n) dauer = (r.dauer || 0) / 2 ** (h / 12);
      const pcm = eigen ? tempo(r.pcm, r.rate, t) : r.pcm; teile.push(zuschneiden(umrechnen(pcm, h ? hoeheRate(r.rate, h) : r.rate, RATE), RATE));
    }
    /* Regie: flüstern, Funkgerät, Gedankenstimme, lauter und leiser */
    let x = teile.length > 1 ? mische(teile, RATE) : teile[0]; if (s.kette || s.natur && s.hoehe) x = formeKette(x, RATE, s.kette, s.natur ? s.hoehe : 0); if (s.fx?.includes('f')) x = fluestern(x, RATE); if (s.klang) x = faerbung(x, RATE, s.klang); if (s.fx?.includes('b')) x = blech(x, RATE); if (s.fx?.includes('r')) x = funk(x, RATE);
    x = angleichen(x, RATE, (e.ziel ?? -18) + (s.laut || 0)); if (s.fx?.includes('h')) x = hall(x, RATE); if (s.kette?.raum) x = raum(x, RATE, s.kette.raum * .6); if (!x.length) x = stille(.1, RATE);
    const y = zu16(x); sag({ art: 'teil', nr: s.nr, pcm: y, notiz: motor.notiz }, [y.buffer]);
  }
  sag({ art: 'fertig' });
}
async function klonen(m, l) {
  const sag = (x, t) => postMessage({ id: m.id, ...x }, t || []);
  await motor.lade((da, alles) => sag({ art: 'laden', da, alles }), l.ab.signal, true); sag({ art: 'bereit' }); await luft(); if (l.aus) throw new Abbruch();
  const v = vorlage(umrechnen(m.pcm, m.rate, 24000), 24000, 22, m.pause), { daten, breite, laenge } = await motor.hoere(v); const probe = zu16(v), anlauf = await motor.anlauf({ id: 'neu' + m.id, abdruck: daten });
  sag({ art: 'geklont', abdruck: daten, breite, laenge, vorlage: probe, anlauf, hz: grundton(v, 24000) });
}
onmessage = async ({ data: m }) => {
  if (m.tun === 'abbrechen') { if (lauf?.id === m.id) { lauf.aus = true; lauf.ab.abort(); } return; }
  if (m.tun === 'info') { postMessage({ id: m.id, art: 'info', isoliert: self.crossOriginIsolated, kerne: motor.faeden || ort.env.wasm.numThreads, bau: motor.bau, speicher: motor.speicher || 0, reihen: motor.reihen, verlauf: motor.verlauf?.join(', ') }); return; }
  const l = lauf = { id: m.id, aus: false, ab: new AbortController() };
  try { await (m.tun === 'klonen' ? klonen(m, l) : sprechen(m, l)); }
  catch (e) { if (l.aus || e instanceof Abbruch || e?.name === 'AbortError') postMessage({ id: m.id, art: 'abgebrochen' }); else { console.error(e); postMessage({ id: m.id, art: 'fehler', name: e?.name || 'Error', text: String(e?.message || e), status: e?.status }); } }
};
