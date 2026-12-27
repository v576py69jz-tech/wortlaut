/* Macht aus den Absätzen eines Dokuments ein Stück: Szenen, Reden, Regie, Geräusche und Rollen.
   Leitet je Rolle ein Stimmbild ab (wer spricht, wie alt, in welchem Ton) und besetzt sie passend.
   Läuft ohne Browser (tests/stueck.test.js). */
import { saetze, sprechbar, stuecke, leseAussprache, rohText } from './text.js?v=20261227-123423';
import { FERTIG, fuerMotor, artFuer } from './stimmen.js?v=20261227-123423';
import { deute, abschnitte, staerke, zusammen, ausStelle } from './regie.js?v=20261227-123423';

/* ---------- Wörterlisten ---------- */
const menge = s => new Set(s.toLowerCase().split(/[\s|]+/));
const HERREN = menge('Abel Abraham Adam Adrian Alexander Anders Andreas Anton Armin Arne Arno Arthur August Bastian Ben Benjamin Bernd Bernhard Björn Bob Boris Carl Caspar Christian Christoph Clemens Daniel David Dennis Detlef Dieter Dietmar Dirk Dominik Eberhard Eckhard Eduard Elia Elias Emil Erhard Erich Erik Ernst Eugen Fabian Felix Ferdinand Finn Florian Frank Franz Frederik Friedrich Fritz Georg Gerhard Gideon Gregor Günter Günther Gustav Hannes Hans Harald Hartmut Heiko Heiner Heinrich Heinz Helge Helmut Henning Henrik Henry Herbert Hermann Herodes Holger Horst Hugo Ingo Isaak Jakob Jan Jannik Jens Jeremia Jesaja Jesus Joachim Jochen Joel Johann Johannes John Jona Jonas Jonathan Jörg Josef Joseph Joshua Josua Judas Julian Jürgen Justus Kai Karl Karsten Kevin Klaus Konrad Konstantin Kurt Lars Leander Lenn Leo Leon Leonard Levi Linus Lorenz Louis Luca Lucas Ludwig Luis Lukas Luke Magnus Malte Manfred Manuel Marc Marcel Marco Marius Mark Markus Martin Marvin Matteo Matthäus Matthias Max Maximilian Michael Mika Milan Mirko Mose Moritz Nathan Nico Niklas Niko Nikolaus Nils Noah Norbert Olaf Ole Oliver Oskar Otto Pascal Patrick Paul Paulus Pete Peter Petrus Philipp Pilatus Rafael Ralf Reinhard René Richard Robert Robin Roland Rolf Roman Rüdiger Rudolf Samuel Saul Saulus Sebastian Siegfried Silas Simeon Simon Stefan Stephan Stephanus Steven Sven Theo Theodor Thomas Thorsten Till Tim Timo Timotheus Tobias Tom Toni Torben Torsten Udo Ulrich Uwe Valentin Viktor Vincent Volker Walter Werner Wilhelm Willi Wolfgang Zachäus');
const DAMEN = menge('Agnes Alexandra Alina Amelie Andrea Angela Angelika Anika Anja Anke Anna Annabell Anne Annette Annika Antje Antonia Astrid Barbara Beate Bettina Bianca Birgit Birte Brigitte Carina Carla Carolin Caroline Charlotte Christa Christel Christiane Christin Christina Christine Clara Claudia Cornelia Dagmar Damaris Daniela Debora Deborah Delila Denise Diana Dora Doris Dorothea Edith Elena Elisa Elisabeth Elke Ella Ellen Elsa Emilia Emily Emma Erika Esther Eva Evelyn Felicitas Finja Florentine Florine Franziska Frieda Friederike Gabi Gabriele Gerda Gertrud Gisela Greta Gudrun Hanna Hannah Hedwig Heide Heike Helena Helene Helga Henriette Hilde Ida Ilse Ines Inga Inge Ingrid Irene Iris Irma Isabel Isabella Jana Jasmin Jessica Johanna Jolina Josephine Judith Julia Juliane Jutta Karin Karina Karla Karoline Katharina Kathrin Katja Katrin Kerstin Klara Kristin Kristina Lara Laura Lea Leah Lena Leni Leonie Lia Lilli Lily Lina Linda Lisa Lotta Lotte Louisa Louise Luisa Luise Lydia Magdalena Maike Maja Manuela Mara Margarete Margit Maria Marianne Marie Marina Marion Marlene Marta Martha Martina Mathilda Maya Melanie Merle Mia Michaela Michelle Mila Mina Miriam Mirjam Mona Monika Nadine Nadja Naemi Naomi Natalie Nele Nicole Nina Nora Olga Olivia Paula Petra Pia Rachel Rahel Ramona Rebecca Rebekka Regina Renate Ricarda Rita Romy Rosa Rosalie Rut Ruth Sabine Sabrina Salome Sandra Sara Sarah Silke Silvia Simone Sina Sofia Sofie Sonja Sophia Sophie Stefanie Stella Stephanie Susanna Susanne Svenja Sybille Tabea Tabitha Tamara Tanja Theresa Tina Ulrike Ursula Uta Ute Valentina Vanessa Vera Verena Veronika Viktoria Vivian Wiebke Yvonne Zoe');
const M_WORT = '(?:Stief|Groß|Schwieger|Zwillings|Dorf|Medizin|Kauf|Haupt|Edel|Ehe|Schamanen|Ober|Unter)?(?:vater|papa|opa|onkel|bruder|brüderchen|cousin|vetter|neffe|sohn|söhnchen|enkel|schwager|mann|junge|bursche|bürschlein|knabe|knirps|herr|könig|prinz|kaiser|fürst|graf|ritter|häuptling|schamane|missionar|pastor|pfarrer|priester|prophet|mönch|hirte|hirt|wirt|bauer|soldat|general|offizier|polizist|kommissar|richter|anwalt|arzt|doktor|lehrer|direktor|chef|händler|fischer|jäger|krieger|bote|diener|knecht|räuber|dieb|pilot|kapitän|matrose|nachbar|meister|geselle|wächter|zöllner|pharisäer|teufel|vorleser)';
const W_WORT = '(?:Stief|Groß|Schwieger|Zwillings|Ehe|Haus)?(?:mutter|mama|oma|tante|schwester|cousine|kusine|nichte|tochter|enkelin|schwägerin|frau|mädchen|dame|fräulein|königin|prinzessin|kaiserin|fürstin|gräfin|magd|witwe|nonne|hexe|fee|erzählerin|sprecherin|lehrerin|ärztin|nachbarin|freundin|missionarin|wirtin|bäuerin|dienerin|schülerin|händlerin|jägerin|richterin|chefin|prophetin|vorleserin|bewohnerin)';
const KIND = /(?:^|\P{L})(?:Kind|Junge|Mädchen|Knirps|Bürschlein|Baby|Kleiner|Kleine|Schüler|Schülerin|Bub|Knabe|Enkel|Enkelin)(?:$|\P{L})/u, ALT = /(?:^|\P{L})(?:Oma|Opa|Großmutter|Großvater|Greis|Greisin|Alter|Alte|Ältester|Ahne)(?:$|\P{L})/u;
const ERZAEHLER = /^(?:Erzähler(?:in)?|Sprecher(?:in)?|Vorleser(?:in)?|Moderator(?:in)?|Lektor(?:in)?|Off|Erzählstimme)(?:\s*\d+)?$/i, GRUPPE = /^(?:Alle|Beide|Chor|Gemeinsam|Menge|Volk|Leute|Dorfbewohner|Kinder|Männer|Frauen|Stimmen)$/i;
const NEUTRAL = /^(?:\p{L}*bewohner|Sprecher|Erzähler|Person|Stimme|Gast|Zuschauer|Passant|Kind|Freund|Teilnehmer|Figur|Rolle|Mitglied|Gemeindeglied|Besucher|Leser|Indianer|Zeuge)$/iu;
const KEIN_NAME = /^(?:Personen|Rollen|Mitwirkende|Besetzung|Darsteller|Figuren|Ort|Zeit|Dauer|Bühne|Bühnenbild|Requisiten?|Kostüme?|Musik|Lied(?:er)?|Licht|Ton|Geräusche?|Regie|Technik|Hinweis(?:e)?|Anmerkung(?:en)?|Szene|Akt|Bild|Inhalt|Thema|Ziel|Autor|Text|Datum|Quelle|Achtung|Wichtig|PS|Klavier|Video|Beamer|Folie|Einspieler|Sound|SFX)\b/i;
const SZENE = /^(?:(?:\d+|[IVX]+)\s*\.?\s+|(?:Erste|Zweite|Dritte|Vierte|Fünfte|Sechste|Siebte|Achte|Neunte|Zehnte|Elfte|Zwölfte|Letzte)[rs]?\s+)?(?:Szene|Akt|Aufzug|Auftritt|Bild|Kapitel|Teil|Prolog|Epilog|Vorspiel|Nachspiel|Zwischenspiel|Einführung|Einleitung|Finale|Station)(?![\p{L}])[^.!?]{0,70}$/iu;
const TITEL_WORT = t => /^[\p{Lu}\d\s.,'’-]+$/u.test(t) && /\p{Lu}{3}/u.test(t) ? t.toLowerCase().replace(/(^|[\s.'’-])(\p{L})/gu, (m, a, b) => a + b.toUpperCase()) : t;
const sauber = n => n.replace(/\s+/g, ' ').replace(/\s*\([^)]*\)\s*$/, '').replace(/[:.,\s]+$/, '').trim(), flucht = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const bereich = n => { const m = n.match(/^(.*?)\s*(\d+)\s*(?:[-–]|bis)\s*(\d+)$/); if (!m || m[3] - m[2] > 30 || m[3] - m[2] < 1) return [n]; const a = []; for (let i = Number(m[2]); i <= Number(m[3]); i++) a.push((m[1] + ' ' + i).trim()); return a; };
const namen = t => t.replace(/^[\[(]|[\])]$/g, '').split(/\s*[,;/]\s*|\s+(?:und|&|\+)\s+/).map(s => s.trim()).filter(Boolean).flatMap(bereich);

