/* Regieanweisungen werden hörbar: „(flüsternd)“, „[laut]“, „[Pause 2]“, „(über Funk)“.
   Heraus kommt, wie sich Lautstärke (dB), Tempo, Höhe (Halbtöne) und Klang ändern. */
export const NICHTS = { laut: 0, tempo: 1, hoehe: 0, fx: '', pause: 0, geste: '' };
export function deute(t) {
  t = t.replace(/^[\[(]\s*|\s*[\])]$/g, ''); const d = { ...NICHTS }, etwas = /etwas|leicht|ein wenig|ein bisschen/i.test(t) ? .5 : /sehr|ganz|extrem/i.test(t) ? 1.4 : 1, dazu = (l, m, h) => { d.laut += l * etwas; d.tempo *= 1 + (m - 1) * etwas; d.hoehe += h * etwas; };
  const p = t.match(/^(?:(lange|längere|kurze)\s+)?(?:Pause|Stille|Schweigen)(?:\s*(\d+(?:[.,]\d+)?))?\s*(?:s|Sek\.?|Sekunden?)?$/i); if (p || /(?:^|\s)(?:Pause|schweigt|wartet)(?:\s|$)/i.test(t)) { d.pause = p?.[2] ? Math.min(20, Number(p[2].replace(',', '.'))) : /lang|läng/i.test(t) ? 2.2 : /kurz/i.test(t) ? .8 : 1.2; return d; }
  if (/flüster|wisper|hauch|tuschel/i.test(t)) { d.fx = 'f'; dazu(-4, .96, 0); } else if (/leise|gedämpft|murmel|schwach/i.test(t)) dazu(-5, .96, -.2); else if (/schrei|brüll|gellend/i.test(t)) dazu(4, 1.05, 1); else if (/laut|ruf|jubel/i.test(t)) dazu(3, 1.02, .7);
  if (/langsam|zöger|zögernd|stock|stotter|bedächtig|nachdenk|müde|erschöpft|reflekt/i.test(t)) dazu(0, .87, 0); else if (/schnell|hastig|eilig|aufgeregt|hektisch|ungeduld|gehetzt|atemlos/i.test(t)) dazu(.5, 1.1, .4);
  if (/wütend|wut|zornig|zisch|streng|schroff|barsch|entrüstet|empört|böse/i.test(t)) dazu(1.5, 1.04, -.3); if (/trauri|weiner|schluchz|tränen|bitter|betrübt/i.test(t)) dazu(-2, .92, .2); if (/ängst|angst|zitter|erschrock|panisch|flehen|entsetzt/i.test(t)) dazu(-1, 1.05, .7); if (/freud|fröhlich|begeister|glücklich|heiter|staun|verwunder|überrascht/i.test(t)) dazu(.5, 1.03, .6); if (/andächtig|ehrfürchtig|ruhig|sanft|liebevoll|ernst|feierlich|respekt/i.test(t)) dazu(-1, .94, -.1); if (/emotionslos|stumpf|monoton|desinteress|gelangweilt|verächt/i.test(t)) dazu(-.5, .98, -.4); if (/(?:^|\s)tief/i.test(t)) dazu(0, .98, -1.5); if (/(?:^|\s)hoch/i.test(t)) dazu(0, 1, 1.5);
  if (/(?:über|per|aus dem) Funk(?!gerät)|am (?:anderen Ende|Telefon)|durchs? (?:das )?Telefon|aus dem (?:Radio|Lautsprecher|Telefon)|Durchsage/i.test(t)) d.fx += 'r'; if (/(?:^|\s)(?:Echo|in Gedanken|denkt|hallt|mit Hall)/i.test(t)) d.fx += 'h';
  if (/lacht|lachend|lachen|kicher/i.test(t)) d.geste = '\uE001'; else if (/seufz|stöhn/i.test(t)) d.geste = '\uE002'; else if (/keuch|atmet|atmen|schnauf|holt Luft/i.test(t)) d.geste = '\uE003'; return d;
}
/* Sagt die Anweisung überhaupt etwas, das man hören kann? */
export const wirkt = d => !!(d.laut || d.tempo !== 1 || d.hoehe || d.fx);
/* Rede in Abschnitte teilen: [{ t: Text, d: Ausdruck, pause }]. rund: auch runde Klammern sind Regie, unbekannte fallen dann weg. */
export function abschnitte(text, rund) {
  const aus = []; let d = NICHTS, geste = '', vorweg = 0;
  for (const t of text.split(rund ? /([\[(][^\])]*[\])])/ : /(\[[^\]]*\]|\((?:lacht|lachend|seufzt|atmet|flüsternd|leise|laut|kurze Pause|Pause|lange Pause)\))/i)) {
    if (!t) continue; if (/^[\[(].*[\])]$/.test(t)) { const n = deute(t); if (n.pause) { if (aus.length) aus.at(-1).pause = Math.max(aus.at(-1).pause, n.pause); else vorweg = Math.max(vorweg, n.pause); continue; } if (n.geste) geste = n.geste; if (wirkt(n)) d = n; else if (!n.geste) { if (rund) d = NICHTS; else aus.push({ t, d, pause: 0 }); } continue; }
    if (!t.trim()) continue; const g = geste ? geste + ' ' : ''; geste = ''; const v = aus.at(-1); if (v && v.d === d && !v.pause) v.t = v.t.trimEnd() + ' ' + g + t.trim(); else aus.push({ t: g + t.trim(), d, pause: 0 });
  }
  if (geste) { const v = aus.at(-1); if (v && v.d === d) v.t += ' ' + geste; else aus.push({ t: geste, d, pause: 0 }); } return { teile: aus, vorweg };
}
