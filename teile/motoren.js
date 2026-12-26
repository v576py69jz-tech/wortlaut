/* Schickt Aufträge an die Rechenarbeiter. Je Modell einer, damit beendete Arbeiter ihren Speicher freigeben. */
const APFEL = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const kerne = Math.min(4, Math.max(1, Math.floor((navigator.hardwareConcurrency || 2) * .6)));
const arbeiter = {}; let nr = 0, dran = null, ruhe;
let fest = kerne;

export class MotorFehler extends Error { constructor(m) { super(m.text); this.name = m.name; this.status = m.status; } }
export const istApfel = APFEL;
export function beende(art) { for (const a of art ? [art] : Object.keys(arbeiter)) { arbeiter[a]?.w.terminate(); delete arbeiter[a]; } }
function hol(art) {
  if (!arbeiter[art]) {
    const w = new Worker(new URL('../motor/arbeiter.js?v=20261226-142440&motor=' + art + '&kerne=' + fest, import.meta.url), { type: 'module', name: 'wortlaut-' + art }); const a = arbeiter[art] = { w, offen: new Map() };
    w.onmessage = ({ data }) => a.offen.get(data.id)?.(data);
    w.onerror = e => { e.preventDefault?.(); for (const f of a.offen.values()) f({ art: 'fehler', name: 'ArbeiterFehler', text: e.message || 'Der Rechenteil ist abgestürzt' }); beende(art); };
  }
  return arbeiter[art];
}
/* Ein Auftrag. melde bekommt alle Zwischenstände, das Versprechen den Schluss. */
export function auftrag(art, m, melde, transfer) {
  clearTimeout(ruhe); const a = hol(art), id = ++nr;
  return new Promise((ja, nein) => {
    dran = { art, id, ab: () => { a.w.postMessage({ tun: 'abbrechen', id }); setTimeout(() => { if (a.offen.has(id)) { beende(art); a.offen.get(id)?.({ art: 'abgebrochen' }); } }, 2500); } };
    a.offen.set(id, d => {
      const schluss = f => { a.offen.delete(id); if (dran?.id === id) dran = null; pause(); f(); };
      if (d.art === 'fertig' || d.art === 'geklont') schluss(() => ja(d)); else if (d.art === 'abgebrochen') schluss(() => nein(new DOMException('', 'AbortError')));
      else if (d.art === 'fehler') { if (/memory|allocat|RangeError|OOM/i.test(d.name + d.text)) beende(); schluss(() => nein(new MotorFehler(d))); } else melde(d);
    });
    a.w.postMessage({ ...m, id }, transfer || []);
  });
}
/* Scheitert es mit mehreren Rechenkernen, noch einmal mit einem */
export async function sicher(art, m, melde, transfer) {
  try { return await auftrag(art, m, melde, transfer); }
  catch (e) { if (e.name === 'AbortError' || e.name === 'NetzFehler' || fest === 1 || transfer) throw e; console.warn('Neuer Versuch mit einem Kern:', e); fest = 1; beende(); return auftrag(art, m, melde); }
}
export const abbrechen = () => dran?.ab();
export const laeuft = () => !!dran;
/* iPad und iPhone haben wenig Platz je Seite: nie beide Modelle gleichzeitig, und nach einer Weile aufräumen */
export function platzFuer(art) { if (APFEL) for (const a of Object.keys(arbeiter)) if (a !== art) beende(a); }
function pause() { clearTimeout(ruhe); ruhe = setTimeout(() => { if (!dran) beende(); }, APFEL ? 120000 : 600000); }
document.addEventListener('visibilitychange', () => { if (document.hidden && APFEL) { clearTimeout(ruhe); ruhe = setTimeout(() => { if (!dran && document.hidden) beende(); }, 20000); } });

let mp3; export function alsMp3(x16, rate, titel) {
  mp3 ||= new Worker(new URL('../motor/mp3.js?v=20261226-142440', import.meta.url)); const id = ++nr;
  return new Promise((ja, nein) => { const h = ({ data }) => { if (data.id !== id) return; mp3.removeEventListener('message', h); data.blob ? ja(data.blob) : nein(new Error(data.fehler)); }; mp3.addEventListener('message', h); const k = x16.slice(); mp3.postMessage({ id, x: k, rate, titel }, [k.buffer]); });
}
