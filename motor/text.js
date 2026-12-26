/* Macht aus geschriebenem Text sprechbaren Text: Zahlen, Datum, Uhrzeit, Geld, Einheiten,
   Abkürzungen und Bibelstellen werden ausgeschrieben. Danach wird in Rollen, Absätze und
   Sätze zerlegt. Läuft ohne Browser, damit es sich testen lässt (tests/text.test.js). */
import { abschnitte } from './regie.js?v=20261226-201940';

/* ---------- Zahlen ---------- */
const EINER = ['null', 'eins', 'zwei', 'drei', 'vier', 'fünf', 'sechs', 'sieben', 'acht', 'neun', 'zehn', 'elf', 'zwölf', 'dreizehn', 'vierzehn', 'fünfzehn', 'sechzehn', 'siebzehn', 'achtzehn', 'neunzehn'];
const ZEHNER = ['', '', 'zwanzig', 'dreißig', 'vierzig', 'fünfzig', 'sechzig', 'siebzig', 'achtzig', 'neunzig'];

function unterHundert(n, ende) {
  if (n < 20) return n === 1 && !ende ? 'ein' : EINER[n];
  const e = n % 10, z = ZEHNER[Math.floor(n / 10)];
  return e ? (e === 1 ? 'ein' : EINER[e]) + 'und' + z : z;
}
function unterTausend(n, ende) {
  const h = Math.floor(n / 100), r = n % 100;
  return (h ? (h === 1 ? 'ein' : EINER[h]) + 'hundert' : '') + (r ? unterHundert(r, ende) : '');
}
export function zahl(n) {
  n = Math.trunc(Number(n));
  if (!Number.isFinite(n)) return '';
  if (n < 0) return 'minus ' + zahl(-n);
  if (n === 0) return 'null';
  const gross = [[1e12, 'Billion', 'Billionen'], [1e9, 'Milliarde', 'Milliarden'], [1e6, 'Million', 'Millionen']], teile = [];
  for (const [w, eins, viele] of gross) {
    const a = Math.floor(n / w);
    if (a) { teile.push(a === 1 ? 'eine ' + eins : unterTausend(a, false) + ' ' + viele); n -= a * w; }
  }
  let s = '';
  const t = Math.floor(n / 1000), r = n % 1000;
  if (t) s += unterTausend(t, false) + 'tausend';
  if (r) s += unterTausend(r, true);
  if (s) teile.push(s);
  return teile.join(' ');
}
/* 1984 wird als Jahr „neunzehnhundertvierundachtzig“ gesprochen */
export function jahr(n) {
  n = Number(n);
  if (n >= 1100 && n < 2000) { const r = n % 100; return unterHundert(Math.floor(n / 100), true) + 'hundert' + (r ? unterHundert(r, true) : ''); }
  return zahl(n);
}
const UNREGEL = { 1: 'erst', 3: 'dritt', 7: 'siebt', 8: 'acht' };
export function ordnung(n, endung = 'e') {
  n = Number(n); const r = n % 100;
  if (n < 20 || r < 20 && r > 0) {
    const kopf = n - r ? zahl(n - r) : '';
    return kopf + (UNREGEL[r] || EINER[r] + 't') + endung;
  }
  return zahl(n) + 'st' + endung;
}
const ziffern = s => [...s].filter(c => /\d/.test(c)).map(c => EINER[c]).join(' ');
/* 1.234,56 oder 3,5 oder 12 */
function dezimal(s) {
  s = s.replace(/[.\s’'](?=\d{3}(?:\D|$))/g, '');
  const [g, k] = s.split(',');
  return zahl(g || 0) + (k ? ' Komma ' + ziffern(k) : '');
}

/* ---------- Wörterlisten ---------- */
const MONATE = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'];
const MONAT = '(Januar|Jänner|Februar|März|April|Mai|Juni|Juli|August|September|Oktober|November|Dezember|Jan\\.|Feb\\.|Mär\\.|Apr\\.|Jun\\.|Jul\\.|Aug\\.|Sept?\\.|Okt\\.|Nov\\.|Dez\\.)';
const KURZMONAT = { 'jan.': 0, 'feb.': 1, 'mär.': 2, 'apr.': 3, 'jun.': 5, 'jul.': 6, 'aug.': 7, 'sep.': 8, 'sept.': 8, 'okt.': 9, 'nov.': 10, 'dez.': 11 };

/* Reihenfolge zählt: Längeres zuerst */
const KURZ = [
  ['z\\. ?B\\.', 'zum Beispiel'], ['d\\. ?h\\.', 'das heißt'], ['u\\. ?a\\.', 'unter anderem'], ['u\\. ?U\\.', 'unter Umständen'], ['i\\. ?d\\. ?R\\.', 'in der Regel'],
  ['o\\. ?ä\\.', 'oder ähnliches'], ['o\\. ?Ä\\.', 'oder Ähnliches'], ['v\\. ?a\\.', 'vor allem'], ['z\\. ?T\\.', 'zum Teil'], ['z\\. ?Z(?:t)?\\.', 'zurzeit'], ['s\\. ?o\\.', 'siehe oben'], ['s\\. ?u\\.', 'siehe unten'],
  ['m\\. ?E\\.', 'meines Erachtens'], ['n\\. ?Chr\\.', 'nach Christus'], ['v\\. ?Chr\\.', 'vor Christus'], ['u\\. ?v\\. ?m\\.', 'und vieles mehr'], ['i\\. ?A\\.', 'im Auftrag'], ['i\\. ?V\\.', 'in Vertretung'],
  ['bzw\\.', 'beziehungsweise'], ['usw\\.', 'und so weiter'], ['etc\\.', 'et cetera'], ['ca\\.', 'circa'], ['evtl\\.', 'eventuell'], ['ggf\\.', 'gegebenenfalls'], ['inkl\\.', 'inklusive'], ['exkl\\.', 'exklusive'],
  ['vgl\\.', 'vergleiche'], ['bspw\\.', 'beispielsweise'], ['sog\\.', 'sogenannte'], ['insb\\.', 'insbesondere'], ['mind\\.', 'mindestens'], ['max\\.', 'maximal'], ['min\\.', 'minimal'], ['zzgl\\.', 'zuzüglich'], ['abzgl\\.', 'abzüglich'],
  ['Mio\\.?', 'Millionen'], ['Mrd\\.?', 'Milliarden'], ['Tsd\\.', 'Tausend'], ['Dr\\.', 'Doktor'], ['Prof\\.', 'Professor'], ['Hr\\.', 'Herr'], ['Fr\\. (?=[A-ZÄÖÜ])', 'Frau '], ['St\\. (?=[A-ZÄÖÜ])', 'Sankt '],
  ['Nr\\.', 'Nummer'], ['Tel\\.', 'Telefon'], ['Abs\\.', 'Absatz'], ['Art\\. (?=\\d)', 'Artikel '], ['Kap\\.', 'Kapitel'], ['Bd\\.', 'Band'], ['Abb\\.', 'Abbildung'], ['Jh\\.', 'Jahrhundert'], ['Jhd\\.', 'Jahrhundert'],
  ['Std\\.', 'Stunden'], ['Min\\.', 'Minuten'], ['Sek\\.', 'Sekunden'], ['geb\\.', 'geboren'], ['gest\\.', 'gestorben'], ['ff\\.', 'fortfolgende'], ['Hrsg\\.', 'Herausgeber'], ['Ausg\\.', 'Ausgabe'], ['Str\\.', 'Straße']
].map(([m, w]) => [new RegExp('(^|[^\\p{L}\\p{N}])' + m + '(?=$|[^\\p{L}]| )', 'gu'), w, m]);

/* Einheit: [einzahl, mehrzahl, Artikelwort] */
const EINHEIT = {
  'km/h': ['Kilometer pro Stunde', 0, 'ein'], 'm/s': ['Meter pro Sekunde', 0, 'ein'], 'kWh': ['Kilowattstunde', 'Kilowattstunden', 'eine'], 'kW': ['Kilowatt', 0, 'ein'], 'PS': ['PS', 0, 'ein'],
  'km²': ['Quadratkilometer', 0, 'ein'], 'm²': ['Quadratmeter', 0, 'ein'], 'm2': ['Quadratmeter', 0, 'ein'], 'qm': ['Quadratmeter', 0, 'ein'], 'cm²': ['Quadratzentimeter', 0, 'ein'], 'm³': ['Kubikmeter', 0, 'ein'], 'cm³': ['Kubikzentimeter', 0, 'ein'],
  'km': ['Kilometer', 0, 'ein'], 'cm': ['Zentimeter', 0, 'ein'], 'mm': ['Millimeter', 0, 'ein'], 'dm': ['Dezimeter', 0, 'ein'], 'm': ['Meter', 0, 'ein'],
  'kg': ['Kilogramm', 0, 'ein'], 'mg': ['Milligramm', 0, 'ein'], 'g': ['Gramm', 0, 'ein'], 't': ['Tonne', 'Tonnen', 'eine'], 'ml': ['Milliliter', 0, 'ein'], 'cl': ['Zentiliter', 0, 'ein'], 'l': ['Liter', 0, 'ein'], 'L': ['Liter', 0, 'ein'],
  '°C': ['Grad Celsius', 0, 'ein'], '°F': ['Grad Fahrenheit', 0, 'ein'], '°': ['Grad', 0, 'ein'], '%': ['Prozent', 0, 'ein'], '‰': ['Promille', 0, 'ein'],
  'GB': ['Gigabyte', 0, 'ein'], 'MB': ['Megabyte', 0, 'ein'], 'TB': ['Terabyte', 0, 'ein'], 'KB': ['Kilobyte', 0, 'ein'], 'kB': ['Kilobyte', 0, 'ein'], 'GHz': ['Gigahertz', 0, 'ein'], 'MHz': ['Megahertz', 0, 'ein'], 'kHz': ['Kilohertz', 0, 'ein'], 'Hz': ['Hertz', 0, 'ein'],
  'h': ['Stunde', 'Stunden', 'eine'], 'min': ['Minute', 'Minuten', 'eine'], 's': ['Sekunde', 'Sekunden', 'eine'], 'ms': ['Millisekunde', 'Millisekunden', 'eine'], 'V': ['Volt', 0, 'ein'], 'W': ['Watt', 0, 'ein'], 'A': ['Ampere', 0, 'ein']
};
const EINHEITEN = Object.keys(EINHEIT).sort((a, b) => b.length - a.length).join('|');
const GELD = { '€': ['Euro', 'Cent'], 'EUR': ['Euro', 'Cent'], '$': ['Dollar', 'Cent'], 'USD': ['Dollar', 'Cent'], '£': ['Pfund', 'Pence'], 'CHF': ['Franken', 'Rappen'] };

const BUCH = 'Mose|Josua|Richter|Rut|Ruth|Samuel|Könige|Chronik|Esra|Nehemia|Ester|Esther|Hiob|Psalm|Psalmen|Sprüche|Prediger|Hohelied|Hoheslied|Jesaja|Jeremia|Klagelieder|Hesekiel|Daniel|Hosea|Joel|Amos|Obadja|Jona|Micha|Nahum|Habakuk|Zefanja|Haggai|Sacharja|Maleachi|Matthäus|Markus|Lukas|Johannes|Apostelgeschichte|Römer|Korinther|Galater|Epheser|Philipper|Kolosser|Thessalonicher|Timotheus|Titus|Philemon|Petrus|Hebräer|Jakobus|Judas|Offenbarung';
const BUCHKURZ = { Mt: 'Matthäus', Mk: 'Markus', Lk: 'Lukas', Joh: 'Johannes', Apg: 'Apostelgeschichte', Röm: 'Römer', Kor: 'Korinther', Gal: 'Galater', Eph: 'Epheser', Phil: 'Philipper', Kol: 'Kolosser', Thess: 'Thessalonicher', Tim: 'Timotheus', Tit: 'Titus', Petr: 'Petrus', Hebr: 'Hebräer', Jak: 'Jakobus', Offb: 'Offenbarung', Ps: 'Psalm', Spr: 'Sprüche', Pred: 'Prediger', Jes: 'Jesaja', Jer: 'Jeremia', Hes: 'Hesekiel', Dan: 'Daniel', Mos: 'Mose', Sam: 'Samuel', Kön: 'Könige', Chr: 'Chronik', Neh: 'Nehemia' };
const ROEMISCH = { I: 1, V: 5, X: 10, L: 50, C: 100, D: 500, M: 1000 };
const roemisch = s => { let w = 0; for (let i = 0; i < s.length; i++) { const a = ROEMISCH[s[i]], b = ROEMISCH[s[i + 1]] || 0; w += a < b ? -a : a; } return w; };

/* „1 Stunde“ → eine, „1 Tag“ → ein. Trifft die üblichen weiblichen Endungen. */
const WEIBLICH = /(?:e|ung|heit|keit|schaft|ion|tät|ik|ei|enz|anz|ur)$/, DOCHNICHT = /^(?:Ende|Auge|Name|Gebäude|Gemüse|Gebirge|Interesse|Käse|Junge|Kunde|Kollege|Löwe|Hase|Affe|Buchstabe|Gedanke|Glaube|Wille|Friede|Bube|Erbe|Zeuge|Ei|Abitur|Klavier)$/, DOCHWEIBLICH = /^(?:Nacht|Woche|Frau|Hand|Stadt|Uhr|Person|Mutter|Tochter|Schwester|Zahl|Wahl|Welt|Zeit|Million|Milliarde|Kraft|Wand|Bank|Butter|Nummer|Kammer|Tür|Art|Fahrt|Antwort|Arbeit|Gefahr|Kirche|Burg|Macht|Tat|Tasse|Hälfte)$/;
const artikel = wort => DOCHWEIBLICH.test(wort) || (WEIBLICH.test(wort) && !DOCHNICHT.test(wort)) ? 'eine' : 'ein';

/* Endung einer Ordnungszahl aus dem Wort davor */
function ordEndung(davor) {
  const w = (davor || '').toLowerCase();
  if (/^(am|zum|beim|vom|im|dem|den|des|zur|ins|ab|bis|seit|vor|nach|einem|einen|einer|eines|meinem|meinen|seinem|seinen|ihrem|ihren|jedem|jeden|diesem|diesen|unserem|unseren|ersten|letzten)$/.test(w)) return 'en';
  if (/^(ein|mein|dein|sein|ihr|unser|kein)$/.test(w)) return 'er';
  return 'e';
}

/* Beim Datum ohne Artikel: „Samstag, dritter Oktober“, mit Artikel „der dritte Oktober“ */
const datEndung = w => { const e = ordEndung(w); return e === 'e' && !/^(der|die|das|dieser|diese|dieses|jeder|jede)$/i.test(w || '') ? 'er' : e; };

/* ---------- Hauptweg ---------- */
export function aufraeumen(t) {
  return t.normalize('NFC')
    .replace(/[\u00AD\u200B-\u200D\u2060\uFEFF]/g, '')
    .replace(/\r\n?/g, '\n').replace(/[\u00A0\u2000-\u200A\u202F\u205F\t]/g, ' ')
    .replace(/\u2026/g, '...').replace(/[\u2010\u2011]/g, '-').replace(/\u2212/g, '-')
    .replace(/[\p{Extended_Pictographic}\uFE0F]/gu, m => /[\d#*©®™]/.test(m) ? m : ' ')
    .replace(/^[ ]*[•·▪◦‣*–-][ ]+/gm, '').replace(/[*_~`^|\\<>{}]/g, ' ')
    .replace(/[ ]+\n/g, '\n').replace(/[ ]{2,}/g, ' ');
}

function aussprache(t, regeln) {
  for (const [von, nach] of regeln || []) {
    const r = von.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    t = t.replace(new RegExp('(^|[^\\p{L}\\p{N}])' + r + '(?=$|[^\\p{L}\\p{N}])', 'giu'), (m, a) => a + nach);
  }
  return t;
}
/* „Wai-Wai = Wei-Wei“, eine Regel pro Zeile */
export const leseAussprache = s => String(s || '').split('\n').map(z => z.split('=').map(x => x.trim())).filter(p => p.length === 2 && p[0] && p[1]);

export function deutsch(t) {
  const vor = '(^|[^\\p{L}\\p{N}.,])', nach = '(?![\\p{L}\\p{N}])';
  const R = (q, f = 'gu') => new RegExp(q, f);

  /* Netzadressen */
  t = t.replace(/([\w.+-]+)@([\w-]+(?:\.[\w-]+)+)/g, (m, a, b) => a.replace(/\./g, ' Punkt ') + ' ät ' + b.replace(/\./g, ' Punkt '));
  t = t.replace(/\b(?:https?:\/\/)?(?:www\.)?((?:[a-z0-9-]+\.)+(?:de|com|org|net|eu|at|ch|info|io|app|ai))(\/[^\s,;]*)?/gi, (m, d) => d.split('.').join(' Punkt '));

  /* Bibelstellen, bevor das Komma zur Dezimalzahl wird */
  t = t.replace(R('(^|[^\\p{L}])(' + Object.keys(BUCHKURZ).join('|') + ')\\.? (?=\\d{1,3}(?:,|:| ))'), (m, a, b) => a + BUCHKURZ[b] + ' ');
  t = t.replace(R('(?:([1-5])\\. ?)?\\b(' + BUCH + ') (\\d{1,3})(?:[,:] ?(\\d{1,3})(?:([-–])(\\d{1,3})|( ?ff?\\.?)(?![\\p{L}]))?)?(?![\\d.,]*\\d)'), (m, nr, b, k, v, strich, bis, ff) => {
    const kopf = nr ? (b === 'Korinther' || b === 'Thessalonicher' || b === 'Timotheus' || b === 'Petrus' || b === 'Johannes' ? ordnung(nr, 'er') : ordnung(nr, 'e')) + ' ' : '';
    if (!nr && !v && !/^(Psalm|Psalmen|Sprüche|Prediger|Jesaja|Matthäus|Markus|Lukas|Johannes|Römer|Hebräer|Offenbarung|Hiob)$/.test(b)) return m;
    return kopf + b + ' ' + zahl(k) + (v ? (bis ? ', Verse ' + zahl(v) + ' bis ' + zahl(bis) : ff ? ', Vers ' + zahl(v) + ' und folgende' : ', Vers ' + zahl(v)) : '');
  });

  /* Abkürzungen. Steht eine am Satzende, bleibt der Punkt. */
  for (const [r, wort] of KURZ) t = t.replace(r, (m, a, ...rest) => {
    const pos = rest[rest.length - 2], ganz = rest[rest.length - 1], danach = ganz.slice(pos + m.length);
    const satzende = m.endsWith('.') && (/^\s*$/.test(danach) || /^\s*\n/.test(danach) || (/^(usw|etc|u\. ?v\. ?m)/.test(m.trim()) && /^\s+[A-ZÄÖÜ„"]/.test(danach)));
    return a + wort + (satzende ? '.' : '');
  });

  /* Datum */
  const monat = s => KURZMONAT[s.toLowerCase()] !== undefined ? MONATE[KURZMONAT[s.toLowerCase()]] : s;
  t = t.replace(R('(\\p{L}+ )?(?<![\\d.,])(\\d{1,2})\\. ?' + MONAT + '(?: (\\d{4}))?(?!\\d)'), (m, w, d, mo, j) => (w || '') + ordnung(d, datEndung((w || '').trim())) + ' ' + monat(mo) + (j ? ' ' + jahr(j) : ''));
  t = t.replace(R('(\\p{L}+ )?(?<![\\d.,])(0?[1-9]|[12]\\d|3[01])\\.(0?[1-9]|1[0-2])\\.(?:(\\d{4})|(\\d{2}))?(?!\\d)'), (m, w, d, mo, j4, j2, pos, ganz) => {
    const e = datEndung((w || '').trim()), j = j4 || (j2 ? (Number(j2) < 60 ? 2000 : 1900) + Number(j2) : 0);
    const ende = !j && /^\s*(\n|$)/.test(ganz.slice(pos + m.length)) ? '.' : '';
    return (w || '') + ordnung(d, e) + ' ' + ordnung(mo, e) + (j ? ' ' + jahr(j) : '') + ende;
  });
  t = t.replace(/(?<!\d)(\d{4})-(\d{2})-(\d{2})(?!\d)/g, (m, j, mo, d) => +mo <= 12 && +mo ? ordnung(d, 'er') + ' ' + MONATE[mo - 1] + ' ' + jahr(j) : m);

  /* Uhrzeit */
  const uhr = (h, mi) => (Number(h) === 1 ? 'ein' : zahl(h)) + ' Uhr' + (Number(mi) ? ' ' + zahl(mi) : '');
  t = t.replace(/(?<![\d:.,])([01]?\d|2[0-4])[:.]([0-5]\d)(?: ?[-–] ?([01]?\d|2[0-4])[:.]([0-5]\d))? ?(Uhr|h)(?![\p{L}])/gu, (m, a, b, c, d) => uhr(a, b) + (c ? ' bis ' + uhr(c, d) : ''));
  t = t.replace(/(?<![\d:.,])([01]?\d|2[0-4])(?: ?[-–] ?([01]?\d|2[0-4]))? Uhr(?![\p{L}])/gu, (m, a, b) => b ? (Number(a) === 1 ? 'ein' : zahl(a)) + ' bis ' + uhr(b, 0) : uhr(a, 0));
  t = t.replace(/(?<![\d:.,])([01]?\d|2[0-3]):([0-5]\d)(?![\d:])/g, (m, a, b) => uhr(a, b));

  /* Geld */
  const geld = (z, w, gross) => {
    const [e, c] = GELD[w]; z = z.replace(/[.\s’'](?=\d{3}(?:\D|$))/g, '');
    if (gross) return dezimal(z) + ' ' + gross + ' ' + e;
    const [g, k] = z.split(','), ganz = Number(g), hat = k && Number(k);
    if (k && k.length !== 2 && hat) return dezimal(z) + ' ' + e;
    if (!ganz && hat) return zahl(Number(k)) + ' ' + c;
    return (ganz === 1 ? 'ein' : zahl(ganz)) + ' ' + e + (hat ? ' ' + zahl(Number(k)) : '');
  };
  const Z = '(\\d{1,3}(?:[. ’\']\\d{3})+(?:,\\d+)?|\\d+(?:,\\d+)?)';
  t = t.replace(R('(?<![\\d.,])' + Z + '(?:,-+|,–)? ?(Millionen |Milliarden |Tausend )?(€|EUR|\\$|USD|£|CHF)(?![\\p{L}])'), (m, z, g, w) => geld(z, w, g && g.trim()));
  t = t.replace(R('(€|EUR|\\$|USD|£|CHF) ?' + Z + '(?![\\d])'), (m, w, z) => geld(z, w));

  /* Bereiche und Einheiten */
  t = t.replace(/(?<![\d.,-])(\d{4})\/(\d{2})(?!\d)/g, (m, a, b) => jahr(a) + ' ' + zahl(b));
  t = t.replace(R('(?<![\\p{L}\\d.,-])' + Z + ' ?[-–] ?' + Z + '(?= ?(?:' + EINHEITEN + '|Prozent|Euro|Uhr|\\p{L}{3,}|[.,;:!?)]|$))', 'gmu'), (m, a, b) => /^0\d/.test(a) || /^0\d/.test(b) ? m : a + ' bis ' + b);
  t = t.replace(R('(?<![\\p{L}\\d.,])(-?)' + Z + ' ?(' + EINHEITEN + ')(?![\\p{L}\\d²³/])'), (m, minus, z, e) => {
    if (/^[a-zA-Z]$/.test(e) && !/ /.test(m) && !/^[mglhsVWAtL]$/.test(e)) return m;
    const [eins, viele, art] = EINHEIT[e]; const ist1 = z === '1';
    return (minus ? 'minus ' : '') + (ist1 ? art : dezimal(z)) + ' ' + (ist1 || !viele ? eins : viele);
  });

  /* Brüche */
  t = t.replace(/(?<![\d/])1\/2(?![\d/])/g, 'ein halb').replace(/(?<![\d/])1\/4(?![\d/])/g, 'ein Viertel').replace(/(?<![\d/])3\/4(?![\d/])/g, 'drei Viertel').replace(/(?<![\d/])([12])\/3(?![\d/])/g, (m, a) => (a === '1' ? 'ein' : 'zwei') + ' Drittel');
  t = t.replace(/(\d+)?½/g, (m, a) => a ? zahl(a) + 'einhalb' : 'ein halb').replace(/¼/g, ' ein Viertel').replace(/¾/g, ' drei Viertel');

  /* Römische Zahlen nur, wo sie sicher sind */
  t = t.replace(/\b(Kapitel|Teil|Band|Akt|Szene|Abschnitt|Klasse|Artikel) ([IVXL]+)\b/g, (m, a, r) => a + ' ' + zahl(roemisch(r)));
  t = t.replace(/\b([A-ZÄÖÜ][a-zäöüß]{3,}) ((?:X{0,3})(?:IX|IV|VI{1,3}|I{2,3}))\.(?=\s|$|,)/g, (m, a, r, pos, ganz) => a + ' der ' + ordnung(roemisch(r), 'e').replace(/^./, c => c.toUpperCase()) + (/^\s*(\n|$)|^\s+[A-ZÄÖÜ]/.test(ganz.slice(pos + m.length)) && !/^\s+(von|und|war|hat|der)/.test(ganz.slice(pos + m.length)) ? '.' : ''));

  /* Ordnungszahlen: „der 3. Tag“, „2. Weltkrieg“. Am Satzende bleibt es eine Grundzahl. */
  t = t.replace(R('(\\p{L}+ )?(?<![\\d.,])(\\d{1,3})\\. (?=[A-ZÄÖÜa-zäöü])'), (m, w, n, pos, ganz) => {
    const wort = (w || '').trim(), danach = ganz.slice(pos + m.length).match(/^\p{L}+/u)?.[0] || '';
    const artikelDavor = /^(am|zum|beim|vom|im|dem|den|des|zur|der|die|das|ab|bis|ein|eine|einem|einen|einer|jeder|jede|jedes|jeden|jedem|dieser|diese|dieses|mein|meine|sein|seine|ihr|ihre|unser|unsere|und|oder|seit|nach|vor)$/i.test(wort);
    if (!artikelDavor && w && !/^(Weltkrieg|Advent|Platz|Klasse|Etage|Stock|Teil|Kapitel|Akt|Szene|Tag|Mal|Runde|Liga|Halbzeit|Jahrhundert|Auflage|Quartal|Semester|Geburtstag|Bundesliga|Weihnachtstag)/.test(danach)) return m;
    if (/^(Der|Die|Das|Ein|Eine|Er|Sie|Es|Wir|Ich|Ihr|Und|Aber|Dann|Danach|Dort|Hier|Heute|Als|Wenn|Doch|So|Nun|In|Im|Am|Auf|Mit)$/.test(danach) && wort) return m;
    let e = /^(?:der|einer|dieser|jeder|meiner|deiner|seiner|ihrer|unserer)$/i.test(wort) && /(?:^|\P{L})(?:in|an|auf|von|aus|bei|mit|nach|seit|zu|unter|über|vor|neben|hinter|zwischen|ab|während|wegen|statt|trotz)\s+$/iu.test(ganz.slice(0, pos)) ? 'en' : ordEndung(wort); if (e === 'e' && !artikelDavor) e = /^(Weltkrieg|Advent|Platz|Akt|Stock|Teil|Tag|Geburtstag|Weihnachtstag)/.test(danach) ? 'er' : /^(Kapitel|Mal|Jahrhundert|Quartal|Semester)/.test(danach) ? 'es' : 'e';
    const s = ordnung(n, e) + ' ';
    return (w || '') + (!w && (pos === 0 || /[.!?\n]\s*$/.test(ganz.slice(0, pos))) ? s[0].toUpperCase() + s.slice(1) : s);
  });

  /* Telefonnummern und Ziffernfolgen mit führender Null */
  t = t.replace(/(?<![\d.,])(\+\d{1,3} ?)?(0\d{2,5})[ /-]?((?:\d[ -]?){3,})(?!\d)/g, (m, l, a, b) => (l ? 'plus ' + ziffern(l) + ', ' : '') + ziffern(a) + ', ' + ziffern(b) + (/ $/.test(m) ? ' ' : ''));
  t = t.replace(/(?<![\d.,])0\d+(?![\d.,]*\d)/g, m => ziffern(m));

  /* Jahreszahlen, dann alle übrigen Zahlen */
  t = t.replace(/(?<![\d.,/-])(1[1-9]\d\d)(er|ern)?(?![\d/]|[.,]\d)/g, (m, j, er) => jahr(j) + (er || ''));
  t = t.replace(/(?<![\d.,])(\d{2,4})er(n)?(?![\p{L}])/gu, (m, n, x) => zahl(n) + 'er' + (x || ''));
  t = t.replace(R('(?<![\\p{L}\\d.,])1 (?=(\\p{L}+))'), (m, w) => /^[a-zäöü]/.test(w) ? 'ein ' : artikel(w) + ' ');
  t = t.replace(/(?<![\d.,\p{L}])-(?=\d)/gu, 'minus ');
  t = t.replace(R('(?<![\\d.,])' + Z + '(?!\\d)'), (m, z) => dezimal(z));
  t = t.replace(/\d+/g, m => m.length > 12 ? ziffern(m) : ' ' + zahl(m) + ' ');

  /* Zeichen */
  t = t.replace(/ ?& ?/g, ' und ').replace(/§§ ?/g, 'Paragrafen ').replace(/§ ?/g, 'Paragraf ').replace(/ ?% ?/g, ' Prozent ').replace(/ ?€/g, ' Euro').replace(/ ?\+ ?/g, ' plus ').replace(/ ?= ?/g, ' gleich ').replace(/ ?× ?/g, ' mal ').replace(/°/g, ' Grad ')
    .replace(/(\p{L})\/(?:-)?(\p{L})/gu, '$1 $2').replace(/[#\[\]→←⇒©®™]/g, ' ').replace(/ @ ?/g, ' ät ');
  return t.replace(/ +([,.;:!?])/g, '$1').replace(/ {2,}/g, ' ').replace(/ \n/g, '\n').trim();
}

/* Andere Sprachen: nur aufräumen, das Modell liest Zahlen dort selbst */
export const sprechbar = (t, sprache, regeln) => { t = aussprache(aufraeumen(t), regeln); return sprache === 'de' ? deutsch(t) : t.trim(); };

/* ---------- Sätze ---------- */
export function saetze(absatz) {
  const aus = []; let rest = absatz.replace(/\s+/g, ' ').trim();
  const r = /[.!?…]+["“”«»'’)\]]*(?=\s+["„“»«'‘(\[]*[\p{Lu}\d<]|\s*$)/gu; let von = 0, m;
  while ((m = r.exec(rest))) { const bis = m.index + m[0].length, s = rest.slice(von, bis).trim(); if (s) aus.push(s); von = bis; }
  const schluss = rest.slice(von).trim(); if (schluss) aus.push(schluss);
  return aus;
}
/* Zu lange Sätze an Komma, Semikolon, Gedankenstrich oder notfalls am Wort teilen */
function teile(satz, max) {
  if (satz.length <= max) return [satz];
  const stuecke = satz.split(/(?<=[,;:])\s+|\s+[–—-]\s+/), aus = []; let j = '';
  for (const s of stuecke) { if (j && (j + ' ' + s).length > max) { aus.push(j); j = s; } else j = j ? j + ' ' + s : s; }
  if (j) aus.push(j);
  return aus.flatMap(s => {
    if (s.length <= max * 1.25) return [s];
    const w = s.split(' '), a = []; let k = '';
    for (const x of w) { if (k && (k + ' ' + x).length > max) { a.push(k); k = x; } else k = k ? k + ' ' + x : x; }
    if (k) a.push(k); return a;
  });
}
/* Sätze eines Absatzes zu Stücken zusammenfassen, damit die Betonung über Sätze trägt */
/* kurz: Sobald ein Stück so lang ist, beginnt mit dem nächsten Satz ein neues. 0 packt so viel wie möglich zusammen. */
export function stuecke(absatz, max, kurz = 0) {
  const aus = []; let j = '';
  for (const s of saetze(absatz).flatMap(x => teile(x, max))) {
    if (j && ((j + ' ' + s).length > max || kurz && j.length >= kurz)) { aus.push(j); j = s; } else j = j ? j + ' ' + s : s;
  }
  if (j) aus.push(j);
  return aus;
}

/* ---------- Rollen ---------- */
const ROLLE = /^\s*([\p{Lu}][\p{L}\p{N} .'’-]{0,34}?)\s*(?:\(([^)]*)\))?\s*:\s+(\S.*)$/u;
const KEINE = /^(Achtung|Hinweis|Wichtig|Tipp|Beispiel|Frage|Antwort|Ziel|Zutaten|Fazit|Thema|Titel|Datum|Ort|Zeit|Uhrzeit|Notiz|Anmerkung|Merke|Info|PS|Betreff|Von|An|Quelle|Ergebnis|Lösung|Schritt|Punkt|Regel|Grund|Problem|Vorteil|Nachteil|Link|Telefon|Adresse|Preis)$/i;
/* Rollen gelten, sobald mindestens zwei Zeilen so aussehen: „Name: Text“ */
export function rollen(text) {
  const zeilen = text.replace(/\r\n?/g, '\n').split('\n'), treffer = zeilen.map(z => { const m = z.match(ROLLE); return m && !KEINE.test(m[1].trim()) && m[1].trim().split(/\s+/).length <= 4 ? m : null; });
  if (treffer.filter(Boolean).length < 2) return null;
  const teile = [], namen = []; let jetzt = null, leer = false;
  zeilen.forEach((z, i) => {
    const m = treffer[i];
    if (m) { const n = m[1].trim(); if (!namen.includes(n)) namen.push(n); jetzt = { rolle: n, text: m[3].trim(), zeile: i }; teile.push(jetzt); leer = false; }
    else if (!z.trim()) leer = true;
    else {
      if (!jetzt) { jetzt = { rolle: 'Erzähler', text: '', zeile: i }; teile.push(jetzt); if (!namen.includes('Erzähler')) namen.push('Erzähler'); }
      jetzt.text += (jetzt.text ? (leer ? '\n\n' : '\n') : '') + z.trim(); leer = false;
    }
  });
  return { namen, teile };
}

/* ---------- Anweisungen im Text: [Pause 2], [lacht], [leise], (flüsternd) ---------- */
const TAG = { '\uE001': '<laugh>', '\uE002': '<sigh>', '\uE003': '<breath>' };
export const mitGefuehl = t => t.replace(/[\uE001-\uE003]/g, c => ' ' + TAG[c] + ' ').replace(/ {2,}/g, ' ').trim();
export const ohneGefuehl = t => t.replace(/\s*[\uE001-\uE003]\s*/g, ' ').replace(/ +([,.;:!?])/g, '$1').trim();

/* Zu jedem Sprechstück der Text, wie er geschrieben war (gesprochen steht „zwölf Euro“, geschrieben „12 €“). Satz für Satz zugeordnet. */
export function rohText(roh, st) {
  roh = ohneGefuehl(roh.replace(/\[[^\]]*\]/g, ' ')).replace(/\s+/g, ' ').trim(); if (st.length < 2) return st.map(() => roh); const s = saetze(roh), n = st.map(x => saetze(ohneGefuehl(x.text)).length), ganz = n.reduce((a, b) => a + b, 0), aus = []; let i = 0;
  if (ganz === s.length) return n.map(k => s.slice(i, i += k).join(' ')); const w = roh.split(' '), l = st.map(x => x.text.length), summe = l.reduce((a, b) => a + b, 0); let o = 0, bis = 0; for (const [k, x] of l.entries()) { bis += x; const e = k === l.length - 1 ? w.length : Math.round(w.length * bis / summe); aus.push(w.slice(o, e).join(' ')); o = e; } return aus;
}

/* Der ganze Plan: Text rein, Liste von Sprechstücken raus. Jedes trägt in d seinen Ausdruck (lauter, langsamer, geflüstert).
   wer(rolle) liefert { id, art: 'fertig' | 'eigen' }, e sind die Einstellungen. */
export function plan(text, e, wer) {
  const r = e.rollenAus ? null : rollen(text), regeln = leseAussprache(e.aussprache), aus = [];
  const bloecke = r ? r.teile : [{ rolle: null, text }];
  const pause = s => { if (aus.length) aus[aus.length - 1].pause = Math.max(aus[aus.length - 1].pause, s); };
  for (const b of bloecke) {
    const stimme = wer(b.rolle); if (aus.length) pause(e.pauseAbsatz * (r ? .6 : 1));
    for (const absatz of b.text.split(/\n\s*\n|\n/)) {
      const { teile, vorweg } = abschnitte(absatz, !!r); pause(vorweg);
      for (const t of teile) {
        const fertig = sprechbar(t.t, e.sprache, regeln);
        const ab = aus.length; if (/[\p{L}\p{N}\uE001-\uE003]/u.test(fertig)) for (const s of stuecke(fertig, stimme.art === 'eigen' ? 170 : e.sprache === 'ja' || e.sprache === 'ko' ? 110 : 230, e.einzeln ? stimme.art === 'eigen' ? 70 : 16 : 0)) aus.push({ rolle: b.rolle, stimme, text: s, roh: '', d: t.d, pause: e.pauseSatz });
        rohText(t.t, aus.slice(ab)).forEach((x, i) => { aus[ab + i].roh = x; }); pause(t.pause);
      }
      pause(e.pauseAbsatz);
    }
  }
  if (aus.length) aus[aus.length - 1].pause = 0;
  return { stuecke: aus, namen: r ? r.namen : null };
}

/* Grobe Sprechzeit in Sekunden, bevor es die echte gibt. 14,6 Zeichen je Sekunde bei normalem Tempo. */
export function schaetze(p, tempo = 1) { return p.stuecke.reduce((s, x) => s + Math.max(.6, ohneGefuehl(x.text).length / 14.6) / tempo / (x.d?.tempo || 1) + x.pause, 0); }
