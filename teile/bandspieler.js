/* Spielt ein vertontes Stück. Es läuft über ein <audio>, damit es bei gesperrtem Bildschirm weitergeht.
   Eine Strecke reicht bis zum Ende der Szene oder bis zur ersten Lücke, danach folgt die nächste. */
import { mp3Leer } from './motoren.js?v=20261226-200134';
import { zeile } from './vertoner.js?v=20261226-200134';
import { wav } from '../motor/klang.js?v=20261226-200134';
import { RATE } from './helfer.js?v=20261226-200134';

export const BILD = 1152 / 44100; export const alsBilder = s => Math.max(0, Math.round(s / BILD));
/* Die MP3-Bytes für die Sprechstücke von a bis b, mit allen Pausen. lang(i): Bilder des Stücks oder null, wenn es fehlt. */
export async function bytes(id, teile, da, a, b, pauseAmEnde = true) {
  const leer = await mp3Leer(RATE), aus = [], still = n => { for (let i = 0; i < n; i++) aus.push(leer[i % leer.length]); };
  for (let i = a; i <= b; i++) { const s = teile[i]; if (s.stumm) still(alsBilder(s.sek)); else { const x = await zeile(id, s.k, da.get(s.k)); if (x) aus.push(x); else { da.delete(s.k); still(alsBilder(s.sek)); } } if (i < b || pauseAmEnde) still(alsBilder(s.pause)); } return aus;
}
let LEISE = '';
export class BandSpieler extends EventTarget {
  constructor() {
    super(); const a = this.a = new Audio(); a.preload = 'auto'; a.setAttribute('playsinline', ''); this.st = null; this.i = 0; this.t = 0; this.an = false; this.wartet = false; this.strecke = null; this.lauf = 0;
    a.addEventListener('ended', () => { if (this.strecke && this.an) this.#weiter(this.strecke.bis + 1); }); a.addEventListener('timeupdate', () => this.#stand()); a.addEventListener('pause', () => { if (this.an && !this.wechselt && !a.ended) { this.#stand(); this.an = false; this.sag(); } }); a.addEventListener('play', () => { if (this.strecke && !this.an && !this.wechselt) { this.an = true; this.sag(); this.#takt(); } });
    a.addEventListener('error', () => { if (this.an && !this.wechselt) { this.an = false; this.sag(); } });
  }
  sag() { this.dispatchEvent(new Event('stand')); this.#anzeige(); }
  /* st: { id, titel, teile (mit sek, pause, s = Szene), da, szenen } */
  setze(st, i = 0) { const gleich = this.st?.id === st.id; if (!gleich) this.halt(); this.st = st; if (!gleich) { this.i = i; this.t = 0; } this.i = Math.min(this.i, Math.max(0, st.teile.length - 1)); }
  ist(id) { return this.st?.id === id; }
  bereit(i) { const s = this.st.teile[i]; return !!s && (s.stumm || this.st.da.has(s.k)); }
  /* Muss direkt im Tippen aufgerufen werden: Ein kurzer stiller Ton schaltet das Abspielen auf iPhone und iPad frei. */
  async spiele(i = this.i, t = i === this.i ? this.t : 0) {
    if (!this.st) return; const nr = ++this.lauf; if (!this.frei) { this.wechselt = true; this.a.src = LEISE ||= URL.createObjectURL(new Blob([wav(new Int16Array(4410), 44100)], { type: 'audio/wav' })); this.a.play().catch(() => {}); }
    this.an = true; this.wartet = false; this.i = i; this.t = t; const s = this.strecke; if (s && s.st === this.st.teile && i >= s.von && i <= s.bis) { this.wechselt = true; this.a.currentTime = s.start[i - s.von] + t; await this.#los(nr); return; }
    await this.#lade(i, t, nr);
  }
  async #lade(i, t, nr) {
    const { teile, da, id } = this.st; if (i >= teile.length) { this.an = false; this.i = 0; this.t = 0; this.strecke = null; this.sag(); this.dispatchEvent(new Event('ende')); return; }
    this.i = i; this.t = t; if (!this.bereit(i)) { this.wartet = true; this.a.pause(); this.sag(); return; } let b = i; while (b + 1 < teile.length && teile[b + 1].s === teile[i].s && this.bereit(b + 1)) b++;
    this.wartet = false; this.wechselt = true; const daten = await bytes(id, teile, da, i, b), start = []; let o = 0; for (let k = i; k <= b; k++) { start.push(o); const s = teile[k]; o += ((s.stumm ? alsBilder(s.sek) : da.get(s.k) ?? alsBilder(s.sek)) + alsBilder(s.pause)) * BILD; } if (nr !== this.lauf) return;
    const alt = this.url; this.url = URL.createObjectURL(new Blob(daten, { type: 'audio/mpeg' })); this.strecke = { st: teile, von: i, bis: b, start, sek: o }; this.a.src = this.url; if (alt) setTimeout(() => URL.revokeObjectURL(alt), 1000);
    if (t > .05) { await new Promise(r => { this.a.readyState >= 1 ? r() : this.a.addEventListener('loadedmetadata', r, { once: true }); setTimeout(r, 1500); }); if (nr !== this.lauf) return; try { this.a.currentTime = t; } catch {} } await this.#los(nr);
  }
  async #los(nr) { try { if (this.an) await this.a.play(); this.frei = true; } catch (e) { if (nr === this.lauf && e.name !== 'AbortError') this.an = false; } if (nr === this.lauf) { this.wechselt = false; this.sag(); this.#takt(); } }
  #weiter(i) { const nr = ++this.lauf; this.#lade(i, 0, nr); }
  halt() { if (!this.an) return; this.#stand(); this.an = false; this.wartet = false; this.lauf++; this.a.pause(); this.sag(); }
  /* Neues ist fertig geworden: Wer darauf wartet, spielt weiter, sobald etwas Vorrat da ist */
  neu() { if (!this.an || !this.wartet) return; const { teile } = this.st; let s = 0, i = this.i; while (i < teile.length && this.bereit(i) && teile[i].s === teile[this.i].s && s < 8) s += teile[i++].sek; if (s >= 8 || (this.bereit(this.i) && (i >= teile.length || teile[i].s !== teile[this.i].s))) this.#weiter(this.i); }
  #stand() { const s = this.strecke; if (!s || this.wechselt || this.wartet) return; const z = this.a.currentTime; let k = 0; while (k + 1 < s.start.length && s.start[k + 1] <= z + .02) k++; const alt = this.i; this.i = s.von + k; this.t = Math.max(0, z - s.start[k]); if (alt !== this.i) { this.dispatchEvent(new Event('stueck')); this.#anzeige(); } }
  #takt() { cancelAnimationFrame(this.bild); const f = () => { if (!this.an) return; this.#stand(); this.dispatchEvent(new Event('takt')); this.bild = requestAnimationFrame(f); }; if (this.an) this.bild = requestAnimationFrame(f); }
  szene(d) { const { teile } = this.st, s = teile[this.i].s, erste = n => teile.findIndex(x => x.s === n); if (d < 0 && (this.i > erste(s) + 1 || this.t > 3)) return erste(s); for (let n = s + d; n >= 0 && n <= teile.at(-1).s; n += d) { const i = erste(n); if (i >= 0) return i; } return d < 0 ? 0 : this.i; }
  #anzeige() {
    const m = navigator.mediaSession; if (!m || !this.st) return; try {
      const s = this.st.teile[this.i]; m.metadata = new MediaMetadata({ title: this.st.szenen[s?.s]?.titel || this.st.titel, artist: s?.r || this.st.titel, album: this.st.titel, artwork: [{ src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png' }] }); m.playbackState = this.an ? 'playing' : 'paused';
      if (!this.tasten) { this.tasten = true; m.setActionHandler('play', () => this.spiele()); m.setActionHandler('pause', () => this.halt()); m.setActionHandler('previoustrack', () => this.spiele(this.szene(-1), 0)); m.setActionHandler('nexttrack', () => this.spiele(this.szene(1), 0)); }
    } catch {}
  }
}
