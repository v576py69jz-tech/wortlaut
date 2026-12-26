/* Packt Dateien ohne Verkleinern in ein ZIP, MP3 ist schon klein */
const TAFEL = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c; } return t; })();
/* dateien: [{ name, teile: [Uint8Array, …] }] → Liste von Stücken für einen Blob */
export function packe(dateien, wann = new Date()) {
  const aus = [], mitte = [], enc = new TextEncoder(), zeit = wann.getHours() << 11 | wann.getMinutes() << 5 | wann.getSeconds() >> 1, tag = Math.max(0, wann.getFullYear() - 1980) << 9 | wann.getMonth() + 1 << 5 | wann.getDate(); let wo = 0;
  for (const d of dateien) {
    const name = enc.encode(d.name); let c = 0xFFFFFFFF, n = 0; for (const t of d.teile) { for (let i = 0; i < t.length; i++) c = TAFEL[(c ^ t[i]) & 255] ^ (c >>> 8); n += t.length; } c = (c ^ 0xFFFFFFFF) >>> 0;
    const k = new DataView(new ArrayBuffer(30)), z = new DataView(new ArrayBuffer(46)); k.setUint32(0, 0x04034b50, true); z.setUint32(0, 0x02014b50, true); z.setUint16(4, 20, true);
    for (const [v, o] of [[k, 4], [z, 6]]) { v.setUint16(o, 20, true); v.setUint16(o + 2, 0x0800, true); v.setUint16(o + 6, zeit, true); v.setUint16(o + 8, tag, true); v.setUint32(o + 10, c, true); v.setUint32(o + 14, n, true); v.setUint32(o + 18, n, true); v.setUint16(o + 22, name.length, true); }
    z.setUint32(42, wo, true); aus.push(new Uint8Array(k.buffer), name, ...d.teile); mitte.push(new Uint8Array(z.buffer), name); wo += 30 + name.length + n;
  }
  const lang = mitte.reduce((s, x) => s + x.length, 0), e = new DataView(new ArrayBuffer(22)); e.setUint32(0, 0x06054b50, true); e.setUint16(8, dateien.length, true); e.setUint16(10, dateien.length, true); e.setUint32(12, lang, true); e.setUint32(16, wo, true); return [...aus, ...mitte, new Uint8Array(e.buffer)];
}
