/* node tests/stueck.test.js: Dokumente einlesen, Rollen erkennen, besetzen. Alle Texte hier sind erfunden. */
import { ausText, ausWord, absaetzeAusSeiten, entziffere } from '../motor/dokument.js';
import { gliedere, besetze, faerbe, ablauf as abl, bildText, ohneRegie, dauerVon } from '../motor/stueck.js';
import { deute } from '../motor/regie.js';
import { QUELLEN, rezept, abRahmen } from '../motor/quellen.js';
import { FERTIG, beschreibe, mischId, hertz, sprache, fuerMotor } from '../motor/stimmen.js';
import { packe } from '../motor/zip.js';
const stimme = id => FERTIG.find(s => s.id === id), ablauf = (s, w, e) => abl(s, w, e, stimme); let gut = 0, schlecht = 0; const ok = (b, was) => { if (b) gut++; else { schlecht++; console.log('FALSCH', was); } }, gleich = (a, b, was) => ok(JSON.stringify(a) === JSON.stringify(b), was + '\n  ist  ' + JSON.stringify(a) + '\n  soll ' + JSON.stringify(b));
const E = { tempo: 1, pauseSatz: .3, pauseAbsatz: .7, qualitaet: 'normal', ausdruck: .3, sprache: 'de', aussprache: '' }, rolle = (s, n) => s.rollen.find(r => r.name === n), art = (s, a) => s.zeilen.filter(z => z.a === a);

/* 1. Schlichter Text mit Doppelpunkten */
const T1 = `Das Licht im Leuchtturm

Szene 1

Erzähler: An der Küste steht ein alter Leuchtturm. Der alte Hinnerk sitzt am Fenster und sieht hinaus.
Hinnerk: (murmelnd) Da draußen ist doch jemand.
Lina: Opa, was siehst du?
Hinnerk: Ein Boot, Lina. Siehst du das Licht?

(Donner)

Lina: (ängstlich) Ja! Wir müssen helfen!
(kurze Pause)
Szene 2

Erzähler: Lina rennt los. Sie nimmt die Laterne und läuft zum Strand.
Fischer 1: Hilfe! (Pause) Hierher!
Fischer 2: Wir sinken!
Alle: Danke!
Hinnerk (lacht): Kommt erst einmal rein.`;
{ const s = gliedere(ausText(T1), 'leuchtturm.txt'); gleich(s.titel, 'Das Licht im Leuchtturm', 'Titel'); gleich(s.szenen.map(x => x.titel), ['Szene 1', 'Szene 2'], 'Szenen'); gleich(s.rollen.map(r => r.name), ['Erzähler', 'Hinnerk', 'Lina', 'Fischer 1', 'Fischer 2', 'Alle'], 'Rollen');
  gleich(art(s, 'ton').map(z => z.t), ['Donner'], 'Geräusch'); gleich(art(s, 'still').length, 1, 'Pause als Zeile'); ok(rolle(s, 'Hinnerk').bild.g === 'm' && rolle(s, 'Hinnerk').bild.alter === 'alt', 'Hinnerk ist ein älterer Mann: ' + bildText(rolle(s, 'Hinnerk').bild)); ok(rolle(s, 'Lina').bild.g === 'w', 'Lina ist weiblich'); ok(rolle(s, 'Fischer 2').bild.g === 'm', 'Fischer 2 männlich');
  const w = besetze(s.rollen), p = ablauf(s, w, E); ok(new Set(['Erzähler', 'Hinnerk', 'Lina', 'Fischer 1', 'Fischer 2'].map(n => w[n].id + '|' + w[n].hoehe)).size === 5, 'fünf verschiedene Stimmen'); ok(p.some(x => x.r === 'Alle' && x.chor?.length > 2), 'Alle sprechen im Chor'); const h = p.findIndex(x => x.text.startsWith('Hilfe')); ok(p[h].pause >= 1, 'Pause mitten in der Rede: ' + p[h].pause); ok(!p.some(x => /Pause|ängstlich|murmelnd/.test(x.text)), 'Regie wird nicht gesprochen'); ok(p.find(x => x.r === 'Hinnerk' && x.z > 8).text.includes('\uE001'), 'Lachen bleibt als Geste'); ok(Object.keys(faerbe(s.rollen)).length === 6, 'jede Rolle hat eine Farbe'); }

