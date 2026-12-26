/* Wortlaut: Oberfläche. Rechnen tun die Arbeiter in motor/, hier wird geplant, gezeigt und gespeichert. */
import { plan, schaetze, rollen } from './motor/text.js?v=20261226-142440';
import { wav, pruefe, zu16 } from './motor/klang.js?v=20261226-142440';
import { PAKETE, fehlt, belegt, wegwerfen, groesse } from './motor/laden.js?v=20261226-142440';
import * as lager from './teile/lager.js?v=20261226-142440';
import { Klang, Spieler } from './teile/spieler.js?v=20261226-142440';
import { sicher, auftrag, abbrechen, laeuft, platzFuer, alsMp3, istApfel } from './teile/motoren.js?v=20261226-142440';
import { nimmAuf, ausDatei } from './teile/mikro.js?v=20261226-142440';

const RATE = 44100, $ = s => document.querySelector(s), el = (t, k, x) => { const e = document.createElement(t); if (k) e.className = k; if (x !== undefined) e.textContent = x; return e; };
const FERTIG = [
  ['F1', 'Clara', 'ruhig, etwas tiefer', 'Guten Abend. Setz dich, wir haben Zeit.'], ['F2', 'Mia', 'hell, fröhlich, jung', 'Hey, schön, dass du da bist! Los geht es.'], ['F3', 'Johanna', 'klar wie im Radio', 'Es ist neunzehn Uhr. Hier sind die Nachrichten.'],
  ['F4', 'Vera', 'bestimmt, ausdrucksstark', 'Das machen wir jetzt, und zwar richtig.'], ['F5', 'Elisa', 'sanft und warm', 'Ganz ruhig. Atme erst einmal tief durch.'], ['M1', 'Jonas', 'lebhaft, zugewandt', 'Hallo zusammen! Heute zeige ich euch etwas Neues.'],
  ['M2', 'Konrad', 'tief und ernst', 'Vor langer Zeit stand an dieser Stelle ein Wald.'], ['M3', 'David', 'sicher, seriös', 'Meine Damen und Herren, herzlich willkommen.'], ['M4', 'Emil', 'weich, jugendlich', 'Warte, ich erkläre dir das kurz. Es ist ganz einfach.'], ['M5', 'Anton', 'warm, erzählend', 'Es war einmal ein Haus am Rand der Stadt.']
].map(([id, name, wie, probe]) => ({ id, name, wie, probe, art: 'fertig' }));
const SPRACHEN = { de: 'Deutsch', en: 'Englisch', fr: 'Französisch', es: 'Spanisch', it: 'Italienisch', pt: 'Portugiesisch', nl: 'Niederländisch', pl: 'Polnisch', cs: 'Tschechisch', da: 'Dänisch', sv: 'Schwedisch', fi: 'Finnisch', et: 'Estnisch', lv: 'Lettisch', lt: 'Litauisch', hu: 'Ungarisch', ro: 'Rumänisch', bg: 'Bulgarisch', hr: 'Kroatisch', sl: 'Slowenisch', sk: 'Slowakisch', el: 'Griechisch', tr: 'Türkisch', ru: 'Russisch', uk: 'Ukrainisch', ar: 'Arabisch', hi: 'Hindi', id: 'Indonesisch', vi: 'Vietnamesisch', ja: 'Japanisch', ko: 'Koreanisch' };
const LESETEXT = 'Heute Morgen war es noch dunkel, als ich losging. Die Straße war leer, nur beim Bäcker brannte schon Licht. Ich habe zwei Brötchen gekauft und bin den langen Weg am Fluss entlang gelaufen. Kennst du das, wenn alles still ist und man plötzlich richtig gut nachdenken kann?';
const GENUG = 15;

const z = lager.merke(); let eigene = [], p = null, lage = 'leer', stand = {}, haupt = null, lauf = null, vorrat = new Map(), waehlt = null, offen = null, klon = null, fehlend = { fertig: 0, eigen: 0 };
const spieler = new Spieler(); let quelle = null, sperre = null;

