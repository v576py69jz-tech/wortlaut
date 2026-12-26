/* Zerlegt Text in die Wortstücke, mit denen Pocket TTS trainiert wurde (SentencePiece).
   Liest die Datei tokenizer.model direkt. */
const D = new TextDecoder();
function* felder(b, von = 0, bis = b.length) {
  let p = von; const v = () => { let r = 0, s = 1; for (;;) { const x = b[p++]; r += (x & 127) * s; if (x < 128) return r; s *= 128; } };
  while (p < bis) {
    const k = v(), nr = Math.floor(k / 8), art = k % 8;
    if (art === 0) yield [nr, v()]; else if (art === 5) { yield [nr, new DataView(b.buffer, b.byteOffset + p, 4).getFloat32(0, true)]; p += 4; }
    else if (art === 2) { const n = v(); yield [nr, b.subarray(p, p + n)]; p += n; } else if (art === 1) { yield [nr, null]; p += 8; } else throw new Error('Unbekanntes Feld');
  }
}
export class Woerter {
  constructor(bytes) {
    this.stueck = []; this.wert = []; this.typ = []; this.nr = new Map(); this.art = 1; this.praefix = true; this.byte = new Array(256).fill(-1); this.unk = 0; this.lang = 1;
    for (const [n, w] of felder(bytes)) {
      if (n === 1) { let s = '', x = 0, t = 1; for (const [m, y] of felder(w)) { if (m === 1) s = D.decode(y); else if (m === 2) x = y; else if (m === 3) t = y; } const i = this.stueck.length; this.stueck.push(s); this.wert.push(x); this.typ.push(t); if (t === 6) this.byte[parseInt(s.slice(3, 5), 16)] = i; else if (t === 2) this.unk = i; else if (t !== 3 && t !== 5) { this.nr.set(s, i); if (s.length > this.lang) this.lang = s.length; } }
      else if (n === 2) { for (const [m, y] of felder(w)) if (m === 3) this.art = y; }
      else if (n === 3) { for (const [m, y] of felder(w)) if (m === 3) this.praefix = !!y; }
    }
    this.min = Math.min(...this.wert.filter((w, i) => this.typ[i] === 1)); this.max = Math.max(...this.wert.filter((w, i) => this.typ[i] === 1));
  }
  zerlege(text) {
    let s = text.normalize('NFKC').replace(/\s+/g, ' ').trim(); if (!s) return []; s = (this.praefix ? '▁' : '') + s.replace(/ /g, '▁');
    return this.art === 2 ? this.#bpe(s) : this.#viterbi(s);
  }
  #bytes(z, aus) { for (const b of new TextEncoder().encode(z)) aus.push(this.byte[b] >= 0 ? this.byte[b] : this.unk); }
  #viterbi(s) {
    const n = s.length, best = new Float64Array(n + 1).fill(-Infinity), von = new Int32Array(n + 1), id = new Int32Array(n + 1); best[0] = 0;
    for (let i = 0; i < n; i++) {
      if (best[i] === -Infinity) continue; const l = s.codePointAt(i) > 0xffff ? 2 : 1; let einzeln = false;
      for (let k = 1; k <= this.lang && i + k <= n; k++) { const t = this.nr.get(s.substr(i, k)); if (t === undefined) continue; if (k === l) einzeln = true; const w = best[i] + (this.typ[t] === 4 ? k * this.max - .1 : this.wert[t]); if (w > best[i + k]) { best[i + k] = w; von[i + k] = i; id[i + k] = t; } }
      if (!einzeln) { const w = best[i] + this.min - 10; if (w > best[i + l]) { best[i + l] = w; von[i + l] = i; id[i + l] = -1; } }
    }
    const aus = []; for (let p = n; p > 0; p = von[p]) aus.push([von[p], p, id[p]]);
    const e = []; for (const [a, b, t] of aus.reverse()) t >= 0 ? e.push(t) : this.#bytes(s.slice(a, b), e); return e;
  }
  #bpe(s) {
    const t = [...s]; for (;;) { let b = -Infinity, wo = -1; for (let i = 0; i < t.length - 1; i++) { const k = this.nr.get(t[i] + t[i + 1]); if (k !== undefined && this.wert[k] > b) { b = this.wert[k]; wo = i; } } if (wo < 0) break; t.splice(wo, 2, t[wo] + t[wo + 1]); }
    const e = []; for (const z of t) { const k = this.nr.get(z); k !== undefined ? e.push(k) : this.#bytes(z, e); } return e;
  }
}