/* ---------- Gliederung ---------- */
const DOPPEL = /^((?:[\p{Lu}\d][\p{L}\p{N}.'’-]*)(?:(?:\s*[,&+/]\s*|\s+)[\p{L}\p{N}.'’-]+){0,4})\s*(\([^)]{1,70}\))?\s*:\s*(.*)$/u, PUNKT = /^((?:\p{Lu}[\p{Lu}\d'’-]+)(?:\s+[\p{Lu}\d][\p{Lu}\d'’.-]*){0,3})\s*(\([^)]{1,70}\))?\s*\.\s+(\S.*)$/u, STRICH = /^(\p{Lu}[\p{L}\p{N}.'’-]*(?:\s[\p{L}\p{N}.'’-]+){0,2})\s*(\([^)]{1,70}\))?\s+[–—-]\s+(\S.*)$/u;
const nurName = p => !p.label && p.t.length <= 34 && p.t.split(/\s+/).length <= 4 && /^[\p{Lu}\d][\p{L}\p{N} .'’&()-]*:?$/u.test(p.t) && !SZENE.test(p.t) && !KEIN_NAME.test(p.t) && (p.b > .9 || p.mitte || /^[\p{Lu}\d\s.'’()-]+$/u.test(p.t));

export function gliedere(absaetze, datei = '') {
  const a = absaetze.filter(p => p.t || p.label).map(p => ({ ...p })), spaltig = a.filter(p => p.label).length > Math.max(3, a.length * .08), breit = spaltig ? haeufig(a.filter(p => p.label).map(p => p.x)) : 0;
  /* Titel: die erste Zeile, wenn sie hervorgehoben ist */
  let titel = ''; if (a[0] && !a[0].label && a[0].t.length <= 90 && !SZENE.test(a[0].t) && (a[0].mitte || a[0].b > .8 || a[0].gross > 1.08 || a[0].kopf || a[1]?.nachLeer && a[0].t.length < 70 && !/[.!?:,;]$/.test(a[0].t) && !DOPPEL.test(a[0].t))) titel = a.shift().t;
  /* Welche Schreibweise hat das Dokument für Rollen? */
  const zaehle = r => { const z = new Map(); for (const p of a) { if (p.label) continue; const m = p.t.match(r); if (m && links(p) && !KEIN_NAME.test(m[1]) && m[1].length <= 38) { const k = sauber(m[1]).toLowerCase(); z.set(k, (z.get(k) || 0) + 1); } } return z; }, links = p => !spaltig || p.x < breit - 20 && !p.mitte;
  const doppel = zaehle(DOPPEL), bekannt = new Map(), merke = n => { n = sauber(n); if (!n || n.length > 40) return null; const k = n.toLowerCase(); if (!bekannt.has(k)) bekannt.set(k, { name: TITEL_WORT(n), oft: 0 }); return bekannt.get(k); };
  for (const p of a) if (p.label) p.label = sauber(p.label);
  for (const p of a) if (/^\[[^\]]{2,300}\]$/.test(p.t) && /^\[\s*[\p{Lu}\d]/u.test(p.t) && !/Pause|Stille|lacht|seufzt|atmet/i.test(p.t)) p.liste = namen(p.t).map(n => { merke(n); return sauber(n); });
  const viele = [...doppel.values()].filter(n => n > 1).length, art = spaltig || [...doppel.values()].reduce((x, y) => x + y, 0) >= 2 && (viele || doppel.size >= 2) ? 'doppel' : [...zaehle(PUNKT).values()].filter(n => n > 1).length > 1 ? 'punkt' : (() => { const z = {}; for (const p of a) if (nurName(p)) { const k = sauber(p.t).toLowerCase(); z[k] = (z[k] || 0) + 1; } return Object.values(z).filter(n => n > 1).length > 1; })() ? 'zeile' : [...zaehle(STRICH).values()].filter(n => n > 1).length > 1 ? 'strich' : 'prosa';
  /* Personenverzeichnis am Anfang: Name, Beschreibung */
  const steckbrief = {}; { const i = a.findIndex(p => /^(?:Personen|Rollen|Mitwirkende|Figuren|Besetzung)(?:\s*:)?$/i.test(p.t) || /^(?:Personen|Rollen|Figuren)$/i.test(p.label || '')); if (i >= 0 && i < 40) for (let j = i + 1; j < a.length && j < i + 60; j++) { const p = a[j]; if (SZENE.test(p.t) || p.label && doppel.get(p.label.toLowerCase()) > 1) break; const m = (p.label ? p.label + ': ' + p.t : p.t).match(/^([\p{Lu}\d][^,:–(]{0,34}?)\s*(?:[,:(–]|\s-\s)\s*(.*)$/u) || (p.t.length < 34 && [0, p.t, '']); if (!m || p.t.length > 160) break; const n = merke(m[1]); if (n) steckbrief[n.name] = m[2]; p.weg = true; if (j === i + 1) a[i].weg = true; } }

  const zeilen = [], szenen = [], mittlere = p => !spaltig || p.spalte || p.x >= breit - 20; let szene = null, wer = null, mitteilung = 0; const buehne = new Set();
  const neueSzene = t => { szene = { titel: t, besetzung: [] }; szenen.push(szene); wer = null; buehne.clear(); }, dazu = z => { if (!szene) neueSzene(''); zeilen.push({ s: szenen.length - 1, ...z }); };
  const rede = (name, regie, text) => { const n = merke(name); n.oft++; wer = n; const t = ((regie ? regie + ' ' : '') + text).trim(); if (t) sprich(t); }, sprich = t => { if (/^[\[(][^\])]*[\])]\.?$/.test(t)) regieZeile(t); else dazu({ a: 'rede', r: wer.name, t }); };
  function regieZeile(t, farbe) {
    const nackt = t.replace(/^[\[(]|[\])]\.?$/g, '').trim(), nr = t.match(/^(\d{1,3}\s*[-.]\s*\d{1,3}[a-z]?)\s*[-–:.]?\s*(.+)$/);
    if (nr) { dazu({ a: 'ton', nr: nr[1].replace(/\s/g, ''), t: nr[2].replace(/^[\[(]|[\])]$/g, '') }); return; }
    if (/^(?:kurze |lange |längere )?(?:Pause|Stille|Schweigen)$/i.test(nackt)) { dazu({ a: 'still', t: nackt, p: /lang/i.test(nackt) ? 2.6 : /kurz/i.test(nackt) ? 1.2 : 1.8 }); return; }
    if (/Klavier|Musik|Lied|Orgel|Gitarre|Gesang|singen|singt|Instrumental|Melodie|Geige|Flöte/i.test(nackt) && !/^\p{L}+ (?:geht|kommt)/u.test(nackt)) { dazu({ a: 'musik', t: nackt }); return; }
    if (/^(?:Geräusch|Ton|Sound|SFX|Donner|Knall|Klopfen|Türklingel|Telefon)/i.test(nackt)) { dazu({ a: 'ton', t: nackt }); return; }
    /* Zeilen nur aus Namen: Auftritt oder Abgang. Die Farbe verrät es (grün, rot), sonst wer schon da ist. */
    const n = namen(nackt).map(x => { const k = x.toLowerCase(); if (bekannt.has(k)) return [bekannt.get(k).name, '']; for (const [b, v] of [...bekannt].sort((x, y) => y[0].length - x[0].length)) if (k.startsWith(b + ' ')) return [v.name, x.slice(b.length).trim()]; return null; });
    if (n.length && n.every(Boolean) && nackt.length < 160) { const wie = ton(farbe), rest = n.map(x => x[1]).join(' '), auf = wie === 'gruen' || wie !== 'rot' && (/\b(?:auf|kommt|kommen|erscheint|tritt|treten)\b/i.test(rest) || !/\b(?:ab|geht|gehen|weg|verlässt|ablegen)\b/i.test(rest) && !n.every(x => buehne.has(x[0]))); for (const x of n) auf ? buehne.add(x[0]) : buehne.delete(x[0]); dazu({ a: auf ? 'auf' : 'ab', t: nackt, wer: n.map(x => x[0]) }); return; }
    dazu({ a: 'regie', t: nackt });
  }
  for (const [nr, p] of a.entries()) {
    if (p.weg) continue;
    if (p.liste) { if (!szene) neueSzene(''); szene.besetzung.push(...p.liste.map(n => bekannt.get(n.toLowerCase()).name)); continue; }
    if (!p.label && p.t.length <= 90 && SZENE.test(p.t) && (p.b > .8 || p.mitte || p.kopf || p.gross > 1.08 || /^[^\p{Ll}]*$/u.test(p.t) || /^(?:Szene|Akt|Bild|Kapitel|Prolog|Epilog|Aufzug|Auftritt|Teil)(?:\s+(?:\d+|[IVX]+)\b)?(?:\s*[:.–-]\s*[^.!?]{1,60})?$/i.test(p.t) || !mittlere(p) && p.t.length < 40)) { neueSzene(TITEL_WORT(p.t.replace(/[:\s]+$/, ''))); continue; }
    if (p.label) { if (KEIN_NAME.test(p.label)) regieZeile(p.label + ': ' + p.t, p.f); else rede(p.label, null, p.t); continue; }
    if (art !== 'prosa' && links(p)) {
      const m = art === 'doppel' ? p.t.match(DOPPEL) : art === 'punkt' ? p.t.match(PUNKT) : art === 'strich' ? p.t.match(STRICH) : null;
      if (m && m[1].length <= 38 && !KEIN_NAME.test(m[1])) { const k = sauber(m[1]).toLowerCase(), oft = (art === 'doppel' ? doppel.get(k) : 2) || 0; if (oft > 1 || bekannt.has(k) || spaltig || m[1].split(/\s+/).length <= 2) { rede(m[1], m[2], m[3]); continue; } }
      if (art === 'zeile' && nurName(p) && a[nr + 1] && !nurName(a[nr + 1])) { const n = merke(p.t); n.oft++; wer = n; const k = p.t.match(/\(([^)]+)\)/); if (k) mitteilung = nr; continue; }
    }
    if (/^[\[(][^\])]*[\])]\.?$/.test(p.t) || p.i > .92 && art !== 'prosa' && !mittlere(p)) { regieZeile(p.t, p.f); continue; }
    if (art === 'prosa') { if (p.b > .9 && p.t.length < 80 || p.kopf) { neueSzene(p.t); continue; } wer ||= Object.assign(merke('Erzähler'), { oft: 1 }); sprich(p.t); continue; }
    if (wer && mittlere(p)) { sprich(p.t); continue; }
    if (!wer && mittlere(p) && !spaltig && p.t.length > 60 && p.b < .5) { wer = merke('Erzähler'); wer.oft++; sprich(p.t); continue; }
    regieZeile(p.t, p.f);
  }
  /* Überschriften ohne Inhalt fallen weg */
  const da = szenen.map((s, i) => zeilen.some(z => z.s === i)), neu = []; let n = -1; szenen.forEach((s, i) => { neu[i] = da[i] ? ++n : -1; }); for (const z of zeilen) z.s = neu[z.s];
  const st = { titel: titel || datei.replace(/\.\w{1,5}$/, '').replace(/[_-]+/g, ' ').trim(), szenen: szenen.filter((s, i) => da[i]), zeilen, steckbrief }; st.szenen.forEach((s, i) => { s.titel ||= st.szenen.length > 1 ? i ? 'Szene ' + (i + 1) : 'Anfang' : 'Text'; });
  st.rollen = rollenVon(st); return st;
}
const haeufig = w => { const m = new Map(); for (const x of w) m.set(Math.round(x), (m.get(Math.round(x)) || 0) + 1); return [...m].sort((a, b) => b[1] - a[1])[0]?.[0] || 0; };
function ton(f) { const m = f?.match(/^#(..)(..)(..)$/); if (!m) return null; const [r, g, b] = m.slice(1).map(x => parseInt(x, 16)), hoch = Math.max(r, g, b); if (hoch - Math.min(r, g, b) < 40) return null; return g === hoch && g > r * 1.15 ? 'gruen' : r === hoch && r > g * 1.25 ? 'rot' : null; }

/* ---------- Rollen und ihr Stimmbild ---------- */
const DAUER = t => ohneRegie(t).length / 14.6;
export const ohneRegie = t => t.replace(/[\[(][^\])]*[\])]/g, ' ').replace(/\s+/g, ' ').trim();
const regieIn = t => [...t.matchAll(/[\[(]([^\])]*)[\])]/g)].map(m => m[1].trim());

