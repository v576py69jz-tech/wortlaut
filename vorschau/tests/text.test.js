/* node tests/text.test.js */
import { deutsch, aufraeumen, sprechbar, zahl, jahr, ordnung, saetze, stuecke, rollen, plan, leseAussprache, mitGefuehl, schaetze } from '../motor/text.js';
let gut = 0, schlecht = 0;
const gleich = (ist, soll, was) => { const a = JSON.stringify(ist), b = JSON.stringify(soll); if (a === b) gut++; else { schlecht++; console.log('FALSCH', was || '', '\n  ist  ' + a + '\n  soll ' + b); } };
const d = (ein, soll) => gleich(deutsch(aufraeumen(ein)), soll, ein);

/* Zahlen */
for (const [n, s] of [[0, 'null'], [1, 'eins'], [16, 'sechzehn'], [17, 'siebzehn'], [21, 'einundzwanzig'], [30, 'dreißig'], [100, 'einhundert'], [101, 'einhunderteins'], [121, 'einhunderteinundzwanzig'], [999, 'neunhundertneunundneunzig'], [1000, 'eintausend'], [1001, 'eintausendeins'], [2026, 'zweitausendsechsundzwanzig'], [21000, 'einundzwanzigtausend'], [1000000, 'eine Million'], [2500000, 'zwei Millionen fünfhunderttausend'], [1e9, 'eine Milliarde'], [-5, 'minus fünf']]) gleich(zahl(n), s, n);
for (const [n, s] of [[1984, 'neunzehnhundertvierundachtzig'], [1900, 'neunzehnhundert'], [2000, 'zweitausend'], [1517, 'fünfzehnhundertsiebzehn'], [1101, 'elfhunderteins']]) gleich(jahr(n), s, 'Jahr ' + n);
for (const [n, s] of [[1, 'erste'], [2, 'zweite'], [3, 'dritte'], [7, 'siebte'], [8, 'achte'], [12, 'zwölfte'], [19, 'neunzehnte'], [20, 'zwanzigste'], [31, 'einunddreißigste'], [100, 'einhundertste'], [101, 'einhunderterste']]) gleich(ordnung(n), s, 'Ordnung ' + n);

/* Datum und Zeit */
d('Am 24.12.2026 um 18:30 Uhr.', 'Am vierundzwanzigsten zwölften zweitausendsechsundzwanzig um achtzehn Uhr dreißig.');
d('Am 3. Oktober 1990 war es so weit.', 'Am dritten Oktober neunzehnhundertneunzig war es so weit.');
d('Der 1. Januar ist frei.', 'Der erste Januar ist frei.');
d('Wir treffen uns am 24.12.', 'Wir treffen uns am vierundzwanzigsten zwölften.');
d('Heute ist der 26.12.2026.', 'Heute ist der sechsundzwanzigste zwölfte zweitausendsechsundzwanzig.');
d('Samstag, 3. Oktober', 'Samstag, dritter Oktober');
d('Dresden, 26.12.2026', 'Dresden, sechsundzwanzigster zwölfter zweitausendsechsundzwanzig');
d('Es ist 8 Uhr.', 'Es ist acht Uhr.');
d('Um 1 Uhr nachts', 'Um ein Uhr nachts');
d('von 14:00-16:30 Uhr', 'von vierzehn Uhr bis sechzehn Uhr dreißig');
d('Beginn 19.30 Uhr', 'Beginn neunzehn Uhr dreißig');
d('10–12 Uhr', 'zehn bis zwölf Uhr');
d('Silvester 2026/27', 'Silvester zweitausendsechsundzwanzig siebenundzwanzig');
d('Seit 1984 lebt er dort.', 'Seit neunzehnhundertvierundachtzig lebt er dort.');
d('in den 1990ern', 'in den neunzehnhundertneunzigern');
d('die 80er', 'die achtziger');

/* Geld, Einheiten, Dezimalzahlen */
d('Das kostet 12,50 €.', 'Das kostet zwölf Euro fünfzig.');
d('Nur 1 €!', 'Nur ein Euro!');
d('0,99 €', 'neunundneunzig Cent');
d('1.250 € im Monat', 'eintausendzweihundertfünfzig Euro im Monat');
d('5 Mio. €', 'fünf Millionen Euro');
d('2,5 Mio. Menschen', 'zwei Komma fünf Millionen Menschen');
d('3,5 %', 'drei Komma fünf Prozent');
d('-5 °C', 'minus fünf Grad Celsius');
d('mit 120 km/h', 'mit einhundertzwanzig Kilometer pro Stunde');
d('ein 10 m² Zimmer', 'ein zehn Quadratmeter Zimmer');
d('1 kg Mehl und 3 l Milch', 'ein Kilogramm Mehl und drei Liter Milch');
d('1.234,56', 'eintausendzweihundertvierunddreißig Komma fünf sechs');
d('10-15 Minuten', 'zehn bis fünfzehn Minuten');
d('1 Stunde und 1 Tag', 'eine Stunde und ein Tag');
d('3/4 der Leute', 'drei Viertel der Leute');

/* Ordnungszahlen */
d('Am 3. Tag kam er.', 'Am dritten Tag kam er.');
d('Der 2. Weltkrieg', 'Der zweite Weltkrieg');
d('Heinrich VIII. war König.', 'Heinrich der Achte war König.');
d('Kapitel IV beginnt', 'Kapitel vier beginnt');
d('Er war 12. Dann kam sie.', 'Er war zwölf. Dann kam sie.');
d('Platz 3. Und weiter.', 'Platz drei. Und weiter.');
d('1. Advent', 'Erster Advent');

