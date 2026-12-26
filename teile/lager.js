/* Aufnahmen, eigene Stimmen und Hörproben, alles nur in diesem Browser (IndexedDB) */
let db;
const auf = () => db ||= new Promise((ja, nein) => {
  const r = indexedDB.open('wortlaut', 1);
  r.onupgradeneeded = () => { for (const s of ['stimmen', 'aufnahmen', 'proben', 'toene']) r.result.createObjectStore(s, { keyPath: 'id' }); };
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

/* Kleinkram: Text, Einstellungen, Rollenbesetzung */
const K = 'wortlaut';
export const VORGABE = { tempo: 1, pauseSatz: .3, pauseAbsatz: .7, qualitaet: 'normal', ausdruck: .4, sprache: 'de', aussprache: '', gleich: false };
export function merke() { let m = {}; try { m = JSON.parse(localStorage.getItem(K)) || {}; } catch {} return { text: m.text || '', stimme: m.stimme || 'F1', rollen: m.rollen || {}, e: { ...VORGABE, ...m.e } }; }
export function sichere(z) { try { localStorage.setItem(K, JSON.stringify({ text: z.text, stimme: z.stimme, rollen: z.rollen, e: z.e })); } catch {} }
