/* Spielt eine Aufnahme ab, auch während sie noch entsteht: Fertige Stücke werden nahtlos
   aneinandergeplant, fehlt das nächste noch, wartet der Spieler darauf. */
export class Klang {
  constructor(rate) { this.rate = rate; this.stuecke = []; this.laenge = 0; this.fertig = false; }
  dazu(x16) { this.stuecke.push({ von: this.laenge, x: x16 }); this.laenge += x16.length; }
  static aus(x16, rate) { const k = new Klang(rate); k.dazu(x16); k.fertig = true; return k; }
  get dauer() { return this.laenge / this.rate; }
  lies(von, n) {
    n = Math.min(n, this.laenge - von); if (n <= 0) return null; const y = new Float32Array(n);
    for (const s of this.stuecke) { const a = Math.max(von, s.von), b = Math.min(von + n, s.von + s.x.length); for (let i = a; i < b; i++) y[i - von] = s.x[i - s.von] / 32768; if (s.von > von + n) break; }
    return y;
  }
  alles() { if (this.stuecke.length === 1) return this.stuecke[0].x; const y = new Int16Array(this.laenge); for (const s of this.stuecke) y.set(s.x, s.von); this.stuecke = [{ von: 0, x: y }]; return y; }
}
const BLOCK = .6, VORRAT = 2.4;
export class Spieler extends EventTarget {
  constructor() { super(); this.ctx = null; this.klang = null; this.ort = 0; this.an = false; this.wartet = false; this.knoten = new Set(); }
  /* Muss in einem Tippen passieren, sonst bleibt das iPad stumm */
  async wecke() {
    if (!this.ctx) { try { this.ctx = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'playback' }); } catch { this.ctx = new (window.AudioContext || window.webkitAudioContext)(); } this.laut = this.ctx.createGain(); this.laut.connect(this.ctx.destination); this.ctx.onstatechange = () => { if (this.an && this.ctx.state !== 'running') this.halt(); }; }
    try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch {}
    if (this.ctx.state !== 'running') await Promise.race([this.ctx.resume(), new Promise(r => setTimeout(r, 800))]);
  }
  setze(klang) { this.halt(); this.klang = klang; this.ort = 0; this.sag(); }
  get zeit() { return !this.klang ? 0 : !this.an || this.wartet ? this.ort / this.klang.rate : Math.max(0, Math.min(this.geplant / this.klang.rate, this.von / this.klang.rate + this.ctx.currentTime - this.start)); }
  sag() { this.dispatchEvent(new Event('stand')); }
  async spiele(ab) {
    if (!this.klang) return; await this.wecke(); if (this.ctx.state !== 'running') { this.sag(); return; }
    this.#leer(); if (ab !== undefined) this.ort = Math.max(0, Math.round(ab * this.klang.rate));
    if (this.klang.fertig && this.ort >= this.klang.laenge - this.klang.rate * .05) this.ort = 0;
    this.an = true; this.#beginne(this.ort); this.sag();
  }
  halt() { if (!this.an) return; this.ort = Math.round(this.zeit * this.klang.rate); this.an = false; this.wartet = false; this.#leer(); this.sag(); }
  springe(s) { if (!this.klang) return; s = Math.max(0, Math.min(this.klang.dauer, s)); if (this.an) this.spiele(s); else { this.ort = Math.round(s * this.klang.rate); this.sag(); } }
  #beginne(ort) { this.von = this.geplant = ort; this.start = this.ctx.currentTime + .06; this.wartet = false; clearInterval(this.takt); this.takt = setInterval(() => this.#plane(), 120); this.#plane(); }
  #leer() { clearInterval(this.takt); for (const k of this.knoten) { try { k.onended = null; k.stop(); k.disconnect(); } catch {} } this.knoten.clear(); }
  #plane() {
    const k = this.klang, r = k.rate;
    while (this.geplant < k.laenge && this.start + (this.geplant - this.von) / r < this.ctx.currentTime + VORRAT) {
      const x = k.lies(this.geplant, Math.round(BLOCK * r)); if (!x) break; const p = this.ctx.createBuffer(1, x.length, r); p.copyToChannel(x, 0);
      const n = this.ctx.createBufferSource(); n.buffer = p; n.connect(this.laut); const wann = this.start + (this.geplant - this.von) / r; n.start(Math.max(wann, 0)); this.knoten.add(n); n.onended = () => { this.knoten.delete(n); n.disconnect(); }; this.geplant += x.length;
    }
    const gespielt = this.von + (this.ctx.currentTime - this.start) * r;
    if (gespielt >= this.geplant && this.geplant >= k.laenge) {
      if (k.fertig) { this.#leer(); this.an = false; this.ort = 0; this.sag(); this.dispatchEvent(new Event('ende')); }
      else if (!this.wartet) { this.wartet = true; this.ort = this.geplant; this.sag(); }
    }
    else if (this.wartet && k.laenge > this.geplant) this.#beginne(this.geplant), this.sag();
  }
}
