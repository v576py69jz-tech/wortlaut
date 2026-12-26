/* Seite „Sprechen“: Text schreiben, Stimmen verteilen, sprechen lassen */
import { plan, schaetze, rollen, ohneGefuehl } from '../motor/text.js?v=20261226-155332';
import { rollenVon, besetze, kennung, zusatz } from '../motor/stueck.js?v=20261226-155332';
import { staerke, zusammen, ausStelle } from '../motor/regie.js?v=20261226-155332';
import { fuerMotor, FERTIG } from '../motor/stimmen.js?v=20261226-155332';
import * as lager from './lager.js?v=20261226-155332';
import { Klang } from './spieler.js?v=20261226-155332';
import { Welle, pegelVon, ziehbar } from './welle.js?v=20261226-155332';
import { sicher, abbrechen, belegt, platzFuer, alsMp3, vorrang } from './motoren.js?v=20261226-155332';
import { z, kern, spieler, merken, erweitert, stimme, findeStimme, einstellung, zumMotor, abdruck, pruefeModelle, merkeTakt, halt, hoer, zeigeHoerer } from './kern.js?v=20261226-155332';
import { stellenRegler, stimmungText } from './pult.js?v=20261226-155332';
import { oeffneAusgabe } from './ausgabe.js?v=20261226-155332';
import { RATE, $, el, komma, mb, uhr, lang, reihe, setze, melde, frage, wach, sichern, deute, zahl, knopf, auswahl, haken } from './helfer.js?v=20261226-155332';
import { SPRACHEN, vorlageVon } from './blatt.js?v=20261226-155332';

