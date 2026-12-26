/* Regieanweisungen werden hörbar: „(flüsternd)“, „[laut]“, „[Pause 2]“, „(über Funk)“.
   Heraus kommt, wie sich Lautstärke (dB), Tempo, Höhe (Halbtöne) und Klang ändern. */
import { mischeKette } from './klang.js?v=20261226-155332';
export const NICHTS = { laut: 0, tempo: 1, hoehe: 0, fx: '', pause: 0, geste: '' };
export function deute(t) {
  t = t.replace(/^[\[(]\s*|\s*[\])]$/g, ''); const d = { ...NICHTS }, etwas = /etwas|leicht|ein wenig|ein bisschen/i.test(t) ? .5 : /sehr|ganz|extrem/i.test(t) ? 1.4 : 1, dazu = (l, m, h) => { d.laut += l * etwas; d.tempo *= 1 + (m - 1) * etwas; d.hoehe += h * etwas; };
  const p = t.match(/^(?:(lange|längere|kurze)\s+)?(?:Pause|Stille|Schweigen)(?:\s*(\d+(?:[.,]\d+)?))?\s*(?:s|Sek\.?|Sekunden?)?$/i); if (p || /(?:^|\s)(?:Pause|schweigt|wartet)(?:\s|$)/i.test(t)) { d.pause = p?.[2] ? Math.min(20, Number(p[2].replace(',', '.'))) : /lang|läng/i.test(t) ? 2.2 : /kurz/i.test(t) ? .8 : 1.2; return d; }
  if (/flüster|wisper|hauch|tuschel/i.test(t)) { d.fx = 'f'; dazu(-4, .96, 0); } else if (/leise|gedämpft|murmel|schwach/i.test(t)) dazu(-5, .96, -.2); else if (/schrei|brüll|gellend/i.test(t)) dazu(4, 1.05, 1); else if (/laut|ruf|jubel/i.test(t)) dazu(3, 1.02, .7);
  if (/langsam|zöger|zögernd|stock|stotter|bedächtig|nachdenk|müde|erschöpft|reflekt/i.test(t)) dazu(0, .87, 0); else if (/schnell|hastig|eilig|aufgeregt|hektisch|ungeduld|gehetzt|atemlos/i.test(t)) dazu(.5, 1.1, .4);
  if (/wütend|wut|zornig|zisch|streng|schroff|barsch|entrüstet|empört|böse/i.test(t)) dazu(1.5, 1.04, -.3); if (/trauri|weiner|schluchz|tränen|bitter|betrübt/i.test(t)) dazu(-2, .92, .2); if (/ängst|angst|zitter|erschrock|panisch|flehen|entsetzt/i.test(t)) dazu(-1, 1.05, .7); if (/freud|fröhlich|begeister|glücklich|heiter|staun|verwunder|überrascht/i.test(t)) dazu(.5, 1.03, .6); if (/andächtig|ehrfürchtig|ruhig|sanft|liebevoll|ernst|feierlich|respekt/i.test(t)) dazu(-1, .94, -.1); if (/emotionslos|stumpf|monoton|desinteress|gelangweilt|verächt/i.test(t)) dazu(-.5, .98, -.4); if (/(?:^|\s)tief/i.test(t)) dazu(0, .98, -1.5); if (/(?:^|\s)hoch/i.test(t)) dazu(0, 1, 1.5);
  if (/(?:über|per|aus dem) Funk(?!gerät)|am (?:anderen Ende|Telefon)|durchs? (?:das )?Telefon|aus dem (?:Radio|Lautsprecher|Telefon)|Durchsage/i.test(t)) d.fx += 'r'; if (/(?:^|\s)(?:Echo|in Gedanken|denkt|hallt|mit Hall)/i.test(t)) d.fx += 'h';
  /* Manche Gefühle hört man auch im Klang, nicht nur an Tempo und Höhe */
  const f = /wütend|zornig|brüll|zisch|empört/i.test(t) ? 'wuetend' : /weiner|schluchz|trauri|tränen/i.test(t) ? 'traurig' : /ängst|angst|zitter|panisch/i.test(t) ? 'aengstlich' : /zärtlich|liebevoll/i.test(t) ? 'zart' : /ruf|gellend/i.test(t) ? 'rufend' : null; if (f) { const s = STIMMUNGEN[f][1]; if (s.kette) d.kette = s.kette; if (s.leben) d.leben = s.leben; }
  if (/lacht|lachend|lachen|kicher/i.test(t)) d.geste = '\uE001'; else if (/seufz|stöhn/i.test(t)) d.geste = '\uE002'; else if (/keuch|atmet|atmen|schnauf|holt Luft/i.test(t)) d.geste = '\uE003'; return d;
}
/* Sagt die Anweisung überhaupt etwas, das man hören kann? */
export const wirkt = d => !!(d.laut || d.tempo !== 1 || d.hoehe || d.fx);
/* Rede in Abschnitte teilen: [{ t: Text, d: Ausdruck, pause }]. rund: auch runde Klammern sind Regie, unbekannte fallen dann weg. */
export function abschnitte(text, rund) {
  const aus = []; let d = NICHTS, geste = '', vorweg = 0;
  for (const t of text.split(rund ? /([\[(][^\])]*[\])])/ : /(\[[^\]]*\]|\((?:lacht|lachend|seufzt|atmet|flüsternd|leise|laut|kurze Pause|Pause|lange Pause)\))/i)) {
    if (!t) continue; if (/^[\[(]\s*(?:normal|neutral)\s*[\])]$/i.test(t)) { d = NICHTS; continue; } if (/^[\[(].*[\])]$/.test(t)) { const n = deute(t); if (n.pause) { if (aus.length) aus.at(-1).pause = Math.max(aus.at(-1).pause, n.pause); else vorweg = Math.max(vorweg, n.pause); continue; } if (n.geste) geste = n.geste; if (wirkt(n)) d = n; else if (!n.geste) { if (rund) d = NICHTS; else aus.push({ t, d, pause: 0 }); } continue; }
    if (!t.trim()) continue; const g = geste ? geste + ' ' : ''; geste = ''; const v = aus.at(-1); if (v && v.d === d && !v.pause) v.t = v.t.trimEnd() + ' ' + g + t.trim(); else aus.push({ t: g + t.trim(), d, pause: 0 });
  }
  if (geste) { const v = aus.at(-1); if (v && v.d === d) v.t += ' ' + geste; else aus.push({ t: geste, d, pause: 0 }); } return { teile: aus, vorweg };
}