/* ---------- kleine Helfer ---------- */
const komma = (n, s = 1) => n.toLocaleString('de-DE', { maximumFractionDigits: s }), mb = b => Math.max(1, Math.round(b / 1e6));
const uhr = s => { s = Math.max(0, Math.round(s)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
const lang = s => s < 1.5 ? '1 Sekunde' : s < 90 ? Math.round(s) + ' Sekunden' : s < 3600 ? uhr(s) + ' Minuten' : Math.floor(s / 3600) + ' Stunde' + (s >= 7200 ? 'n' : '') + ' ' + Math.round(s % 3600 / 60) + ' Minuten';
const reihe = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' und ' + a.at(-1);
const css = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
let meldeUhr; function melde(t) { const m = $('#meldung'); m.textContent = t; m.hidden = false; clearTimeout(meldeUhr); meldeUhr = setTimeout(() => m.hidden = true, 6000); }
function frage({ text, mehr = '', ja = 'Löschen', nein = 'Abbrechen', feld }) {
  const d = $('#frage'), f = $('#fragefeld'); $('#fragetext').textContent = text; $('#fragemehr').textContent = mehr; $('#fragemehr').hidden = !mehr; $('#frageja').textContent = ja; d.querySelector('[value=nein]').textContent = nein; f.hidden = feld === undefined; f.value = feld || ''; d.returnValue = ''; d.showModal(); if (feld !== undefined) f.select();
  return new Promise(r => d.addEventListener('close', () => r({ wahl: d.returnValue, feld: f.value.trim() }), { once: true }));
}
async function wach(an) { try { if (an) sperre ||= await navigator.wakeLock?.request('screen'); else { await sperre?.release(); sperre = null; } } catch { sperre = null; } }
const titel = t => (t.replace(/^\s*[\p{Lu}][\p{L}\p{N} .'-]{0,34}(?:\([^)]*\))?:\s+/u, '').replace(/\[[^\]]*\]/g, '').replace(/\s+/g, ' ').trim().split(' ').slice(0, 7).join(' ') || 'Aufnahme').slice(0, 60);
const dateiname = t => t.normalize('NFC').replace(/[^\p{L}\p{N} _-]+/gu, ' ').replace(/ +/g, ' ').trim().slice(0, 48) || 'Wortlaut';

/* ---------- Stimmen und Rollen ---------- */
const fuerMotor = s => ({ abdruck: s.abdruck, anlauf: s.anlauf });
const stimme = id => FERTIG.find(s => s.id === id) || eigene.find(s => s.id === id) || FERTIG[0];
const MANN = /^(Erzähler|Sprecher|Vater|Papa|Herr|Sohn|Bruder|Opa|Großvater|Onkel|König|Prinz|Lehrer|Arzt|Häuptling|Mann|Junge|Pilot|Soldat|Bote|Jäger|Helfer|Nachbar|Chef|Luca|Jona|Noah|Elia|Joshua|Micha|Sascha|Mika|Uwe|René|Ole|Arne|Malte|Helge)\b/i, FRAU = /^(Erzählerin|Sprecherin|Mutter|Mama|Frau|Tochter|Schwester|Oma|Großmutter|Tante|Königin|Prinzessin|Mädchen|Judith|Ruth|Esther|Miriam|Birgit|Ingrid|Doris|Iris|Karin|Kerstin)\b|(?:erin|ärztin|freundin)$|(?:a|ie|ne|ke|le|te)$/i;
function besetze(namen) {
  const w = ['F1', 'F2', 'F4', 'F5', 'F3'], m = ['M2', 'M1', 'M4', 'M3', 'M5'], belegt = new Set(namen.map(n => z.rollen[n]).filter(id => id && stimme(id).id === id)); let zuletzt = 'M';
  for (const n of namen) {
    if (z.rollen[n] && stimme(z.rollen[n]).id === z.rollen[n]) { zuletzt = z.rollen[n][0] === 'F' ? 'F' : 'M'; continue; }
    const g = /^(Erzähler|Sprecher)$/.test(n) ? 'E' : FRAU.test(n) && !MANN.test(n) ? 'F' : MANN.test(n) ? 'M' : zuletzt === 'M' ? 'F' : 'M', liste = g === 'E' ? ['M5', ...m] : g === 'F' ? w : m;
    const id = liste.find(x => !belegt.has(x)) || (g === 'F' ? m : w).find(x => !belegt.has(x)) || liste[namen.indexOf(n) % liste.length]; z.rollen[n] = id; belegt.add(id); zuletzt = g === 'F' ? 'F' : 'M';
  }
}
const wer = r => { const s = stimme(r ? z.rollen[r] : z.stimme); return { id: s.id, art: s.art }; };
function planen() {
  const r = rollen(z.text); if (r) besetze(r.namen); p = plan(z.text, z.e, wer);
  p.dauer = schaetze(p, z.e.tempo); p.key = JSON.stringify(p.stuecke.map(s => [schluessel(s), s.pause])); if (!lauf) lage = lage === 'fehler' ? lage : !p.stuecke.length ? 'leer' : haupt?.key === p.key ? 'fertig' : 'text';
}
const schluessel = s => JSON.stringify([s.stimme.id, s.text, z.e.sprache, z.e.tempo, z.e.qualitaet, s.stimme.art === 'eigen' ? z.e.ausdruck : 0]);
const braucht = () => [...new Set(p.stuecke.map(s => s.stimme.art))];
async function pruefeModelle() { try { for (const a of ['fertig', 'eigen']) fehlend[a] = groesse(await fehlt(PAKETE[a])); fehlend.klonen = groesse(await fehlt(PAKETE.klonen)); } catch {} }

/* ---------- Klangfläche ---------- */
class Welle {
  constructor(c, werte, feld) { this.c = c; this.werte = werte; this.feld = feld; this.geburt = []; new ResizeObserver(() => this.male()).observe(c); }
  male() {
    const c = this.c, b = c.clientWidth, h = c.clientHeight, d = Math.min(3, devicePixelRatio || 1); if (!b || !h) return; if (c.width !== Math.round(b * d) || c.height !== Math.round(h * d)) { c.width = Math.round(b * d); c.height = Math.round(h * d); }
    const { pegel, dauer, ort } = this.werte(), g = c.getContext('2d'), n = Math.floor(b / 5), jetzt = performance.now(), ruhig = matchMedia('(prefers-reduced-motion:reduce)').matches; g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, b, h);
    this.feld?.style.setProperty('transform', `scaleX(${Math.min(1, ort / (dauer || 1))})`);
    const hell = css('--hell'), hell2 = css('--hell2'), da = pegel.length / 50; let waechst = false, hoechster = 90; for (let i = 0; i < pegel.length; i++) if (pegel[i] > hoechster) hoechster = pegel[i];
    for (let i = 0; i < n; i++) {
      const t0 = i / n * dauer, t1 = (i + 1) / n * dauer; let w = 0; g.fillStyle = t1 <= ort ? hell : hell2; g.globalAlpha = t1 <= ort ? 1 : .8;
      if (t0 < da) { const a = Math.floor(t0 * 50), e = Math.max(a + 1, Math.min(pegel.length, Math.ceil(t1 * 50))); let s = 0; for (let k = a; k < e; k++) s = Math.max(s, pegel[k]); w = s / hoechster; if (!this.geburt[i]) this.geburt[i] = jetzt + (ruhig ? -1000 : 0); const u = Math.min(1, (jetzt - this.geburt[i]) / 700); if (u < 1) waechst = true; w *= 1 - (1 - u) ** 3; } else g.globalAlpha = .35;
      const hoch = Math.max(2, w * (h - 6)); g.fillRect(i * 5 + (b - n * 5) / 2, h - hoch, 3, hoch);
    }
    g.globalAlpha = 1; if (waechst) { cancelAnimationFrame(this.r); this.r = requestAnimationFrame(() => this.male()); }
  }
  neu() { this.geburt = []; }
}
const pegelVon = x => { const n = Math.ceil(x.length / (RATE / 50)), y = new Uint8Array(n), f = RATE / 50; for (let i = 0; i < n; i++) { let s = 0, k = 0; for (let j = Math.floor(i * f), e = Math.min(x.length, Math.floor((i + 1) * f)); j < e; j += 4) { const v = x[j] / 32768; s += v * v; k++; } y[i] = Math.min(255, Math.sqrt(s / Math.max(1, k)) * 3.1 * 255); } return y; };
const welle = new Welle($('#welle canvas'), () => ({ pegel: haupt ? haupt.pegel : [], dauer: gesamt(), ort: quelle === 'haupt' ? spieler.zeit : 0 }));
const gesamt = () => !haupt ? 1 : haupt.klang.fertig ? haupt.klang.dauer : Math.max(haupt.klang.dauer, haupt.soll);
function ziehbar(e, dauer, hin) { let zieht = false; const s = ev => { const r = e.getBoundingClientRect(); hin(Math.max(0, Math.min(1, (ev.clientX - r.left) / r.width)) * dauer()); }; e.addEventListener('pointerdown', ev => { zieht = true; e.setPointerCapture(ev.pointerId); s(ev); }); e.addEventListener('pointermove', ev => zieht && s(ev)); for (const a of ['pointerup', 'pointercancel']) e.addEventListener(a, () => zieht = false); }

/* ---------- Sprechen: Anzeige ---------- */
function zeige() {
  const k = $('#klang'), los = $('#los'), n = $('#neben'), rechnet = !!lauf, da = haupt && haupt.klang.laenge > 0, passt = da && haupt.key === p.key, namen = haupt ? [...new Set(haupt.grenzen.map(g => stimme(g.stimme).name))] : [];
  let a, b = '', anteil = 0; k.classList.toggle('fehler', lage === 'fehler');
  if (lage === 'fehler') { a = stand.kopf; b = stand.text; }
  else if (rechnet && stand.art === 'laden' && stand.alles) { a = stand.da >= stand.alles ? 'Gleich geht es los' : 'Noch ' + mb(stand.alles - stand.da) + ' MB'; b = stand.da >= stand.alles ? 'Das Sprachmodell wird vorbereitet.' : 'Das Sprachmodell wird einmal geladen. Danach geht es ohne Internet.'; anteil = stand.da / stand.alles; }
  else if (rechnet) { const r = restzeit(); a = r === null ? 'Gleich geht es los' : 'Noch ' + lang(Math.max(1, r)); b = da ? 'Du kannst schon reinhören.' : 'Die Stimme wird vorbereitet.'; }
  else if (lage === 'fertig' || (da && lage === 'leer')) { a = lang(haupt.klang.dauer); b = 'Gesprochen von ' + reihe(namen); }
  else if (lage === 'text') { a = lang(Math.max(1, p.dauer)); b = p.namen ? 'So lang wird die Aufnahme ungefähr, mit ' + p.namen.length + (p.namen.length === 1 ? ' Rolle.' : ' Rollen.') : 'So lang wird die Aufnahme ungefähr.'; }
  else a = 'Noch kein Text';
  if (quelle === 'haupt' && spieler.an && da && lage !== 'fehler') { const g = grenzeBei(haupt.grenzen, spieler.zeit); if (g?.rolle) b = g.rolle + ', gesprochen von ' + stimme(g.stimme).name; }
  if ($('#aussage').textContent !== a) $('#aussage').textContent = a; if (n.textContent !== b) n.textContent = b; n.hidden = !b;
  $('#pegel').style.transform = `scaleX(${rechnet && stand.art === 'laden' ? anteil : quelle === 'haupt' && da ? Math.min(1, spieler.zeit / gesamt()) : 0})`;
  $('#welle').hidden = $('#spieler').hidden = !da || (rechnet && !da); k.classList.toggle('leise', !da);
  const spielt = quelle === 'haupt' && spieler.an, s = $('#spiel'); s.toggleAttribute('data-an', spielt && !spieler.wartet); s.toggleAttribute('data-warte', spielt && spieler.wartet); s.setAttribute('aria-label', spielt ? 'Anhalten' : 'Abspielen'); s.classList.toggle('haupt', !!passt || (rechnet && da));
  if (da) { const t = quelle === 'haupt' ? spieler.zeit : 0; $('#zeit').textContent = uhr(t) + ' / ' + (haupt.klang.fertig ? '' : '~') + uhr(gesamt()); const w = $('#welle'); w.setAttribute('aria-valuemax', Math.round(gesamt())); w.setAttribute('aria-valuenow', Math.round(t)); w.setAttribute('aria-valuetext', uhr(t) + ' von ' + uhr(gesamt())); }
  for (const x of document.querySelectorAll('#spieler .sichern')) x.hidden = !haupt?.klang.fertig;
  const laden = p.stuecke.length ? braucht().reduce((s, x) => s + fehlend[x], 0) : 0;
  los.textContent = rechnet ? 'Abbrechen' : lage === 'fehler' ? 'Nochmal versuchen' : passt ? 'Nochmal anders sprechen lassen' : laden > 2e6 ? 'Einmal laden und sprechen lassen (' + mb(laden) + ' MB)' : 'Sprechen lassen';
  los.disabled = window.zuAlt || (!rechnet && !p.stuecke.length); los.classList.toggle('ruhig', rechnet || !!passt); $('#leeren').hidden = !z.text;
}
const grenzeBei = (g, t) => { let r = g[0]; for (const x of g) if (x.von <= t + .02) r = x; return r; };
function restzeit() { if (!lauf || !lauf.fertigSek) return null; const seit = (performance.now() - lauf.los) / 1000, rate = lauf.gerechnet / lauf.fertigSek; const rest = lauf.p.stuecke.reduce((s, x, i) => s + (lauf.teile[i] ? 0 : dauerVon(x) * (1 - (lauf.anteil[i] || 0))), 0); return seit < 0 ? null : rest * rate; }
const dauerVon = s => Math.max(.6, s.text.length / 14.6) / z.e.tempo;
function zeigeWer() {
  const w = $('#wer'); w.replaceChildren(); const zeile = (name, id, rolle) => { const b = el('button', 'zeile'); b.append(el('b', '', name), el('span', '', stimme(id).name)); b.onclick = () => { waehlt = rolle ? { rolle } : { rolle: null }; location.hash = 'stimmen'; }; w.append(b); };
  if (p.namen) for (const n of p.namen) zeile(n, z.rollen[n], n); else zeile('Stimme', z.stimme, null);
  const e = z.e, f = [e.tempo === 1 ? '' : komma(e.tempo, 2) + '-fach', e.qualitaet === 'normal' ? '' : e.qualitaet === 'fein' ? 'fein' : 'schnell', e.sprache === 'de' ? '' : SPRACHEN[e.sprache]].filter(Boolean); $('#feinstand').textContent = f.join(', ') || 'Normal';
}
let planUhr; function geaendert(sofort) { clearTimeout(planUhr); const tu = () => { if (lage === 'fehler') lage = 'text'; planen(); lager.sichere(z); zeigeWer(); zeige(); }; sofort ? tu() : planUhr = setTimeout(tu, z.text.length > 20000 ? 700 : 220); }

/* ---------- Sprechen: Ablauf ---------- */
function deute(e) {
  const t = String(e.message || e); console.error(e);
  if (e.name === 'NetzFehler' || /fetch|network|Load failed/i.test(t)) return navigator.onLine === false ? { kopf: 'Kein Internet', text: 'Das Sprachmodell muss einmal geladen werden. Verbinde dich und versuch es nochmal.' } : { kopf: 'Laden klappt nicht', text: 'Der Server mit den Sprachmodellen antwortet gerade nicht. Versuch es in ein paar Minuten nochmal.' };
  if (/memory|allocat|RangeError|OOM|abort/i.test(e.name + t)) return { kopf: 'Zu wenig Speicher', text: 'Schließ andere Tabs und Apps und versuch es nochmal.' };
  return { kopf: 'Das ging schief', text: 'Versuch es nochmal. Hilft das nicht, lade die Seite neu. (' + t.slice(0, 120) + ')' };
}
async function los() {
  if (lauf) { lauf.aus = true; abbrechen(); return; }
  if (laeuft()) { melde('Es wird gerade noch etwas anderes berechnet.'); return; }
  spieler.wecke().catch(() => {}); clearTimeout(planUhr); planen(); if (!p.stuecke.length) return; navigator.storage?.persist?.().catch(() => {});
  const nochmal = haupt?.key === p.key && !z.e.gleich, alt = nochmal ? new Map() : vorrat; quelle === 'haupt' && spieler.halt();
  const l = lauf = { p, teile: [], anteil: [], naechstes: 0, los: performance.now(), gerechnet: 0, fertigSek: 0 }, neu = new Map(), k = new Klang(RATE); let pegel = [], dran = null;
  haupt = { key: p.key, klang: k, pegel, grenzen: [], text: z.text, soll: p.dauer }; welle.neu(); stand = {}; lage = 'spricht'; if (quelle === 'haupt') quelle = null; zeige(); wach(true);
  const reihen = () => {
    while (l.teile[l.naechstes]) { const s = p.stuecke[l.naechstes], x = l.teile[l.naechstes], still = new Int16Array(Math.round(s.pause * RATE)), g = haupt.grenzen.at(-1); if (!g || g.rolle !== s.rolle || g.stimme !== s.stimme.id) haupt.grenzen.push({ von: k.dauer, rolle: s.rolle, stimme: s.stimme.id }); k.dazu(x); if (still.length) k.dazu(still); pegel.push(...pegelVon(x), ...pegelVon(still)); l.naechstes++; }
    haupt.soll = k.dauer + p.stuecke.slice(l.naechstes).reduce((s, x) => s + dauerVon(x) + x.pause, 0);
    if (!l.gespielt && k.laenge) { const rest = haupt.soll - k.dauer, rate = l.fertigSek ? l.gerechnet / l.fertigSek : 0; if (k.dauer >= rest * (rate - 1) + .3 || l.naechstes >= p.stuecke.length) { l.gespielt = true; spieleHaupt(0); } }
  };
  const nimm = (nr, x) => { l.teile[nr] = x; neu.set(schluessel(p.stuecke[nr]), x); };
  try {
    p.stuecke.forEach((s, i) => { const x = alt.get(schluessel(s)); if (x) nimm(i, x); }); reihen();
    const arten = braucht().sort((a, b) => (a === p.stuecke[0].stimme.art ? 0 : 1) - (b === p.stuecke[0].stimme.art ? 0 : 1));
    for (const art of arten) {
      const st = p.stuecke.map((s, nr) => ({ nr, text: s.text, stimme: s.stimme.id, art: s.stimme.art })).filter(s => s.art === art && !l.teile[s.nr]); if (!st.length) continue; platzFuer(art);
      const stimmen = {}; if (art === 'eigen') for (const s of st) stimmen[s.stimme] ||= fuerMotor(stimme(s.stimme));
      await sicher(art, { tun: 'sprechen', stuecke: st, stimmen, e: { ...z.e, start: z.e.gleich ? 4711 : undefined } }, d => {
        if (l.aus) return;
        if (d.art === 'laden') stand = d; else if (d.art === 'bereit') { stand = d; dran = performance.now(); fehlend[art] = 0; }
        else if (d.art === 'schritt') l.anteil[d.nr] = d.anteil;
        else if (d.art === 'teil') { if (!l.teile[d.nr]) { const t = performance.now(); l.gerechnet += (t - dran) / 1000; dran = t; l.fertigSek += d.pcm.length / RATE; nimm(d.nr, d.pcm); reihen(); welle.male(); } }
        zeige();
      }); if (l.aus) throw new DOMException('', 'AbortError');
    }
    k.fertig = true; vorrat = neu; lauf = null; lage = 'fertig'; haupt.pegel = Uint8Array.from(pegel); planen(); zeige(); welle.male(); sichereAufnahme(haupt).catch(e => { console.error(e); melde('Die Aufnahme ließ sich nicht speichern. Sichere sie als MP3.'); });
  } catch (e) {
    vorrat = new Map([...vorrat, ...neu]); lauf = null; if (quelle === 'haupt') { spieler.halt(); quelle = null; } haupt = null;
    if (e.name === 'AbortError') { lage = 'text'; planen(); } else { lage = 'fehler'; stand = deute(e); } zeige();
  } finally { lauf = null; wach(false); pruefeModelle().then(zeige); }
}
function spieleHaupt(ab) { if (!haupt) return; if (quelle !== 'haupt') { spieler.setze(haupt.klang); quelle = 'haupt'; } else if (spieler.klang !== haupt.klang) spieler.setze(haupt.klang); return spieler.spiele(ab); }
async function sichereAufnahme(h) {
  const id = 'a' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), x = h.klang.alles(); h.id = id; h.mp3 = alsMp3(x, RATE, titel(h.text)); h.mp3.catch(() => {});
  await lager.lege('toene', { id, x }); await lager.lege('aufnahmen', { id, titel: titel(h.text), text: h.text, dauer: h.klang.dauer, angelegt: Date.now(), pegel: h.pegel, grenzen: h.grenzen, stimmen: [...new Set(h.grenzen.map(g => stimme(g.stimme).name))] });
  if (location.hash === '#aufnahmen') zeigeAufnahmen();
}
async function sichern(art, x, name, knopf, fertig) {
  const alt = knopf.textContent; try {
    const blob = art === 'wav' ? new Blob([wav(x, RATE)], { type: 'audio/wav' }) : await (fertig || (knopf.textContent = 'Moment', alsMp3(x, RATE, name))), datei = new File([blob], dateiname(name) + '.' + art, { type: blob.type }); knopf.textContent = alt;
    if (istApfel && navigator.canShare?.({ files: [datei] })) { try { await navigator.share({ files: [datei] }); return; } catch (e) { if (e.name === 'AbortError') return; if (e.name === 'NotAllowedError') { melde('Tippe nochmal, dann ist die Datei bereit.'); knopf.onclick0 ||= 1; return; } } }
    const a = el('a'); a.href = URL.createObjectURL(blob); a.download = datei.name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000);
  } catch (e) { console.error(e); knopf.textContent = alt; melde('Die Datei ließ sich nicht erstellen.'); }
}

/* ---------- Stimmen ---------- */
async function zeigeStimmen() {
  const l = $('#stimmliste'), jetzt = waehlt?.rolle ? z.rollen[waehlt.rolle] : z.stimme; $('#stimmkopf').textContent = waehlt?.rolle ? 'Wer spricht ' + waehlt.rolle + '?' : stimme(jetzt).name + ' spricht'; if (!stand.probe) $('#stimmneben').textContent = 'Tippe auf eine Stimme, um sie zu nehmen.'; l.replaceChildren();
  const eintrag = s => {
    const r = el('div', 'eintrag' + (s.id === jetzt ? ' ist' : '')), h = el('button', 'hoer'), n = el('button', 'name'); h.dataset.probe = s.id; h.setAttribute('aria-label', s.name + ' anhören'); h.onclick = () => hoerProbe(s.id); n.append(el('b', '', s.name), el('span', '', s.wie || 'geklont am ' + new Date(s.angelegt).toLocaleDateString('de-DE', { day: 'numeric', month: 'long' })));
    if (s.id === jetzt) n.setAttribute('aria-current', 'true'); n.onclick = () => { if (waehlt?.rolle) z.rollen[waehlt.rolle] = s.id; else z.stimme = s.id; const zurueck = waehlt; waehlt = null; geaendert(true); if (zurueck) location.hash = 'sprechen'; else zeigeStimmen(); }; r.append(h, n);
    if (s.art === 'eigen') { const a = el('button', 'link', 'Ändern'); a.onclick = () => aendere(s); r.append(a); } else if (s.id === jetzt) r.append(el('span', 'rechts', 'gewählt')); return r;
  };
  if (eigene.length) { l.append(el('h2', 'gruppe', 'Eigene'), ...eigene.map(eintrag), el('h2', 'gruppe', 'Fertige')); } l.append(...FERTIG.map(eintrag)); zeigeProben();
}
let probeLaeuft = null;
function zeigeProben() { for (const h of document.querySelectorAll('.hoer[data-probe]')) { const q = 'probe:' + h.dataset.probe; h.toggleAttribute('data-an', quelle === q && spieler.an); h.toggleAttribute('data-warte', probeLaeuft === h.dataset.probe); } }
async function hoerProbe(id) {
  const q = 'probe:' + id; if (quelle === q && spieler.an) { spieler.halt(); return; } if (probeLaeuft) { if (probeLaeuft === id) abbrechen(); return; }
  spieler.wecke().catch(() => {}); let t = await lager.eins('proben', id).catch(() => null);
  if (!t) {
    if (laeuft()) { melde('Es wird gerade noch etwas anderes berechnet.'); return; } const s = stimme(id); await pruefeModelle();
    if (fehlend[s.art] > 2e6 && (await frage({ text: 'Einmal ' + mb(fehlend[s.art]) + ' MB laden?', mehr: s.art === 'fertig' ? 'Danach kannst du alle fertigen Stimmen ohne Internet nutzen.' : 'Danach kannst du eigene Stimmen ohne Internet nutzen.', ja: 'Laden' })).wahl !== 'ja') return;
    spieler.wecke().catch(() => {}); probeLaeuft = id; zeigeProben(); const n = $('#stimmneben'); stand.probe = true; wach(true);
    try { platzFuer(s.art); await sicher(s.art, { tun: 'sprechen', stuecke: [{ nr: 0, text: s.probe || 'Hallo, das bin ich. So klinge ich, wenn der Computer für mich spricht.', stimme: id }], stimmen: s.art === 'eigen' ? { [id]: fuerMotor(s) } : {}, e: { ...lager.VORGABE } }, d => { if (d.art === 'laden' && d.alles > 2e6) n.textContent = d.da >= d.alles ? 'Das Sprachmodell wird vorbereitet.' : 'Noch ' + mb(d.alles - d.da) + ' MB laden.'; else if (d.art === 'bereit') n.textContent = s.name + ' holt Luft.'; else if (d.art === 'teil') t = { id, x: d.pcm }; }); lager.lege('proben', t).catch(() => {}); }
    catch (e) { if (e.name !== 'AbortError') { const f = deute(e); melde(f.kopf + '. ' + f.text); } } finally { probeLaeuft = null; stand.probe = false; wach(false); n.textContent = 'Tippe auf eine Stimme, um sie zu nehmen.'; zeigeProben(); pruefeModelle(); }
  }
  if (t) { spieler.setze(Klang.aus(t.x, RATE)); quelle = q; spieler.spiele(0); }
}
async function aendere(s) {
  const a = await frage({ text: 'Name der Stimme', ja: 'Sichern', nein: 'Löschen', feld: s.name });
  if (a.wahl === 'ja' && a.feld) { s.name = a.feld; await lager.lege('stimmen', s); }
  else if (a.wahl === 'nein' && (await frage({ text: s.name + ' löschen?', mehr: 'Die Stimme ist danach weg. Deine Aufnahmen mit ihr bleiben.' })).wahl === 'ja') { await lager.weg('stimmen', s.id); await lager.weg('proben', s.id); eigene = eigene.filter(x => x !== s); if (z.stimme === s.id) z.stimme = 'F1'; for (const r in z.rollen) if (z.rollen[r] === s.id) delete z.rollen[r]; }
  geaendert(true); zeigeStimmen();
}

/* ---------- Klonen ---------- */
function zeigeKlon() {
  const i = $('#kloninhalt'), kopf = $('#klonkopf'), n = $('#klonneben'), fuell = a => $('#messen').style.setProperty('--anteil', Math.min(1, a)); i.replaceChildren(); const stapel = el('div', 'stapel'), knopf = (t, tu, art = 'neben') => { const b = el('button', art, t); b.onclick = tu; stapel.append(b); return b; }; const k = klon;
  if (k.lage === 'bereit') { kopf.textContent = 'Sprich ' + GENUG + ' Sekunden'; n.textContent = k.fehler || 'Lies den Text an einem ruhigen Ort vor, so wie du sonst redest.'; fuell(0); i.append(el('p', 'lesen', LESETEXT), stapel); knopf('Aufnahme starten', nimmStimme, 'wichtig'); knopf('Datei wählen', () => { const f = el('input'); f.type = 'file'; f.accept = 'audio/*,video/*'; f.onchange = () => f.files[0] && nimmDatei(f.files[0]); f.click(); }); knopf('Zurück', () => history.back()); }
  if (k.lage === 'nimmt') { kopf.textContent = 'Noch ' + GENUG + ' Sekunden'; n.textContent = 'Lies einfach vor.'; fuell(0); i.append(el('p', 'lesen', LESETEXT), stapel); k.fertigKnopf = knopf('Fertig', stoppStimme, 'wichtig'); k.fertigKnopf.disabled = true; knopf('Verwerfen', () => { k.mik?.verwerfen(); klon = { lage: 'bereit' }; wach(false); zeigeKlon(); }); }
  if (k.lage === 'geprueft') {
    const u = k.urteil; kopf.textContent = u.kopf; n.textContent = u.text; fuell(Math.min(1, u.sprache / GENUG)); const w = el('div', 'wert'), h = el('button', 'spiel hoer2'); h.setAttribute('aria-label', 'Aufnahme anhören'); h.dataset.klon = ''; h.onclick = () => { if (quelle === 'klon' && spieler.an) spieler.halt(); else { spieler.setze(Klang.aus(zu16(k.pcm), k.rate)); quelle = 'klon'; spieler.spiele(0); } }; h.style.background = 'var(--flaeche)'; h.style.color = 'var(--text)'; w.append(h, el('span', '', 'Deine Aufnahme, ' + lang(k.pcm.length / k.rate))); i.append(w);
    if (u.geht) {
      const f = el('div', 'feld'), l = el('label', '', 'Name'), e = el('input'), hin = el('p', 'hin', 'Gib der Stimme einen Namen.'); hin.hidden = true; e.type = 'text'; e.id = 'klonname'; l.htmlFor = 'klonname'; e.maxLength = 40; e.autocomplete = 'off'; e.value = k.name || ''; e.oninput = () => { k.name = e.value; f.classList.remove('falsch'); hin.hidden = true; }; f.append(l, e, hin);
      const c = el('label', 'haken'), box = el('input'), hin2 = el('p', 'schlechtes', 'Ohne dieses Häkchen geht es nicht.'); hin2.hidden = true; box.type = 'checkbox'; box.id = 'erlaubt'; box.checked = !!k.erlaubt; box.onchange = () => { k.erlaubt = box.checked; hin2.hidden = true; }; c.append(box, el('span', '', 'Das ist meine eigene Stimme, oder die Person hat es mir ausdrücklich erlaubt.')); stapel.append(f, c, hin2);
      knopf(fehlend.klonen > 2e6 ? 'Einmal laden und Stimme anlegen (' + mb(fehlend.klonen) + ' MB)' : 'Stimme anlegen', () => { if (!e.value.trim()) { f.classList.add('falsch'); hin.hidden = false; e.focus(); return; } if (!box.checked) { hin2.hidden = false; box.focus(); return; } legAn(e.value.trim()); }, 'wichtig');
    }
    knopf(k.datei ? 'Andere Aufnahme' : 'Nochmal aufnehmen', () => { spieler.halt(); klon = { lage: 'bereit', name: k.name, erlaubt: k.erlaubt }; zeigeKlon(); }, u.geht ? 'neben' : 'wichtig'); i.append(stapel);
  }
  if (k.lage === 'rechnet') { kopf.textContent = 'Gleich geht es los'; n.textContent = 'Deine Aufnahme bleibt auf diesem Gerät.'; fuell(0); i.append(stapel); knopf('Abbrechen', () => { k.aus = true; abbrechen(); }); }
  if (k.lage === 'fertig') { kopf.textContent = k.stimme.name + ' ist bereit'; n.textContent = 'Hör rein. Klingt es nicht ähnlich genug, hilft meist eine längere und ruhigere Aufnahme.'; fuell(1); const w = el('div', 'wert'), h = el('button', 'spiel hoer hoer2'); h.dataset.probe = k.stimme.id; h.setAttribute('aria-label', k.stimme.name + ' anhören'); h.style.background = 'var(--flaeche)'; h.style.color = 'var(--text)'; h.onclick = () => hoerProbe(k.stimme.id); w.append(h, el('span', '', 'Hörprobe')); i.append(w, stapel); knopf('Mit dieser Stimme sprechen', () => { z.stimme = k.stimme.id; geaendert(true); klon = null; location.hash = 'sprechen'; }, 'wichtig'); knopf('Zu den Stimmen', () => { klon = null; location.hash = 'stimmen'; }); zeigeProben(); }
}
async function nimmStimme() {
  spieler.halt(); try {
    let leise = 0; const k = klon = { lage: 'nimmt', name: klon.name, erlaubt: klon.erlaubt }; let sprache = 0, letzte = 0, boden = 1;
    k.mik = await nimmAuf(({ sekunden, pegel }) => {
      if (klon !== k) return; const dt = sekunden - letzte; letzte = sekunden; boden = Math.min(boden, pegel + 1e-5); if (pegel > Math.max(.004, boden * 2.5)) sprache += dt; leise = pegel < .006 ? leise + dt : 0; const rest = Math.ceil(GENUG - sprache);
      $('#klonkopf').textContent = rest > 0 ? 'Noch ' + (rest === 1 ? '1 Sekunde' : rest + ' Sekunden') : 'Das reicht'; $('#messen').style.setProperty('--anteil', Math.min(1, sprache / GENUG)); $('#klonneben').textContent = rest <= 0 ? 'Lies ruhig noch zu Ende, dann tippe auf Fertig.' : leise > 1.6 ? 'Ich höre dich kaum. Geh etwas näher ran.' : 'Lies einfach vor.'; if (k.fertigKnopf) k.fertigKnopf.disabled = sprache < 6; if (sekunden > 60) stoppStimme();
    }); wach(true); zeigeKlon();
  } catch (e) { console.error(e); klon = { lage: 'bereit', fehler: e.name === 'NotAllowedError' ? 'Das Mikrofon ist gesperrt. Erlaube es in den Einstellungen des Browsers und versuch es nochmal.' : e.name === 'NotFoundError' ? 'Ich finde kein Mikrofon. Du kannst auch eine Datei wählen.' : 'Die Aufnahme ging nicht los. Du kannst auch eine Datei wählen.' }; zeigeKlon(); }
}
async function stoppStimme() { if (klon?.lage !== 'nimmt' || !klon.mik) return; const { pcm, rate } = klon.mik.stopp(); wach(false); await beurteile(pcm, rate, false); }
async function nimmDatei(f) { $('#klonneben').textContent = 'Die Datei wird gelesen.'; try { const { pcm, rate } = await ausDatei(f); await beurteile(pcm, rate, true); } catch (e) { console.error(e); klon = { lage: 'bereit', fehler: 'Diese Datei kann ich nicht lesen. Nimm am besten MP3, M4A oder WAV.' }; zeigeKlon(); } }
async function beurteile(pcm, rate, datei) {
  const u = pruefe(pcm, rate); let kopf = 'Klingt gut', text = 'Gut zu verstehen, wenig Rauschen.', geht = true;
  if (u.pegel < -55) { kopf = 'Zu leise'; text = 'Auf der Aufnahme ist kaum etwas zu hören. Geh näher ans Mikrofon.'; geht = false; }
  else if (u.sprache < 4) { kopf = 'Zu kurz'; text = 'Ich brauche mindestens 5 Sekunden Sprache, besser ' + GENUG + '.'; geht = false; }
  else if (u.uebersteuert) { kopf = 'Etwas zu laut'; text = 'Die Aufnahme verzerrt. Mit mehr Abstand zum Mikrofon wird die Stimme ähnlicher.'; }
  else if (u.abstand < 18) { kopf = 'Es rauscht'; text = 'Das Rauschen landet auch in der Stimme. An einem ruhigen Ort wird sie besser.'; }
  else if (u.sprache < 9) { kopf = 'Reicht gerade so'; text = 'Mit ' + GENUG + ' Sekunden wird die Stimme ähnlicher.'; }
  await pruefeModelle(); klon = { lage: 'geprueft', pcm, rate, datei, urteil: { kopf, text, geht, sprache: u.sprache }, name: klon?.name, erlaubt: klon?.erlaubt }; zeigeKlon();
}
async function legAn(name) {
  if (laeuft()) { melde('Es wird gerade noch etwas anderes berechnet.'); return; } spieler.halt(); navigator.storage?.persist?.().catch(() => {}); const k = klon; k.lage = 'rechnet'; zeigeKlon(); wach(true);
  const sag = (a, b, v) => { if (klon !== k) return; $('#klonkopf').textContent = a; $('#klonneben').textContent = b; $('#messen').style.setProperty('--anteil', v); };
  try {
    platzFuer('eigen'); const r = await auftrag('eigen', { tun: 'klonen', pcm: k.pcm.slice(), rate: k.rate }, d => { if (d.art === 'laden') sag(d.da >= d.alles ? 'Gleich geht es los' : 'Noch ' + mb(d.alles - d.da) + ' MB', d.da >= d.alles ? 'Das Modell wird vorbereitet.' : 'Das wird einmal geladen. Deine Aufnahme bleibt auf diesem Gerät.', .8 * d.da / d.alles); else if (d.art === 'bereit') sag('Hört dir zu', 'Aus der Aufnahme entsteht ein Stimmabdruck.', .85); });
    const s = { id: 'e' + Date.now().toString(36), name, art: 'eigen', angelegt: Date.now(), abdruck: r.abdruck, breite: r.breite, laenge: r.laenge, vorlage: r.vorlage, anlauf: r.anlauf }; sag('Probiert die Stimme', 'Der erste Satz entsteht.', .92); let t = null;
    await auftrag('eigen', { tun: 'sprechen', stuecke: [{ nr: 0, text: 'Hallo, das bin ich. So klinge ich, wenn der Computer für mich spricht.', stimme: s.id }], stimmen: { [s.id]: fuerMotor(s) }, e: { ...lager.VORGABE } }, d => { if (d.art === 'schritt') $('#messen').style.setProperty('--anteil', .92 + .08 * d.anteil); if (d.art === 'teil') t = { id: s.id, x: d.pcm }; });
    await lager.lege('stimmen', s); if (t) await lager.lege('proben', t); eigene.unshift(s); klon = { lage: 'fertig', stimme: s }; if (location.hash === '#klonen') { zeigeKlon(); hoerProbe(s.id); }
  } catch (e) { klon = { ...k, lage: 'geprueft' }; if (e.name !== 'AbortError') { const f = deute(e); klon.urteil = { ...k.urteil, kopf: f.kopf, text: f.text }; } zeigeKlon(); } finally { wach(false); pruefeModelle(); }
}

/* ---------- Aufnahmen ---------- */
async function zeigeAufnahmen() {
  const l = $('#aufliste'), a = await lager.alle('aufnahmen').catch(() => []), summe = a.reduce((s, x) => s + x.dauer, 0); $('#aufkopf').textContent = !a.length ? 'Noch keine Aufnahme' : a.length === 1 ? 'Eine Aufnahme' : a.length + ' Aufnahmen'; $('#aufneben').textContent = a.length ? 'Zusammen ' + lang(summe) + ' gesprochen.' : ''; l.replaceChildren();
  if (!a.length) { const d = el('div', 'leer'); d.append(el('span', '', 'Alles, was du sprechen lässt, liegt danach hier. Nur auf diesem Gerät.')); const b = el('button', 'wichtig', 'Text schreiben'); b.onclick = () => { location.hash = 'sprechen'; $('#text').focus(); }; d.append(b); l.append(d); return; }
  const heute = new Date().toDateString(), gestern = new Date(Date.now() - 864e5).toDateString();
  for (const x of a) {
    const d = new Date(x.angelegt), tag = d.toDateString() === heute ? 'heute' : d.toDateString() === gestern ? 'gestern' : d.toLocaleDateString('de-DE', { day: 'numeric', month: 'long' }), r = el('div', 'eintrag'), h = el('button', 'hoer'), n = el('button', 'name'), kasten = el('div'); h.setAttribute('aria-label', 'Abspielen: ' + x.titel); h.dataset.auf = x.id; h.onclick = () => spieleAufnahme(x); n.append(el('b', '', x.titel), el('span', '', reihe(x.stimmen) + ', ' + tag + ' ' + d.toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' }))); n.setAttribute('aria-expanded', offen === x.id); n.onclick = () => { offen = offen === x.id ? null : x.id; zeigeAufnahmen(); }; r.append(h, n, el('span', 'rechts', uhr(x.dauer))); kasten.append(r);
    if (offen === x.id) {
      const o = el('div', 'offen'), fuell = el('div', 'fuell'), w = el('div', 'welle2'), c = el('canvas'), t = el('div', 'volltext', x.text), tun = el('div', 'tun'); w.append(c); const ow = new Welle(c, () => ({ pegel: x.pegel, dauer: x.dauer, ort: quelle === 'auf:' + x.id ? spieler.zeit : 0 }), fuell); offeneWelle = ow; ziehbar(w, () => x.dauer, s => spieleAufnahme(x, s));
      const k = (name, tu) => { const b = el('button', '', name); b.onclick = () => tu(b); tun.append(b); }; const ton = async () => (await lager.eins('toene', x.id)).x; k('MP3', async b => sichern('mp3', await ton(), x.titel, b)); k('WAV', async b => sichern('wav', await ton(), x.titel, b)); k('Text übernehmen', () => { z.text = x.text; $('#text').value = z.text; geaendert(true); location.hash = 'sprechen'; }); k('Löschen', async () => { if ((await frage({ text: 'Aufnahme löschen?', mehr: 'Das lässt sich nicht rückgängig machen.' })).wahl !== 'ja') return; if (quelle === 'auf:' + x.id) spieler.halt(); await lager.weg('aufnahmen', x.id); await lager.weg('toene', x.id); offen = null; zeigeAufnahmen(); }); o.append(fuell, r, w, t, tun); kasten.append(o); requestAnimationFrame(() => ow.male());
    }
    l.append(kasten);
  }
  zeigeAufKnoepfe();
}
let offeneWelle = null; const zeigeAufKnoepfe = () => { for (const h of document.querySelectorAll('.hoer[data-auf]')) h.toggleAttribute('data-an', quelle === 'auf:' + h.dataset.auf && spieler.an); };
async function spieleAufnahme(x, ab) {
  const q = 'auf:' + x.id; spieler.wecke().catch(() => {}); if (quelle !== q) { const t = await lager.eins('toene', x.id); if (!t) { melde('Der Ton zu dieser Aufnahme fehlt.'); return; } spieler.setze(Klang.aus(t.x, RATE)); quelle = q; await spieler.spiele(ab ?? 0); } else if (ab !== undefined) spieler.an ? spieler.springe(ab) : spieler.spiele(ab); else spieler.an ? spieler.halt() : spieler.spiele();
}

/* ---------- Feineinstellung ---------- */
const REGLER = { tempo: v => v === 1 ? 'Normal' : komma(v, 2) + '-fach', pauseSatz: v => v ? komma(v) + ' Sekunden' : 'keine', pauseAbsatz: v => v ? komma(v) + ' Sekunden' : 'keine', ausdruck: v => v <= .2 ? 'sehr ruhig' : v <= .35 ? 'ruhig' : v <= .5 ? 'ausgewogen' : v <= .7 ? 'lebhaft' : 'sehr lebhaft' };
function fuelleBlatt() {
  for (const k in REGLER) { const r = $('#' + k); r.value = z.e[k]; $('#' + k + 'W').textContent = REGLER[k](z.e[k]); r.style.setProperty('--w', (z.e[k] - r.min) / (r.max - r.min) * 100 + '%'); r.setAttribute('aria-valuetext', REGLER[k](z.e[k])); }
  for (const r of document.querySelectorAll('[name=qualitaet]')) r.checked = r.value === z.e.qualitaet; $('#sprache').value = z.e.sprache; $('#aussprache').value = z.e.aussprache; $('#gleich').checked = z.e.gleich; $('#ausdruckfeld').hidden = !eigene.length; $('#sprachhinweis').hidden = z.e.sprache === 'de' || !eigene.length;
}
async function zeigePlatz() { let b = 0, g = 0; try { b = await belegt(); g = (await navigator.storage?.estimate?.())?.usage || 0; } catch {} $('#platz').textContent = b ? mb(b) + ' MB Sprachmodelle' + (g > b + 1e6 ? ', ' + mb(g - b) + ' MB Aufnahmen und Programm' : '') + '.' : 'Noch keine Sprachmodelle geladen.'; $('#modellweg').hidden = !b; }
function blattAn() {
  const s = $('#sprache'); for (const k in SPRACHEN) { const o = el('option', '', SPRACHEN[k]); o.value = k; s.append(o); }
  for (const k in REGLER) $('#' + k).oninput = e => { z.e[k] = Number(e.target.value); fuelleBlatt(); }; for (const r of document.querySelectorAll('[name=qualitaet]')) r.onchange = () => { z.e.qualitaet = r.value; };
  s.onchange = () => { z.e.sprache = s.value; fuelleBlatt(); }; $('#aussprache').oninput = e => { z.e.aussprache = e.target.value; }; $('#gleich').onchange = e => { z.e.gleich = e.target.checked; }; $('#zurueck').onclick = () => { z.e = { ...lager.VORGABE }; fuelleBlatt(); };
  $('#modellweg').onclick = async () => { if ((await frage({ text: 'Sprachmodelle löschen?', mehr: 'Beim nächsten Mal werden sie neu geladen. Deine Stimmen und Aufnahmen bleiben.' })).wahl === 'ja') { await wegwerfen(); await pruefeModelle(); zeigePlatz(); } };
  $('#fein').onclick = () => { fuelleBlatt(); zeigePlatz(); $('#blatt').showModal(); $('#blatt form').scrollTop = 0; }; $('#blatt').addEventListener('close', () => geaendert(true)); for (const d of document.querySelectorAll('dialog')) d.addEventListener('click', e => { if (e.target === d) d.close(''); });
}

/* ---------- Wege, Tasten, Tastatur ---------- */
const SEITEN = ['sprechen', 'stimmen', 'aufnahmen', 'klonen'];
function geh() {
  const s = SEITEN.includes(location.hash.slice(1)) ? location.hash.slice(1) : 'sprechen'; for (const x of SEITEN) $('#' + x).hidden = x !== s; for (const a of document.querySelectorAll('#leiste a')) { const an = a.hash === '#' + (s === 'klonen' ? 'stimmen' : s); an ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'); }
  if (s !== 'stimmen') waehlt = s === 'sprechen' ? null : waehlt; if (s !== 'klonen' && klon?.lage === 'nimmt') { klon.mik?.verwerfen(); klon = null; wach(false); } if (s === 'stimmen') zeigeStimmen(); if (s === 'aufnahmen') zeigeAufnahmen(); if (s === 'klonen') { klon ||= { lage: 'bereit' }; pruefeModelle().then(zeigeKlon); zeigeKlon(); } if (s === 'sprechen') { zeigeWer(); zeige(); requestAnimationFrame(() => welle.male()); }
}
function an() {
  const t = $('#text'); t.value = z.text; t.oninput = () => { z.text = t.value; geaendert(); }; $('#leeren').onclick = async () => { if (z.text.length < 200 || (await frage({ text: 'Text leeren?', mehr: 'Deine Aufnahmen bleiben.', ja: 'Leeren' })).wahl === 'ja') { z.text = t.value = ''; geaendert(true); t.focus(); } };
  $('#los').onclick = los; $('#spiel').onclick = () => quelle === 'haupt' && spieler.an ? spieler.halt() : spieleHaupt(quelle === 'haupt' ? undefined : 0); for (const b of document.querySelectorAll('#spieler .sichern')) b.onclick = () => haupt?.klang.fertig && sichern(b.dataset.art, haupt.klang.alles(), titel(haupt.text), b, b.dataset.art === 'mp3' ? haupt.mp3 : null); $('#klonstart').onclick = () => { klon = klon?.lage === 'rechnet' ? klon : { lage: 'bereit' }; location.hash = 'klonen'; };
  const w = $('#welle'); ziehbar(w, gesamt, s => { s = Math.min(s, haupt.klang.dauer - .05); quelle === 'haupt' ? spieler.springe(s) : spieleHaupt(s); }); w.onkeydown = e => { const d = { ArrowLeft: -5, ArrowRight: 5 }[e.key]; if (d && haupt) { e.preventDefault(); quelle === 'haupt' ? spieler.springe(spieler.zeit + d) : spieleHaupt(Math.max(0, d)); } if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); $('#spiel').click(); } };
  let bild; const takt = () => { cancelAnimationFrame(bild); if (quelle === 'haupt') { zeige(); welle.male(); } if (quelle?.startsWith('auf:')) offeneWelle?.male(); if (spieler.an) bild = requestAnimationFrame(takt); }; spieler.addEventListener('stand', () => { zeige(); zeigeProben(); zeigeAufKnoepfe(); for (const h of document.querySelectorAll('[data-klon]')) h.toggleAttribute('data-an', quelle === 'klon' && spieler.an); takt(); });
  addEventListener('hashchange', geh); addEventListener('keydown', e => { if ((e.metaKey || e.ctrlKey) && e.key === 'Enter' && !$('#sprechen').hidden) { e.preventDefault(); if (!lauf) los(); } });
  const vv = window.visualViewport, app = $('#app'), passe = () => { if (!vv) return; const tippt = document.activeElement === t && innerWidth < 820 && (vv.height < innerHeight - 120 || vv.height < 520); app.style.setProperty('--hoehe', vv.height + 'px'); app.style.top = vv.offsetTop + 'px'; app.classList.toggle('tippt', tippt); }; vv?.addEventListener('resize', passe); vv?.addEventListener('scroll', passe); t.addEventListener('focus', () => setTimeout(passe, 60)); t.addEventListener('blur', () => setTimeout(passe, 60)); matchMedia('(prefers-color-scheme:dark)').addEventListener?.('change', () => welle.male()); document.fonts?.ready.then(() => welle.male());
}
/* Der Dienst im Hintergrund macht die Seite offline nutzbar und schaltet mehrere Rechenkerne frei. Dafür lädt sie beim allerersten Besuch einmal neu. */
async function dienst() {
  if (!('serviceWorker' in navigator) || !isSecureContext) return;
  try { await navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }); await navigator.serviceWorker.ready; let schon = 1; try { schon = sessionStorage.getItem('isoliert'); sessionStorage.setItem('isoliert', '1'); } catch {} if (!crossOriginIsolated && !schon && !lauf && !laeuft() && document.activeElement !== $('#text') && !klon) location.reload(); } catch (e) { console.warn('Kein Hintergrunddienst', e); }
}

if (!window.zuAlt) {
  an(); blattAn(); eigene = await lager.alle('stimmen').catch(() => []); await pruefeModelle(); planen(); geh(); dienst();
}
