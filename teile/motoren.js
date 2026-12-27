/* Schickt Aufträge an die Rechenarbeiter. Je Modell einer, damit beendete Arbeiter ihren Speicher freigeben.
   Es rechnet immer nur einer: Was du gerade willst, geht vor, das Vertonen eines Stücks wartet so lange. */
import { neuerArbeiter, Helferkreis, SPAWN_COMPUTE } from './rechner.js?v=20261227-133605';
import { RELAXED } from '../motor/laden.js?v=20261227-133605';

const APFEL = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const kerne = Math.min(4, Math.max(1, Math.floor((navigator.hardwareConcurrency || 2) * .6)));
/* Qwen verteilt sich besser, dafür lohnen mehr Kerne */
const viele = (n => n < 3 ? n : Math.min(APFEL ? 4 : 8, n - (n > 4 ? 2 : 1)))(navigator.hardwareConcurrency || 4);
const arbeiter = {}; let nr = 0, dran = null, dahinten = null, hinten = null, ruhe, fest = kerne, einzeln = false;

export class MotorFehler extends Error { constructor(m) { super(m.text); this.name = m.name; this.status = m.status; this.frueh = m.frueh; } }
export const istApfel = APFEL;
/* Welcher Rechenkern von Qwen auf diesem Gerät läuft */
export const qwenPaket = () => crossOriginIsolated && !einzeln && viele > 1 ? ['qMehrere', 'web-threaded' + RELAXED, 'qPlan'] : ['qEiner', 'web-single' + RELAXED, 'qPlan'];
export function beende(art) { for (const a of art ? [art] : Object.keys(arbeiter)) { const x = arbeiter[a]; if (!x) continue; delete arbeiter[a]; x.weg = true; x.w?.terminate(); x.helfer?.beende(); for (const f of [...x.offen.values()]) f({ art: 'abgebrochen' }); } }
function hol(art) {
  if (!arbeiter[art]) {
    const a = arbeiter[art] = { offen: new Map() };
    /* Qwen rechnet mit mehreren Helfern, die der Hauptteil der Seite startet und auch wieder beendet */
    const kaputt = m => { if (a.weg) return; for (const f of [...a.offen.values()]) f({ art: 'fehler', name: 'ArbeiterFehler', text: m, frueh: !a.lebt }); beende(art); };
    a.start = neuerArbeiter('../motor/arbeiter.js?v=20261227-133605', { motor: art, kerne: art === 'qwen' ? einzeln ? 1 : viele : fest, ...(APFEL ? { sparsam: 1 } : {}) }).then(w => {
      if (a.weg) { w.terminate(); return; } a.w = w;
      w.onmessage = ({ data }) => { a.lebt = true; if (data?.type === SPAWN_COMPUTE) { a.helfer?.beende(); a.helfer = new Helferkreis(kaputt); a.helfer.starte(data); return; } if (data?.art === 'bereit') a.bereit = true; a.offen.get(data.id)?.(data); };
      w.onerror = e => { e.preventDefault?.(); kaputt(e.message || 'Rechenteil nicht geladen'); };
    }, e => kaputt(String(e?.message || e)));
    a.sende = (m, t) => a.w ? a.w.postMessage(m, t || []) : a.start.then(() => a.weg || a.w?.postMessage(m, t || []));
  }
  return arbeiter[art];
}
/* Ein Auftrag. melde bekommt alle Zwischenstände, das Versprechen den Schluss. still: läuft im Hintergrund. */
export function auftrag(art, m, melde, transfer, still) {
  clearTimeout(ruhe); const a = hol(art), id = ++nr, halter = { art, id };
  return new Promise((ja, nein) => {
    halter.ab = () => { a.sende({ tun: 'abbrechen', id }); setTimeout(() => { if (a.offen.has(id)) beende(art); }, 2500); }; if (still) dahinten = halter; else dran = halter;
    a.offen.set(id, d => {
      const schluss = f => { a.offen.delete(id); if (dran === halter) dran = null; if (dahinten === halter) dahinten = null; pause(); f(); };
      if (d.art === 'fertig' || d.art === 'geklont') schluss(() => ja(d)); else if (d.art === 'abgebrochen') schluss(() => nein(new DOMException('', 'AbortError')));
      else if (d.art === 'fehler') schluss(() => { if (/memory|allocat|RangeError|OOM/i.test(d.name + d.text)) beende(); nein(new MotorFehler(d)); }); else melde(d);
    });
    a.sende({ ...m, id }, transfer);
  });
}
/* Scheitert es mit mehreren Rechenkernen, noch einmal mit einem */
export async function sicher(art, m, melde, transfer, still) {
  try { return await auftrag(art, m, melde, transfer, still); }
  /* Auf iPhone und iPad hilft ein Kern Qwen nicht: Ohne geteilten Speicher kopiert Safari beim Wachsen alles einmal um.
     Kam der Arbeiter gar nicht erst hoch, hilft ein zweiter Anlauf */
  catch (e) { if (e.frueh && !transfer) return auftrag(art, m, melde, undefined, still); if (e.name === 'AbortError' || e.name === 'NetzFehler' || art === 'qwen' && APFEL && crossOriginIsolated || (art === 'qwen' ? einzeln : fest === 1) || transfer) throw e; console.warn('Neuer Versuch mit einem Kern:', e); fest = 1; einzeln = true; beende(); return auftrag(art, m, melde, undefined, still); }
}
export const abbrechen = () => dran?.ab(), abbrechenHinten = () => dahinten?.ab();
export const belegt = () => !!dran;
export const kernzahl = () => fest;
/* Was im Hintergrund rechnet, macht Platz, solange tu() läuft */
export const imHintergrund = j => { hinten = j; };
export async function vorrang(tu) { const h = hinten; await h?.weiche(); try { return await tu(); } finally { h?.weiter(); } }
/* iPad und iPhone haben wenig Platz je Seite: nie beide Modelle gleichzeitig */
export function platzFuer(art) { if (APFEL) for (const a of Object.keys(arbeiter)) if (a !== art) beende(a); }
export const offenes = () => Object.keys(arbeiter);
/* Läuft dieser Motor schon, muss für ihn nichts mehr geladen werden, auch wenn der Browser die Dateien nicht behalten hat */
export const geladen = art => !!arbeiter[art]?.bereit;
const frei = () => !dran && !dahinten;
/* Solange die Seite offen ist, bleibt Qwen lieber geladen: Safari gibt den alten Speicher nicht sofort her, beim Neustart läge er sonst kurz doppelt da */
function pause() { clearTimeout(ruhe); ruhe = setTimeout(() => { if (frei()) beende(); }, 600000); }
document.addEventListener('visibilitychange', () => { if (document.hidden && APFEL) { clearTimeout(ruhe); ruhe = setTimeout(() => { if (frei() && document.hidden) beende(); }, 20000); } });

