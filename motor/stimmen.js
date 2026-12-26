/* Die Stimmen: zehn fertige, dazu selbst gebaute und geklonte.
   Eine gebaute Stimme mischt zwei fertige („M1*M3@30“ heißt 70 % Jonas, 30 % David) und verschiebt Höhe, Tempo und Klang.
   beschreibe() macht aus Worten so eine Stimme. Läuft ohne Browser (tests/stueck.test.js). */
import { mischeKette } from './klang.js?v=20261226-201940';
/* Kürzel, Name, Klang, Hörprobe, Gruppe, Alter. Die ersten zehn sind die Grundstimmen, alle anderen sind daraus gebaut. */
const LISTE = [
  ['M5', 'Anton', 'warm, erzählend', 'Es war einmal ein Haus am Rand der Stadt.', 'erzaehlen', 'mittel'],
  ['F1', 'Clara', 'ruhig, etwas tiefer', 'Guten Abend. Setz dich, wir haben Zeit.', 'erzaehlen', 'mittel'],
  ['marlene', 'Marlene', 'weich, für Hörbücher', 'Sie öffnete den Brief und begann zu lesen.', 'erzaehlen', 'mittel', 'F1', 'F5', 60, { hoehe: .4, tempo: .97, klang: -.25 }],
  ['georg', 'Georg', 'ruhig und tief, für Dokus', 'Tief unter dem Eis beginnt eine andere Welt.', 'erzaehlen', 'mittel', 'M2', 'M3', 40, { tempo: .96, klang: -.1 }],
  ['F3', 'Johanna', 'klar wie im Radio', 'Es ist neunzehn Uhr. Hier sind die Nachrichten.', 'erzaehlen', 'mittel'],
  ['M3', 'David', 'sicher, seriös', 'Meine Damen und Herren, herzlich willkommen.', 'erzaehlen', 'mittel'],
  ['F5', 'Elisa', 'sanft und warm', 'Ganz ruhig. Atme erst einmal tief durch.', 'frauen', 'jung'],
  ['F4', 'Vera', 'bestimmt, ausdrucksstark', 'Das machen wir jetzt, und zwar richtig.', 'frauen', 'mittel'],
  ['F2', 'Mia', 'hell, fröhlich, jung', 'Hey, schön, dass du da bist! Los geht es.', 'frauen', 'jung'],
  ['nora', 'Nora', 'freundlich, zum Erklären', 'Das ist einfacher, als du denkst. Schau mal.', 'frauen', 'mittel', 'F3', 'F5', 45, { hoehe: .3 }],
  ['paula', 'Paula', 'jung, lebhaft', 'Das glaubst du mir nie! Hör zu.', 'frauen', 'jung', 'F2', 'F3', 40, { hoehe: -.4, tempo: 1.06, klang: .1, leben: 1.08 }],
  ['sabine', 'Sabine', 'sachlich, erwachsen', 'Der Bericht liegt auf deinem Tisch.', 'frauen', 'mittel', 'F1', 'F3', 45, { hoehe: -1, klang: .1, kette: { koerper: .15 } }],
  ['ida', 'Ida', 'schüchtern, leise', 'Ich wollte nur kurz fragen, ob das geht.', 'frauen', 'jung', 'F5', 'F2', 45, { hoehe: .9, tempo: .97, klang: -.15, laut: -2 }],
  ['helene', 'Helene', 'ältere Dame, gütig', 'Komm her, Kind, und trink erst einmal einen Tee.', 'frauen', 'alt', 'F1', 'F5', 35, { hoehe: -1.8, tempo: .92, klang: -.25 }],
  ['gerda', 'Gerda', 'ältere Dame, resolut', 'Zu meiner Zeit hätte es das nicht gegeben.', 'frauen', 'alt', 'F1', 'F4', 55, { hoehe: -2.8, tempo: .95, klang: .2 }],
  ['M1', 'Jonas', 'lebhaft, zugewandt', 'Hallo zusammen! Heute zeige ich euch etwas Neues.', 'maenner', 'mittel'],
  ['M4', 'Emil', 'weich, jugendlich', 'Warte, ich erkläre dir das kurz. Es ist ganz einfach.', 'maenner', 'jung'],
  ['M2', 'Konrad', 'tief und ernst', 'Vor langer Zeit stand an dieser Stelle ein Wald.', 'maenner', 'mittel'],
  ['paul', 'Paul', 'freundlich, alltäglich', 'Bringst du auf dem Rückweg Brot mit?', 'maenner', 'mittel', 'M1', 'M5', 50, {}],
  ['felix', 'Felix', 'jung, fröhlich', 'Los, wer zuerst am Wasser ist!', 'maenner', 'jung', 'M1', 'M4', 45, { hoehe: .9, tempo: 1.05, klang: .15 }],
  ['simon', 'Simon', 'nachdenklich, sanft', 'Manchmal frage ich mich, wie alles angefangen hat.', 'maenner', 'mittel', 'M4', 'M5', 30, { hoehe: -1.4, tempo: .93, klang: -.2, kette: { hauch: .12 } }],
  ['thomas', 'Thomas', 'klar, für Durchsagen', 'Bitte beachten Sie den geänderten Ablauf.', 'maenner', 'mittel', 'M3', 'M1', 35, { hoehe: .5, klang: .3 }],
  ['viktor', 'Viktor', 'streng, befehlend', 'Niemand verlässt diesen Raum.', 'maenner', 'mittel', 'M3', 'M2', 45, { hoehe: -1.8, klang: .3, laut: 1 }],
  ['moritz', 'Moritz', 'Jugendlicher', 'Kein Plan, aber wir kriegen das hin.', 'maenner', 'jung', 'M4', 'M1', 25, { hoehe: 2, tempo: 1.05, klang: .1 }],
  ['heinrich', 'Heinrich', 'Großvater, brummig', 'Na, dann erzähl mal, was hast du angestellt?', 'maenner', 'alt', 'M2', 'M5', 40, { hoehe: -2, tempo: .89, klang: -.3, kette: { koerper: .4, rau: .12 } }],
  ['walter', 'Walter', 'älterer Mann, trocken', 'Das habe ich kommen sehen. Wie immer.', 'maenner', 'alt', 'M3', 'M5', 45, { hoehe: -.8, tempo: .92, klang: .25, kette: { koerper: -.4, rau: .14, zittern: .1 } }],
  ['lotta', 'Lotta', 'kleines Mädchen', 'Darf ich auch mal? Bitte, bitte!', 'kinder', 'kind', 'F2', 'F5', 30, { hoehe: 4.4, tempo: 1.02 }],
  ['emma', 'Emma', 'Mädchen, aufgeweckt', 'Ich hab eine Idee, kommt mit!', 'kinder', 'kind', 'F2', 'F3', 40, { hoehe: 2.6, tempo: 1.04, klang: .1 }],
  ['finn', 'Finn', 'kleiner Junge', 'Guck mal, was ich gefunden habe!', 'kinder', 'kind', 'F4', 'F2', 40, { hoehe: 3.6, tempo: 1.04, klang: .15 }],
  ['ben', 'Ben', 'Junge, etwas älter', 'Das schaffe ich schon allein.', 'kinder', 'kind', 'M4', 'F2', 55, { hoehe: 3, tempo: 1.03 }],
  ['bruno', 'Bruno', 'Riese', 'Wer klopft da an meine Tür?', 'figuren', 'mittel', 'M2', null, 0, { hoehe: -4.8, tempo: .84, klang: -.35, laut: 1, kette: { koerper: .7, bass: 2 } }],
  ['fips', 'Fips', 'Kobold', 'Hihi, mich fängst du nie!', 'figuren', 'jung', 'M1', 'M4', 50, { hoehe: 5.5, tempo: 1.1, klang: .3, leben: 1.08, kette: { koerper: -.6, rau: .15 } }],
  ['walburga', 'Walburga', 'Hexe', 'Knusper, knusper, wer ist denn da?', 'figuren', 'alt', 'F4', 'F1', 25, { hoehe: -3.6, tempo: .96, klang: .6, kette: { rau: .3, zittern: .2, koerper: -.2 } }],
  ['schemen', 'Schemen', 'Geist, mit Nachhall', 'Ich war schon hier, bevor ihr kamt.', 'figuren', 'mittel', 'M5', 'M2', 50, { hoehe: -1, tempo: .86, klang: -.3, laut: -2, fx: 'h' }],
  ['robo', 'Robo', 'Roboter', 'Ich habe die Aufgabe berechnet.', 'figuren', 'mittel', 'M3', 'F3', 50, { tempo: .98, klang: .2, fx: 'b' }],
  ['funker', 'Leitstelle', 'wie aus dem Funkgerät', 'Hier Leitstelle, bitte kommen.', 'figuren', 'mittel', 'M3', 'M1', 20, { tempo: 1.04, fx: 'r' }]
];
export const FERTIG = LISTE.map(([id, name, wie, probe, gruppe, alter, grund, zweite, anteil, reg]) => ({ id, name, wie, probe, gruppe, alter, art: grund ? 'bau' : 'fertig', ...(grund ? { grund, zweite, anteil, reg } : {}), g: gruppe === 'kinder' ? /Junge/.test(wie) ? 'm' : 'w' : /^[MF]\d$/.test(id) ? id[0] === 'M' ? 'm' : 'w' : grund[0] === 'M' ? 'm' : 'w' }));
export const GRUPPEN = { erzaehlen: 'Erzählen', frauen: 'Frauen', maenner: 'Männer', kinder: 'Kinder', figuren: 'Figuren' };
/* Grundton in Hertz (gemessen, Mittel mehrerer Sätze) und Wesen: Alter, Helligkeit, Kraft, Lebhaftigkeit, Wärme, Erzählton, Nachrichtenton */
const WESEN = { F1: [175, .6, .25, .4, .2, .5, .5, .3], F2: [211, .1, .95, .55, .95, .3, .2, .1], F3: [184, .45, .6, .6, .45, .3, .5, .95], F4: [194, .5, .5, .95, .7, .2, .4, .5], F5: [177, .35, .4, .15, .25, .95, .7, .2], M1: [128, .3, .65, .6, .9, .5, .4, .3], M2: [91, .8, .05, .6, .15, .3, .7, .4], M3: [106, .55, .45, .75, .45, .2, .4, .95], M4: [135, .1, .8, .25, .5, .6, .3, .1], M5: [92, .65, .3, .35, .3, .95, .95, .3] };
export const teileVon = id => { const m = String(id).match(/^([FM]\d)(?:\*([FM]\d)(?:@(\d+))?)?$/); return m ? [m[1], m[2] || null, m[2] ? Number(m[3] || 50) : 0] : null; };
/* Mischpult: „M1=40+M3=35+F2=25|F1“ mischt bis zu vier Grundstimmen, hinter dem Strich steht, wessen Sprechrhythmus gilt */
export function gewichte(id) { const [m, takt] = String(id).split('|'); if (!m.includes('=')) { const t = teileVon(m); return { teile: t ? t[1] ? [[t[0], 1 - t[2] / 100], [t[1], t[2] / 100]] : [[t[0], 1]] : [[m, 1]], takt: takt || null }; } const l = m.split('+').map(x => x.split('=')).map(([a, n]) => [a, Number(n)]).filter(x => x[1] > 0), s = l.reduce((a, x) => a + x[1], 0) || 1; return { teile: l.map(([a, n]) => [a, n / s]), takt: takt || null }; }
export const pultId = (mix, takt) => { const l = Object.entries(mix || {}).filter(x => x[1] > 0).sort((a, b) => b[1] - a[1]).slice(0, 4); return (l.length > 1 ? l.map(([a, n]) => a + '=' + Math.round(n)).join('+') : l[0]?.[0] || 'F1') + (takt && takt !== l[0]?.[0] || takt && l.length > 1 ? '|' + takt : ''); };
export const motorId = s => s.mix ? pultId(s.mix, s.takt) : s.art === 'bau' ? mischId(s.grund, s.zweite, s.anteil) : s.id;
export const mischId = (a, b, n) => !b || !n || a === b ? a : n >= 100 ? b : `${a}*${b}@${Math.round(n)}`;
export function hertz(id, hoehe = 0) { const { teile } = gewichte(id); if (!teile.length || teile.some(([a]) => !WESEN[a])) return null; return teile.reduce((s, [a, w]) => s + WESEN[a][0] * w, 0) * 2 ** (hoehe / 12); }
const kurz = id => FERTIG.find(s => s.id === id)?.name || id;
export function mischName(id, hoehe = 0) { const t = teileVon(id); if (!t) return ''; return (t[1] ? kurz(t[0]) + '/' + kurz(t[1]) : kurz(t[0])) + (hoehe >= .8 ? ', höher' : hoehe <= -.8 ? ', tiefer' : ''); }
const rund = x => Math.round(x * 1000) / 1000;
/* Welches Sprachmodell spricht: „qwen“ (Qwen3-TTS) oder „leicht“ (Supertonic, für geklonte Stimmen Pocket TTS) */
let modell = 'leicht'; export const stelleModell = m => { modell = m; }, istQwen = () => modell === 'qwen';
export const QWEN_SPRACHEN = ['de', 'en', 'fr', 'es', 'it', 'pt', 'ru', 'ja', 'ko'];
export const artFuer = (s, sprache = 'de') => modell === 'qwen' && QWEN_SPRACHEN.includes(sprache) ? 'qwen' : s.art === 'eigen' ? 'eigen' : 'fertig';
/* Qwen ahmt ein Vorbild nach. Mischung, Höhe und Körpergröße stecken schon im Vorbild und damit im Namen, alles andere kommt danach auf den Ton. */
const vorbildId = s => { const r = s.reg || {}; return s.art === 'eigen' ? s.id : [motorId(s), r.hoehe || 0, r.kette?.koerper || 0, r.leben || 1, r.natur ? 1 : 0].map((x, i) => i ? rund(x) : x).join('~'); };
export const vorbildMotor = id => { const [stimme, ...n] = id.split('~'), [hoehe, koerper, leben, natur] = n.map(Number); return { stimme, hoehe: hoehe || 0, tempo: 1, klang: 0, laut: 0, fx: '', leben: leben || 1, ...(natur ? { natur: 1 } : {}), ...(koerper ? { kette: { koerper } } : {}) }; };
/* Was der Motor wissen muss, um mit dieser Stimme zu sprechen. d ist der Ausdruck aus der Regie. */
export const grundtonVon = s => s.art === 'eigen' ? s.hz ? s.hz * 2 ** ((s.reg?.hoehe || 0) / 12) : null : hertz(motorId(s), s.reg?.hoehe || 0);
export function fuerMotor(s, d = {}, mehr = {}, art = artFuer(s)) {
  const r = { hoehe: 0, tempo: 1, klang: 0, laut: 0, fx: '', ...s.reg }, fx = [...new Set((r.fx || '') + (d.fx || '') + (mehr.fx || ''))].join('');
  const qwen = art === 'qwen', drin = qwen && s.art !== 'eigen', kette = drin && r.kette?.koerper ? { ...r.kette, koerper: 0 } : r.kette;
  return { art, stimme: qwen ? vorbildId(s) : s.art === 'eigen' ? s.id : motorId(s), hoehe: rund((drin ? 0 : r.hoehe) + (d.hoehe || 0) + (mehr.hoehe || 0)), tempo: rund(r.tempo * (d.tempo || 1) * (mehr.tempo || 1)), klang: rund(Math.max(-1, Math.min(1, r.klang + (mehr.klang || 0)))), laut: rund(r.laut + (d.laut || 0) + (mehr.laut || 0)), fx, ...(art === 'eigen' && (d.ausdruck || r.ausdruck) ? { ausdruck: d.ausdruck || r.ausdruck } : {}), ...(art === 'fertig' && (d.leben || r.leben) ? { leben: d.leben || r.leben } : {}), ...(r.natur || mehr.natur ? { natur: 1 } : {}), ...((k => k ? { kette: k } : {})(mischeKette(kette, d.kette, mehr.kette))) };
}
export function hoehenWort(hz, g) { if (hz == null) return 'Eigene Stimme'; if (hz > 226) return 'Kinderstimme'; const w = g ? g === 'w' : hz > 150; return w ? hz > 200 ? 'Helle Frauenstimme' : hz > 170 ? 'Frauenstimme' : 'Tiefe Frauenstimme' : hz > 165 ? 'Hohe Stimme' : hz > 124 ? 'Helle Männerstimme' : hz > 96 ? 'Männerstimme' : hz > 74 ? 'Tiefe Männerstimme' : 'Sehr tiefe Stimme'; }

