/* Aufnahmen, eigene Stimmen, Hörproben und Stücke, alles nur in diesem Browser (IndexedDB) */
let db;
const LAGER = ['stimmen', 'aufnahmen', 'proben', 'toene', 'stuecke', 'zeilen'];
const auf = () => db ||= new Promise((ja, nein) => {
  const r = indexedDB.open('wortlaut', 2);
  r.onupgradeneeded = e => { const d = r.result; if (e.oldVersion === 1) d.deleteObjectStore('proben'); for (const s of LAGER) if (!d.objectStoreNames.contains(s)) d.createObjectStore(s, { keyPath: 'id' }); };
  r.onsuccess = () => { const d = r.result; d.onclose = () => { db = null; }; d.onversionchange = () => { d.close(); db = null; }; ja(d); }; r.onerror = () => { db = null; nein(r.error); };
});
/* Safari und Chrome kappen die Verbindung manchmal, wenn die Seite im Hintergrund war. Dann neu öffnen. */
async function mit(lager, art, tu, nochmal = true) {
  try {
    const d = await auf();
    return await new Promise((ja, nein) => { const t = d.transaction(lager, art), r = tu(t.objectStore(lager)); t.oncomplete = () => ja(r?.result); t.onerror = t.onabort = () => nein(t.error || new Error('Speichern ging nicht')); });
  } catch (e) { if (!nochmal || e?.name === 'QuotaExceededError') throw e; db = null; await new Promise(r => setTimeout(r, 150)); return mit(lager, art, tu, false); }
}
export const alle = async l => (await mit(l, 'readonly', s => s.getAll())).sort((a, b) => (b.angelegt || 0) - (a.angelegt || 0));
export const eins = (l, id) => mit(l, 'readonly', s => s.get(id));
export const lege = (l, x) => mit(l, 'readwrite', s => s.put(x));
export const weg = (l, id) => mit(l, 'readwrite', s => s.delete(id));
/* Nur die Schlüssel, die so beginnen. Die Töne selbst bleiben dabei auf der Platte. */
export const schluessel = (l, anfang) => mit(l, 'readonly', s => s.getAllKeys(IDBKeyRange.bound(anfang, anfang + '\uffff')));
export const wegMit = (l, ids) => mit(l, 'readwrite', s => { for (const i of ids) s.delete(i); });
export const leere = l => mit(l, 'readwrite', s => s.clear());

/* Kleinkram: Text, Einstellungen, Rollenbesetzung */
const K = 'wortlaut';
export const VORGABE = { tempo: 1, pauseSatz: .3, pauseAbsatz: .7, qualitaet: 'normal', sprache: 'auto', aussprache: '', leben: 1, regie: 1, schritte: 0, ziel: -18, kette: null, ausdruckE: 0 };
export function merke() {
  let m = {}; try { m = JSON.parse(localStorage.getItem(K)) || {}; } catch {} const rollen = {}; for (const [n, w] of Object.entries(m.rollen || {})) rollen[n] = typeof w === 'string' ? { id: w } : w;
  return { text: m.text || '', stimme: m.stimme || 'F1', rollen, modus: m.modus === 'erweitert' ? 'erweitert' : 'auto', modell: m.modell === 'leicht' ? 'leicht' : 'qwen', guete: m.guete === 'schnell' ? 'schnell' : '', farbe: m.farbe || 'petrol', leiste: m.leiste, licht: ['hell', 'dunkel'].includes(m.licht) ? m.licht : '', takt: m.takt || 0, wurf: m.wurf || 0, ansicht: m.ansicht === 'abschnitte' ? 'abschnitte' : 'text', stellen: m.stellen || {}, vorlagen: m.vorlagen || [], kbit: m.kbit || 192, e: { ...VORGABE, ...m.e } };
}
export function sichere(z) { try { localStorage.setItem(K, JSON.stringify({ text: z.text, stimme: z.stimme, rollen: z.rollen, modus: z.modus, modell: z.modell, guete: z.guete, farbe: z.farbe, licht: z.licht, leiste: z.leiste, takt: z.takt, wurf: z.wurf, ansicht: z.ansicht, stellen: z.stellen, vorlagen: z.vorlagen, kbit: z.kbit, e: z.e })); } catch {} }
