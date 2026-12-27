/* Sprechen mit Qwen3-TTS 0.6B Base (Qwen, Apache 2.0). Den Rechenkern hat fusor in WebAssembly übersetzt
   (github.com/fusor-rs/qwen3-tts-wasm, MIT). Er rechnet auf dem Prozessor, ohne Server.
   Qwen ahmt eine Stimme nach: Es bekommt 3 bis 20 Sekunden Ton als Vorbild und spricht damit jeden Text,
   Bild für Bild zu je 80 Millisekunden. */
import { DATEIEN, RELAXED, hole, qOrdner, Q_WO, NetzFehler } from './laden.js?v=20261227-123423';

const RATE = 24000, BILD = 1920, SCHUB = 4 << 20, HAPPEN = 8 << 20;
/* Der Rechenkern hält von Haus aus Platz für 164 Sekunden am Stück frei, das sind 470 MB. Wortlaut spricht Satz für Satz,
   40 Sekunden reichen dafür immer. Deshalb wird vor dem Start genau diese eine Zahl im Rechenkern von 2048 auf 512 gestellt.
   Sie steht je Fassung an einer festen Stelle, die Datei selbst ist über ihre Prüfsumme festgelegt. */
const REIHEN = 512, VOLL = 2048, STELLE = { 'web-threaded-relaxed': 3340878, 'web-threaded': 3247118, 'web-single-relaxed': 3322311, 'web-single': 3230998 };
/* So viel Speicher wird höchstens vorgemerkt, in Seiten zu 64 KB. Gibt das Gerät die volle Menge nicht her, eine kleinere */
const SEITEN = [65536, 40960, 32768, 26624];
export function verkleinere(b, name) { const p = STELLE[name]; if (!p || b[p] !== 0x41 || b[p + 1] !== 0x80 || b[p + 2] !== 0x10 || b[p + 3] !== 0x10) return VOLL; b[p + 2] = 4; return REIHEN; }
export const SPRACHEN = { de: 'german', en: 'english', fr: 'french', es: 'spanish', it: 'italian', pt: 'portuguese', ru: 'russian', ja: 'japanese', ko: 'korean', zh: 'chinese' };
const art = e => { try { return JSON.parse(String(e?.message ?? e)).kind; } catch { return null; } }, sagt = (e, kern) => { try { return JSON.parse(String(e?.message ?? e)).message; } catch { const p = kern?.last_panic?.(); return String(e?.message ?? e) + (p ? ' (' + p + ')' : ''); } };