/* ---------- Stimmungen ----------
   Zum Auswählen für einzelne Sätze und Zeilen. Jede ist ein Bündel aus Tempo, Höhe, Lautstärke, Lebendigkeit und Klang. */
export const STIMMUNGEN = {
  froh: ['Fröhlich', { laut: .8, tempo: 1.05, hoehe: .8, leben: 1.06, kette: { hoehen: 1.5 } }], aufgeregt: ['Aufgeregt', { laut: 1.5, tempo: 1.15, hoehe: 1, leben: 1.1 }], zart: ['Zärtlich', { laut: -2.5, tempo: .92, hoehe: .1, leben: .92, kette: { hauch: .16, hoehen: -1.5 } }], ruhig: ['Ruhig', { laut: -1.2, tempo: .91, hoehe: -.2, leben: .88 }],
  feierlich: ['Feierlich', { laut: .4, tempo: .87, hoehe: -.5, leben: .92, kette: { bass: 2, raum: .18 } }], nachdenklich: ['Nachdenklich', { laut: -1.8, tempo: .86, hoehe: -.3, leben: .92 }], traurig: ['Traurig', { laut: -2.4, tempo: .86, hoehe: -.5, leben: .86, kette: { zittern: .12, hoehen: -2.5 } }], aengstlich: ['Ängstlich', { laut: -1.5, tempo: 1.07, hoehe: 1, leben: 1.08, kette: { zittern: .3, hauch: .14 } }],
  wuetend: ['Wütend', { laut: 2.6, tempo: 1.07, hoehe: .1, leben: 1.1, kette: { rau: .22, mitte: 2.5, dichte: .4 } }], streng: ['Streng', { laut: 1.2, tempo: .96, hoehe: -.7, leben: .9, kette: { mitte: 2, dichte: .3 } }], spoettisch: ['Spöttisch', { laut: .2, tempo: .95, hoehe: .6, leben: 1.1 }], muede: ['Müde', { laut: -2.4, tempo: .82, hoehe: -.8, leben: .84, kette: { hauch: .16, hoehen: -2 } }],
  rufend: ['Rufend', { laut: 3.4, tempo: 1.01, hoehe: 1.4, leben: 1.08, kette: { mitte: 3, dichte: .4, raum: .14 } }], leise: ['Leise', { laut: -5, tempo: .96, hoehe: -.1, leben: .92, kette: { hauch: .12 } }], fluesternd: ['Flüsternd', { laut: -4, tempo: .95, fx: 'f' }]
};
/* Ausdruck stärker oder schwächer: 0 schaltet ihn ab, 1 lässt ihn, wie er ist */
export function staerke(d, f) { if (f === 1 || !d) return d; const k = {}; for (const n in d.kette || {}) k[n] = d.kette[n] * f; return { ...d, laut: (d.laut || 0) * f, tempo: 1 + ((d.tempo || 1) - 1) * f, hoehe: (d.hoehe || 0) * f, fx: f > .3 ? d.fx || '' : '', ...(d.leben ? { leben: 1 + (d.leben - 1) * f } : {}), kette: mischeKette(k) }; }
/* Mehrere Ausdrücke gelten zusammen: erst die Regie im Text, dann die Einstellung der Zeile */
export function zusammen(...a) { const l = a.filter(Boolean), r = { laut: 0, tempo: 1, hoehe: 0, fx: '' }; for (const d of l) { r.laut += d.laut || 0; r.tempo *= d.tempo || 1; r.hoehe += d.hoehe || 0; r.fx += d.fx || ''; if (d.leben) r.leben = (r.leben || 1) * d.leben; if (d.ausdruck) r.ausdruck = d.ausdruck; } const k = mischeKette(...l.map(d => d.kette)); if (k) r.kette = k; if (r.leben) r.leben = Math.round(Math.max(.6, Math.min(1.25, r.leben)) * 100) / 100; return r; }
/* Was an einer Stelle von Hand eingestellt ist: { stimmung, stark, tempo, hoehe, laut, pause, fassung } → Ausdruck */
export function ausStelle(s) { return s ? zusammen(s.stimmung && STIMMUNGEN[s.stimmung] ? staerke(STIMMUNGEN[s.stimmung][1], s.stark ?? 1) : null, { tempo: s.tempo || 1, hoehe: s.hoehe || 0, laut: s.laut || 0 }) : null; }