export function rollenVon(st) {
  const r = new Map(); st.zeilen.forEach((z, i) => { if (z.a !== 'rede') return; if (!r.has(z.r)) r.set(z.r, { name: z.r, zeilen: 0, sek: 0, szenen: new Set(), erste: i }); const x = r.get(z.r); x.zeilen++; x.sek += DAUER(z.t) + .3; x.szenen.add(z.s); });
  const alle = [...r.values()], ganz = alle.reduce((s, x) => s + x.sek, 0) || 1; for (const x of alle) { x.anteil = x.sek / ganz; x.szenen = [...x.szenen]; const e = x.name.match(/^(?:Echo|Gedanken?(?: von)?|Innere Stimme(?: von)?|Stimme von)\s+(.+)$/i); if (e) { const b = e[1].replace(/s$/, ''), v = alle.find(y => y.name === e[1] || y.name === b); x.echo = true; x.wie = v?.name || null; } }
  const w = beweise(st, alle); alle.forEach((x, i) => { x.bild = stimmbild(x, w[i], st); }); return alle;
}

/* Sammelt Hinweise im Text: Anreden, Beinamen, Fürwörter */
function beweise(st, rollen) {
  const reden = st.zeilen.map((z, i) => ({ z, i })).filter(x => x.z.a === 'rede'), alle = reden.flatMap(({ z }) => { const s = saetze(ohneRegie(z.t)); return s.map((t, k) => ({ t, danach: s[k + 1] || '', r: z.r, erz: ERZAEHLER.test(z.r) })); });
  const nm = new RegExp(M_WORT + '(?:s|es|n|en)?$', 'i'), nw = new RegExp('(?:' + W_WORT + '|\\p{L}{3,}(?:er|är|or|ist|ent|ant)in)(?:s|n)?$', 'iu'), kurz = r => r.name.replace(/\s*\d+$/, '');
  const eigen = rollen.map(r => ({ r, n: r.wie || kurz(r), generisch: /\d+$/.test(r.name) || nm.test(kurz(r)) || nw.test(kurz(r)) })), hat = eigen.map(e => new RegExp('(?<!\\p{L})' + flucht(e.n) + '(?:s|’|\')?(?!\\p{L})', 'u'));
  return eigen.map((e, k) => {
    const w = { m: 0, w: 0, kind: 0, alt: 0, jung: 0, oft: 0 }, N = '(?<!\\p{L})' + flucht(e.n) + '(?:s|’|\')?(?!\\p{L})'; if (e.generisch || ERZAEHLER.test(e.n)) return w;
    const vor = new RegExp('(\\p{L}+)\\s+' + N, 'u'), nach = new RegExp(N + ',\\s+(?:(?:der|die|das|ein|eine|mein|meine|dein|deine|sein|seine|ihr|ihre|unser|unsere|\\p{Lu}\\p{L}+s)\\s+)?(?:\\p{Ll}+\\s+){0,3}(\\p{Lu}\\p{L}+)', 'u'), ist = new RegExp(N + '\\s+(?:ist|war|wird|wurde|bleibt)\\s+(?:\\p{Ll}+\\s+){0,4}(\\p{Lu}\\p{L}+)', 'u'), rel = new RegExp(N + ',\\s+(der|dessen|dem|die|deren)(?!\\p{L})', 'u'), nenn = new RegExp('(?:nenn|heiß|tauf)\\p{L}*\\s+(ihn|sie)\\s+' + N, 'u'), klein = new RegExp('klein(?:e|er|en|em)?\\s+' + N, 'u'), alt = new RegExp('alt(?:e|er|en|em)?\\s+' + N, 'u'), vorn = new RegExp('^(?:[^\\s]+\\s+){0,4}?' + N, 'u');
    for (const s of alle) {
      if (!hat[k].test(s.t)) continue; w.oft++; const andere = eigen.some((x, j) => j !== k && x.n !== e.n && !x.generisch && !ERZAEHLER.test(x.n) && hat[j].test(s.t)), sache = (x, g) => { if (!x) return; if (nm.test(x)) w.m += g; else if (nw.test(x)) w.w += g; if (KIND.test(' ' + x + ' ')) w.kind++; };
      sache(s.t.match(vor)?.[1], 3); sache(s.t.match(nach)?.[1], 3); sache(s.t.match(ist)?.[1], 1.5); const a = s.t.match(rel)?.[1]; if (a) /^(?:der|dessen|dem)$/.test(a) ? w.m += 1.5 : w.w += 1.2; const b = s.t.match(nenn)?.[1]; if (b) b === 'ihn' ? w.m += 3 : w.w += 3; if (klein.test(s.t)) w.kind += 2; if (alt.test(s.t)) w.alt += 2;
      if (s.erz && !andere) { const rest = s.t.slice(s.t.search(hat[k]) + e.n.length); if (/(?<!\p{L})er(?!\p{L})/u.test(rest)) w.m += .7; if (/(?<!\p{L})sie(?!\p{L})/u.test(rest) && !/(?<!\p{L})sie(?!\p{L})[^.,]*(?:en|sind)(?:[,.]|$)/u.test(rest)) w.w += .5; if (/(?<!\p{L})sein(?:e|er|en|em|es)?(?!\p{L})/u.test(rest)) w.m += .4; if (/(?<!\p{L})ihre[rnms]?(?!\p{L})/u.test(rest)) w.w += .4; if (vorn.test(s.t)) { if (/^Er\s/.test(s.danach)) w.m += .8; if (/^Sie\s+\p{L}+t\s/u.test(s.danach)) w.w += .6; } }
    }
    /* Anreden: Wer mit „Onkel, …“ angesprochen wird, antwortet meist als Nächstes */
    reden.forEach(({ z }, i) => { if (z.r === e.r.name) return; const an = z.t.match(/(?:^|[.!?,]\s+)(Onkel|Vater|Papa|Opa|Bruder|Kleiner|kleiner Bruder|großer Bruder|mein Sohn|Junge|Herr|Mutter|Mama|Oma|Tante|Schwester|mein Kind|Frau)\s*[,!?.]/), folgt = [reden[i + 1], reden[i + 2]].map(x => x?.z).find(x => x && !ERZAEHLER.test(x.r) && x.r !== z.r); if (!an || folgt?.r !== e.r.name || reden[i + 1]?.z.s !== z.s) return; /Mutter|Mama|Oma|Tante|Schwester|Frau/.test(an[1]) ? w.w += .8 : /Kind/.test(an[1]) || (w.m += .8); if (/Kleiner|kleiner|Sohn|Junge|Kind/.test(an[1])) w.jung++; if (/Vater|Papa|Mutter|Mama|Onkel|Tante/.test(an[1])) w.alt += .3; if (/Opa|Oma/.test(an[1])) w.alt += 2; });
    return w;
  });
}

