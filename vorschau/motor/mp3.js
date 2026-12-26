/* Macht aus der Aufnahme eine MP3 (192 kbit/s, mono) und schreibt hinein, dass die Stimme künstlich ist.
   Für lange Stücke entstehen einzelne Teile ohne Kopf (128 kbit/s). Jedes MP3-Bild steht für sich,
   deshalb lassen sie sich später einfach aneinanderhängen, ohne neu zu rechnen. */
importScripts('../../fremd/lame.min.js');
function schild(titel) {
  const u16 = s => { const b = new Uint8Array(2 + s.length * 2); b[0] = 255; b[1] = 254; for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); b[2 + i * 2] = c & 255; b[3 + i * 2] = c >> 8; } return b; };
  const teil = (id, daten) => { const k = new Uint8Array(10 + daten.length); for (let i = 0; i < 4; i++) k[i] = id.charCodeAt(i); new DataView(k.buffer).setUint32(4, daten.length); k.set(daten, 10); return k; };
  const text = s => { const t = u16(s), d = new Uint8Array(1 + t.length); d[0] = 1; d.set(t, 1); return d; };
  const kommentar = s => { const t = u16(s), d = new Uint8Array(1 + 3 + 4 + t.length); d[0] = 1; d.set([100, 101, 117, 255, 254, 0, 0], 1); d.set(t, 8); return d; };
  const t = [teil('TIT2', text(titel)), teil('TSSE', text('Wortlaut')), teil('COMM', kommentar('Mit KI erzeugte Stimme, erstellt mit Wortlaut'))], n = t.reduce((s, x) => s + x.length, 0), k = new Uint8Array(10 + n);
  k.set([73, 68, 51, 3, 0, 0, n >> 21 & 127, n >> 14 & 127, n >> 7 & 127, n & 127]); let o = 10; for (const x of t) { k.set(x, o); o += x.length; } return k;
}
const N = 1152;
function presse(x, rate, kbit) { const e = new lamejs.Mp3Encoder(1, rate, kbit), aus = []; for (let i = 0; i < x.length; i += N) { const b = e.encodeBuffer(x.subarray(i, i + N)); if (b.length) aus.push(new Uint8Array(b)); } const s = e.flush(); if (s.length) aus.push(new Uint8Array(s)); return aus; }
const KBIT = [0, 32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320], HZ = [44100, 48000, 32000];
function bilder(b) { const v = []; let p = 0; while (p + 4 <= b.length) { if (b[p] !== 255 || (b[p + 1] & 224) !== 224) { p++; continue; } const l = Math.floor(144000 * KBIT[b[p + 2] >> 4] / HZ[b[p + 2] >> 2 & 3]) + (b[p + 2] >> 1 & 1); if (!l || p + l > b.length) break; v.push(b.subarray(p, p + l)); p += l; } return v; }
const verbinde = t => { const y = new Uint8Array(t.reduce((s, x) => s + x.length, 0)); let o = 0; for (const x of t) { y.set(x, o); o += x.length; } return y; };
onmessage = ({ data: { id, x, rate, titel, teil, leer, kopf, kbit } }) => {
  try {
    if (kopf) { postMessage({ id, blob: schild(kopf) }); return; }
    if (leer) { const b = bilder(verbinde(presse(new Int16Array(N * 40), rate, 128))).slice(12, 32), y = verbinde(b); postMessage({ id, blob: { b: y, n: b.length } }, [y.buffer]); return; }
    if (teil) { const b = bilder(verbinde(presse(x, rate, 128))), y = verbinde(b); postMessage({ id, blob: { b: y, n: b.length } }, [y.buffer]); return; }
    postMessage({ id, blob: new Blob([schild(titel || 'Wortlaut'), ...presse(x, rate, kbit || 192)], { type: 'audio/mpeg' }) });
  } catch (f) { postMessage({ id, fehler: String(f) }); }
};