/* Kleinere Arbeiten nebenher: MP3 packen, Töne bearbeiten */
const helfer = {}; async function hilf(datei, art, m, transfer) {
  const w = await (helfer[datei] ||= neuerArbeiter(datei, {}, art)), id = ++nr;
  return new Promise((ja, nein) => { const zu = () => { w.removeEventListener('message', h); w.removeEventListener('error', f); }, h = ({ data }) => { if (data.id !== id) return; zu(); data.blob ? ja(data.blob) : nein(new Error(data.fehler)); }, f = e => { zu(); delete helfer[datei]; w.terminate(); nein(new Error(e.message || 'Helfer abgestürzt')); }; w.addEventListener('message', h); w.addEventListener('error', f); w.postMessage({ ...m, id }, transfer || []); });
}
const MP3 = '../motor/mp3.js?v=20261227-133605', PULT = '../motor/pult.js?v=20261227-133605';
export function alsMp3(x16, rate, titel, kbit) { const k = x16.slice(); return hilf(MP3, null, { x: k, rate, titel, kbit }, [k.buffer]); }
/* Ein Sprechstück als MP3-Bilder ohne Kopf: { b: Bytes, n: Zahl der Bilder } */
export const mp3Teil = (x16, rate) => hilf(MP3, null, { x: x16, rate, teil: true }, [x16.buffer]);
export const mp3Kopf = titel => hilf(MP3, null, { kopf: titel });
let leer; export const mp3Leer = rate => leer ||= hilf(MP3, null, { leer: true, rate }).then(({ b }) => { const v = []; for (let p = 0; p + 4 <= b.length;) { const l = 417 + (b[p + 2] >> 1 & 1); v.push(b.slice(p, p + l)); p += l; } return v; });
export const formeTon = (x, rate, o, als) => { const k = x.slice(); return hilf(PULT, 'module', { x: k, rate, o, als }, [k.buffer]); };