/* 2. Namen in eigener Zeile, 3. Name mit Punkt, 4. mit Strich, 5. ohne Rollen */
{ const s = gliedere(ausText('DER GAST\n\nAKT 1\n\nMARTHA\nWer ist da?\n\nJONAS\nNur ich. (leise) Mach auf.\n\nMARTHA\nMitten in der Nacht?\n\nJONAS\nEs ist wichtig.')); gleich(s.rollen.map(r => r.name), ['Martha', 'Jonas'], 'Namen in eigener Zeile'); gleich(s.szenen.map(x => x.titel), ['Akt 1'], 'Akt'); gleich(s.zeilen.filter(z => z.r === 'Jonas').map(z => ohneRegie(z.t)), ['Nur ich. Mach auf.', 'Es ist wichtig.'], 'Text zu Jonas'); }
{ const s = gliedere(ausText('WIRT. Was darf es sein?\nGAST. Ein Wasser.\nWIRT. Sonst nichts?\nGAST. Sonst nichts.')); gleich(s.rollen.map(r => [r.name, r.zeilen]), [['Wirt', 2], ['Gast', 2]], 'Name mit Punkt'); }
{ const s = gliedere(ausText('Tom – Komm schon!\nEva – Warte auf mich.\nTom – Wir sind spät dran.\nEva – Ich weiß.')); gleich(s.rollen.map(r => r.name), ['Tom', 'Eva'], 'Name mit Strich'); }
{ const s = gliedere(ausText('Der Weg nach Hause war lang. Es regnete seit Tagen.\n\nAls er ankam, brannte kein Licht mehr.'), 'Heimweg.txt'); gleich([s.titel, s.rollen.map(r => r.name), s.zeilen.length], ['Heimweg', ['Erzähler'], 2], 'Text ohne Rollen'); }
/* 6. Personenverzeichnis */
{ const s = gliedere(ausText('Personen:\nBela – ein Junge, 9 Jahre\nMirea – seine Großmutter\nTarek – ihr Nachbar\n\nSzene 1\nBela: Bist du wach?\nMirea: Jetzt schon.\nTarek: Guten Morgen!\nBela: Hallo!')); gleich(s.rollen.map(r => bildText(r.bild).split(',')[0]), ['Junge', 'Ältere Frau', 'Mann'], 'Steckbriefe'); const w = besetze(s.rollen); ok(stimme(w.Bela.id).alter === 'kind' && stimme(w.Bela.id).g === 'm', 'Junge bekommt eine Jungenstimme: ' + w.Bela.id); ok(stimme(w.Mirea.id).alter === 'alt', 'Großmutter klingt älter: ' + w.Mirea.id); }

/* 7. PDF-Zeilen: Spalten, Umbruch, Seitenwechsel, Kopfzeile, Farben */
{ const S = 11, stueck = (t, x, y, m = {}) => ({ t, x, y, w: t.length * 5.4, gr: S, leer: !t.trim(), f: '#000000', b: false, i: false, ...m }), seite = (nr, st) => ({ nr, breite: 596, hoehe: 842, stuecke: [...st, stueck(String(nr), 295, 812)] });
  const seiten = [seite(1, [stueck('Nordlicht', 270, 60, { b: true }), stueck('Szene 1', 275, 90, { b: true }), stueck('[Sprecher 1, Runa, Ivar 1–2]', 220, 115), stueck('Runa', 36, 140, { f: '#3e8625' }), stueck('Sprecher 1:', 36, 165), stueck('Runa steht am Ufer und wartet auf ihren Bruder. Sie friert, denn der Wind kommt aus dem', 118, 165), stueck('Norden. Ihr Mantel ist dünn.', 118, 182), stueck('Dann hört sie Schritte.', 118, 207), stueck('Runa:', 36, 232), stueck('(flüsternd)', 118, 232, { i: true }), stueck(' Ivar? Bist du es?', 178, 232), stueck('01-01 - ', 36, 257), stueck('(Windgeräusche)', 82, 257, { i: true }), stueck('Ivar 1:', 36, 282), stueck('Rache: So nennen sie es im Dorf, und keiner weiß mehr, womit der Streit angefangen hat, der', 118, 282)]),
    seite(2, [stueck('uns alle trennt.', 118, 60), stueck('Runa', 36, 85, { f: '#ba5a28' }), stueck('Echo Runa:', 36, 110, { i: true }), stueck('Ich will nach Hause.', 118, 110, { i: true }), stueck('Ivar 2:', 36, 135), stueck('Komm.', 118, 135), stueck('Sprecher 1:', 36, 160), stueck('Es wird still.', 118, 160)])];
  const a = absaetzeAusSeiten(seiten), s = gliedere(a, 'x.pdf'); gleich(s.titel, 'Nordlicht', 'PDF: Titel'); gleich(s.szenen[0].besetzung, ['Sprecher 1', 'Runa', 'Ivar 1', 'Ivar 2'], 'PDF: Besetzung mit Bereich'); gleich(s.rollen.map(r => r.name), ['Sprecher 1', 'Runa', 'Ivar 1', 'Echo Runa', 'Ivar 2'], 'PDF: Rollen'); ok(s.zeilen.find(z => z.r === 'Ivar 1').t.endsWith('der uns alle trennt.'), 'PDF: Absatz geht über die Seite'); ok(s.zeilen.filter(z => z.r === 'Sprecher 1').length === 3, 'PDF: zweiter Absatz gehört zum Sprecher'); gleich([art(s, 'auf').length, art(s, 'ab').length], [1, 1], 'PDF: Auftritt grün, Abgang rot'); gleich(art(s, 'ton').map(z => [z.nr, z.t]), [['01-01', 'Windgeräusche']], 'PDF: Geräusch mit Nummer');
  const w = besetze(s.rollen), p = ablauf(s, w, E); gleich([w['Echo Runa'].id, w['Echo Runa'].hoehe], [w.Runa.id, w.Runa.hoehe], 'Echo hat dieselbe Stimme'); ok(p.find(x => x.r === 'Echo Runa').v.fx === 'h', 'Echo bekommt Hall'); ok(p.find(x => x.r === 'Runa').v.fx === 'f' && p.find(x => x.r === 'Runa').v.laut < 0, 'Flüstern'); ok(p.every(x => x.k && dauerVon(x) > 0), 'jedes Stück hat Kennung und Dauer'); }