/* ---------- Beschreiben ---------- */
const HERR = /(?:^|\P{L})(?:Mann|männlich\p{L}*|Männerstimme|Herrn?|Opa|Großvater|Vater|Papa|Onkel|Junge|Jungen|Bub|Bursche|Sohn|Bruder|König|Prinz|Ritter|Riese|Zauberer|Pfarrer|Pastor|Lehrer|Kapitän|Erzähler|Sprecher|Greis|Häuptling|Hirte|Soldat|Räuber|Zwerg|Kobold|Teufel|Weihnachtsmann)(?:$|\P{L})/iu, DAME = /(?:^|\P{L})(?:Frau|weiblich\p{L}*|Frauenstimme|Dame|Oma|Großmutter|Mutter|Mama|Tante|Mädchen|Tochter|Schwester|Königin|Prinzessin|Hexe|Fee|Elfe|Nonne|Erzählerin|Sprecherin|Lehrerin|Greisin|Ärztin|Göttin|\p{L}{3,}erin)(?:$|\P{L})/iu;
const viel = (t, w) => { const m = t.match(new RegExp('(?:^|\\P{L})(?:(sehr|richtig|extrem|ganz|total|besonders|super)|(etwas|leicht|eher|ein wenig|ein bisschen|bisschen|recht))?\\s*(?:' + w + ')', 'iu')); return !m ? 0 : m[1] ? 1.7 : m[2] ? .55 : 1; };
export function beschreibe(text, variante = 0) {
  const t = ' ' + text.replace(/\s+/g, ' ').replace(/(^|\s)[Jj]unge[rsn]?(?=\s+\p{Lu})/gu, '$1jugendliche') + ' ', v = w => viel(t, w), nein = w => new RegExp('(?:nicht|kein\\p{L}*|ohne)\\s+(?:zu |so |sehr )?(?:' + w + ')', 'iu').test(t), hat = w => nein(w) ? 0 : v(w);
  const jahre = Number(t.match(/(\d{1,3})\s*-?\s*(?:Jahre|jährig)/i)?.[1] || 0), kind = hat('Kind|Kinder|Mädchen|Junge(?!r|n? Mann| Frau)|Bub|Baby|Knirps|kindlich') || (jahre && jahre < 13 ? 1 : 0), alt = hat('alt(?:e|er|es|en)?(?!\\p{L})|älter|betagt|Opa|Oma|Großvater|Großmutter|Greis|reif|weise') || (jahre > 60 ? 1 : 0), jung = hat('jung(?!e(?:$|\\P{L}))|junge(?:r|n)? (?:Mann|Frau)|jugendlich|Teenager') || (jahre >= 13 && jahre < 26 ? 1 : 0);
  const w = DAME.test(t), m = HERR.test(t), g = w && !m ? 'F' : m && !w ? 'M' : kind ? 'F' : w && m ? (t.search(DAME) < t.search(HERR) ? 'F' : 'M') : variante % 2 ? 'F' : 'M';
  const tief = hat('tief|Bass|brummig|dunkel|sonor'), hoch = hat('hoch|hohe|piepsig|quietsch'), hell = hat('hell|klar|frisch|glockenklar'), warm = hat('warm|weich|sanft|zart|liebevoll|samt|freundlich'), hart = hat('hart|scharf|schneidend|rau|kratzig|blechern|kalt|kühl'), ruhig = hat('ruhig|gelassen|entspannt|besonnen|leise|gemütlich'), leb = hat('lebhaft|fröhlich|munter|energisch|aufgeregt|begeistert|lustig|frech|quirlig'), kraft = hat('kräftig|bestimmt|streng|stark|laut|entschlossen|befehlend|mächtig|energisch|dominant'), ernst = hat('ernst|seriös|sachlich|streng|traurig|würdevoll'), erz = hat('erzähl|Märchen|Hörbuch|vorles|Großvater|Opa|Oma'), funk = hat('Nachrichten|Radio|Moderator|Sprecher|sachlich|professionell|Werbung|Doku'), riese = hat('Riese|riesig|Monster|Dämon|Drache|Teufel|Bär|Troll'), langsam = hat('langsam|gemächlich|bedächtig|schleppend|gemütlich'), schnell = hat('schnell|flott|hastig|zügig|gehetzt');
  const ziel = [alt ? .95 : kind || jung ? .1 : .45, .5 + .35 * (hell + hoch * .6) - .4 * (tief + riese * 1.4 + warm * .2), .5 + .35 * kraft + .15 * hart - .3 * (ruhig * .6 + warm * .5), .5 + .4 * leb - .3 * (ruhig + ernst * .7), .4 + .5 * warm - .3 * hart, .4 + .5 * erz, .35 + .55 * funk], gewicht = [alt || kind || jung ? 1.4 : .5, tief || hoch || hell || riese ? 1.2 : .4, kraft || ruhig || warm ? 1 : .35, leb || ruhig || ernst ? 1.1 : .4, warm || hart ? 1.2 : .3, erz ? 1 : .15, funk ? 1.3 : .15];
  const reihe = Object.entries(WESEN).filter(([id]) => id[0] === g).map(([id, x]) => [id, Math.sqrt(ziel.reduce((s, z, i) => s + gewicht[i] * (Math.min(1, Math.max(0, z)) - x[i + 1]) ** 2, 0))]).sort((a, b) => a[1] - b[1]);
  const paare = [[0, 1], [0, 2], [1, 0], [0, 3], [1, 2], [2, 0], [0, 4], [1, 3]], [i, j] = paare[variante % paare.length], a = reihe[i], b = reihe[j], anteil = Math.round(Math.min(50, 100 * (a[1] + .05) / (a[1] + b[1] + .1)) / 5) * 5;
  const klein = hat('Zwerg|Elf|Elfe|Kobold|Maus|Fee|Wichtel|Zeichentrick'), sprung = [0, .4, -.5, .8, -.9, .3, -.3, .6][variante % 8];
  const hoehe = (kind ? (g === 'F' && !HERR.test(t) ? 3.2 : 2.4) : 0) + (alt && !kind ? -1 * Math.min(1.3, alt) : 0) - tief * 1.5 + hoch * 1.9 + hell * .3 - riese * 5 + klein * 4 + sprung, tempo = (alt && !kind ? .94 : 1) * (kind ? 1.03 : 1) * (1 - langsam * .1) * (1 + schnell * .11) * (1 + leb * .03) * (1 - ruhig * .03) * (riese ? .92 : 1);
  const fx = (hat('flüster|hauch|heimlich') ? 'f' : '') + (hat('Telefon|Funk|Walkie|Lautsprecher') ? 'r' : '') + (hat('Geist|Echo|Höhle|Traum|Gott|himmlisch|unheimlich') ? 'h' : ''), rund = (x, s) => Math.round(x / s) * s;
  return { grund: a[0], zweite: b[0], anteil, reg: { hoehe: Math.max(-7, Math.min(7, rund(hoehe, .1))), tempo: Math.max(.7, Math.min(1.35, rund(tempo, .01))), klang: Math.max(-1, Math.min(1, rund(-.35 * warm - .3 * tief + .35 * hell + .45 * hart, .05))), laut: Math.max(-6, Math.min(3, rund(-3 * hat('leise') + 1.5 * hat('laut|kräftig'), .5))), fx } };
}

