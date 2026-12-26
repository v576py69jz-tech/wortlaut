/* Sprechen mit Qwen3-TTS 0.6B Base (Qwen, Apache 2.0). Den Rechenkern hat fusor in WebAssembly übersetzt
   (github.com/fusor-rs/qwen3-tts-wasm, MIT). Er rechnet auf dem Prozessor, ohne Server.
   Qwen ahmt eine Stimme nach: Es bekommt 3 bis 20 Sekunden Ton als Vorbild und spricht damit jeden Text,
   Bild für Bild zu je 80 Millisekunden. */
import { DATEIEN, RELAXED, hole, qOrdner, Q_WO, NetzFehler } from './laden.js?v=20261226-202059';

const RATE = 24000, BILD = 1920, SCHUB = 4 << 20;
export const SPRACHEN = { de: 'german', en: 'english', fr: 'french', es: 'spanish', it: 'italian', pt: 'portuguese', ru: 'russian', ja: 'japanese', ko: 'korean', zh: 'chinese' };
const art = e => { try { return JSON.parse(String(e?.message ?? e)).kind; } catch { return null; } }, sagt = (e, kern) => { try { return JSON.parse(String(e?.message ?? e)).message; } catch { const p = kern?.last_panic?.(); return String(e?.message ?? e) + (p ? ' (' + p + ')' : ''); } };