const TOENE = [[/flüster|wisper|hauch|tuschel/i, 'flüsternd'], [/leise|leiser|gedämpft|murmel/i, 'leise'], [/ruf|schrei|brüll|laut/i, 'laut'], [/wütend|wut|zornig|zisch|entrüstet|empört|böse/i, 'zornig'], [/streng|schroff|barsch|scharf/i, 'streng'], [/spött|höhn|verächt/i, 'spöttisch'], [/weiner|schluchz|tränen|trauri|betrübt|bitter/i, 'traurig'], [/ängst|angst|zitter|erschrock|panisch/i, 'ängstlich'], [/flehen|flehend|bittend/i, 'flehend'], [/freud|fröhlich|begeister|jubel|glücklich|heiter/i, 'fröhlich'], [/staun|erstaunt|verwunder|überrascht/i, 'staunend'], [/andächtig|ehrfürchtig|feierlich|betend/i, 'andächtig'], [/zöger|zögernd|stotter|unsicher|vorsichtig/i, 'zögernd'], [/ernst|besorgt|nachdenklich|reflektiert/i, 'ernst'], [/ruhig|sanft|liebevoll|respektvoll/i, 'sanft'], [/ungeduld|hastig|eilig|aufgeregt|keuch/i, 'gehetzt'], [/emotionslos|stumpf|monoton|desinteress|gelangweilt/i, 'kühl'], [/misstrau/i, 'misstrauisch'], [/lacht|lachend|kicher/i, 'heiter'], [/fragend/i, 'fragend']];
const WER = { m: 'Mann', w: 'Frau', '?': 'Stimme' };
export function stimmbild(r, w, st) {
  const kurz = r.name.replace(/\s*\d+$/, ''), nr = Number(r.name.match(/(\d+)$/)?.[1] || 0), brief = st.steckbrief?.[r.name] || '', wort = kurz.split(/\s+/), erz = ERZAEHLER.test(r.name), nm = new RegExp('(?:^|[\\s.-])' + M_WORT + '$', 'i'), nw = new RegExp('(?:^|[\\s.-])(?:' + W_WORT + '|\\p{L}{3,}(?:er|är|or|ist|ent|ant)in)$', 'iu');
  let m = w.m, f = w.w; const vorname = wort.map(x => x.toLowerCase()); if (vorname.some(x => DAMEN.has(x))) f += 5; if (vorname.some(x => HERREN.has(x))) m += 5; if (nw.test(kurz)) f += 8; else if (nm.test(kurz)) m += 8;
  if (brief) { if (new RegExp('(?:^|\\P{L})(?:' + W_WORT + '|\\p{L}{3,}erin)(?:$|\\P{L})', 'iu').test(brief)) f += 6; if (new RegExp('(?:^|\\P{L})' + M_WORT + '(?:$|\\P{L})', 'iu').test(brief)) m += 6; }
  let g = m > f * 1.15 && m > .6 ? 'm' : f > m * 1.15 && f > .6 ? 'w' : '?', sicher = Math.abs(m - f) / (m + f + 1);
  if (g === '?' && (NEUTRAL.test(kurz) || nr)) g = (nr || 1) % 2 ? 'm' : 'w'; else if (g === 'm' && nr && NEUTRAL.test(kurz) && !nm.test(kurz)) g = nr % 2 ? 'm' : 'w';
  const jahre = Number(brief.match(/(\d{1,2})\s*(?:Jahre|J\.)/)?.[1] || 0), alter = jahre ? jahre < 14 ? 'kind' : jahre < 25 ? 'jung' : jahre > 62 ? 'alt' : 'mittel' : KIND.test(' ' + kurz + ' ') || KIND.test(' ' + brief + ' ') ? 'kind' : ALT.test(' ' + kurz + ' ') || ALT.test(' ' + brief + ' ') || w.alt >= 2 && w.alt > w.kind ? 'alt' : /jung/i.test(brief) || w.kind + w.jung >= 2 && (w.kind + w.jung) / Math.max(4, w.oft) > .04 ? 'jung' : 'mittel';
  const zahl = {}; let laut = 0, fragen = 0, zeichen = 0, n = 0; for (const z of st.zeilen) if (z.a === 'rede' && z.r === r.name) { n++; const o = ohneRegie(z.t); zeichen += o.length; laut += (o.match(/!/g) || []).length; fragen += (o.match(/\?/g) || []).length; for (const d of regieIn(z.t)) for (const [x, t] of TOENE) if (x.test(d)) { zahl[t] = (zahl[t] || 0) + 1; break; } }
  const toene = Object.entries(zahl).sort((a, b) => b[1] - a[1]).slice(0, 3).map(x => x[0]); if (!toene.length) { if (erz) toene.push('erzählend'); else if (laut / n > .9) toene.push('bestimmt'); else if (fragen / n > .8) toene.push('fragend'); else if (zeichen / n > 180) toene.push('ruhig'); }
  return { g, alter, erz, toene, sicher };
}
export function bildText(b) {
  const wer = b.erz ? b.g === 'w' ? 'Erzählerin' : 'Erzähler' : b.alter === 'kind' ? b.g === 'w' ? 'Mädchen' : b.g === 'm' ? 'Junge' : 'Kind' : b.alter === 'jung' && b.g !== '?' ? b.g === 'w' ? 'Junge Frau' : 'Junger Mann' : b.alter === 'alt' && b.g !== '?' ? b.g === 'w' ? 'Ältere Frau' : 'Älterer Mann' : WER[b.g];
  return [wer, ...b.toene.filter(t => !(b.erz && t === 'erzählend'))].join(', ');
}

