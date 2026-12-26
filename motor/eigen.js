/* Eigene Stimmen. Modell: Pocket TTS (Kyutai, CC BY 4.0), deutsches Paket, als ONNX von KevinAHM.
   Klonen heißt hier: Die Aufnahme wird einmal in einen Stimmabdruck umgerechnet. Mit ihm
   spricht das Modell danach jeden Text, Bild für Bild zu je 80 Millisekunden. */
import { holeGruppen } from './laden.js?v=20261226-174930';
import { ohneGefuehl, saetze } from './text.js?v=20261226-174930';
import { Woerter } from './woerter.js?v=20261226-174930';
import { zuschneiden, pausenKuerzen } from './klang.js?v=20261226-174930';
import { zufall } from './zufall.js?v=20261226-174930';

const RATE = 24000, BILD = 1920, STUECKE = 44, ANLAUF = 'Hier kommt der nächste Satz.', DANACH = ' Und dann geht es weiter.';
const FELD = { float32: Float32Array, int64: BigInt64Array, bool: Uint8Array };
/* Alte Zustände sofort freigeben, sonst sammeln sich je Sekunde Sprache hunderte Megabyte an */
const weg = t => { try { const b = t?.data?.buffer; if (b?.byteLength > 65536) b.transfer ? b.transfer(0) : structuredClone(b, { transfer: [b] }); } catch {} };
const npy = b => { const v = new DataView(b.buffer, b.byteOffset), k = v.getUint16(8, true); return new Float32Array(b.slice(10 + k).buffer); };

/* Sucht die Pause nach dem ersten Satz: Sie liegt zwischen fruehestens und spaetestens (Sekunden nach dem ersten Laut) und ist dort die längste */
function naht(x, fruehestens, spaetestens) {
  const f = 480, n = Math.floor(x.length / f), e = new Float32Array(n); let max = 0; for (let k = 0; k < n; k++) { let s = 0; for (let j = k * f; j < (k + 1) * f; j++) s += x[j] ** 2; e[k] = Math.sqrt(s / f); if (e[k] > max) max = e[k]; }
  const still = k => e[k] < max * .05; let v = 0, best = null; while (v < n && still(v)) v++; const von = v + fruehestens / .02, bis = v + spaetestens / .02;
  for (let k = v; k < n; k++) { if (!still(k)) continue; let b = k; while (b < n && still(b)) b++; if (b < n - 8 && b > von && k < bis && b - k >= 6 && (!best || b - k > best[1] - best[0])) best = [k, b]; k = b; }
  return best && { ab: v * f, ende: best[0] * f, weiter: best[1] * f, max };
}

