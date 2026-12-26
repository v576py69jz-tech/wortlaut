/* Alles, was gezeichnet wird: Klangwelle, Stimmbild, Szenenband. Und Flächen, an denen man ziehen kann. */
import { RATE, css } from './helfer.js?v=20261227-000116';

const ruhig = () => matchMedia('(prefers-reduced-motion:reduce)').matches;
/* Bringt die Zeichenfläche auf die Auflösung des Bildschirms */
export function flaeche(c) { const b = c.clientWidth, h = c.clientHeight, d = Math.min(3, devicePixelRatio || 1); if (!b || !h) return null; if (c.width !== Math.round(b * d) || c.height !== Math.round(h * d)) { c.width = Math.round(b * d); c.height = Math.round(h * d); } const g = c.getContext('2d'); g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, b, h); return { g, b, h }; }
export const pegelVon = (x, rate = RATE) => { const f = rate / 50, n = Math.ceil(x.length / f), y = new Uint8Array(n), max = x instanceof Int16Array ? 32768 : 1; for (let i = 0; i < n; i++) { let s = 0, k = 0; for (let j = Math.floor(i * f), e = Math.min(x.length, Math.floor((i + 1) * f)); j < e; j += 4) { const v = x[j] / max; s += v * v; k++; } y[i] = Math.min(255, Math.sqrt(s / Math.max(1, k)) * 3.1 * 255); } return y; };

/* Klangwelle: gespielt hell, der Rest leiser. Neue Balken wachsen einmal von unten. */
export class Welle {
  constructor(c, werte, feld) { this.c = c; this.werte = werte; this.feld = feld; this.geburt = []; this.beob = new ResizeObserver(() => this.male()); this.beob.observe(c); }
  male() {
    const f = flaeche(this.c); if (!f) return; const { g, b, h } = f, { pegel, dauer, ort, ab = 0, von = 0, bis = Infinity, weg = [], raus = null } = this.werte(), n = Math.floor(b / 5), jetzt = performance.now(), still = ruhig();
    this.feld?.style.setProperty('transform', `scaleX(${Math.min(1, ort / (dauer || 1))})`);
    const hell = css('--hell'), hell2 = css('--hell2'), da = pegel.length / 50; let waechst = false, hoechster = 90; for (let i = 0; i < pegel.length; i++) if (pegel[i] > hoechster) hoechster = pegel[i];
    for (let i = 0; i < n; i++) {
      const t0 = ab + i / n * dauer, t1 = ab + (i + 1) / n * dauer, m = (t0 + t1) / 2; let w = 0; g.fillStyle = t1 <= ort ? hell : hell2; g.globalAlpha = t1 <= ort ? 1 : .8;
      if (t0 < da) { const a = Math.floor(t0 * 50), e = Math.max(a + 1, Math.min(pegel.length, Math.ceil(t1 * 50))); let s = 0; for (let k = a; k < e; k++) s = Math.max(s, pegel[k]); w = s / hoechster; if (!this.geburt[i]) this.geburt[i] = jetzt + (still ? -1000 : 0); const u = Math.min(1, (jetzt - this.geburt[i]) / 700); if (u < 1) waechst = true; w *= 1 - (1 - u) ** 3; } else g.globalAlpha = .35;
      if (t1 <= von || t0 >= bis || weg.some(x => m > x[0] && m < x[1])) g.globalAlpha = .22; if (raus && m > raus.von && m < raus.bis) { g.fillStyle = css('--akzent'); g.globalAlpha = 1; } const hoch = Math.max(2, w * (h - 6)); g.fillRect(i * 5 + (b - n * 5) / 2, h - hoch, 3, hoch);
    }
    g.globalAlpha = 1; if (waechst) { cancelAnimationFrame(this.r); this.r = requestAnimationFrame(() => this.male()); }
  }
  neu() { this.geburt = []; }
}

/* Stimmbild: Die Welle zeigt, wie eine Stimme klingt. Tief sind wenige breite Bögen, hoch viele schmale,
   laut ist hoch, leise flach, geflüstert ist sie gestrichelt. */
export function maleStimmbild(c, { hz = 130, laut = 0, klang = 0, fx = '' }, farbe) {
  const f = flaeche(c); if (!f) return; const { g, b, h } = f, dicke = Math.max(2, h / 17), hub = h * .36 * 10 ** (Math.max(-9, Math.min(4, laut)) / 26), wellen = Math.max(1.4, Math.min(11, hz / 34)) * Math.max(1, b / h / 1.3), n = Math.ceil(b * 1.5); g.strokeStyle = farbe || css('--hell'); g.lineWidth = dicke; g.lineJoin = 'round'; g.lineCap = 'butt'; if (fx.includes('f')) g.setLineDash([dicke, dicke * 1.1]);
  const zug = (v, a) => { g.globalAlpha = a; g.beginPath(); for (let i = 0; i <= n; i++) { const u = i / n, p = 2 * Math.PI * wellen * u, huelle = Math.sin(Math.PI * Math.min(1, Math.max(0, u * 1.06 - .03))) ** .6; let y = Math.sin(p) + (klang > 0 ? klang * .45 * Math.sin(3 * p) : 0); if (fx.includes('b')) y = Math.sign(Math.sin(p)); if (fx.includes('r')) y = Math.max(-.62, Math.min(.62, y * 1.5)) / .62 * .85; const x = dicke + u * (b - 2 * dicke) + v; g[i ? 'lineTo' : 'moveTo'](x, h / 2 - y * hub * huelle); } g.stroke(); };
  if (fx.includes('h')) zug(b * .05, .35); zug(0, 1); g.setLineDash([]); g.globalAlpha = 1;
}

/* Szenenband: Jedes Sprechstück ist so breit, wie es dauert, in der Farbe seiner Rolle. Noch nicht Vertontes ist blass. */
export function maleBand(c, stuecke, { ort = -1, sek, luft = 'transparent' } = {}) {
  const f = flaeche(c); if (!f) return; const { g, b, h } = f, ganz = sek || stuecke.at(-1)?.bis || 1; if (luft !== 'transparent') { g.fillStyle = luft; g.fillRect(0, 0, b, h); }
  for (const s of stuecke) { const x = s.von / ganz * b, w = Math.max(.6, (s.bis - s.von) / ganz * b), hoch = s.stumm ? h * .3 : h; g.globalAlpha = s.da ? 1 : .3; g.fillStyle = s.farbe; g.fillRect(x, h - hoch, w, hoch); }
  g.globalAlpha = 1; if (ort >= 0) { g.fillStyle = css('--hell'); g.fillRect(Math.min(b - 3, Math.max(0, ort / ganz * b - 1.5)), 0, 3, h); }
}

export function ziehbar(e, dauer, hin, ende) { let zieht = false; const s = ev => { const r = e.getBoundingClientRect(); hin(Math.max(0, Math.min(1, (ev.clientX - r.left) / r.width)) * dauer(), ev); }; e.addEventListener('pointerdown', ev => { if (ev.button) return; zieht = true; e.setPointerCapture(ev.pointerId); s(ev); }); e.addEventListener('pointermove', ev => zieht && s(ev)); for (const a of ['pointerup', 'pointercancel']) e.addEventListener(a, ev => { if (zieht) ende?.(ev); zieht = false; }); }
