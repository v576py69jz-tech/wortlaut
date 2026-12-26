/* Vertont ein ganzes Stück im Hintergrund, Stapel für Stapel. Jedes fertige Sprechstück liegt sofort als MP3 im Browser.
   Unterbrechen, Seite schließen, später weitermachen: Es geht immer dort weiter, wo noch etwas fehlt. */
import * as lager from './lager.js?v=20261226-230218';
import { abbrechenHinten, imHintergrund, istApfel, mp3Teil, offenes, beende } from './motoren.js?v=20261226-230218';
import { dauerVon } from '../motor/stueck.js?v=20261226-230218';
import { zumMotor, sprecheMit, merkeTakt, pruefeModelle, kern } from './kern.js?v=20261226-230218';
import { RATE, wach } from './helfer.js?v=20261226-230218';

const STAPEL = 10;
/* Was schon da ist: Kennung → Zahl der MP3-Bilder (je 26 Millisekunden). Beides steht im Schlüssel. */
export async function vorhanden(id) { const m = new Map(); for (const k of await lager.schluessel('zeilen', id + ':')) { const [, a, n] = k.split(':'); m.set(a, Number(n)); } return m; }
export const zeile = (id, k, n) => lager.eins('zeilen', `${id}:${k}:${n}`).then(x => x?.b);

export class Vertoner extends EventTarget {
  constructor() { super(); this.job = null; imHintergrund(this); }
  sag(art, mehr) { this.dispatchEvent(new CustomEvent(art, { detail: mehr })); }
  laeuft(id) { return this.job?.id === id; }
  start(id, teile, da, e, ab = 0) {
    this.halt(); const j = this.job = { id, teile, da, e, ab, aus: false, fehl: new Map(), gerechnet: 0, sek: 0, pannen: 0, laden: null, weicht: false }; wach(true);
    this.#lauf(j).then(() => null, f => f).then(f => { if (this.job === j) { this.job = null; wach(false); this.sag('ende', { id, fehler: f, offen: this.offen(j).length }); } }); this.sag('stand'); return j;
  }
  halt() { const j = this.job; if (!j) return; j.aus = true; this.job = null; j.wecke?.(); abbrechenHinten(); wach(false); this.sag('stand'); }
  /* Platz machen für etwas Eiliges, danach geht es von selbst weiter */
  weiche() { const j = this.job; if (!j) return; j.weicht = true; abbrechenHinten(); return j.frei; }
  weiter() { const j = this.job; if (!j) return; j.weicht = false; j.wecke?.(); }
  offen(j) { const s = new Set(); return j.teile.filter(x => !x.stumm && !x.klang && !j.da.has(x.k) && !s.has(x.k) && s.add(x.k)); }
  /* Sekunden, die es noch dauert. null, solange es dafür keine Messung gibt. */
  rest() { const j = this.job; return j?.sek > 2 ? this.offen(j).reduce((s, x) => s + dauerVon(x, j.e), 0) * j.gerechnet / j.sek : null; }
  #stapel(j) {
    const o = this.offen(j).filter(x => (j.fehl.get(x.k) || 0) < 2); if (!o.length) return []; const start = o.findIndex(x => x.nr >= j.ab), r = start > 0 ? [...o.slice(start), ...o.slice(0, start)] : o;
    /* Auf iPhone und iPad erst alles mit dem Modell, das gerade geladen ist */
    const geladen = istApfel && offenes().find(a => r.some(x => x.v.art === a)), art = geladen || r[0].v.art; const st = r.filter(x => x.v.art === art).slice(0, STAPEL);
    /* Qwen muss sich in jede Stimme neu einhören, deshalb kommen gleiche hintereinander */
    if (art === 'qwen') { const erst = new Map(st.map(x => [x.v.stimme, 0])); [...erst.keys()].forEach((k, i) => erst.set(k, i)); st.sort((a, b) => erst.get(a.v.stimme) - erst.get(b.v.stimme)); } return st;
  }
  async #lauf(j) {
    while (!j.aus) {
      if (j.weicht) { await new Promise(r => j.wecke = r); j.wecke = null; continue; }
      const st = this.#stapel(j); if (!st.length) return; let frei; j.frei = new Promise(r => frei = r);
      try { await this.#rechne(j, st); j.pannen = 0; }
      catch (e) {
        if (e.name === 'AbortError') continue; if (e.name === 'NetzFehler' || e.name === 'QuotaExceededError' || ++j.pannen > 3) throw e; console.warn('Stapel misslungen', e);
        const x = st.find(x => !j.da.has(x.k)); if (x) j.fehl.set(x.k, (j.fehl.get(x.k) || 0) + 1); beende(x?.v.art);
      } finally { j.laden = j.vorbild = null; frei(); }
    }
  }
  async #rechne(j, st) {
    const art = st[0].v.art, wege = []; let seit = 0, rechnen = 0, ton = 0;
    await sprecheMit(art, st.map((x, i) => ({ ...zumMotor(i, x.text, x.v, j.e, x.start), chor: x.chor })), j.e, d => {
      if (d.art === 'laden') { j.laden = d.alles > 2e6 ? d : null; this.sag('stand'); } else if (d.art === 'vorbild') { j.laden = null; j.vorbild = d; this.sag('stand'); } else if (d.art === 'bereit') { j.laden = j.vorbild = null; seit = performance.now(); kern.fehlend[art] = 0; this.sag('stand'); }
      else if (d.art === 'teil') { const t = performance.now(), x = st[d.nr], s = d.pcm.length / RATE; j.gerechnet += (t - seit) / 1000; rechnen += (t - seit) / 1000; seit = t; j.sek += s; ton += s; wege.push(this.#lege(j, x.k, d.pcm)); }
    }, true, art === 'qwen' ? [...new Set(this.offen(j).filter(x => x.v.art === art).map(x => x.v.stimme))] : []).finally(() => Promise.allSettled(wege)); merkeTakt(art, j.e.qualitaet, rechnen, ton); await Promise.all(wege); pruefeModelle();
  }
  async #lege(j, k, pcm) { const { b, n } = await mp3Teil(pcm, RATE); await lager.lege('zeilen', { id: `${j.id}:${k}:${n}`, b }); j.da.set(k, n); this.sag('neu', { id: j.id, k }); }
}
export const vertoner = new Vertoner();