/* 8. Word: Tabulator, Tabelle, Fett, Kursiv, Überschrift */
{ const p = (x, pr = '') => `<w:p><w:pPr>${pr}</w:pPr>${x}</w:p>`, r = (t, pr = '') => `<w:r><w:rPr>${pr}</w:rPr><w:t xml:space="preserve">${t}</w:t></w:r>`, tab = '<w:r><w:tab/></w:r>', enc = new TextEncoder();
  const xml = `<?xml version="1.0"?><w:document><w:body>${p(r('Die Brücke', '<w:b/>'), '<w:jc w:val="center"/>')}${p(r('Szene 1'), '<w:pStyle w:val="Heading1"/>')}${p(r('Anna:') + tab + r('Wir müssen &amp; sollten gehen.'), '<w:ind w:left="1440" w:hanging="1440"/>')}${p(r('Ben:') + tab + r('(leise)', '<w:i/>') + r(' Noch nicht.'), '<w:ind w:left="1440" w:hanging="1440"/>')}${p(r('(Türklingel)', '<w:i/>'))}<w:tbl><w:tr><w:tc>${p(r('Anna'))}</w:tc><w:tc>${p(r('Es klingelt.'))}${p(r('Mach du auf.'))}</w:tc></w:tr><w:tr><w:tc>${p(r('Ben'))}</w:tc><w:tc>${p(r('Ich?') + '<w:del><w:r><w:delText>Niemals</w:delText></w:r></w:del>')}</w:tc></w:tr></w:tbl></w:body></w:document>`, st = '<w:styles><w:style w:styleId="Heading1"><w:name w:val="heading 1"/><w:rPr><w:b/></w:rPr></w:style></w:styles>';
  const zip = packe([{ name: '[Content_Types].xml', teile: [enc.encode('<x/>')] }, { name: 'word/document.xml', teile: [enc.encode(xml)] }, { name: 'word/styles.xml', teile: [enc.encode(st)] }]), b = new Uint8Array(await new Blob(zip).arrayBuffer()), s = gliedere(await ausWord(b), 'x.docx');
  gleich([s.titel, s.szenen.map(x => x.titel), s.rollen.map(x => [x.name, x.zeilen])], ['Die Brücke', ['Szene 1'], [['Anna', 3], ['Ben', 2]]], 'Word'); gleich(s.zeilen.filter(z => z.a === 'rede').map(z => z.t), ['Wir müssen & sollten gehen.', '(leise) Noch nicht.', 'Es klingelt.', 'Mach du auf.', 'Ich?'], 'Word: Text'); gleich(art(s, 'ton').map(z => z.t), ['Türklingel'], 'Word: Geräusch'); }

