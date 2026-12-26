/* Seite „Klonen“: aufnehmen, Datei wählen oder Link einfügen, prüfen, Stimme anlegen */
import { pruefe, zu16, besteStelle, vorlage, umrechnen, grundton } from '../motor/klang.js?v=20261226-224005';
import { istQwen } from '../motor/stimmen.js?v=20261226-224005';
import * as lager from './lager.js?v=20261226-224005';
import { nimmAuf, ausDatei } from './mikro.js?v=20261226-224005';
import { Klang } from './spieler.js?v=20261226-224005';
import { auftrag, abbrechen, belegt, platzFuer, vorrang } from './motoren.js?v=20261226-224005';
import { schneide } from './schnitt.js?v=20261226-224005';
import { geaendert } from './sprechen.js?v=20261226-224005';
import { z, kern, spieler, pruefeModelle, spiele, halt, hoerStimme, zeigeHoerer } from './kern.js?v=20261226-224005';
import { $, el, mb, lang, uhr, setze, melde, frage, wach, deute, knopf, waehleDatei, Satz } from './helfer.js?v=20261226-224005';

const LESETEXT = 'Heute Morgen war es noch dunkel, als ich losging. Die Straße war leer, nur beim Bäcker brannte schon Licht. Ich habe zwei Brötchen gekauft und bin den langen Weg am Fluss entlang gelaufen. Kennst du das, wenn alles still ist und man plötzlich richtig gut nachdenken kann?', GENUG = 15;
let klon = null;
const messen = a => $('#messen').style.setProperty('--anteil', Math.min(1, a)), neu = (mehr = {}) => { klon = { lage: 'bereit', name: klon?.name, erlaubt: klon?.erlaubt, ...mehr }; zeigeKlon(); };