/* ---------- Besetzung ----------
   Jede Rolle bekommt die Stimme, die am besten zu ihrem Stimmbild passt. Wer in derselben Szene spricht, klingt nie gleich. */
const STRENG = /zornig|streng|laut|bestimmt|spöttisch|kühl/, SANFT = /sanft|leise|andächtig|zögernd|ängstlich|traurig|ruhig/, FROH = /fröhlich|heiter|staunend|gehetzt/;
const NEIGUNG = { marit: STRENG, karl: STRENG, hanna: FROH, justus: FROH, luise: SANFT, theodor: SANFT, viktor: STRENG, F4: STRENG, gerda: STRENG, walter: STRENG, M2: STRENG, simon: SANFT, F5: SANFT, ida: SANFT, helene: SANFT, M4: SANFT, felix: FROH, F2: FROH, paula: FROH, M1: FROH, emma: FROH };
const FIGUR = [[/Riese|Troll|Drache|Monster|Ungeheuer/i, 'bruno'], [/Kobold|Zwerg|Wichtel|Elf/i, 'fips'], [/Hexe/i, 'walburga'], [/Geist|Gespenst|Schatten/i, 'schemen'], [/Robot|Computer|Maschine/i, 'robo'], [/Funk|Leitstelle|Zentrale/i, 'funker']];
export function besetze(rollen) {
  const reihe = [...rollen].sort((a, b) => b.sek - a.sek), aus = {}, benutzt = new Map(); let unklar = 0, erz = 0;
  for (const r of reihe) {
    if (r.echo && r.wie) continue; const b = r.bild, g = b.g === '?' ? unklar++ % 2 ? 'w' : 'm' : b.g, ton = b.toene.join(' '), figur = !b.erz && FIGUR.find(([x]) => x.test(r.name))?.[1]; let best = null, punkte = Infinity;
    FERTIG.forEach((s, i) => { if (s.gruppe === 'figuren' && s.id !== figur) return; for (const hoehe of s.alter === 'kind' ? [0, -.9, 1] : [0, -1.3, 1.3]) {
      const v = benutzt.get(s.id + hoehe) || [], nah = [-1.3, -.9, 0, 1, 1.3].flatMap(h => h === hoehe ? [] : benutzt.get(s.id + h) || []), alter = b.alter === s.alter ? 0 : b.alter === 'kind' || s.alter === 'kind' ? 60 : b.alter === 'mittel' || s.alter === 'mittel' ? b.alter === 'alt' || s.alter === 'alt' ? 5 : 2.2 : 14;
      const p = (s.id === figur ? -80 : 0) + (s.g === g ? 0 : 100) + alter + (b.erz ? s.gruppe === 'erzaehlen' ? 0 : 7 : s.gruppe === 'erzaehlen' ? 3.5 : 0) + (NEIGUNG[s.id]?.test(ton) ? -1.6 : 0) + (hoehe ? 2.6 : 0) + i * .04 + v.length * 3 + v.reduce((q, x) => q + x.anteil * 30 + (x.szenen.some(z => r.szenen.includes(z)) ? 45 : 0), 0) + nah.reduce((q, x) => q + (x.szenen.some(z => r.szenen.includes(z)) ? 9 : 1), 0) + (b.erz && erz % 2 !== (s.g === 'w' ? 1 : 0) && b.g === '?' ? 3 : 0);
      if (p < punkte) { punkte = p; best = { id: s.id, hoehe }; }
    } });
    aus[r.name] = { ...best }; const t = best.id + best.hoehe; if (!benutzt.has(t)) benutzt.set(t, []); benutzt.get(t).push(r); if (b.erz) erz++;
  }
  for (const r of reihe) if (r.echo && r.wie) aus[r.name] = { ...(aus[r.wie] || { id: 'M1', hoehe: 0 }) };
  return aus;
}
/* Die Stimmen, die am besten zu einer Rolle passen */
export function vorschlaege(r, n = 5) {
  const b = r.bild, ton = b.toene.join(' '), figur = !b.erz && FIGUR.find(([x]) => x.test(r.name))?.[1];
  return FERTIG.map((s, i) => ({ s, p: (s.id === figur ? -80 : s.gruppe === 'figuren' ? 200 : 0) + (b.g === '?' || s.g === b.g ? 0 : 100) + (s.alter === b.alter ? 0 : s.alter === 'kind' || b.alter === 'kind' ? 60 : s.alter === 'alt' || b.alter === 'alt' ? 9 : 2.5) + (b.erz ? s.gruppe === 'erzaehlen' ? 0 : 7 : s.gruppe === 'erzaehlen' ? 3 : 0) + (NEIGUNG[s.id]?.test(ton) ? -1.6 : 0) + i * .04 })).sort((x, y) => x.p - y.p).slice(0, n).map(x => x.s);
}
/* Farben: Erzähler ruhig, die Hauptrollen klar verschieden, kleine Rollen gedämpft */
/* Kein Messington: Der heißt in der App „gewählt“ */
const BUNT = ['#D97B66', '#7FB3D5', '#8FBF7F', '#C58BC4', '#E3A7A0', '#5FB7AE', '#B7A3E0', '#F2CDB8', '#C96F8E', '#A3C6E8', '#B98B5E', '#6E9FD0', '#CFE08A', '#E08F4F', '#9AD0C0', '#D9CDB0'], RUHIG = ['#B4C8C4', '#8FA9A5', '#D3DECF', '#C9C3B2'], KLEIN = ['#A79C82', '#A88A84', '#8A9FAE', '#94A38C', '#A18FA3', '#B3A09D', '#7F9F9B', '#9D96B0', '#AFA57A', '#A27F8C'];
export function faerbe(rollen) { const f = {}; let e = 0, b = 0, k = 0; for (const r of [...rollen].sort((x, y) => y.sek - x.sek)) { if (r.echo && r.wie) continue; f[r.name] = r.bild.erz ? RUHIG[e++ % RUHIG.length] : b < BUNT.length ? BUNT[b++] : KLEIN[k++ % KLEIN.length]; } for (const r of rollen) if (r.echo && r.wie) f[r.name] = f[r.wie] || BUNT[0]; return f; }