let p = null, e = null, besetzung = {}, lage = 'leer', stand = {}, haupt = null, lauf = null, vorrat = new Map(); const beiEnde = [];
export const neueAufnahme = f => beiEnde.push(f);
export function titel(t) { let aus = ''; for (const zeile of t.split('\n')) { const s = zeile.replace(/^\s*[\p{Lu}][\p{L}\p{N} .'-]{0,34}(?:\([^)]*\))?:\s+/u, '').replace(/\[[^\]]*\]|^\([^)]*\)/g, '').replace(/\s+/g, ' ').trim(); if (s) aus += (aus ? ' ' : '') + s; if (aus.split(' ').length > 3) break; } return (aus.split(' ').slice(0, 7).join(' ') || 'Aufnahme').slice(0, 60); }
const spieltHaupt = () => kern.quelle === 'haupt';

/* ---------- Rollen und Plan ---------- */
export const wahlVon = n => (z.rollen[n] && findeStimme(z.rollen[n].id) ? z.rollen[n] : besetzung[n]) || { id: 'F1' };
/* Wer in einem Dialog noch keine Stimme hat, bekommt die passendste, die noch frei ist */
function verteile(r) {
  const st = { szenen: [{ titel: '' }], steckbrief: {}, zeilen: r.teile.map(t => ({ s: 0, a: 'rede', r: t.rolle, t: t.text })) }; besetzung = besetze(rollenVon(st)); const fest = new Set(r.namen.map(n => z.rollen[n]?.id).filter(id => id && findeStimme(id))), offen = r.namen.filter(n => !z.rollen[n] || !findeStimme(z.rollen[n].id));
  if (fest.size) for (const n of offen) if (fest.has(besetzung[n]?.id)) { const s = stimme(besetzung[n].id), frei = new Set([...fest, ...offen.map(x => besetzung[x]?.id)]), a = VORRAT.map(id => stimme(id)).find(x => x.g === s.g && !frei.has(x.id)); if (a) besetzung[n] = { id: a.id, hoehe: 0 }; }
}
const VORRAT = ['F1', 'M5', 'F2', 'M1', 'F4', 'M2', 'F5', 'M4', 'F3', 'M3', 'nora', 'paul', 'paula', 'simon', 'sabine', 'felix'];
export function planen() {
  const r = rollen(z.text); e = einstellung(z.text); if (!erweitert() && haupt?.text === z.text) e.qualitaet = haupt.guete; if (r) verteile(r); const wer = n => { const w = n ? wahlVon(n) : { id: findeStimme(z.stimme) ? z.stimme : 'F1' }, s = stimme(w.id); return { id: s.id, art: s.art === 'eigen' ? 'eigen' : 'fertig', w }; };
  /* Geklonte Stimmen können nur Deutsch */
  p = plan(z.text, e, wer); if (e.sprache !== 'de' && p.stuecke.some(s => s.stimme.art === 'eigen')) { e.sprache = 'de'; p = plan(z.text, e, wer); }
  /* Jeder Abschnitt hat einen festen Namen aus Rolle und Text, daran hängt, was von Hand eingestellt ist */
  const oft = new Map(), mehr = zusatz(e); for (const [i, s] of p.stuecke.entries()) {
    const n = kennung((s.rolle || '') + '|' + s.text), o = oft.get(n) || 0; oft.set(n, o + 1); s.nr = i; s.name = n + '.' + o; const st = s.st = erweitert() ? z.stellen[s.name] : null; if (st?.stimme && findeStimme(st.stimme)) { const x = stimme(st.stimme); s.stimme = { id: x.id, art: x.art === 'eigen' ? 'eigen' : 'fertig', w: { id: x.id } }; } if (st?.pause != null) s.pause = st.pause;
    s.v = fuerMotor(stimme(s.stimme.id), zusammen(staerke(s.d, e.regie ?? 1), ausStelle(st)), s.stimme.w); s.start = parseInt(kennung([s.name, st?.fassung || 0, z.wurf].join('/')).slice(0, 6), 36); s.k = kennung(JSON.stringify([s.v, s.text, e.sprache, e.tempo, e.qualitaet, mehr, s.start]));
  }
  p.dauer = schaetze(p, e.tempo); p.key = JSON.stringify(p.stuecke.map(s => [s.k, s.pause])); if (!lauf) lage = lage === 'fehler' ? lage : !p.stuecke.length ? 'leer' : haupt?.key === p.key ? 'fertig' : 'text';
}
const braucht = () => [...new Set(p.stuecke.map(s => s.v.art))];
const dauerVon = s => Math.max(.6, ohneGefuehl(s.text).length / 14.6) / e.tempo / s.v.tempo;

/* ---------- Anzeige ---------- */
const gesamt = () => !haupt ? 1 : haupt.klang.fertig ? haupt.klang.dauer : Math.max(haupt.klang.dauer, haupt.soll);
const welle = new Welle($('#welle canvas'), () => ({ pegel: haupt ? haupt.pegel : [], dauer: gesamt(), ort: spieltHaupt() ? spieler.zeit : 0 }));
const grenzeBei = (g, t) => { let r = g[0]; for (const x of g) if (x.von <= t + .02) r = x; return r; };
function restzeit() { if (!lauf || !lauf.fertigSek) return null; const rate = lauf.gerechnet / lauf.fertigSek; return lauf.p.stuecke.reduce((s, x, i) => s + (lauf.teile[i] ? 0 : dauerVon(x) * (1 - (lauf.anteil[i] || 0))), 0) * rate; }
export function zeige() {
  if ($('#sprechen').hidden || !p) return; const k = $('#klang'), los = $('#los'), n = $('#neben'), rechnet = !!lauf, da = haupt && haupt.klang.laenge > 0, passt = da && haupt.key === p.key, namen = haupt ? [...new Set(haupt.grenzen.map(g => stimme(g.stimme).name))] : [];
  let a, b = '', anteil = 0; k.classList.toggle('fehler', lage === 'fehler');
  if (lage === 'fehler') { a = stand.kopf; b = stand.text; }
  else if (rechnet && stand.art === 'laden' && stand.alles) { a = stand.da >= stand.alles ? 'Gleich geht es los' : 'Noch ' + mb(stand.alles - stand.da) + ' MB'; b = stand.da >= stand.alles ? 'Das Sprachmodell wird vorbereitet.' : 'Das Sprachmodell wird einmal geladen. Danach geht es ohne Internet.'; anteil = stand.da / stand.alles; }
  else if (rechnet) { const r = restzeit(); a = r === null ? 'Gleich geht es los' : 'Noch ' + lang(Math.max(1, r)); b = da ? 'Du kannst schon reinhören.' : 'Die Stimme wird vorbereitet.'; }
  else if (lage === 'fertig' || (da && lage === 'leer')) { a = lang(haupt.klang.dauer); b = 'Gesprochen von ' + reihe(namen) + '.'; }
  else if (lage === 'text') { a = lang(Math.max(1, p.dauer)); b = (p.namen ? 'So lang wird die Aufnahme ungefähr, mit ' + p.namen.length + (p.namen.length === 1 ? ' Rolle.' : ' Rollen.') : 'So lang wird die Aufnahme ungefähr.') + (!erweitert() && e.sprache !== 'de' ? ' Der Text ist ' + SPRACHEN[e.sprache] + '.' : ''); }
  else a = 'Noch kein Text';
  if (spieltHaupt() && spieler.an && da && lage !== 'fehler') { const g = grenzeBei(haupt.grenzen, spieler.zeit); if (g?.rolle) b = g.rolle + ', gesprochen von ' + stimme(g.stimme).name; }
  setze($('#aussage'), a); setze(n, b); n.hidden = !b;
  $('#pegel').style.transform = `scaleX(${rechnet && stand.art === 'laden' ? anteil : spieltHaupt() && da ? Math.min(1, spieler.zeit / gesamt()) : 0})`;
  $('#welle').hidden = $('#spieler').hidden = !da; k.classList.toggle('leise', !da);
  const spielt = spieltHaupt() && spieler.an, s = $('#spiel'); s.toggleAttribute('data-an', spielt && !spieler.wartet); s.toggleAttribute('data-warte', spielt && spieler.wartet); s.setAttribute('aria-label', spielt ? 'Anhalten' : 'Abspielen'); s.classList.toggle('haupt', !!passt || (rechnet && da));
  if (da) { const t = spieltHaupt() ? spieler.zeit : 0; setze($('#zeit'), uhr(t) + ' / ' + (haupt.klang.fertig ? '' : '~') + uhr(gesamt())); const w = $('#welle'); w.setAttribute('aria-valuemax', Math.round(gesamt())); w.setAttribute('aria-valuenow', Math.round(t)); w.setAttribute('aria-valuetext', uhr(t) + ' von ' + uhr(gesamt())); }
  for (const x of document.querySelectorAll('#spieler .sichern')) x.hidden = !haupt?.klang.fertig;
  const laden = p.stuecke.length ? braucht().reduce((s, x) => s + kern.fehlend[x], 0) : 0;
  const neu = !rechnet && !passt && haupt && erweitert() ? p.stuecke.filter(s => !vorrat.has(s.k)).length : -1; $('#spieler').classList.toggle('kurz', erweitert());
  setze(los, rechnet ? 'Abbrechen' : lage === 'fehler' ? 'Nochmal versuchen' : passt ? 'Nochmal anders sprechen lassen' : laden > 2e6 ? 'Einmal laden und sprechen lassen (' + mb(laden) + ' MB)' : neu === 0 ? 'Neu zusammensetzen' : neu > 0 && neu < p.stuecke.length ? zahl(neu, 'Abschnitt neu sprechen', 'Abschnitte neu sprechen') : 'Sprechen lassen');
  los.disabled = window.zuAlt || (!rechnet && !p.stuecke.length); los.classList.toggle('ruhig', rechnet || !!passt); $('#leeren').hidden = !z.text || listeAn();
}
export const feinText = e => [vorlageVon(e), e.sprache === 'auto' || e.sprache === 'de' ? '' : SPRACHEN[e.sprache]].filter(Boolean).join(', ');
export function zeigeWer() {
  const w = $('#wer'); w.replaceChildren(); const zeile = (name, id, rolle) => { const b = el('button', 'zeile'); b.append(el('b', '', name), el('span', '', stimme(id).name)); b.onclick = () => { kern.waehlt = { kopf: rolle ? 'Wer spricht ' + rolle + '?' : null, jetzt: id, zurueck: 'sprechen', nimm: neu => { if (rolle) z.rollen[rolle] = { id: neu }; else z.stimme = neu; geaendert(true); } }; location.hash = 'stimmen'; }; w.append(b); };
  if (p.namen) for (const n of p.namen) zeile(n, wahlVon(n).id, n); else zeile('Stimme', findeStimme(z.stimme) ? z.stimme : 'F1', null); setze($('#feinstand'), feinText(z.e));
}
let planUhr; export function geaendert(sofort) { clearTimeout(planUhr); const tu = () => { if (lage === 'fehler') lage = 'text'; planen(); merken(); zeigeWer(); zeige(); zeigeAbschnitte(); }; sofort ? tu() : planUhr = setTimeout(tu, z.text.length > 20000 ? 700 : 220); }

/* ---------- Ablauf ---------- */
export const spricht = () => !!lauf;
/* leise: nur neu zusammensetzen, ohne loszuspielen */
async function los(leise) {
  if (lauf) { lauf.aus = true; abbrechen(); return; }
  if (belegt()) { melde('Es wird gerade noch etwas anderes berechnet.'); return; }
  spieler.wecke().catch(() => {}); clearTimeout(planUhr); planen(); if (!p.stuecke.length) return; if (haupt?.key === p.key) { z.wurf++; merken(); planen(); haupt = null; } navigator.storage?.persist?.().catch(() => {}); halt();
  const alt = vorrat, st = p.stuecke, ersetzt = erweitert() && haupt?.id && haupt.text === z.text ? haupt.id : null;
  const l = lauf = { p, teile: [], anteil: [], naechstes: 0, gerechnet: 0, fertigSek: 0, gespielt: leise }, neu = new Map(), k = new Klang(RATE), hier = e; let pegel = [], dran = null;
  haupt = { key: p.key, klang: k, pegel, grenzen: [], zeiten: [], text: z.text, soll: p.dauer, guete: e.qualitaet, ersetzt }; welle.neu(); stand = {}; lage = 'spricht'; if (spieltHaupt()) kern.quelle = null; zeige(); wach(true);
  const reihen = () => {
    while (l.teile[l.naechstes]) { const s = st[l.naechstes], x = l.teile[l.naechstes], still = new Int16Array(Math.round(s.pause * RATE)), g = haupt.grenzen.at(-1); if (!g || g.rolle !== s.rolle || g.stimme !== s.stimme.id) haupt.grenzen.push({ von: k.dauer, rolle: s.rolle, stimme: s.stimme.id }); haupt.zeiten.push({ von: k.dauer, bis: k.dauer + x.length / RATE, roh: s.roh || s.text, rolle: s.rolle || '' }); k.dazu(x); if (still.length) k.dazu(still); pegel.push(...pegelVon(x), ...pegelVon(still)); l.naechstes++; }
    haupt.soll = k.dauer + st.slice(l.naechstes).reduce((s, x) => s + dauerVon(x) + x.pause, 0);
    /* Losspielen, sobald der Vorrat reicht, um nicht mehr zu stocken */
    if (!l.gespielt && k.laenge) { const rest = haupt.soll - k.dauer, rate = l.fertigSek ? l.gerechnet / l.fertigSek : 0; if (k.dauer >= rest * (rate - 1) + .3 || l.naechstes >= st.length) { l.gespielt = true; if (!$('#sprechen').hidden) spieleHaupt(0); } }
  };
  const nimm = (nr, x) => { l.teile[nr] = x; neu.set(st[nr].k, x); };
  try {
    st.forEach((s, i) => { const x = alt.get(s.k); if (x) nimm(i, x); }); reihen();
    await vorrang(async () => {
      for (const art of braucht().sort((a, b) => (a === st[0].v.art ? 0 : 1) - (b === st[0].v.art ? 0 : 1))) {
        if (l.aus) throw new DOMException('', 'AbortError'); const teile = st.map((s, nr) => ({ s, nr })).filter(x => x.s.v.art === art && !l.teile[x.nr]); if (!teile.length) continue; platzFuer(art); const stimmen = {}; let rechnen = 0, ton = 0; if (art === 'eigen') for (const x of teile) stimmen[x.s.v.stimme] ||= abdruck(x.s.v.stimme);
        await sicher(art, { tun: 'sprechen', stuecke: teile.map(x => zumMotor(x.nr, x.s.text, x.s.v, hier, x.s.start)), stimmen, e: hier }, d => {
          if (l.aus) return;
          if (d.art === 'laden') stand = d; else if (d.art === 'bereit') { stand = d; dran = performance.now(); kern.fehlend[art] = 0; }
          else if (d.art === 'schritt') l.anteil[d.nr] = d.anteil;
          else if (d.art === 'teil' && !l.teile[d.nr]) { const t = performance.now(), sek = d.pcm.length / RATE; l.gerechnet += (t - dran) / 1000; rechnen += (t - dran) / 1000; dran = t; l.fertigSek += sek; ton += sek; nimm(d.nr, d.pcm); reihen(); welle.male(); }
          zeige();
        }); if (l.aus) throw new DOMException('', 'AbortError'); merkeTakt(art, hier.qualitaet, rechnen, ton);
      }
    });
    k.fertig = true; vorrat = erweitert() ? stutze(new Map([...vorrat, ...neu])) : neu; lauf = null; zeigeAbschnitte(); lage = 'fertig'; haupt.pegel = Uint8Array.from(pegel); planen(); zeige(); welle.male(); sichereAufnahme(haupt).catch(f => { console.error(f); melde('Die Aufnahme ließ sich nicht speichern. Sichere sie als MP3.'); });
  } catch (f) {
    vorrat = new Map([...vorrat, ...neu]); lauf = null; if (spieltHaupt()) { spieler.halt(); kern.quelle = null; } haupt = null;
    if (f.name === 'AbortError') { lage = 'text'; planen(); } else { lage = 'fehler'; stand = deute(f); } zeige();
  } finally { lauf = null; wach(false); pruefeModelle().then(zeige); }
}
/* Frühere Fassungen bleiben greifbar, höchstens etwa 25 Minuten Ton */
function stutze(m) { let s = 0; for (const x of m.values()) s += x.length / RATE; for (const [k, x] of m) { if (s < 1500) break; m.delete(k); s -= x.length / RATE; } return m; }
function spieleHaupt(ab) { if (!haupt) return; kern.band?.halt(); if (!spieltHaupt() || spieler.klang !== haupt.klang) { spieler.setze(haupt.klang); kern.quelle = 'haupt'; } return spieler.spiele(ab); }
async function sichereAufnahme(h) {
  /* Wer nur Abschnitte ändert, bessert dieselbe Aufnahme nach */
  const vor = h.ersetzt && await lager.eins('aufnahmen', h.ersetzt).catch(() => null), id = vor?.id || 'a' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), x = h.klang.alles(); h.id = id; h.mp3 = alsMp3(x, RATE, titel(h.text)); h.mp3.catch(() => {});
  await lager.lege('toene', { id, x }); await lager.lege('aufnahmen', { id, titel: vor?.titel || titel(h.text), text: h.text, dauer: h.klang.dauer, angelegt: Date.now(), pegel: h.pegel, grenzen: h.grenzen, zeiten: h.zeiten, stimmen: [...new Set(h.grenzen.map(g => stimme(g.stimme).name))] }); for (const f of beiEnde) f();
}
/* ---------- Abschnitte (Erweitert) ---------- */
const listeAn = () => erweitert() && z.ansicht === 'abschnitte';
const hoereAbschnitt = (s, q = 'ab:' + s.name) => hoer(q, s.text, s.v, { schon: true, e, start: s.start, id: s.k, karte: vorrat, sag: t => t ? setze($('#neben'), t) : zeige() }).then(() => zeige());
function zeigeAbschnitte() {
  const an = listeAn(), l = $('#abschnitte'); $('#sprechen').classList.toggle('listig', an); $('#text').hidden = $('#einfuegen').hidden = an; l.hidden = !an; $('#textname').hidden = erweitert(); for (const b of document.querySelectorAll('[data-ansicht]')) b.setAttribute('aria-selected', b.dataset.ansicht === z.ansicht); if (!an || !p) return;
  if (!p.stuecke.length) { l.replaceChildren(el('p', 'bedarf', 'Schreib erst einen Text. Danach kannst du hier jeden Abschnitt einzeln anhören und einstellen.')); return; }
  const mehrere = p.namen || p.stuecke.some(s => s.st?.stimme); l.replaceChildren(...p.stuecke.map(s => { const d = el('div', 'eintrag abschnitt'), h = el('button', 'hoer'), n = el('button', 'name'), w = [s.rolle, mehrere || s.st?.stimme ? stimme(s.stimme.id).name : '', stimmungText(s.st)].filter(Boolean).join(', '); d.dataset.nr = s.nr; h.dataset.q = 'ab:' + s.name; h.setAttribute('aria-label', 'Abschnitt ' + (s.nr + 1) + ' anhören'); h.onclick = () => hoereAbschnitt(s); n.append(el('span', 'absatz', s.roh || s.text), ...(w ? [el('span', 'wie', w)] : [])); n.onclick = () => aendereAbschnitt(s); d.classList.toggle('neu', !!haupt?.klang.fertig && !vorrat.has(s.k)); d.append(h, n); return d; })); zeigeHoerer();
}
function aendereAbschnitt(s) {
  const d = $('#rblatt'), f = d.querySelector('form'), st = structuredClone(s.st || {}), kopf = el('div', 'rollenkopf'), h = el('h2', '', 'Abschnitt ' + (s.nr + 1)), q = el('p', 'zitat', s.roh || s.text), spiel = el('button', 'spiel'), zeile = el('div', 'spieler'), w = el('span', 'zeit'); h.id = 'rname'; spiel.type = 'button'; spiel.dataset.q = 'probe:' + s.name; spiel.setAttribute('aria-label', 'Anhören'); zeile.append(spiel, w); kopf.append(h, q, zeile);
  /* So, wie es nach dem Übernehmen wäre */
  const probe = () => { const alt = z.stellen[s.name]; z.stellen[s.name] = st; planen(); const x = p.stuecke[s.nr]; if (alt) z.stellen[s.name] = alt; else delete z.stellen[s.name]; planen(); return x; }, hoeren = () => hoereAbschnitt(probe(), 'probe:' + s.name), zeig = () => setze(w, stimmungText(st) || 'wie im Text'); spiel.onclick = hoeren; let alle = false; const bis = (s.d && (s.d.laut || s.d.tempo !== 1 || s.d.fx)) ? 'Im Text steht hier schon eine Regieanweisung. Beides gilt zusammen.' : '';
  const mitte = el('div', 'rollenmitte'), stimmen = [['', 'Wie eingestellt: ' + stimme(s.rolle ? wahlVon(s.rolle).id : findeStimme(z.stimme) ? z.stimme : 'F1').name], ...kern.eigene.map(x => [x.id, x.name + ', eigene']), ...FERTIG.map(x => [x.id, x.name + ', ' + x.wie])]; mitte.append(...(bis ? [el('p', 'leise', bis)] : []), ...stellenRegler(st, { nach: zeig, hoeren }), auswahl({ name: 'Andere Stimme nur hier', werte: stimmen, wert: st.stimme || '', nach: v => { if (v) st.stimme = v; else delete st.stimme; hoeren(); } }), haken({ text: s.rolle ? 'Für alles übernehmen, was ' + s.rolle + ' sagt' : 'Für alle Abschnitte übernehmen', an: false, nach: v => { alle = v; } }));
  const fuss = el('div', 'blattfuss'); fuss.append(knopf('Zurücksetzen', () => { delete z.stellen[s.name]; d.close('weg'); uebernommen(); }), knopf('Übernehmen', () => { const { fassung, von, ...rest } = st, leer = x => !Object.keys(x).some(k => k !== 'von'); if (leer(st)) delete z.stellen[s.name]; else z.stellen[s.name] = st; if (alle) for (const x of p.stuecke) if (x !== s && x.name !== s.name && x.rolle === s.rolle) { const y = { ...rest, ...(x.st?.fassung ? { fassung: x.st.fassung, von: x.st.von } : {}) }; if (leer(y)) delete z.stellen[x.name]; else z.stellen[x.name] = y; } raeumeStellen(); d.close('weg'); uebernommen(); }, 'wichtig')); f.replaceChildren(kopf, mitte, fuss); d.showModal(); mitte.scrollTop = 0; zeig(); zeigeHoerer(); d.addEventListener('close', () => { if (/^probe:/.test(kern.quelle || '')) spieler.halt(); }, { once: true });
}
function raeumeStellen() { const k = Object.keys(z.stellen); if (k.length < 300) return; const da = new Set(p.stuecke.map(s => s.name)); for (const x of k) if (!da.has(x)) delete z.stellen[x]; }
const EINFUEGEN = [['[Pause 1] ', 'Pause'], ['[normal] ', 'normal'], ['[flüsternd] ', 'flüsternd'], ['[leise] ', 'leise'], ['[laut] ', 'laut'], ['[langsam] ', 'langsam'], ['[schnell] ', 'schnell'], ['[fröhlich] ', 'fröhlich'], ['[traurig] ', 'traurig'], ['[wütend] ', 'wütend'], ['[ängstlich] ', 'ängstlich'], ['[feierlich] ', 'feierlich'], ['[lacht] ', 'lacht'], ['[seufzt] ', 'seufzt'], ['[atmet] ', 'atmet'], ['Name: ', 'Rolle']];
function einfuegenAn() { const t = $('#text'); $('#einfuegen').append(...EINFUEGEN.map(([x, n]) => { const b = el('button', '', n); b.type = 'button'; b.onpointerdown = ev => ev.preventDefault(); b.onclick = () => { const a = t.selectionStart ?? t.value.length, davor = t.value.slice(0, a), neu = (x === 'Name: ' && davor && !/\n$/.test(davor) ? '\n' : /\S$/.test(davor) ? ' ' : '') + x; t.focus(); if (!document.execCommand?.('insertText', false, neu)) t.setRangeText(neu, a, t.selectionEnd ?? a, 'end'); if (x === 'Name: ') { const e = t.selectionStart; t.setSelectionRange(e - 6, e - 2); } z.text = t.value; geaendert(); }; return b; })); for (const b of document.querySelectorAll('[data-ansicht]')) b.onclick = () => { z.ansicht = b.dataset.ansicht; planen(); merken(); zeigeAbschnitte(); }; }
/* Nach dem Übernehmen: Ist alles schon gesprochen, wird die Aufnahme gleich nachgebessert */
function uebernommen() { geaendert(true); if (haupt?.klang.fertig && haupt.key !== p.key && !lauf && p.stuecke.every(s => vorrat.has(s.k))) los(true); }
export function nimmText(t) { z.text = $('#text').value = t; geaendert(true); }

export function sprechenAn() {
  einfuegenAn();
  const t = $('#text'); t.value = z.text; t.oninput = () => { z.text = t.value; geaendert(); }; $('#leeren').onclick = async () => { if (z.text.length < 200 || (await frage({ text: 'Text leeren?', mehr: 'Deine Aufnahmen bleiben.', ja: 'Leeren' })).wahl === 'ja') { nimmText(''); t.focus(); } };
  $('#los').onclick = () => los(); $('#spiel').onclick = () => spieltHaupt() && spieler.an ? spieler.halt() : spieleHaupt(spieltHaupt() ? undefined : 0); for (const b of document.querySelectorAll('#spieler .sichern')) b.onclick = () => b.dataset.art === 'alle' ? haupt?.klang.fertig && oeffneAusgabe({ titel: titel(haupt.text), ton: async () => haupt.klang.alles(), zeiten: haupt.zeiten, dauer: haupt.klang.dauer }) : haupt?.klang.fertig && sichern(b.dataset.art, haupt.klang.alles(), titel(haupt.text), b, b.dataset.art === 'mp3' ? haupt.mp3 : null);
  const w = $('#welle'); ziehbar(w, gesamt, s => { s = Math.min(s, haupt.klang.dauer - .05); spieltHaupt() ? spieler.springe(s) : spieleHaupt(s); }); w.onkeydown = ev => { const d = { ArrowLeft: -5, ArrowRight: 5 }[ev.key]; if (d && haupt) { ev.preventDefault(); spieltHaupt() ? spieler.springe(spieler.zeit + d) : spieleHaupt(Math.max(0, d)); } if (ev.key === ' ' || ev.key === 'Enter') { ev.preventDefault(); $('#spiel').click(); } };
  let bild; const takt = () => { cancelAnimationFrame(bild); if (spieltHaupt()) { zeige(); welle.male(); if (spieler.an) bild = requestAnimationFrame(takt); } }; spieler.addEventListener('stand', () => { zeige(); takt(); });
  addEventListener('keydown', ev => { if ((ev.metaKey || ev.ctrlKey) && ev.key === 'Enter' && !$('#sprechen').hidden) { ev.preventDefault(); if (!lauf) los(); } });
}
export function zeigeSprechen() { planen(); zeigeWer(); zeige(); zeigeAbschnitte(); requestAnimationFrame(() => welle.male()); }
export const maleWelle = () => welle.male();