/* 9. Regie, Zeichensätze */
ok(deute('(über Funk)').fx === 'r' && deute('(ins Funkgerät)').fx === '', 'Funk nur auf der Gegenseite'); ok(deute('(etwas lauter)').laut > 0 && deute('(etwas lauter)').laut < deute('(laut)').laut, 'etwas lauter'); ok(deute('(lange Pause)').pause > deute('(kurze Pause)').pause, 'Pausen'); ok(entziffere(Uint8Array.from([71, 114, 252, 223, 101])) === 'Grüße', 'alte Zeichensätze');
/* 10. Viele Rollen: Wer in einer Szene spricht, klingt nie gleich */
{ let t = ''; for (let s = 1; s <= 6; s++) { t += `Szene ${s}\n`; for (let k = 0; k < 9; k++) t += `Dorfbewohner ${s * 5 + k}: Das ist Satz Nummer ${k} in dieser Szene.\nMann ${k + 1}: Ja, so ist es.\n`; } const s = gliedere(ausText(t)), w = besetze(s.rollen); let doppelt = 0; for (let i = 0; i < 6; i++) { const n = s.rollen.filter(r => r.szenen.includes(i)).map(r => w[r.name].id + '|' + w[r.name].hoehe); doppelt += n.length - new Set(n).size; } ok(doppelt === 0, 'keine doppelte Stimme je Szene: ' + doppelt); ok(s.rollen.length === 43, 'viele Rollen: ' + s.rollen.length); }
/* 11. Stimmen beschreiben, Auswahl, Sprache */
{ const hz = t => { const b = beschreibe(t); return hertz(mischId(b.grund, b.zweite, b.anteil), b.reg.hoehe); }, g = t => stimme(beschreibe(t).grund).g; ok(g('Junge Frau, hell') === 'w' && g('älterer Herr') === 'm' && g('Königin') === 'w' && g('Kapitän') === 'm' && stimme(beschreibe('Oma').grund).alter === 'alt' && stimme(beschreibe('Junge, 9 Jahre').grund).id !== 'lotta', 'Geschlecht aus der Beschreibung'); ok(hz('Mann, sehr tief') < hz('Mann') && hz('Mann') < hz('Mann, hohe Stimme'), 'tief und hoch'); ok(hz('kleines Mädchen') > 226 && hz('Riese') < 90, 'Kind und Riese'); ok(beschreibe('alte Frau, langsam').reg.tempo < .92, 'langsam'); ok(JSON.stringify(beschreibe('Mann', 0)) !== JSON.stringify(beschreibe('Mann', 1)), 'andere Variante'); ok(beschreibe('Geist, flüsternd').reg.fx === 'fh', 'Klang aus der Beschreibung');
  ok(FERTIG.length >= 30 && new Set(FERTIG.map(s => s.id)).size === FERTIG.length && new Set(FERTIG.map(s => s.name)).size === FERTIG.length, 'mindestens 30 Stimmen, keine doppelt: ' + FERTIG.length); ok(FERTIG.every(s => /^[FM]\d(\*[FM]\d@\d+)?$/.test(fuerMotor(s).stimme)), 'jede Stimme ist rechenbar'); ok(FERTIG.every(s => { const r = rezept(s.rezept); return r.teile.length >= 2 && r.teile.every(([k]) => QUELLEN[k]?.laenge > 60000); }) && new Set(FERTIG.map(s => s.rezept)).size === FERTIG.length, 'jede Stimme mischt mindestens zwei Menschen, keine doppelt'); { const b = new Uint8Array(3000).fill(7); for (const o of [100, 100 + 417, 100 + 834, 100 + 1251]) b.set([255, 251, 144, 0], o); ok(abRahmen(b).length === 2900, 'MP3-Rahmen gefunden'); } gleich(['Das ist ein schöner Tag für uns.', 'This is the day that we have been waiting for.', 'C’est la vie, et nous ne sommes pas seuls.'].map(sprache), ['de', 'en', 'fr'], 'Sprache erkennen'); }
{ const s = gliedere(ausText('Der verlorene Schlüssel\n\nSzene 1: Am Abend\n\nErzähler: Es ist spät.\nAnna: Hast du ihn?\nBen: Nein.\n\nSzene 2: In der Küche\n\nAnna: Und jetzt?\nBen: Jetzt suchen wir.'), 'x.txt'); ok(s.szenen.length === 2 && /Am Abend/.test(s.szenen[0].titel) && /Küche/.test(s.szenen[1].titel), 'Szenen mit Titel nach Doppelpunkt: ' + JSON.stringify(s.szenen.map(x => x.titel))); ok(s.rollen.length === 3, 'keine Rolle namens Szene'); }
console.log(`${gut} richtig, ${schlecht} falsch`); process.exitCode = schlecht ? 1 : 0;
