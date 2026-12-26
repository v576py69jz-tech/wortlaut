/* Die zehn Grundstimmen, aus denen alle fertigen und gebauten Stimmen entstehen. Modell: Supertonic 3 (Supertone Inc., OpenRAIL-M), 44,1 kHz, 31 Sprachen.
   Ablauf: Dauer schätzen, Text verstehen, aus Rauschen in wenigen Schritten Sprache formen, Klang erzeugen. */
import { holeGruppen, hole, stil } from './laden.js?v=20261226-173226';
import { mitGefuehl } from './text.js?v=20261226-173226';
import { gewichte } from './stimmen.js?v=20261226-173226';

const KANAL = 144, STUECK = 3072, RATE = 44100;
const ERSATZ = [[/[–—‑]/g, '-'], [/[“”„»«]/g, '"'], [/[‘’‚´`]/g, "'"], [/[_\[\]|/#→←]/g, ' '], [/[♥☆♡©\\*]/g, ''], [/ ([,.!?;:'])/g, '$1'], [/"{2,}/g, '"'], [/'{2,}/g, "'"], [/\s+/g, ' ']];

/* Die Gewichte kommen klein (8 Bit) an und werden hier einmal zu vollen 32 Bit ausgerollt.
   Das spart drei Viertel beim Laden und rechnet trotzdem schnell. */
export function ausrollen(b) {
  const v = new DataView(b.buffer, b.byteOffset, b.byteLength), kopfLaenge = v.getUint32(0, true), kopf = JSON.parse(new TextDecoder().decode(b.subarray(4, 4 + kopfLaenge))), basis = 4 + kopfLaenge, aus = new Uint8Array(kopf.size);
  for (const t of kopf.tensors) {
    if (t.kind === 'raw') { aus.set(b.subarray(basis + t.q, basis + t.q + t.length), t.offset); continue; }
    const n = t.shape.reduce((a, x) => a * x, 1), q = new Int8Array(b.buffer, b.byteOffset + basis + t.q, n), kan = t.shape[t.axis], s = new Float32Array(b.slice(basis + t.s, basis + t.s + kan * 4).buffer);
    const f = t.offset % 4 ? new Float32Array(n) : new Float32Array(aus.buffer, t.offset, n), innen = t.shape.slice(t.axis + 1).reduce((a, x) => a * x, 1);
    for (let i = 0, aussen = n / (kan * innen), p = 0; i < aussen; i++) for (let k = 0; k < kan; k++) { const w = s[k]; for (let j = 0; j < innen; j++, p++) f[p] = q[p] * w; }
    if (t.offset % 4) aus.set(new Uint8Array(f.buffer), t.offset);
  }
  return { pfad: kopf.dataPath, daten: aus };
}

export class Fertig {
  constructor(ort) { this.ort = ort; this.stile = new Map(); }
  async lade(melde, signal) {
    if (this.bereit) return;
    const b = await holeGruppen([[['zeichen']], [['dauer'], ['dauerGross']], [['text'], ['textGross']], [['form', 'gewichte'], ['formGross']], [['klang'], ['klangGross']]], melde, signal);
    const auf = (x, mehr = {}) => this.ort.InferenceSession.create(x, { executionProviders: ['wasm'], graphOptimizationLevel: 'all', enableMemPattern: false, ...mehr });
    this.zeichen = JSON.parse(new TextDecoder().decode(b.zeichen));
    this.dauer = await auf(b.dauer || b.dauerGross); this.text = await auf(b.text || b.textGross);
    if (b.gewichte) { let r = ausrollen(b.gewichte); delete b.gewichte; this.form = await auf(b.form, { externalData: [{ path: r.pfad, data: r.daten }] }); r = null; } else { this.form = await auf(b.formGross); delete b.formGross; }
    this.klang = await auf(b.klang || b.klangGross); this.bereit = true;
    /* Die Stile aller Grundstimmen nebenbei holen, damit danach jede Stimme ohne Internet geht */
    (async () => { for (const n of ['F1', 'F2', 'F3', 'F4', 'F5', 'M1', 'M2', 'M3', 'M4', 'M5']) await hole(stil(n)); })().catch(() => {});
  }
  /* „M1“ ist eine der zehn Stimmen, „M1*M3@30“ mischt 30 % der zweiten dazu, das Mischpult (stimmen.js) bis zu vier */
  async stil(id) {
    if (!this.stile.has(id)) {
      const { teile, takt } = gewichte(id), lies = async n => { const j = JSON.parse(new TextDecoder().decode(await hole(stil(n)))); return k => ({ d: Float32Array.from(j[k].data.flat(Infinity)), f: j[k].dims }); }, q = await Promise.all(teile.map(x => lies(x[0]))), r = takt ? await lies(takt) : null;
      const T = k => { const v = q[0](k), d = v.d.map(x => x * teile[0][1]); for (let n = 1; n < q.length; n++) { const u = q[n](k).d; for (let i = 0; i < d.length; i++) d[i] += u[i] * teile[n][1]; } return new this.ort.Tensor('float32', d, v.f); }; this.stile.set(id, { ttl: T('style_ttl'), dp: r ? new this.ort.Tensor('float32', r('style_dp').d, r('style_dp').f) : T('style_dp') });
    }
    return this.stile.get(id);
  }
  /* Nur Zeichen, die das Modell kennt */
  nummern(text, sprache) {
    let t = mitGefuehl(text).normalize('NFKD'); const tags = []; t = t.replace(/<(laugh|sigh|breath)>/g, m => { tags.push(m); return '\uE010'; });
    for (const [a, z] of ERSATZ) t = t.replace(a, z); t = t.trim(); if (!/[.!?;:,'")\]}…]$/.test(t)) t += '.';
    let i = 0; t = `<${sprache}>` + t.replace(/[<>]/g, '').replace(/\uE010/g, () => tags[i++]) + `</${sprache}>`;
    return [...t].map(z => this.zeichen[z.codePointAt(0)] ?? -1).filter(n => n >= 0);
  }
  /* Ein Stück Text sprechen. Liefert Float32 mit 44,1 kHz. */
  async sprich(text, { stimme, sprache, schritte, tempo, zufall, dauer, leben = 1 }, melde, pruefeAbbruch) {
    const { Tensor } = this.ort, st = await this.stil(stimme), ids = this.nummern(text, sprache), n = ids.length;
    const tIds = new Tensor('int64', BigInt64Array.from(ids, BigInt), [1, n]), tMaske = new Tensor('float32', new Float32Array(n).fill(1), [1, 1, n]);
    const sek = dauer || (await this.dauer.run({ text_ids: tIds, style_dp: st.dp, text_mask: tMaske })).duration.data[0] / (1.05 * tempo);
    const emb = (await this.text.run({ text_ids: tIds, style_ttl: st.ttl, text_mask: tMaske })).text_emb;
    const proben = Math.floor(sek * RATE), T = Math.max(1, Math.ceil(proben / STUECK)); let x = new Float32Array(KANAL * T); for (let i = 0; i < x.length; i++) x[i] = zufall.normal() * leben;
    const lMaske = new Tensor('float32', new Float32Array(T).fill(1), [1, 1, T]), alle = new Tensor('float32', new Float32Array([schritte]), [1]);
    for (let s = 0; s < schritte; s++) {
      await pruefeAbbruch(); melde((s + .5) / (schritte + 1.5));
      x = (await this.form.run({ noisy_latent: new Tensor('float32', x, [1, KANAL, T]), text_emb: emb, style_ttl: st.ttl, latent_mask: lMaske, text_mask: tMaske, current_step: new Tensor('float32', new Float32Array([s]), [1]), total_step: alle })).denoised_latent.data;
    }
    await pruefeAbbruch(); melde((schritte + .5) / (schritte + 1.5));
    const w = (await this.klang.run({ latent: new Tensor('float32', x, [1, KANAL, T]) })).wav_tts.data;
    return { pcm: w.slice(0, Math.min(w.length, proben)), rate: RATE, dauer: sek };
  }
}
