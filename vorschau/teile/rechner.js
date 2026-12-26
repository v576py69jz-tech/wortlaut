/* Startet die Rechenarbeiter so, dass sie selbst nichts mehr nachladen müssen.
   Die Freigabe für mehrere Kerne kommt bei Wortlaut über den Service Worker, weil GitHub Pages die nötigen Kopfzeilen nicht schickt.
   Safari lässt einen Arbeiter aber manchmal am Service Worker vorbei laden und lehnt dann wortlos ab, was er nachlädt.
   Deshalb holt die Seite alle Bausteine und gibt sie den Arbeitern fertig verpackt mit. */
import { RAYON_ERROR, RAYON_INIT, RAYON_READY } from '../../fremd/qwen/protocol.js';
export { SPAWN_COMPUTE } from '../../fremd/qwen/protocol.js';

const kisten = new Map(), IMPORT = /^(import\b[^'";\n]*?from\s*|import\s*|importScripts\()(['"])(\.[^'"]+)\2/gm;
/* Ein Baustein samt allem, was er einbindet, als Adresse im Arbeitsspeicher. selbst: Er darf seine eigene Adresse kennen, weil er damit Helfer startet */
export function packe(url, selbst) {
  const u = new URL(url, import.meta.url).href;
  if (!kisten.has(u)) {
    const k = (async () => {
      const a = await fetch(u); if (!a.ok) throw new Error('Baustein fehlt: ' + u); let t = await a.text(); const teile = [...t.matchAll(IMPORT)], wo = await Promise.all(teile.map(m => packe(new URL(m[3], u)))); let n = 0;
      t = t.replace(IMPORT, (_, vor, q) => vor + q + wo[n++] + q); if (!selbst) t = t.replaceAll('import.meta.url', JSON.stringify(u)); return URL.createObjectURL(new Blob([t], { type: 'text/javascript' }));
    })(); kisten.set(u, k); k.catch(() => kisten.delete(u));
  }
  return kisten.get(u);
}
/* Einen Arbeiter starten. Geht das Verpacken nicht, lädt er seine Bausteine wie üblich selbst */
export async function neuerArbeiter(url, felder, art = 'module') {
  let start = new URL(url, import.meta.url).href; const f = { ...felder };
  try { const [a, ort, helfer] = await Promise.all([packe(url), f.motor && f.motor !== 'qwen' && packe('../../fremd/ort/ort-wasm-simd-threaded.mjs', true), f.motor === 'qwen' && packe('../../fremd/qwen/thread-host.js', true)]); start = a; if (ort) f.ort = ort; if (helfer) f.helfer = helfer; } catch (e) { console.warn('Arbeiter lädt selbst nach:', e); }
  return new Worker(start, { ...(art === 'module' ? { type: art } : {}), name: 'wortlaut?' + new URLSearchParams(f) });
}

/* Die Rechenhelfer von Qwen. Der Hauptteil der Seite startet sie und kann sie deshalb jederzeit beenden. Nach compute.js aus fusor-ai (MIT), aber mit Zeitgrenze */
const GEDULD = 20000;
export class Helferkreis {
  #alle = []; #kaputt;
  constructor(kaputt) { this.#kaputt = kaputt; }
  async starte({ url, count, module, memory, receiver, mainJS, port }) {
    try { await Promise.all(Array.from({ length: count }, (_, i) => this.#einer(i, url, { module, memory, receiver, mainJS }))); port.postMessage({ ready: true }); }
    catch (e) { this.beende(); port.postMessage({ ready: false, error: String(e?.message ?? e) }); }
  }
  beende() { for (const w of this.#alle) w.terminate(); this.#alle = []; }
  #einer(i, url, start) {
    const w = new Worker(url, { type: 'module', name: 'wortlaut-helfer-' + i }); this.#alle.push(w);
    return new Promise((ja, nein) => {
      let da = false; const uhr = setTimeout(() => nein(new Error('Helfer antwortet nicht')), GEDULD), weg = t => { clearTimeout(uhr); nein(new Error(t)); };
      w.onmessage = ({ data }) => { if (data?.type === RAYON_READY) { da = true; clearTimeout(uhr); ja(); } if (data?.type === RAYON_ERROR) weg(data.message); };
      w.onerror = e => { e.preventDefault?.(); if (da) this.#kaputt('Helfer abgestürzt' + (e.message ? ': ' + e.message : '')); else weg(e.message || 'Helfer nicht geladen'); };
      w.postMessage({ type: RAYON_INIT, ...start });
    });
  }
}
