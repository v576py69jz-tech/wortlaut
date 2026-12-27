/* Die Leiste unten: eine einzige Klanglinie. Sie ist still, und wo du gerade bist, schlägt sie aus.
   Die Form kommt von der gewählten Stimme, tief sind wenige breite Bögen, hoch viele schmale.
   Beim Abspielen schwingt sie mit der echten Lautstärke mit und füllt sich, so weit die Aufnahme gelaufen ist. */
import { grundtonVon } from '../motor/stimmen.js?v=20261227-133605';
import { z, stimme, spieler } from './kern.js?v=20261227-133605';
import { flaeche } from './welle.js?v=20261227-133605';
import { $, css } from './helfer.js?v=20261227-133605';

const ruhig = () => matchMedia('(prefers-reduced-motion:reduce)').matches;
let von = null, nach = null, seit = 0, hoch = 1, bild = 0, dreht = 0;
/* Wie laut es gerade ist, von 0 bis 1 */
function lautstaerke() { const k = spieler.klang, i = Math.floor(spieler.zeit * (k?.rate || 0)); for (const s of k?.stuecke || []) if (s.x && i >= s.von && i < s.von + s.x.length) { let q = 0, n = 0; for (let j = i - s.von, e = Math.min(s.x.length, j + 1800); j < e; j += 6) { q += (s.x[j] / 32768) ** 2; n++; } return Math.min(1, Math.sqrt(q / (n || 1)) * 5); } return 0; }
export function maleLeiste() {
  cancelAnimationFrame(bild); if (document.documentElement.dataset.leiste !== 'linie') return; const c = $('#linie'), a = $('#leiste [aria-current]'), f = a && flaeche(c); if (!f) return; const { g, b, h } = f, jetzt = performance.now(), rand = 24, mitte = a.offsetLeft + a.offsetWidth / 2, ziel = { x: mitte, w: Math.min(Math.min(a.offsetWidth, 116) / 2, mitte - rand + 4, b - rand + 4 - mitte) };
  if (!nach) von = nach = ziel; else if (Math.abs(ziel.x - nach.x) > .5) { const s = stelle(jetzt); von = s; nach = ziel; seit = ruhig() ? 0 : jetzt; }
  const s = stelle(jetzt), an = spieler.an && !spieler.wartet, soll = an ? .3 + lautstaerke() * .95 : 1; hoch += (soll - hoch) * (an ? .35 : .12); if (an && !ruhig()) dreht += .09; else dreht *= .9;
  /* Auf flachen Bildschirmen ist die Leiste niedriger, dann schlägt die Welle weniger aus */
  const flach = h < 54, y0 = h - (flach ? 11 : 16), hub = (flach ? 5.5 : h < 60 ? 9 : 10.5) * hoch * s.eng, wellen = Math.max(1.5, Math.min(6, (grundtonVon(stimme(z.stimme)) || 150) / 42)) * s.w / 44, teil = an ? Math.min(1, spieler.zeit / (spieler.klang.dauer || 1)) : null, akzent = css('--akzent'), hell = css('--hell');
  const zug = (x0, x1, farbe, alpha, dicke) => { if (x1 <= x0) return; g.strokeStyle = farbe; g.globalAlpha = alpha; g.lineWidth = dicke; g.beginPath(); for (let x = x0; ; x = Math.min(x1, x + .75)) { const u = (x - s.x) / s.w, y = Math.abs(u) < 1 ? Math.sin(u * Math.PI * wellen + dreht) * hub * Math.cos(u * Math.PI / 2) ** 1.3 : 0; g[x === x0 ? 'moveTo' : 'lineTo'](x, y0 - y); if (x >= x1) break; } g.stroke(); };
  g.lineCap = 'round'; g.lineJoin = 'round'; zug(rand, b - rand, hell, .32, 2);
  if (teil === null) zug(Math.max(rand, s.x - s.w), Math.min(b - rand, s.x + s.w), akzent, 1, flach ? 3 : 4.5); else { const da = rand + (b - rand * 2) * teil; zug(Math.max(rand, da, s.x - s.w), Math.min(b - rand, s.x + s.w), hell, .85, flach ? 2.5 : 3.5); zug(rand, da, akzent, 1, flach ? 3 : 4.5); } g.globalAlpha = 1;
  if (an || jetzt - seit < 460 || Math.abs(hoch - 1) > .01 || Math.abs(dreht) > .01) bild = requestAnimationFrame(maleLeiste);
}
/* Unterwegs wird der Ausschlag flacher und breiter, am Ziel richtet er sich wieder auf */
function stelle(t) { const u = seit ? Math.min(1, (t - seit) / 440) : 1, e = 1 - (1 - u) ** 3, m = Math.sin(Math.PI * u); return { x: von.x + (nach.x - von.x) * e, w: (von.w + (nach.w - von.w) * e) * (1 + m * .35), eng: 1 - m * .55 }; }
export function leisteAn() { new ResizeObserver(() => { nach = null; maleLeiste(); }).observe($('#leiste')); spieler.addEventListener('stand', maleLeiste); document.fonts?.ready.then(() => { nach = null; maleLeiste(); }); new MutationObserver(maleLeiste).observe(document.documentElement, { attributeFilter: ['data-farbe', 'data-licht', 'data-leiste'] }); }