export class Qwen {
  /* sparsam: iPhone und iPad, dort darf eine Seite nur wenig Speicher belegen. helfer: Adresse des verpackten Helferprogramms.
     Nur zum Prüfen: voll nimmt den unveränderten Rechenkern, schlicht den, den Safari bekommt */
  constructor(kerne, sparsam, { helfer, voll, schlicht } = {}) { this.kerne = kerne; this.sparsam = sparsam; this.helfer = helfer; this.voll = voll; this.art = schlicht ? '' : RELAXED; }
  #miss(was) { this.verlauf.push(was + ' ' + Math.round(this.speicher / 1e6)); }
  get speicher() { return this.raum?.buffer.byteLength || 0; }
  async lade(melde, signal) {
    if (this.bereit) return; const plan = await hole(DATEIEN.qPlan, undefined, signal), text = new TextDecoder().decode(plan); this.verlauf = []; await this.#start(text, signal); this.#miss('Rahmen'); await this.#gewichte(JSON.parse(text), melde, signal); this.#miss('Gewichte'); this.bereit = true;
  }
  /* Den passenden Rechenkern starten: mit mehreren Kernen, wenn der Browser sie freigibt, sonst mit einem.
     Klappt es nicht gleich, wird es sparsamer versucht: weniger Speicher vormerken, dann zwei Helfer, dann ganz ohne */
  async #start(plan, signal) {
    if (this.kern) { this.rt = new this.kern.Runtime(plan); return; } let letzter;
    /* Auf iPhone und iPad nicht auf die Fassung für einen Kern ausweichen, die bräuchte beim Laden doppelt so viel Speicher */
    for (const mehrere of this.kerne > 1 ? this.sparsam ? [true] : [true, false] : [false]) {
      const name = (mehrere ? 'web-threaded' : 'web-single') + this.art, code = new TextDecoder().decode(await hole(DATEIEN[mehrere ? 'qMehrere' : 'qEiner'], undefined, signal)).replace(/from\s*['"]\.\/snippets\/[^'"]+['"]/, `from '${this.helfer || new URL('../fremd/qwen/thread-host.js', import.meta.url).href}'`), roh = await hole(DATEIEN[name], undefined, signal), reihen = this.voll ? VOLL : verkleinere(roh, name), modul = await WebAssembly.compile(roh);
      let faeden = mehrere ? this.kerne : 1, g = 0, pannen = 0;
      for (;;) {
        let anHelfern = false; if (signal?.aborted) throw new DOMException('', 'AbortError');
        try {
          const kern = await import(URL.createObjectURL(new Blob([code], { type: 'text/javascript' }))), aus = await kern.default({ module_or_path: modul, ...(mehrere ? { memory: new WebAssembly.Memory({ initial: 27, maximum: SEITEN[g], shared: true }) } : {}) });
          if (mehrere && faeden) { anHelfern = true; await kern.initThreadPool(faeden); anHelfern = false; }
          this.rt = new kern.Runtime(plan); this.kern = kern; this.raum = aus.memory; this.reihen = reihen; this.bau = name; this.faeden = faeden || 1; this.pannen = pannen; return;
        } catch (e) {
          letzter = e; console.warn('Qwen startet nicht mit', name, SEITEN[g], faeden, e); if (!mehrere) break;
          if (anHelfern) { pannen++; g = SEITEN.length - 1; faeden = pannen === 1 ? faeden : pannen === 2 && faeden > 2 ? 2 : 0; await new Promise(r => setTimeout(r, 400)); } else if (++g >= SEITEN.length) break;
        }
      }
    } throw Object.assign(new Error(sagt(letzter)), { name: 'StartFehler' });
  }
  /* Die Gewichte strömen direkt in den Rechenkern und nebenbei auf die Platte. Reißt die Leitung ab, geht es an derselben Stelle weiter. */
  async #gewichte(plan, melde, signal) {
    const ordner = await qOrdner(true), liegt = async t => { try { const f = await (await ordner.getFileHandle(t.blake3)).getFile(); return f.size === t.bytes ? f : null; } catch { return null; } }, teile = []; for (const [nr, t] of plan.parts.entries()) teile.push({ ...t, nr, da: ordner && !!await liegt(t) });
    const alles = teile.reduce((s, t) => s + (t.da ? 0 : t.bytes), 0); let da = 0;
    /* Wird der Platz knapp, räumt mancher Browser alles von dieser Seite weg, auch Stücke und Stimmen. Dann bleibt Qwen nur im Arbeitsspeicher. */
    let lege = !!ordner; if (alles && lege) try { const { quota, usage } = await navigator.storage.estimate(); if (quota - usage < alles + 4e8) lege = false; } catch {}
    const sag = n => { da += n; melde(da, alles); }; melde(0, alles);
    const schlange = teile.sort((a, b) => b.da - a.da), bahn = async () => { for (let t = schlange.shift(); t; t = schlange.shift()) { if (signal?.aborted) throw new DOMException('', 'AbortError'); await this.#teil(t, ordner, liegt, sag, signal, lege); } };
    try { await Promise.all(this.sparsam ? [bahn(), bahn()] : [bahn(), bahn(), bahn()]); } catch (e) { this.rt = null; if (e.name === 'AbortError' || e instanceof NetzFehler) throw e; throw Object.assign(new Error(sagt(e, this.kern)), { name: 'QwenFehler' }); }
    /* Reste früherer Fassungen wegräumen */
    if (ordner) try { const gut = new Set(plan.parts.map(t => t.blake3)); for await (const n of ordner.keys()) if (!gut.has(n)) await ordner.removeEntry(n); } catch {}
  }
  /* Schon gespeicherte Teile in kleinen Happen lesen, immer in denselben Puffer. Ein Datenstrom liest in Safari alles auf einmal ein, das sprengt auf dem iPhone den Speicher. */
  async #lies(t, f, ordner, signal) {
    const halt = () => { if (signal?.aborted) throw new DOMException('', 'AbortError'); }; let platte = null; try { platte = await (await ordner.getFileHandle(t.blake3)).createSyncAccessHandle(); } catch {}
    try {
      if (platte) { const b = this.puffer ||= new Uint8Array(SCHUB); for (let ab = 0; ab < t.bytes;) { const n = platte.read(b, { at: ab }); if (!n) throw new NetzFehler('Gespeicherte Datei ist unvollständig'); this.rt.write_part(t.nr, b.subarray(0, n)); ab += n; await 0; halt(); } }
      else for (let ab = 0; ab < t.bytes; ab += SCHUB) { this.rt.write_part(t.nr, new Uint8Array(await f.slice(ab, Math.min(t.bytes, ab + SCHUB)).arrayBuffer())); halt(); }
    } finally { try { platte?.close(); } catch {} }
  }
  async #teil(t, ordner, liegt, sag, signal, lege) {
    if (t.da) { const f = await liegt(t); try { if (f) { await this.#lies(t, f, ordner, signal); this.rt.end_part(t.nr); return; } } catch (e) { if (art(e) !== 'integrity') throw e; await ordner.removeEntry(t.blake3).catch(() => {}); this.rt.restart_part(t.nr); } }
    for (let mal = 0; ; mal++) {
      let platte = null, ab = 0, versuche = 0; if (lege) try { platte = await (await ordner.getFileHandle(t.blake3, { create: true })).createSyncAccessHandle(); platte.truncate(0); } catch { platte = null; }
      try {
        while (ab < t.bytes) {
          const vor = ab; try {
            const a = await fetch(Q_WO + t.file, { headers: { Range: `bytes=${ab}-${Math.min(t.bytes, ab + HAPPEN) - 1}` }, signal, credentials: 'omit', cache: 'no-store' }); if (!a.ok || ab && a.status !== 206) throw new NetzFehler('Antwort ' + a.status, a.status);
            await this.#schiebe(t.nr, a.body, b => { if (platte) try { platte.write(b, { at: ab }); } catch { try { platte.close(); } catch {} platte = null; ordner.removeEntry(t.blake3).catch(() => {}); } ab += b.length; sag(t.da ? 0 : b.length); }); if (ab < t.bytes && ab < vor + HAPPEN) throw new NetzFehler('Verbindung abgebrochen'); versuche = 0;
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
    const satz = fuerQwen(text), erwartet = Math.max(.8, satz.replace(/[^\p{L}\p{N}]/gu, '').length / 13), l = Math.min(stimme.x.length, 19.8 * RATE), grenze = Math.min(1200, (this.reihen || VOLL) - 12 - (stimme.text ? Math.ceil(l / BILD) : 0), Math.ceil((erwartet * 2.4 + 2.5) * RATE / BILD)); /* Qwen will 3 bis 20 Sekunden hören */
    const muster = Float32Array.from({ length: Math.max(l, 3.2 * RATE) }, (_, i) => stimme.x[i % l] / 32768); let bestes = null;
    for (let mal = 0; mal < 3; mal++) {
      const keim = Math.floor(zufall.u() * 2 ** 31), stuecke = []; let bilder = 0, naehe = null;
      try {
        this.rt.start(JSON.stringify({ text: satz, language: SPRACHEN[sprache] || 'german', reference_text: stimme.text || '', seed: keim, max_frames: grenze }), muster);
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