export class Eigen {
  constructor(ort, genau = []) { this.ort = ort; this.genau = genau; this.abdruecke = new Map(); }
  auf(x) { return this.ort.InferenceSession.create(x, { executionProviders: ['wasm'], graphOptimizationLevel: 'all', enableMemPattern: false }); }
  async lade(melde, signal, klonen) {
    const n = []; if (!this.bereit) n.push(...['eBau', 'eWoerter', 'eAnfang', 'eText', 'eFluss', 'eKlang', 'eHaupt'].map(x => [[this.genau.includes(x) ? x + 'Gross' : x]])); if (klonen) n.unshift([['eOhr']]);
    if (!n.length) return; const b = await holeGruppen(n, melde, signal);
    if (b.eOhr) this.ohr = b.eOhr;
    if (this.bereit) return; for (const x of this.genau) b[x] = b[x + 'Gross'];
    this.bau = JSON.parse(new TextDecoder().decode(b.eBau)); this.woerter = new Woerter(b.eWoerter); this.anfang = npy(b.eAnfang);
    this.text = await this.auf(b.eText); this.fluss = await this.auf(b.eFluss); this.klang = await this.auf(b.eKlang); this.haupt = await this.auf(b.eHaupt); this.bereit = true;
  }
  T(art, daten, form) { return new this.ort.Tensor(art, daten, form); }
  leer(liste) {
    const z = {}; for (const e of liste) { const n = e.shape.reduce((a, x) => a * x, 1), d = new FELD[e.dtype](n); if (e.fill === 'nan') d.fill(NaN); else if (e.fill === 'ones') d.fill(e.dtype === 'int64' ? 1n : 1); z[e.input_name] = this.T(e.dtype, d, e.shape); } return z;
  }
  weiter(sitzung, r, liste, versatz) { const z = {}; for (const e of liste) z[e.input_name] = r[r[e.output_name] ? e.output_name : sitzung.outputNames[versatz + e.index]]; return z; }
  async denke(folge, text, zustand, behalten) {
    const r = await this.haupt.run({ sequence: folge, text_embeddings: text, ...zustand }), neu = this.weiter(this.haupt, r, this.bau.flow_lm_state_manifest, 2);
    if (!behalten) for (const k in zustand) weg(zustand[k]);
    return { hinweis: r[this.haupt.outputNames[0]], ende: r[this.haupt.outputNames[1]].data[0], zustand: neu };
  }
  /* Aufnahme (24 kHz) → Stimmabdruck */
  async hoere(pcm) {
    const n = Math.ceil(pcm.length / BILD) * BILD, x = new Float32Array(n); x.set(pcm); const s = await this.auf(this.ohr); this.ohr = null;
    try { const r = (await s.run({ [s.inputNames[0]]: this.T('float32', x, [1, 1, n]) }))[s.outputNames[0]], breite = r.dims.at(-1); return { daten: Float32Array.from(r.data), breite, laenge: r.data.length / breite }; } finally { await s.release(); }
  }
  async abdruck(stimme) {
    if (this.abdruecke.has(stimme.id)) return this.abdruecke.get(stimme.id);
    const b = this.bau.conditioning_dim, mit = this.bau.insert_bos_before_voice, d = new Float32Array(stimme.abdruck.length + (mit ? b : 0)); if (mit) d.set(this.anfang.subarray(0, b)); d.set(stimme.abdruck, mit ? b : 0);
    const { zustand } = await this.denke(this.T('float32', new Float32Array(0), [1, 0, this.bau.latent_dim]), this.T('float32', d, [1, d.length / b, b]), this.leer(this.bau.flow_lm_state_manifest));
    for (const [k, a] of this.abdruecke) if (this.abdruecke.size > 1) { for (const i in a.zustand) weg(a.zustand[i]); this.abdruecke.delete(k); }
    const neu = { zustand, anlauf: null }; this.abdruecke.set(stimme.id, neu); return neu;
  }
  richte(t, offen) {
    t = ohneGefuehl(t).replace(/["“”„«»()[\]]/g, '').replace(/[‘’]/g, "'").replace(/\s*[–—]\s*/g, ', ').replace(/;/g, ',').replace(/([.!?…])\s*[,;:]/g, '$1').replace(/\s+/g, ' ').trim();
    if (!t) return ''; t = t[0].toUpperCase() + t.slice(1); return offen || /[.!?…]$/.test(t) ? t : t.replace(/[\s,;:-]+$/, '') + '.';
  }
  /* Das Modell kennt nur kurze Stücke, höchstens 50 Wortteile */
  haeppchen(text) {
    const zaehl = s => this.woerter.zerlege(s).length, klein = s => zaehl(s) <= STUECKE ? [s] : (() => { const t = s.split(/(?<=[,;:])\s+/); if (t.length < 2) { const w = s.split(' '); if (w.length < 4) return [s]; const m = w.length >> 1; return [...klein(w.slice(0, m).join(' ')), ...klein(w.slice(m).join(' '))]; } const m = Math.ceil(t.length / 2); return [...klein(t.slice(0, m).join(' ')), ...klein(t.slice(m).join(' '))]; })();
    const aus = []; let j = ''; for (const s of saetze(text).flatMap(klein)) { if (j && zaehl(j + ' ' + s) > STUECKE) { aus.push(j); j = s; } else j = j ? j + ' ' + s : s; } if (j) aus.push(j); return aus.map(s => this.richte(s)).filter(Boolean);
  }
  /* Jedes Stück setzt an demselben kurzen Satz an, der einmal je Stimme erzeugt und nie ausgegeben wird.
     So beginnt es nicht aus dem Nichts, und die Stimme bleibt über einen langen Text gleich.
     Nebenbei verrät der Satz, wie schnell die Stimme spricht. */
  async anlauf(stimme, melde = () => {}, pruefeAbbruch = async () => {}, vorspruch = ANLAUF) {
    const basis = await this.abdruck(stimme); if (basis.anlauf?.von === vorspruch) return basis.anlauf; if (stimme.anlauf?.von === vorspruch) return basis.anlauf = stimme.anlauf;
    /* Erzeugt werden zwei Sätze, behalten wird nur der erste samt der Pause danach. So klingt die Vorgabe nicht nach Schluss,
       und das Modell spricht von allein weiter. */
    const text = this.richte(vorspruch, true), wahl = [], rng = zufall(4711), opt = { schritte: 1, ausdruck: .3, zufall: rng };
    for (let i = 0; i < 6 && wahl.length < 3; i++) {
      const r = await this.#teil(this.woerter.zerlege(text + DANACH), basis.zustand, { ...opt, bilder: 90, mindest: 20 }, melde, pruefeAbbruch), k = naht(r.pcm, text.length / 21, text.length / 7); if (!k || k.weiter - k.ende > 1.2 * RATE) continue;
      wahl.push({ bilder: r.bilder.slice(0, Math.floor(k.weiter / BILD)), max: k.max, s: (k.ende - k.ab) / RATE });
    }
    wahl.sort((a, b) => a.s - b.s); const w = wahl[wahl.length >> 1], an = { von: vorspruch, text, bilder: w?.bilder || null, max: w?.max || 0, s: w?.s || text.length / 14, tempo: Math.max(9, Math.min(19, w ? text.length / w.s : 14)) };
    /* Manche Stimmen schweigen nach einem vorgegebenen Satz. Dann wird er jedes Mal mitgesprochen und wieder abgeschnitten. */
    if (an.bilder) { let stumm = 0; for (const p of ['Wir gehen jetzt los.', 'Das weiß ich noch nicht.', 'Und dann kam der Regen.']) { const r = await this.#teil(this.woerter.zerlege(text + ' ' + p), basis.zustand, { ...opt, an, bilder: 25, mindest: 25, stumm: an.max * .08 }, melde, pruefeAbbruch); if (r.still) stumm++; } if (stumm > 1) an.bilder = null; }
    return basis.anlauf = an;
  }
  async sprich(text, { stimme, schritte, ausdruck, zufall, probe = {} }, melde, pruefeAbbruch) {
    const basis = await this.abdruck(stimme), an = await this.anlauf(stimme, () => {}, pruefeAbbruch, probe.satz || ANLAUF), teile = this.haeppchen(text), aus = []; this.notiz = { anlauf: an.bilder ? an.bilder.length : 'vorweg', versuche: 0, bericht: '' };
    for (let i = 0; i < teile.length; i++) {
      let best = null; const satz = teile[i], sek = satz.length / an.tempo, kurz = satz.split(' ').length <= 4, m = { schritte, zufall, nachher: kurz ? 5 : 3, bilder: Math.ceil((sek * 1.7 + 1.3) * this.bau.frame_rate), mindest: Math.max(6, Math.floor(sek * .45 * this.bau.frame_rate)) };
      /* Stumm geblieben, verschluckt, verhaspelt oder kein Ende gefunden: auf einem anderen Weg neu ansetzen */
      for (const [versuch, weg] of (probe.wege || (an.bilder ? ['anlauf', 'vorweg', 'anlauf', 'kalt'] : ['vorweg', 'vorweg', 'kalt', 'vorweg'])).entries()) {
        const mit = weg === 'anlauf' && an.bilder ? an : null, davor = weg === 'vorweg' ? Math.ceil(an.s * this.bau.frame_rate) : 0; this.notiz.versuche++;
        const r = await this.#teil(this.woerter.zerlege(weg === 'kalt' ? satz : an.text + ' ' + satz), basis.zustand, { ...m, bilder: m.bilder + davor + (davor && 8), mindest: m.mindest + davor, ausdruck: ausdruck * (versuch ? .8 : 1), an: mit, sanft: mit ? 0 : 8, stumm: mit ? an.max * .08 : 0 }, a => melde((i + a) / teile.length), pruefeAbbruch);
        if (davor) { const k = naht(r.pcm, an.s * .6, an.s * 1.6); if (k) r.pcm = r.pcm.slice(Math.max(k.ende, k.weiter - Math.round(.06 * RATE))); else { r.fertig = false; r.still = false; } }
        r.s = zuschneiden(r.pcm, RATE).length / RATE; r.gut = (r.fertig || r.still && r.s > sek * .8) && r.s > sek * .5 && r.s < sek * 2 + 1; r.weit = Math.abs(Math.log(Math.max(.1, r.s) / sek)) + (r.fertig ? 0 : 1);
        this.notiz.bericht += `${weg[0]}${r.fertig ? 'E' + r.ende : r.still ? 's' : 'x'}/${r.bilder.length}:${r.s.toFixed(1)}/${sek.toFixed(1)} `; if (!best || r.gut || r.weit < best.weit && !best.gut) best = r; if (r.gut) break;
      }
      if (aus.length) aus.push(new Float32Array(Math.round(.16 * RATE))); aus.push(pausenKuerzen(best.pcm, RATE, .6));
    }
    const y = new Float32Array(aus.reduce((s, a) => s + a.length, 0)); let o = 0; for (const a of aus) { y.set(a, o); o += a.length; } return { pcm: y, rate: RATE };
  }
  async #teil(nr, basis, { schritte, ausdruck, zufall, an, bilder: grenze, mindest, nachher = 3, sanft = 0, stumm = 0 }, melde, pruefeAbbruch) {
    const L = this.bau.latent_dim, B = this.bau.conditioning_dim, nichts = this.T('float32', new Float32Array(0), [1, 0, B]);
    let emb = (await this.text.run({ [this.text.inputNames[0]]: this.T('int64', BigInt64Array.from(nr, BigInt), [1, nr.length]) }))[this.text.outputNames[0]]; if (emb.dims.length === 2) emb = this.T('float32', emb.data, [1, ...emb.dims]);
    /* Mit Anlauf: ein leeres Startbild und alle Bilder des Anlaufs bis auf das letzte vorgeben, das letzte ist die erste Eingabe */
    const n = an ? an.bilder.length : 0, gegeben = new Float32Array(n * L); if (n) { gegeben.fill(NaN, 0, L); for (let i = 0; i < n - 1; i++) gegeben.set(an.bilder[i], (i + 1) * L); }
    let { zustand } = await this.denke(this.T('float32', gegeben, [1, n, L]), emb, basis, true);
    let klang = this.leer(this.bau.mimi_state_manifest), vor = n ? an.bilder[n - 1] : new Float32Array(L).fill(NaN), ende = -1, offen = n ? an.bilder.slice(-12) : [], bilder = [], still = false; const pcm = [], std = Math.sqrt(ausdruck), dt = 1 / schritte;
    const klinge = async () => {
      if (!offen.length) return; const d = new Float32Array(offen.length * L); offen.forEach((v, i) => d.set(v, i * L));
      const r = await this.klang.run({ latent: this.T('float32', d, [1, offen.length, L]), ...klang }), neu = this.weiter(this.klang, r, this.bau.mimi_state_manifest, 1); for (const k in klang) weg(klang[k]); klang = neu; pcm.push(Float32Array.from(r[this.klang.outputNames[0]].data)); offen = [];
    };
    await klinge(); pcm.length = 0;
    /* Mitten im Text fast zwei Sekunden Stille heißen: Es kommt nichts mehr. Dann gleich neu ansetzen statt bis zum Ende zu warten. */
    let gesprochen = false, ruhe = 0, laut = stumm / .08; const horche = x => { for (let a = 0; a + 480 <= x.length; a += 480) { let s = 0; for (let k = a; k < a + 480; k++) s += x[k] * x[k]; s = Math.sqrt(s / 480); if (s > laut * .06 && s > .002) { ruhe = 0; if (s > .01) gesprochen = true; } else ruhe += 480; if (s > laut) laut = s; } };
    for (let i = 0; i < grenze; i++) {
      if (i % 3 === 0) { await pruefeAbbruch(); melde(Math.min(.98, i * 1.7 / grenze)); }
      const r = await this.denke(this.T('float32', vor, [1, 1, L]), nichts, zustand); zustand = r.zustand;
      if (ende < 0 && i >= mindest && r.ende > -4) ende = i; if (ende >= 0 && i >= ende + nachher) break;
      let x = new Float32Array(L); const st = i < sanft ? std * .6 : std; for (let k = 0; k < L; k++) x[k] = st * zufall.normal();
      for (let s = 0; s < schritte; s++) { const f = (await this.fluss.run({ c: r.hinweis, s: this.T('float32', new Float32Array([s * dt]), [1, 1]), t: this.T('float32', new Float32Array([(s + 1) * dt]), [1, 1]), x: this.T('float32', x, [1, L]) }))[this.fluss.outputNames[0]].data, y = new Float32Array(L); for (let k = 0; k < L; k++) y[k] = x[k] + f[k] * dt; x = y; }
      offen.push(x); bilder.push(x); vor = x; if (offen.length >= 12 || ende < 0 && gesprochen && offen.length >= 6) { await klinge(); horche(pcm.at(-1)); if (stumm && i >= 23 && !gesprochen) { still = true; break; } if (ende < 0 && gesprochen && ruhe > 1.7 * RATE) { still = true; break; } }
    }
    await klinge(); for (const k in zustand) weg(zustand[k]); for (const k in klang) weg(klang[k]);
    const y = new Float32Array(pcm.reduce((s, a) => s + a.length, 0)); let o = 0; for (const a of pcm) { y.set(a, o); o += a.length; } return { pcm: y, bilder, ende, still, fertig: ende >= 0 };
  }
}