export class Qwen {
  constructor(kerne) { this.kerne = kerne; }
  async lade(melde, signal) {
    if (this.bereit) return; const plan = await hole(DATEIEN.qPlan, undefined, signal), text = new TextDecoder().decode(plan); await this.#start(text, signal); await this.#gewichte(JSON.parse(text), melde, signal); this.bereit = true;
  }
  /* Den passenden Rechenkern starten: mit mehreren Kernen, wenn der Browser sie freigibt, sonst mit einem */
  async #start(plan, signal) {
    if (this.kern) { this.rt = new this.kern.Runtime(plan); return; } let letzter;
    for (const mehrere of this.kerne > 1 ? [true, false] : [false]) {
      /* Reicht der Platz nicht für die volle Reservierung (iPhone, iPad), wird eine kleinere versucht */
      const name = (mehrere ? 'web-threaded' : 'web-single') + RELAXED, code = new TextDecoder().decode(await hole(DATEIEN[mehrere ? 'qMehrere' : 'qEiner'], undefined, signal)).replace(/from\s*['"]\.\/snippets\/[^'"]+['"]/, `from '${new URL('../fremd/qwen/thread-host.js', import.meta.url).href}'`), modul = await WebAssembly.compile(await hole(DATEIEN[name], undefined, signal));
      for (const seiten of mehrere ? [65536, 40960, 32768, 26624] : [0]) {
        try {
          const kern = await import(URL.createObjectURL(new Blob([code], { type: 'text/javascript' }))); await kern.default({ module_or_path: modul, ...(seiten ? { memory: new WebAssembly.Memory({ initial: 27, maximum: seiten, shared: true }) } : {}) }); if (mehrere) await kern.initThreadPool(this.kerne);
          this.kern = kern; this.bau = name; this.faeden = mehrere ? this.kerne : 1; this.rt = new kern.Runtime(plan); return;
        } catch (e) { letzter = e; console.warn('Qwen startet nicht mit', name, seiten, e); }
      }
    } throw letzter;
  }
  /* Die Gewichte strömen direkt in den Rechenkern und nebenbei auf die Platte. Reißt die Leitung ab, geht es an derselben Stelle weiter. */
  async #gewichte(plan, melde, signal) {
    const ordner = await qOrdner(true), liegt = async t => { try { const f = await (await ordner.getFileHandle(t.blake3)).getFile(); return f.size === t.bytes ? f : null; } catch { return null; } }, teile = []; for (const [nr, t] of plan.parts.entries()) teile.push({ ...t, nr, da: ordner && !!await liegt(t) });
    const alles = teile.reduce((s, t) => s + (t.da ? 0 : t.bytes), 0); let da = 0;
    /* Wird der Platz knapp, räumt mancher Browser alles von dieser Seite weg, auch Stücke und Stimmen. Dann bleibt Qwen nur im Arbeitsspeicher. */
    let lege = !!ordner; if (alles && lege) try { const { quota, usage } = await navigator.storage.estimate(); if (quota - usage < alles + 4e8) lege = false; } catch {}
    const sag = n => { da += n; melde(da, alles); }; melde(0, alles);
    const schlange = teile.sort((a, b) => b.da - a.da), bahn = async () => { for (let t = schlange.shift(); t; t = schlange.shift()) { if (signal?.aborted) throw new DOMException('', 'AbortError'); await this.#teil(t, ordner, liegt, sag, signal, lege); } };
    try { await Promise.all([bahn(), bahn(), bahn()]); } catch (e) { this.rt = null; if (e.name === 'AbortError' || e instanceof NetzFehler) throw e; throw Object.assign(new Error(sagt(e, this.kern)), { name: 'QwenFehler' }); }
    /* Reste früherer Fassungen wegräumen */
    if (ordner) try { const gut = new Set(plan.parts.map(t => t.blake3)); for await (const n of ordner.keys()) if (!gut.has(n)) await ordner.removeEntry(n); } catch {}
  }
  async #teil(t, ordner, liegt, sag, signal, lege) {
    if (t.da) { const f = await liegt(t); try { if (f) { await this.#schiebe(t.nr, f.stream()); this.rt.end_part(t.nr); return; } } catch (e) { if (art(e) !== 'integrity') throw e; await ordner.removeEntry(t.blake3).catch(() => {}); this.rt.restart_part(t.nr); } }
    for (let mal = 0; ; mal++) {
      let platte = null, ab = 0, versuche = 0; if (lege) try { platte = await (await ordner.getFileHandle(t.blake3, { create: true })).createSyncAccessHandle(); platte.truncate(0); } catch { platte = null; }
      try {
        while (ab < t.bytes) {
          const vor = ab; try {
            const a = await fetch(Q_WO + t.file, { headers: ab ? { Range: `bytes=${ab}-` } : {}, signal, credentials: 'omit', cache: 'no-store' }); if (!a.ok || ab && a.status !== 206) throw new NetzFehler('Antwort ' + a.status, a.status);
            await this.#schiebe(t.nr, a.body, b => { if (platte) try { platte.write(b, { at: ab }); } catch { try { platte.close(); } catch {} platte = null; ordner.removeEntry(t.blake3).catch(() => {}); } ab += b.length; sag(t.da ? 0 : b.length); }); if (ab < t.bytes) throw new NetzFehler('Verbindung abgebrochen');
          } catch (e) { if (signal?.aborted || art(e)) throw e; if (ab > vor) versuche = 0; if (++versuche > 6) throw e instanceof NetzFehler ? e : new NetzFehler(e.message); await new Promise(r => setTimeout(r, 400 * 2 ** versuche)); }
        }
        try { platte?.flush(); } catch {} this.rt.end_part(t.nr); return;
      } catch (e) { if (platte) { try { platte.truncate(0); } catch {} } if (art(e) !== 'integrity' || mal) throw e; this.rt.restart_part(t.nr); if (!t.da) sag(-ab); }
      finally { try { platte?.close(); } catch {} }
    }
  }
  async #schiebe(nr, strom, danach) {
    const l = strom.getReader(); let lose = [], n = 0; const los = () => { if (!n) return; let b = lose[0]; if (lose.length > 1) { b = new Uint8Array(n); let o = 0; for (const x of lose) { b.set(x, o); o += x.length; } } lose = []; n = 0; this.rt.write_part(nr, b); danach?.(b); };
    try { for (;;) { const { done, value } = await l.read(); if (done) break; lose.push(value); n += value.length; if (n >= SCHUB) los(); } } finally { try { los(); } catch (e) { if (art(e)) throw e; } }
  }

  /* stimme: { x: Int16Array mit 24 kHz, text: was darin gesagt wird (oder leer) }. Ohne Text zählt nur der Klang der Stimme:
     Gemessen genauso ähnlich, rechnet schneller, und niemand muss die Aufnahme abtippen. */
  async sprich(text, { stimme, sprache = 'de', zufall }, melde, pruefeAbbruch) {
    const satz = fuerQwen(text), erwartet = Math.max(.8, satz.replace(/[^\p{L}\p{N}]/gu, '').length / 13), grenze = Math.ceil((erwartet * 2.4 + 2.5) * RATE / BILD); /* Qwen will 3 bis 20 Sekunden hören */
    const l = Math.min(stimme.x.length, 19.8 * RATE), muster = Float32Array.from({ length: Math.max(l, 3.2 * RATE) }, (_, i) => stimme.x[i % l] / 32768); let bestes = null;
    for (let mal = 0; mal < 3; mal++) {
      const keim = Math.floor(zufall.u() * 2 ** 31), stuecke = []; let bilder = 0, naehe = null;
      try {
        this.rt.start(JSON.stringify({ text: satz, language: SPRACHEN[sprache] || 'german', reference_text: stimme.text || '', seed: keim, max_frames: Math.min(1200, grenze) }), muster);
        for (;;) { await pruefeAbbruch(); const p = JSON.parse(this.rt.step()), x = this.rt.speech(); if (x.length) stuecke.push(x); bilder = p.frames; melde(Math.min(.98, bilder * BILD / RATE / erwartet)); if (p.done) { naehe = p.similarity; break; } }
      } catch (e) { try { this.rt.cancel(); } catch {} if (e?.name === 'AbortError' || !e?.message) throw e; throw Object.assign(new Error(sagt(e, this.kern)), { name: 'QwenFehler' }); }
      const pcm = new Float32Array(stuecke.reduce((s, x) => s + x.length, 0)); let o = 0; for (const x of stuecke) { pcm.set(x, o); o += x.length; }
      /* Nicht zum Ende gefunden, viel zu kurz oder fremde Stimme: noch einmal mit anderem Zufall */
      const sek = pcm.length / RATE, schlecht = (bilder >= grenze ? 2 : 0) + (sek < erwartet * .35 ? 2 : 0) + (naehe != null && naehe < .55 && sek > 1.5 ? 1 : 0), erg = { pcm, rate: RATE, dauer: sek, naehe, schlecht, mal }; if (!bestes || schlecht < bestes.schlecht) bestes = erg; if (!schlecht) break;
    }
    this.notiz = { naehe: bestes.naehe, mal: bestes.mal, schlecht: bestes.schlecht }; return bestes;
  }
}
/* Laute, die Supertonic als Zeichen kennt, schreibt man Qwen einfach hin */
export const fuerQwen = t => { const s = t.replace(/\uE001|<laugh>/g, ' Haha! ').replace(/\uE002|<sigh>/g, ' Hach … ').replace(/\uE003|<breath>/g, ' ').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim(); return /[.!?…:;,"“”»«)]$/.test(s) ? s : s + '.'; };