/* Abkürzungen */
d('z. B. heute, d.h. gleich', 'zum Beispiel heute, das heißt gleich');
d('Dr. Meier und Prof. Schulz', 'Doktor Meier und Professor Schulz');
d('ca. 20 Leute usw.', 'circa zwanzig Leute und so weiter.');
d('Äpfel, Birnen usw. Danach gehen wir.', 'Äpfel, Birnen und so weiter. Danach gehen wir.');
d('Tom & Anna', 'Tom und Anna');
d('§ 5 Abs. 2', 'Paragraf fünf Absatz zwei');
d('Schüler/innen und/oder Lehrer', 'Schüler innen und oder Lehrer');
d('Nr. 7', 'Nummer sieben');

/* Bibelstellen */
d('Sprüche 4,23', 'Sprüche vier, Vers dreiundzwanzig');
d('Johannes 3,16', 'Johannes drei, Vers sechzehn');
d('1. Mose 1,1', 'erste Mose eins, Vers eins');
d('1. Korinther 13,4-7', 'erster Korinther dreizehn, Verse vier bis sieben');
d('Psalm 23', 'Psalm dreiundzwanzig');
d('Joh. 3,16', 'Johannes drei, Vers sechzehn');
d('Lk 2,1-20 lesen', 'Lukas zwei, Verse eins bis zwanzig lesen');
d('Daniel 3 Jahre alt', 'Daniel drei Jahre alt');

/* Netz und Telefon */
d('Mehr auf www.beispiel.de.', 'Mehr auf beispiel Punkt de.');
d('Tel. 0351 123456', 'Telefon null drei fünf eins, eins zwei drei vier fünf sechs');
d('info@beispiel.de', 'info ät beispiel Punkt de');

/* Bleibt unangetastet */
for (const s of ['Hallo, wie geht es dir?', 'Das ist ein ganz normaler Satz.', 'Er sagte: „Komm mit!“ und ging.', 'Groß-Umstadt liegt in Hessen.', 'Ja – genau so.']) d(s, s);
gleich(sprechbar('Der Wai-Wai lacht.', 'de', leseAussprache('Wai-Wai = Wei-Wei')), 'Der Wei-Wei lacht.', 'Aussprache');
gleich(sprechbar('I have 3 apples.', 'en', []), 'I have 3 apples.', 'Englisch');
gleich(sprechbar('Wir treffen uns in der 2. Etage.', 'de', []), 'Wir treffen uns in der zweiten Etage.', 'Ordnungszahl nach Verhältniswort'); gleich(sprechbar('Der 3. Tag beginnt.', 'de', []), 'Der dritte Tag beginnt.', 'Ordnungszahl im ersten Fall');

/* Sätze */
gleich(saetze('Hallo. Wie geht es? Gut! „Komm“, sagte er. Ende'), ['Hallo.', 'Wie geht es?', 'Gut!', '„Komm“, sagte er.', 'Ende'], 'Sätze');
gleich(saetze('„Komm mit!“ Er ging. Und... dann kam sie.'), ['„Komm mit!“', 'Er ging.', 'Und... dann kam sie.'], 'Sätze mit Rede');
const lang = 'Das ist ein Satz mit einigen Wörtern, der ziemlich lang ist, weil er viele Teile hat, die alle durch Kommas getrennt sind, und deshalb geteilt werden muss, damit das Modell nicht stolpert.';
gleich(stuecke(lang, 90).every(s => s.length <= 115) && stuecke(lang, 90).join(' ') === lang, true, 'Teilen verliert nichts');
const ohneKomma = 'wort '.repeat(90).trim(); gleich(stuecke(ohneKomma, 170).join(' ') === ohneKomma && stuecke(ohneKomma, 170).every(s => s.length <= 212), true, 'Teilen ohne Komma');

/* Rollen */
const skript = 'Erzähler: Es war Nacht.\nMira (leise): Wer ist da?\nIch höre dich.\n\nAhmuri: Ich bin es. (tritt vor)\nMira: Komm herein!';
gleich(rollen(skript).namen, ['Erzähler', 'Mira', 'Ahmuri'], 'Rollen');
gleich(rollen(skript).teile.length, 4, 'Rollenteile');
gleich(rollen('Zutaten: Mehl, Eier\nHinweis: Gut rühren'), null, 'Keine Rollen');
gleich(rollen('Er sagte: Komm her!\nDann ging er.'), null, 'Einmal Doppelpunkt ist keine Rolle');
gleich(rollen('Um 18:30 Uhr geht es los.\nUm 19:00 Uhr ist Pause.'), null, 'Uhrzeit ist keine Rolle');

const e = { sprache: 'de', pauseSatz: .3, pauseAbsatz: .8, aussprache: '' }, wer = r => ({ id: r || 'F1', art: 'fertig' });
const p = plan(skript, e, wer);
gleich(p.stuecke.map(s => s.rolle + '|' + s.text), ['Erzähler|Es war Nacht.', 'Mira|Wer ist da?', 'Mira|Ich höre dich.', 'Ahmuri|Ich bin es.', 'Mira|Komm herein!'], 'Plan');
const q = plan('Hallo. [Pause 2] Da bin ich. [lacht] Schön!\n\nNeuer Absatz.', e, wer);
gleich(q.stuecke.map(s => [mitGefuehl(s.text), s.pause]), [['Hallo.', 2], ['Da bin ich. <laugh> Schön!', .8], ['Neuer Absatz.', 0]], 'Pause und Lachen');
gleich(plan('   \n ', e, wer).stuecke, [], 'Leerer Text'); gleich(plan('...!?', e, wer).stuecke, [], 'Nur Zeichen');
gleich(Math.round(schaetze(plan('Das ist ein Satz mit fünfzig Zeichen, ungefähr so.', e, wer))), 3, 'Schätzung');
console.log(gut + ' richtig, ' + schlecht + ' falsch'); process.exit(schlecht ? 1 : 0);
