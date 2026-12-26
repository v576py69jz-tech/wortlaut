/* Wiederholbarer Zufall: gleicher Startwert, gleiche Betonung */
export function zufall(start) {
  let a = start >>> 0, rest = null;
  const u = () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const normal = () => { if (rest !== null) { const r = rest; rest = null; return r; } const r = Math.sqrt(-2 * Math.log(Math.max(1e-12, u()))), w = 2 * Math.PI * u(); rest = r * Math.sin(w); return r * Math.cos(w); };
  return { u, normal };
}
