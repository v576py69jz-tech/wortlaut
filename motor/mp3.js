/* Macht aus der Aufnahme eine MP3 (160 kbit/s, mono) und schreibt hinein, dass die Stimme künstlich ist */
importScripts('../fremd/lame.min.js');
function schild(titel) {
  const u16 = s => { const b = new Uint8Array(2 + s.length * 2); b[0] = 255; b[1] = 254; for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); b[2 + i * 2] = c & 255; b[3 + i * 2] = c >> 8; } return b; };
  const teil = (id, daten) => { const k = new Uint8Array(10 + daten.length); for (let i = 0; i < 4; i++) k[i] = id.charCodeAt(i); new DataView(k.buffer).setUint32(4, daten.length); k.set(daten, 10); return k; };
  const text = s => { const t = u16(s), d = new Uint8Array(1 + t.length); d[0] = 1; d.set(t, 1); return d; };
  const kommentar = s => { const t = u16(s), d = new Uint8Array(1 + 3 + 4 + t.length); d[0] = 1; d.set([100, 101, 117, 255, 254, 0, 0], 1); d.set(t, 8); return d; };
  const t = [teil('TIT2', text(titel)), teil('TSSE', text('Wortlaut')), teil('COMM', kommentar('Mit KI erzeugte Stimme, erstellt mit Wortlaut'))], n = t.reduce((s, x) => s + x.length, 0), k = new Uint8Array(10 + n);
  k.set([73, 68, 51, 3, 0, 0, n >> 21 & 127, n >> 14 & 127, n >> 7 & 127, n & 127]); let o = 10; for (const x of t) { k.set(x, o); o += x.length; } return k;
}
onmessage = ({ data: { id, x, rate, titel } }) => {
  try {
    const e = new lamejs.Mp3Encoder(1, rate, 160), aus = [schild(titel || 'Wortlaut')], N = 1152;
    for (let i = 0; i < x.length; i += N) { const b = e.encodeBuffer(x.subarray(i, i + N)); if (b.length) aus.push(new Uint8Array(b)); }
    const s = e.flush(); if (s.length) aus.push(new Uint8Array(s)); postMessage({ id, blob: new Blob(aus, { type: 'audio/mpeg' }) });
  } catch (f) { postMessage({ id, fehler: String(f) }); }
};