/* Der ganze Ablauf als Liste von Sprechstücken. wahl: je Rolle { id | bau, hoehe, tempo, klang, stumm }, stimme(id) liefert die Stimme dazu */
export function ablauf(st, wahl, e, stimme) {
  const aus = [], regeln = leseAussprache(e.aussprache), pause = s => { const v = aus.at(-1); if (v) v.pause = Math.max(v.pause, s); }; let vorige = null, szene = -1; const rolle = new Map(st.rollen.map(r => [r.name, r])), wer = w => w.bau ? { art: 'bau', ...w.bau } : stimme(w.id);
  const dazu = (z, nr, r, t, s, d, mehr, m = {}) => { const v = fuerMotor(s, d, mehr, m.chor ? 'fertig' : artFuer(s, e.sprache)), fertig = sprechbar(t, e.sprache, regeln); if (!/[\p{L}\p{N}\uE001-\uE003]/u.test(fertig)) return; const st = stuecke(fertig, v.art === 'eigen' ? 170 : 230), roh = rohText(t, st.map(x => ({ text: x }))); st.forEach((x, i) => aus.push({ z: nr, s: z.s, r, text: x, roh: roh[i], v, pause: e.pauseSatz, ...m })); };
  /* „Alle“ und „Anna und Ben“ sprechen gemeinsam */
  const chor = (r, s) => { const n = GRUPPE.test(r) ? st.rollen.filter(x => x.name !== r && !x.bild.erz && !x.echo && !GRUPPE.test(x.name) && x.szenen.includes(s)).sort((a, b) => b.sek - a.sek).slice(0, 4).map(x => x.name) : /\s(?:und|&|\+)\s|,/.test(r) ? r.split(/\s*,\s*|\s+(?:und|&|\+)\s+/).filter(x => rolle.has(x)) : [], w = n.map(x => wahl[x]).filter(Boolean).filter(x => wer(x)?.art !== 'eigen').map(x => fuerMotor(wer(x), {}, x, 'fertig')).map(x => ({ id: x.stimme, hoehe: x.hoehe })); return w.length > 1 ? w : null; };
  /* Ansagen übernimmt der erste Erzähler */
  const ansager = st.ansagen && (st.rollen.find(r => r.bild.erz) || st.rollen[0]), sage = (z, nr, t) => { if (ansager && wahl[ansager.name]) { dazu(z, nr, null, t, wer(wahl[ansager.name]), { laut: -2 }, wahl[ansager.name]); pause(.8); vorige = null; } };
  st.zeilen.forEach((z, nr) => {
    if (z.s !== szene) { if (szene >= 0) pause(2); szene = z.s; vorige = null; if (st.szenen.length > 1) sage(z, nr, st.szenen[z.s].titel + '.'); }
    /* Musik und Geräusche: eigene Tondatei, sonst angesagt, sonst nur eine kleine Pause */
    if (z.a !== 'rede') {
      if (z.klang) { aus.push({ z: nr, s: z.s, r: null, text: '', roh: z.t, klang: z.klang, v: { tempo: 1 }, pause: .3 }); vorige = null; return; }
      pause(z.st?.pause ?? ({ still: z.p || 1.5, musik: 1.6, ton: 1, regie: .8 }[z.a] || 0)); if (z.a !== 'auf' && z.a !== 'ab') vorige = null; if (z.a === 'musik' || z.a === 'ton') sage(z, nr, (/^(?:Klavier|Musik|Lied|Orgel|Gitarre)/i.test(z.t) ? '' : z.a === 'musik' ? 'Musik: ' : 'Geräusch: ') + z.t + '.'); return;
    }
    const w = wahl[z.r]; if (!w) return; if (vorige) pause(vorige === z.r ? e.pauseAbsatz : e.pauseWechsel ?? .45); vorige = z.r;
    const gemeinsam = chor(z.r, z.s), s = wer(w), echo = rolle.get(z.r)?.echo ? 'h' : '', { teile, vorweg } = abschnitte(z.t, true), hand = ausStelle(z.st), f = z.st?.fassung ? { fassung: z.st.fassung } : {}; pause(vorweg);
    for (const t of teile) { dazu(z, nr, z.r, t.t, gemeinsam ? stimme('M1') : s, zusammen(staerke(t.d, e.regie ?? 1), hand), gemeinsam ? {} : { ...w, fx: (w.fx || '') + echo }, { stumm: !!w.stumm, ...f, ...(gemeinsam ? { chor: gemeinsam } : {}) }); pause(t.pause); }
    if (z.st?.pause != null && aus.length) aus.at(-1).pause = z.st.pause, vorige = null;
  });
  if (aus.length) aus.at(-1).pause = 0; const mehr = zusatz(e); for (const s of aus) { s.k = kennung(JSON.stringify(s.klang ? s.klang : [s.v, s.chor || 0, s.text, e.qualitaet, e.tempo, e.sprache, mehr, s.fassung || 0])); s.start = parseInt((s.v.art === 'qwen' ? kennung([s.v.stimme, s.text, s.fassung || 0].join('/')) : s.k).slice(0, 6), 36); } return aus;
}
export const dauerVon = (s, e = { tempo: 1 }) => s.klang ? s.klang.sek : Math.max(.6, s.text.length / 14.6) / s.v.tempo / e.tempo;
/* Einstellungen, die den Ton verändern. 0, solange alles auf Vorgabe steht. */
export const zusatz = e => { const z = [e.kette || 0, (e.leben ?? 1) === 1 ? 0 : e.leben, e.schritte || 0, (e.ziel ?? -18) === -18 ? 0 : e.ziel, e.ausdruckE || 0]; return z.some(Boolean) ? z : 0; };
/* 53-Bit-Kennung, reicht für ein paar tausend Stücke */
export function kennung(s) { let a = 0xdeadbeef, b = 0x41c6ce57; for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677); } a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909); b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909); return (4294967296 * (2097151 & b) + (a >>> 0)).toString(36); }
