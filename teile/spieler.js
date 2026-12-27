/* Spielt eine Aufnahme ab, auch während sie noch entsteht. Der Ton läuft über ein <audio>, wie bei jeder Musikseite.
   Der frühere Weg über Web Audio blieb auf dem iPad hängen: Er meldete „läuft“, aber die Uhr stand und es kam kein Ton.
   Gespielt wird immer alles, was schon da ist. Kommt danach noch etwas, geht es nahtlos genug zwischen zwei Sätzen weiter. */
import { wavKopf } from '../motor/klang.js?v=20261227-133605';

export class Klang {
  constructor(rate) { this.rate = rate; this.stuecke = []; this.laenge = 0; this.fertig = false; }
  dazu(x16) { this.stuecke.push({ von: this.laenge, x: x16 }); this.laenge += x16.length; }
  static aus(x16, rate) { const k = new Klang(rate); k.dazu(x16); k.fertig = true; return k; }
  get dauer() { return this.laenge / this.rate; }
  /* Der Ton ab einer Stelle als WAV, ohne ihn umzukopieren */
  datei(von = 0) { const teile = []; for (const s of this.stuecke) if (s.von + s.x.length > von) teile.push(von > s.von ? s.x.subarray(von - s.von) : s.x); return new Blob([wavKopf(this.laenge - von, this.rate), ...teile], { type: 'audio/wav' }); }
  alles() { if (this.stuecke.length === 1) return this.stuecke[0].x; const y = new Int16Array(this.laenge); for (const s of this.stuecke) y.set(s.x, s.von); this.stuecke = [{ von: 0, x: y }]; return y; }
}
let leise = '';
export class Spieler extends EventTarget {
  constructor() {
    super(); const a = this.a = new Audio(); a.preload = 'auto'; a.setAttribute('playsinline', ''); this.klang = null; this.ort = 0; this.an = false; this.wartet = false; this.strecke = null; this.frei = false; this.lauf = 0;
    a.addEventListener('ended', () => { if (this.an && this.strecke && !this.wechselt) this.#weiter(); });
    /* Kopfhörer raus, Anruf, Tasten auf dem Sperrbildschirm */
    a.addEventListener('pause', () => { if (this.an && !this.wartet && !this.wechselt && !a.ended && this.strecke) this.halt(); });
    a.addEventListener('error', () => { if (this.an && this.strecke && !this.wechselt) this.#panne(); });
  }
  /* Muss in einem Tippen passieren: Ein kurzer stiller Ton schaltet das Abspielen auf iPhone und iPad frei, auch für später */
  async wecke() {
    try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch {}
    if (this.frei || this.an) return; const nr = this.lauf; this.strecke = null; this.a.src = leise ||= URL.createObjectURL(Klang.aus(new Int16Array(4410), 44100).datei());
    try { await this.a.play(); this.frei = true; } catch (e) { if (nr === this.lauf && e.name !== 'AbortError') console.warn('Ton nicht freigegeben', e); }
  }
  setze(klang) { this.halt(); this.klang = klang; this.ort = 0; this.sag(); }
  get zeit() { const s = this.strecke; return !this.klang ? 0 : !this.an || this.wartet || !s ? this.ort / this.klang.rate : Math.min(s.bis / this.klang.rate, s.von / this.klang.rate + this.a.currentTime); }
  sag() { this.dispatchEvent(new Event('stand')); }
  async spiele(ab) {
    const k = this.klang; if (!k) return; try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch {}
    if (ab !== undefined) this.ort = Math.max(0, Math.round(ab * k.rate)); else if (this.an) this.ort = Math.round(this.zeit * k.rate);
    if (k.fertig && this.ort >= k.laenge - k.rate * .05) this.ort = 0; this.an = true; await this.#ab(this.ort);
  }
  halt() { if (!this.an) return; this.ort = Math.round(this.zeit * this.klang.rate); this.an = false; this.wartet = false; this.lauf++; clearInterval(this.warten); clearTimeout(this.wache); this.a.pause(); this.sag(); }
  springe(s) { if (!this.klang) return; s = Math.max(0, Math.min(this.klang.dauer, s)); if (this.an) this.spiele(s); else { this.ort = Math.round(s * this.klang.rate); this.sag(); } }
  async #ab(ort) {
    const k = this.klang, nr = ++this.lauf, s = this.strecke, a = this.a; clearInterval(this.warten); clearTimeout(this.wache); this.ort = ort;
    if (ort >= k.laenge) { this.wartet = true; this.sag(); this.warten = setInterval(() => { if (k.laenge > this.ort) this.#ab(this.ort); else if (k.fertig) this.#ende(); }, 120); return; }
    this.wartet = false; this.wechselt = true;
    /* Liegt die Stelle schon in der geladenen Strecke, reicht ein Sprung */
    if (s && s.klang === k && s.bis === k.laenge && ort >= s.von && a.readyState >= 1) a.currentTime = (ort - s.von) / k.rate;
    else { const alt = this.url; this.url = URL.createObjectURL(k.datei(ort)); this.strecke = { klang: k, von: ort, bis: k.laenge }; a.src = this.url; if (alt) setTimeout(() => URL.revokeObjectURL(alt), 1000); }
    this.sag(); this.#tasten();
    try { await a.play(); this.frei = true; } catch (e) { if (nr !== this.lauf) return; this.wechselt = false; if (e.name === 'NotAllowedError') { this.halt(); return; } if (e.name !== 'AbortError') { this.#panne(); return; } }
    if (nr !== this.lauf) return; this.wechselt = false; this.sag(); this.#wache(nr);
  }
  /* Läuft die Uhr nicht los, wird der Ton einmal frisch geladen. Hilft auch das nicht, sagt die Seite Bescheid, statt stumm „läuft“ zu zeigen. */
  #wache(nr) { const t = this.a.currentTime; this.wache = setTimeout(() => { if (nr !== this.lauf || !this.an || this.wartet || this.a.ended || this.a.currentTime !== t) { if (nr === this.lauf) this.hing = false; return; } if (this.hing) { this.hing = false; this.#panne(); return; } this.hing = true; this.strecke = null; this.#ab(this.ort); }, 1800); }
  #weiter() { const s = this.strecke; if (s.bis >= this.klang.laenge && this.klang.fertig) this.#ende(); else this.#ab(s.bis); }
  #ende() { this.lauf++; clearInterval(this.warten); clearTimeout(this.wache); this.an = false; this.wartet = false; this.ort = 0; this.sag(); this.dispatchEvent(new Event('ende')); }
  #panne() { this.halt(); this.strecke = null; this.dispatchEvent(new Event('panne')); }
  #tasten() { const m = navigator.mediaSession; if (!m) return; try { m.metadata = new MediaMetadata({ title: 'Wortlaut', artwork: [{ src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png' }] }); m.setActionHandler('play', () => this.spiele()); m.setActionHandler('pause', () => this.halt()); m.setActionHandler('previoustrack', null); m.setActionHandler('nexttrack', null); } catch {} }
}