export function zeigeKlon() {
  klon ||= { lage: 'bereit' }; $('#klonen').classList.toggle('nimmt', klon.lage === 'nimmt'); const k = klon, i = $('#kloninhalt'), stapel = el('div', 'stapel'), dazu = (t, tu, art) => { const b = knopf(t, tu, art); stapel.append(b); return b; }, sag = (a, b, v) => { setze($('#klonkopf'), a); setze($('#klonneben'), b); messen(v); }; i.replaceChildren();
  if (k.lage === 'bereit') { sag('Stimme klonen', k.fehler || GENUG + ' Sekunden reichen. Je ruhiger der Ort, desto ähnlicher wird die Stimme.', 0); i.append(stapel); dazu('Jetzt aufnehmen', nimmStimme, 'wichtig'); dazu('Datei wählen', async () => { const f = await waehleDatei('audio/*,video/*,.mp3,.m4a,.wav,.ogg,.flac'); if (f) nimmDatei(f); }); dazu('Link einfügen', nimmLink); stapel.append(el('p', 'leise', 'Zum Aufnehmen bekommst du einen kurzen Text zum Vorlesen. Eine Datei darf auch länger sein, dann suche ich die beste Stelle heraus.')); }
  if (k.lage === 'liest') { sag('Moment', k.text, 0); i.append(stapel); dazu('Abbrechen', () => { k.ab?.abort(); neu(); }); }
  if (k.lage === 'nimmt') { sag('Noch ' + GENUG + ' Sekunden', 'Lies einfach vor.', 0); k.pegel = el('div', 'pegel'); k.pegel.setAttribute('aria-hidden', 'true'); i.append(el('p', 'lesen', LESETEXT), k.pegel, stapel); stapel.classList.add('fest'); dazu('Fertig', stoppStimme, 'wichtig'); dazu('Verwerfen', () => { k.mik?.verwerfen(); wach(false); neu(); }); }
  if (k.lage === 'geprueft') {
    const u = k.urteil; sag(u.kopf, u.text, Math.min(1, u.sprache / GENUG)); const w = el('div', 'wert'), h = el('button', 'spiel still'); h.dataset.q = 'klon'; h.setAttribute('aria-label', 'Aufnahme anhören'); h.onclick = () => kern.quelle === 'klon' && spieler.an ? spieler.halt() : (kern.quelle = null, spiele('klon', Klang.aus(zu16(k.pcm), k.rate))); w.append(h, el('span', '', 'Die Aufnahme, ' + lang(k.pcm.length / k.rate) + (k.stelle ? '. Aus der langen Datei habe ich die beste Stelle genommen, ab ' + uhr(k.stelle) + '.' : ''))); i.append(w);
    dazu('Zuschneiden und entrauschen', () => { const q = k.ganz || k; schneide({ x: q.pcm, rate: q.rate, kopf: 'Vorlage zuschneiden', ja: 'Übernehmen', klon: true, nimm: async y => { klon = { ...k, stelle: 0 }; await beurteile(y, q.rate, k.datei, k.ganz); } }); });
    if (u.geht) {
      const f = el('div', 'feld'), l = el('label', '', 'Name'), e = el('input'), hin = el('p', 'hin', 'Gib der Stimme einen Namen.'); hin.hidden = true; e.type = 'text'; e.id = 'klonname'; l.htmlFor = 'klonname'; e.maxLength = 40; e.autocomplete = 'off'; e.value = k.name || ''; e.oninput = () => { k.name = e.value; f.classList.remove('falsch'); hin.hidden = true; }; f.append(l, e, hin);
      const c = el('label', 'haken'), box = el('input'), hin2 = el('p', 'schlechtes', 'Ohne dieses Häkchen geht es nicht.'); hin2.hidden = true; box.type = 'checkbox'; box.id = 'erlaubt'; box.checked = !!k.erlaubt; box.onchange = () => { k.erlaubt = box.checked; hin2.hidden = true; }; c.append(box, el('span', '', 'Das ist meine eigene Stimme, oder die Person hat es mir ausdrücklich erlaubt.')); stapel.append(f, c, hin2);
      dazu(!istQwen() && kern.fehlend.klonen > 2e6 ? 'Einmal laden und Stimme anlegen (' + mb(kern.fehlend.klonen) + ' MB)' : 'Stimme anlegen', () => { if (!e.value.trim()) { f.classList.add('falsch'); hin.hidden = false; e.focus(); return; } if (!box.checked) { hin2.hidden = false; box.focus(); return; } legAn(e.value.trim()); }, 'wichtig');
    }
    dazu(k.datei ? 'Andere Aufnahme' : 'Nochmal aufnehmen', () => { spieler.halt(); neu(); }, u.geht ? 'neben' : 'wichtig'); i.append(stapel);
  }
  if (k.lage === 'rechnet') { sag('Gleich geht es los', 'Deine Aufnahme bleibt auf diesem Gerät.', 0); i.append(stapel); dazu('Abbrechen', () => { k.aus = true; abbrechen(); }); }
  if (k.lage === 'fertig') { sag(k.stimme.name + ' ist bereit', 'Hör rein. Klingt es nicht ähnlich genug, hilft meist eine längere und ruhigere Aufnahme.', 1); const w = el('div', 'wert'), h = el('button', 'spiel still'); h.dataset.q = 'stimme:' + k.stimme.id; h.setAttribute('aria-label', k.stimme.name + ' anhören'); h.onclick = () => hoerStimme(k.stimme); w.append(h, el('span', '', 'Hörprobe')); i.append(w, stapel); const zu = kern.waehlt; dazu(zu ? 'Diese Stimme nehmen' : 'Mit dieser Stimme sprechen', () => { klon = null; if (zu) { zu.nimm(k.stimme.id); kern.waehlt = null; location.hash = zu.zurueck; } else { z.stimme = k.stimme.id; geaendert(true); location.hash = 'sprechen'; } }, 'wichtig'); dazu('Zu den Stimmen', () => { klon = null; location.hash = 'stimmen'; }); }
  zeigeHoerer();
}
async function nimmStimme() {
  halt(); try {
    /* Es zählt die Zeit, nicht die Lautstärke: Wie laut ein Mikrofon liefert, ist auf jedem Gerät anders. „Fertig“ geht immer. */
    const k = klon = { lage: 'nimmt', name: klon.name, erlaubt: klon.erlaubt }; let laut = 1e-4, tot = 0, letzte = 0;
    k.mik = await nimmAuf(({ sekunden, pegel }) => {
      if (klon !== k) return; const dt = sekunden - letzte; letzte = sekunden; if (pegel != null) { laut = Math.max(pegel, laut * .995, 1e-4); tot = pegel < 1e-6 ? tot + dt : 0; k.pegel?.style.setProperty('--anteil', Math.min(1, pegel / laut)); } const rest = Math.ceil(GENUG - sekunden);
      setze($('#klonkopf'), rest > 0 ? 'Noch ' + (rest === 1 ? '1 Sekunde' : rest + ' Sekunden') : 'Das reicht'); messen(sekunden / GENUG); setze($('#klonneben'), tot > 2 ? 'Es kommt kein Ton an. Nutzt gerade eine andere App das Mikrofon?' : rest <= 0 ? 'Lies ruhig noch zu Ende, dann tippe auf Fertig.' : 'Lies einfach vor.'); if (sekunden > 60) stoppStimme();
    }); wach(true); zeigeKlon();
  } catch (e) { console.error(e); neu({ fehler: e.name === 'NotAllowedError' ? 'Das Mikrofon ist gesperrt. Erlaube es in den Einstellungen des Browsers und versuch es nochmal.' : e.name === 'NotFoundError' ? 'Ich finde kein Mikrofon. Du kannst auch eine Datei wählen.' : 'Die Aufnahme ging nicht los. Du kannst auch eine Datei wählen.' }); }
}
async function stoppStimme() { if (klon?.lage !== 'nimmt' || !klon.mik) return; const k = klon, m = k.mik; k.mik = null; wach(false); try { const { pcm, rate } = await m.stopp(); if (klon !== k) return; await beurteile(pcm, rate, false); } catch (e) { console.error(e); if (klon === k) neu({ fehler: 'Die Aufnahme ist nicht angekommen. Versuch es nochmal oder wähle eine Datei.' }); } }
async function nimmDatei(f) {
  const k = klon = { lage: 'liest', text: 'Die Datei wird gelesen.', name: klon?.name || f.name.replace(/\.[^.]+$/, '').slice(0, 40), erlaubt: klon?.erlaubt }; zeigeKlon();
  try { const { pcm, rate } = await ausDatei(f); if (klon !== k) return; const [a, b] = besteStelle(pcm, rate, 24), ganz = { pcm, rate }; k.stelle = a > .5 ? a : 0; await beurteile(b - a < pcm.length / rate - .1 ? pcm.slice(Math.floor(a * rate), Math.ceil(b * rate)) : pcm, rate, true, ganz); }
  catch (e) { if (klon !== k) return; neu({ fehler: e.name === 'Satz' ? e.message : 'Diese Datei kann ich nicht lesen. Nimm am besten MP3, M4A oder WAV.' }); }
}
/* Was hinter dem Link steckt, muss eine Audiodatei sein, die ihr Server auch anderen Seiten gibt */
const GESPERRT = [[/(?:^|\.)(?:youtube\.com|youtu\.be|youtube-nocookie\.com)$/, 'YouTube gibt seinen Ton nicht an andere Seiten heraus. Ist es dein eigenes Video, lade es in YouTube Studio herunter und wähle hier die Datei.'], [/(?:^|\.)(?:spotify\.com|music\.apple\.com|podcasts\.apple\.com|soundcloud\.com|deezer\.com|tiktok\.com|instagram\.com|facebook\.com|vimeo\.com|x\.com|twitter\.com)$/, 'Dieser Dienst gibt seinen Ton nicht an andere Seiten heraus. Hast du die Aufnahme selbst, wähle sie hier als Datei.'], [/(?:^|\.)(?:drive\.google\.com|docs\.google\.com|icloud\.com|onedrive\.live\.com|1drv\.ms|sharepoint\.com|wetransfer\.com|we\.tl)$/, 'Von dort darf ich nicht direkt laden. Lade die Datei auf dein Gerät und wähle sie hier aus.']];
export function linkZiel(t) {
  let u; try { u = new URL(/^https?:\/\//i.test(t) ? t : 'https://' + t); } catch { throw new Satz('', 'Das ist kein vollständiger Link.'); } if (!/\./.test(u.hostname)) throw new Satz('', 'Das ist kein vollständiger Link.'); for (const [r, s] of GESPERRT) if (r.test(u.hostname)) throw new Satz('', s);
  if (/(?:^|\.)dropbox\.com$/.test(u.hostname)) { u.hostname = 'dl.dropboxusercontent.com'; u.searchParams.delete('dl'); u.searchParams.set('raw', '1'); } if (u.hostname === 'github.com') { u.hostname = 'raw.githubusercontent.com'; u.pathname = u.pathname.replace('/blob/', '/').replace('/raw/', '/'); } u.protocol = 'https:'; return u.href;
}
async function nimmLink() {
  const a = await frage({ text: 'Link zu einer Aufnahme', mehr: 'Er muss direkt zu einer Audiodatei führen, zum Beispiel zu einer MP3.', ja: 'Laden', feld: '', art: 'url', max: 2000 }); if (a.wahl !== 'ja' || !a.feld) return; const k = klon = { lage: 'liest', text: 'Die Aufnahme wird geladen.', erlaubt: klon?.erlaubt, ab: new AbortController() }; zeigeKlon();
  try {
    const ziel = linkZiel(a.feld); let r; try { r = await fetch(ziel, { signal: k.ab.signal, referrerPolicy: 'no-referrer', credentials: 'omit' }); } catch (e) { if (e.name === 'AbortError') return; throw new Satz('', navigator.onLine === false ? 'Du bist gerade nicht im Internet.' : 'Diese Seite gibt ihre Dateien nicht direkt heraus. Lade die Aufnahme herunter und wähle sie hier als Datei.'); }
    if (!r.ok) throw new Satz('', r.status === 404 ? 'Unter diesem Link gibt es nichts mehr.' : 'Der Link lässt sich gerade nicht öffnen.'); if (/text\/html/.test(r.headers.get('content-type') || '')) throw new Satz('', 'Der Link führt zu einer Webseite, nicht zu einer Audiodatei. Lade die Aufnahme dort herunter und wähle sie hier als Datei.'); if (Number(r.headers.get('content-length')) > 150e6) throw new Satz('', 'Die Datei ist zu groß. Nimm einen Ausschnitt von ein paar Minuten.');
    const b = await r.blob(); if (klon === k) await nimmDatei(new File([b], decodeURIComponent(new URL(ziel).pathname.split('/').pop() || 'Aufnahme')));
  } catch (e) { if (klon === k) neu({ fehler: e.name === 'Satz' ? e.message : 'Der Link lässt sich nicht laden.' }); }
}
async function beurteile(pcm, rate, datei, ganz) {
  const u = pruefe(pcm, rate);
  /* iPhone und iPad liefern den rohen Ton sehr leise. Auf normale Lautstärke heben, einzelne Spitzen weich abfangen. */
  if (u.pegel < -28 && u.pegel > -95) { const g = 10 ** ((-20 - u.pegel) / 20); pcm = pcm.map(v => { const a = Math.abs(v * g); return a < .7 ? v * g : Math.sign(v) * (.7 + .28 * Math.tanh((a - .7) / .28)); }); }
  let kopf = 'Klingt gut', text = 'Gut zu verstehen, wenig Rauschen.', geht = true;
  if (u.pegel < -95 || u.pegel < -50 && u.abstand < 8) { kopf = 'Zu leise'; text = datei ? 'In der Datei ist kaum etwas zu hören.' : 'Auf der Aufnahme ist kaum etwas zu hören. Geh näher ans Mikrofon.'; geht = false; }
  else if (u.sprache < 2.5 || u.dauer < 4) { kopf = 'Zu kurz'; text = 'Ich brauche mindestens 5 Sekunden, besser ' + GENUG + '.'; geht = false; }
  else if (u.uebersteuert) { kopf = 'Etwas zu laut'; text = 'Die Aufnahme verzerrt. Mit mehr Abstand zum Mikrofon wird die Stimme ähnlicher.'; }
  else if (u.abstand < 18) { kopf = 'Es rauscht'; text = 'Das Rauschen landet auch in der Stimme. Du kannst es hier entfernen oder an einem ruhigen Ort neu aufnehmen.'; }
  else if (u.sprache < 9) { kopf = 'Reicht gerade so'; text = 'Mit ' + GENUG + ' Sekunden wird die Stimme ähnlicher.'; }
  await pruefeModelle(); klon = { lage: 'geprueft', pcm, rate, datei, ganz, stelle: klon?.stelle || 0, urteil: { kopf, text, geht, sprache: u.sprache }, name: klon?.name, erlaubt: klon?.erlaubt }; zeigeKlon();
}
async function legAn(name) {
  if (belegt()) { melde('Es wird gerade noch etwas anderes berechnet.'); return; } halt(); navigator.storage?.persist?.().catch(() => {}); const k = klon; k.lage = 'rechnet'; zeigeKlon(); wach(true);
  const sag = (a, b, v) => { if (klon !== k) return; setze($('#klonkopf'), a); setze($('#klonneben'), b); messen(v); };
  try {
    /* Qwen braucht nur die aufgeräumte Aufnahme. Das leichte Modell rechnet daraus erst einen Abdruck. */
    const ausTon = async () => { sag('Hört dir zu', 'Aus der Aufnahme wird ein Vorbild für die Stimme.', .85); await new Promise(f => setTimeout(f, 80)); const v = vorlage(umrechnen(k.pcm, k.rate, 24000), 24000, 19.5); return { vorlage: zu16(v), hz: grundton(v, 24000) }; };
    const r = istQwen() ? await ausTon() : await vorrang(() => { platzFuer('eigen'); return auftrag('eigen', { tun: 'klonen', pcm: k.pcm.slice(), rate: k.rate }, d => { if (d.art === 'laden') sag(d.da >= d.alles ? 'Gleich geht es los' : 'Noch ' + mb(d.alles - d.da) + ' MB', d.da >= d.alles ? 'Das Modell wird vorbereitet.' : 'Das wird einmal geladen. Deine Aufnahme bleibt auf diesem Gerät.', .8 * d.da / d.alles); else if (d.art === 'bereit') sag('Hört dir zu', 'Aus der Aufnahme entsteht ein Stimmabdruck.', .85); }); });
    const s = { id: 'e' + Date.now().toString(36), name, art: 'eigen', angelegt: Date.now(), vorlage: r.vorlage, ...(r.abdruck ? { abdruck: r.abdruck, breite: r.breite, laenge: r.laenge, anlauf: r.anlauf } : {}), hz: r.hz || null, reg: { hoehe: 0, tempo: 1, klang: 0, laut: 0, fx: '' } }; await lager.lege('stimmen', s); kern.eigene.unshift(s); geaendert(true); if (klon === k) { klon = { lage: 'fertig', stimme: s }; zeigeKlon(); }
  } catch (e) { if (klon !== k) return; k.lage = 'geprueft'; k.urteil = { ...k.urteil }; if (e.name !== 'AbortError') { const f = deute(e); k.urteil.kopf = f.kopf; k.urteil.text = f.text; } zeigeKlon(); }
  finally { wach(false); pruefeModelle(); }
}
export const klonRechnet = () => klon?.lage === 'rechnet' || klon?.lage === 'nimmt' || klon?.lage === 'geprueft';
export function klonVerlassen() { if (klon?.lage === 'nimmt') { klon.mik?.verwerfen(); klon = null; wach(false); } }
/* Wer die Seite frisch öffnet, fängt von vorn an. Eine geprüfte Aufnahme oder eine laufende Rechnung bleibt stehen. */
export function klonNeu() { if (!['rechnet', 'geprueft', 'liest'].includes(klon?.lage)) klon = { lage: 'bereit' }; }