/* ---------- Sprache erkennen, für den Auto-Modus ---------- */
const HAEUFIG = { de: 'der die das und ist nicht ich ein eine zu mit auf für von dem den auch sich es im wir sie war aber wie noch', en: 'the and is of to in that it was for on are with he she you this have not be at they we his her', fr: 'le la les et est de un une des que qui dans pour pas ne il elle sur avec vous nous au ce je', es: 'el la los las y es de un una que en no por con para se su lo al del como más pero yo', it: 'il lo la gli e è di un una che non in per con si sono del della al come ma io più ho', pt: 'o a os as e é de um uma que não em para com se do da no na por mais eu mas foi', nl: 'de het een en is van ik niet dat in te op met voor zijn er maar we hij ze naar ook als aan', pl: 'i w nie na się z jest to że do o jak ale co po tak za od dla czy był był go', tr: 've bir bu için ne da de ile çok ben o mi gibi var daha ama sen kadar her şey', sv: 'och är det att en ett i på som inte jag för med av den till har om vi han hon så men', da: 'og er det at en et i på som ikke jeg for med af den til har om vi han hun så men', ro: 'și este de la în un o nu că pe cu să mai care din pentru sunt ce dar eu', cs: 'a je se v na to že ne s z do o jak ale by si já ty on ona pro tak co', hu: 'a az és nem egy hogy is van ez de én meg csak mint már volt ki mi el' };
export function sprache(text) {
  const t = text.slice(0, 6000); if (/[\u3040-\u30FF]/.test(t)) return 'ja'; if (/[\uAC00-\uD7AF]/.test(t)) return 'ko'; if ((t.match(/[\u0400-\u04FF]/g) || []).length > 5) return /[іїєґ]/i.test(t) ? 'uk' : 'ru'; if (/[\u0370-\u03FF]{3}/.test(t)) return 'el'; if (/[\u0600-\u06FF]{3}/.test(t)) return 'ar'; if (/[\u0900-\u097F]{3}/.test(t)) return 'hi';
  const w = t.toLowerCase().match(/\p{L}+/gu) || []; if (w.length < 4) return 'de'; let best = 'de', p = 0; const zahl = {}; for (const x of w) zahl[x] = (zahl[x] || 0) + 1;
  for (const [s, l] of Object.entries(HAEUFIG)) { let n = 0; for (const x of new Set(l.split(' '))) n += zahl[x] || 0; n = n / w.length + (s === 'de' ? .02 + ((t.match(/[äöüß]/gi) || []).length ? .03 : 0) : 0); if (n > p) { p = n; best = s; } } return p < .08 ? 'de' : best;
}
