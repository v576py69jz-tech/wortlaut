/* Hörbuchsprecher von LibriVox: alle Aufnahmen sind gemeinfrei. Holt ein kurzes Stück mitten aus einem Kapitel. */
const IA = 'https://archive.org/';
export const kapitel = async id => (await (await fetch(`${IA}metadata/${id}/files`)).json()).result.filter(f => /\.mp3$/.test(f.name) && !/_64kb/.test(f.name)).map(f => ({ name: f.name, bytes: Number(f.size), sek: String(f.length).split(':').reduce((a, b) => a * 60 + Number(b), 0) })).filter(f => f.sek > 0).sort((a, b) => a.name < b.name ? -1 : 1);
export async function stueck(id, name, von, laenge = 200000, rate = 24000) { const a = await fetch(`${IA}download/${id}/${encodeURIComponent(name)}`, { headers: { Range: `bytes=${von}-${von + laenge - 1}` }, credentials: 'omit' }); if (a.status !== 206) throw new Error('Antwort ' + a.status); return (await new OfflineAudioContext(1, 1, rate).decodeAudioData(await a.arrayBuffer())).getChannelData(0); }
/* Schneidet an Sprechpausen: beginnt nach einer Pause, endet vor einer, und liegt zwischen min und max Sekunden */
export function satzweise(x, rate, min = 6, max = 12) {
  const n = Math.round(rate * .02), l = []; for (let p = 0; p + n <= x.length; p += n) { let e = 0; for (let i = 0; i < n; i++) e += x[p + i] ** 2; l.push(10 * Math.log10(e / n + 1e-10)); }
  const s = [...l].sort((a, b) => a - b), grenze = s[Math.floor(.92 * s.length)] - 26, pausen = []; for (let i = 0, a = -1; i <= l.length; i++) { if (i < l.length && l[i] < grenze) { if (a < 0) a = i; } else if (a >= 0) { if (i - a >= 12) pausen.push([a, i]); a = -1; } }
  let best = null; for (let i = 0; i < pausen.length; i++) for (let j = i + 1; j < pausen.length; j++) { const d = (pausen[j][0] - pausen[i][1]) * .02; if (d < min || d > max) continue; const w = Math.min(20, pausen[i][1] - pausen[i][0]) + Math.min(20, pausen[j][1] - pausen[j][0]) - Math.abs(d - (min + max) / 2); if (!best || w > best.w) best = { w, a: pausen[i][1], b: pausen[j][0] }; }
  return best ? { von: Math.max(0, best.a - 3) * n, bis: Math.min(l.length, best.b + 5) * n } : null;
}
