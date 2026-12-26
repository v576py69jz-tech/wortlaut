/* Seite „Stimmen“: anhören und aussuchen. Seite „Bauen“: eine Stimme beschreiben oder von Hand einstellen. */
import { FERTIG, GRUPPEN, fuerMotor, grundtonVon, hoehenWort, beschreibe, gewichte, motorId, istQwen } from '../motor/stimmen.js?v=20261226-230218';
import * as lager from './lager.js?v=20261226-230218';
import { maleStimmbild } from './welle.js?v=20261226-230218';
import { z, kern, zuLaden, spieler, stimme, hoer, hoerStimme, halt, zeigeHoerer, PROBE } from './kern.js?v=20261226-230218';
import { $, el, komma, zahl, setze, melde, frage, knopf, regler, auswahl, haken, css, wachse, reihe } from './helfer.js?v=20261226-230218';
import { geaendert } from './sprechen.js?v=20261226-230218';
import { fach, kettenRegler, kettenText } from './pult.js?v=20261226-230218';

let gruppe = 'alle', offen = false;
export const stimmenZu = () => { gruppe = 'alle'; offen = false; };
export const bildVon = (s, mehr = {}) => { const v = fuerMotor(s, {}, mehr); return { hz: (grundtonVon(s) || 130) * 2 ** ((mehr.hoehe || 0) / 12), laut: v.laut, klang: v.klang, fx: v.fx }; };
const wann = s => s.art === 'eigen' ? 'geklont am ' + new Date(s.angelegt).toLocaleDateString('de-DE', { day: 'numeric', month: 'long' }) : s.wie;

export function zeigeStimmen() {
  const w = kern.waehlt, jetzt = stimme(w ? w.jetzt : z.stimme).id, l = $('#stimmliste'), g = $('#gruppen'), eigene = kern.eigene, ruhe = zahl(FERTIG.length, 'fertige Stimme', 'fertige Stimmen') + (eigene.length ? ' und ' + zahl(eigene.length, 'eigene', 'eigene') : '') + '. Links hörst du rein, rechts nimmst du sie.';
  setze($('#stimmkopf'), w?.kopf || stimme(jetzt).name + ' spricht'); setze($('#stimmneben'), w?.hinweis || ruhe); kern.sag = t => setze($('#stimmneben'), t || w?.hinweis || ruhe);
  const zu = $('#stimmzurueck'); zu.hidden = !w; if (w) { zu.href = '#' + w.zurueck; setze(zu, w.zurueck === 'sprechen' ? 'Zurück zum Text' : 'Zurück zum Stück'); }
  const da = [['alle', 'Alle'], ...(eigene.length ? [['eigene', 'Eigene']] : []), ...Object.entries(GRUPPEN)]; if (!da.some(x => x[0] === gruppe)) gruppe = 'alle'; g.replaceChildren(...da.map(([k, t]) => { const b = el('button', '', t); b.setAttribute('role', 'tab'); b.setAttribute('aria-selected', k === gruppe); b.onclick = () => { gruppe = k; zeigeStimmen(); $('#stimmen .rollt').scrollTop = 0; }; return b; }));
  const eintrag = s => {
    /* Links hören, rechts nehmen. Auch ein Tippen auf den Namen spielt nur etwas vor, damit nichts aus Versehen gewählt wird. */
    const ist = s.id === jetzt, r = el('div', 'eintrag stimme' + (ist ? ' ist' : '')), h = el('button', 'hoer'), n = el('div', 'name'), c = el('canvas', 'kleinbild'), hoere = () => w?.probe ? hoer('rolle:' + s.id, w.probe, fuerMotor(s)) : hoerStimme(s); h.dataset.q = (w?.probe ? 'rolle:' : 'stimme:') + s.id; h.setAttribute('aria-label', s.name + ' anhören'); h.onclick = n.onclick = hoere; c.setAttribute('aria-hidden', 'true');
    n.append(el('b', '', s.name), el('span', '', wann(s))); if (ist) r.setAttribute('aria-current', 'true'); r.append(h, n, c);
    if (s.angelegt || ist) { const a = el('button', 'link', s.angelegt ? 'Ändern' : 'Anpassen'); a.setAttribute('aria-label', s.name + (s.angelegt ? ' ändern' : ' anpassen')); a.onclick = ev => { ev.stopPropagation(); baue(s); }; n.append(a); }
    if (ist && !w) r.append(el('span', 'marke', 'Gewählt')); else { const m = el('button', 'nehmen' + (ist ? ' marke' : ''), ist ? 'Gewählt' : 'Nehmen'); m.setAttribute('aria-label', s.name + (ist ? ' behalten' : ' nehmen')); m.onclick = () => { if (w) { w.nimm(s.id); kern.waehlt = null; location.hash = w.zurueck; } else { z.stimme = s.id; geaendert(true); zeigeStimmen(); } }; r.append(m); } return r;
  };
  const teil = (k, t, liste) => liste.length && (gruppe === 'alle' || gruppe === k) ? [...(gruppe === 'alle' ? [el('h2', 'gruppe', t)] : []), ...liste.map(eintrag)] : [];
  l.replaceChildren(...teil('eigene', 'Eigene', eigene), ...Object.entries(GRUPPEN).flatMap(([k, t]) => teil(k, t, FERTIG.filter(s => s.gruppe === k)))); zeigeHoerer();
  requestAnimationFrame(() => { const farbe = css('--text'), alle = [...eigene, ...FERTIG].filter(s => gruppe === 'alle' || (s.gruppe || 'eigene') === gruppe); l.querySelectorAll('canvas').forEach((c, i) => c.offsetParent && maleStimmbild(c, bildVon(alle[i]), farbe)); });
  /* Beim Öffnen steht die gewählte Stimme im Blick */
  if (!offen) { offen = true; const r = $('#stimmen .rollt'), e = l.querySelector('.ist'); r.scrollTop = e ? Math.max(0, e.offsetTop - r.offsetTop - r.clientHeight / 2 + e.clientHeight / 2) : 0; if (r.scrollTop < 200) r.scrollTop = 0; }
}
async function loesche(s) {
  if ((await frage({ text: s.name + ' löschen?', mehr: 'Die Stimme ist danach weg. Deine Aufnahmen mit ihr bleiben.' })).wahl !== 'ja') return false;
  await lager.weg('stimmen', s.id); kern.eigene = kern.eigene.filter(x => x !== s); if (z.stimme === s.id) z.stimme = 'F1'; for (const r in z.rollen) if (z.rollen[r].id === s.id) delete z.rollen[r]; geaendert(true); return true;
}

/* ---------- Bauen ---------- */
let bau = null, weise = 'beschreiben';
/* Regler gibt es beim Mischen und beim Anpassen einer vorhandenen Stimme. Beim Beschreiben reicht ein Satz. */
const voll = () => !!bau.von || weise === 'mischen';
/* Zutaten fürs Mischpult: mit Qwen alle Stimmen außer den Figuren, im leichten Modell die zehn Grundstimmen */
const zutaten = () => FERTIG.filter(s => istQwen() ? s.gruppe !== 'figuren' : /^[FM]\d$/.test(s.id)), FX = [['', 'Ohne'], ['f', 'Flüstern'], ['h', 'Nachhall'], ['r', 'Funkgerät'], ['b', 'Roboter']], LEER = { hoehe: 0, tempo: 1, klang: 0, laut: 0, fx: '' };
const WOERTER = ['Frau', 'Mann', 'Kind', 'jung', 'älter', 'tief', 'hell', 'warm', 'rau', 'ruhig', 'lebhaft', 'streng', 'freundlich', 'erzählend', 'wie im Radio', 'langsam', 'schnell', 'flüsternd', 'Riese', 'Kobold', 'Geist'];
const mixVon = s => Object.fromEntries(gewichte(s.art === 'eigen' ? 'F1' : motorId(s)).teile.map(([k, w]) => [k, Math.round(w * 100)])), g = id => stimme(id).g;
/* s: eine Stimme zum Anpassen, sonst beginnt eine neue */
export function baue(s) {
  bau = { art: s?.art === 'eigen' ? 'eigen' : 'bau', alt: s?.angelegt ? s : null, name: s?.angelegt ? s.name : '', text: '', variante: 0, fertig: !!s || weise === 'mischen', mix: s ? mixVon(s) : { F1: 100 }, takt: s?.takt || null, reg: { ...LEER, ...structuredClone(s?.reg || {}) }, probe: s?.angelegt ? '' : s?.probe || '', von: s || null }; location.hash = 'bauen'; if (!$('#bauen').hidden) zeigeBauen();
}
const ist = () => bau.art === 'eigen' ? { ...bau.von, reg: bau.reg } : { id: 'bau', art: 'bau', name: bau.name, mix: bau.mix, takt: bau.takt, reg: bau.reg }, haupt = () => gewichte(motorId(ist())).teile[0]?.[0] || 'F1';
const werk = () => { const l = gewichte(motorId(ist())).teile, r = l.slice(1).reduce((s, x) => s + Math.round(x[1] * 100), 0), t = l.length > 1 ? reihe(l.map(([k, w], i) => (i ? Math.round(w * 100) : 100 - r) + '\u00a0% ' + stimme(k).name)) : stimme(l[0]?.[0]).name; return bau.art === 'eigen' ? 'Geklonte Stimme' : `${hoehenWort(grundtonVon(ist()), g(haupt()))} aus ${t}`; };
function stand() { if (!bau || $('#bauen').hidden) return; const s = ist(); setze($('#baukopf'), bau.von ? bau.von.name + (bau.alt ? '' : ' anpassen') : bau.fertig ? bau.name || 'Neue Stimme' : 'Beschreibe die Stimme'); setze($('#bauneben'), bau.fertig ? werk() + '.' : 'Wortlaut baut sie aus den fertigen Stimmen. Du kannst dabei nichts falsch machen.'); $('#bauen .stimmbild').hidden = !bau.fertig; if (bau.fertig) maleStimmbild($('#baubild'), bildVon(s), css('--akzent')); }
const satz = () => bau.probe.trim() || PROBE, hoerBau = () => hoer('bau', satz(), fuerMotor(ist()), { sag: t => t ? setze($('#bauneben'), t) : stand() });
let uhrwerk; const gleichHoeren = () => { clearTimeout(uhrwerk); uhrwerk = setTimeout(() => { if (bau && !$('#bauen').hidden && !istQwen() && !zuLaden([fuerMotor(ist())])) { if (spieler.an) spieler.halt(); hoerBau(); } }, 450); };
function erfinde(neu) { bau.variante = neu ? 0 : bau.variante + 1; const b = beschreibe(bau.text || 'Erzähler', bau.variante); Object.assign(bau, { mix: mixVon({ grund: b.grund, zweite: b.zweite, anteil: b.anteil, art: 'bau' }), takt: null, reg: { ...LEER, ...b.reg }, fertig: true, beschrieben: bau.text, von: null }); zeigeBauen(); hoerBau(); }
/* Zufall mit Maß: zwei oder drei Stimmen, dazu kleine Verschiebungen */
function wuerfle() { const w = (a, b, s) => Math.round((a + Math.random() * (b - a)) / s) * s, wer = Math.random() < .5 ? 'w' : 'm', alle = zutaten().filter(s => s.alter !== 'kind'), l = alle.filter(s => s.g === wer).map(s => s.id).sort(() => Math.random() - .5).slice(0, 2 + Math.round(Math.random())); if (Math.random() < .25) { const x = alle.filter(s => s.g !== wer); l[l.length - 1] = x[Math.floor(Math.random() * x.length)].id; } bau.mix = Object.fromEntries(l.map((k, i) => [k, i ? w(10, 45, 5) : 60])); bau.takt = null; bau.reg = { ...LEER, hoehe: w(-3, 3, .5), tempo: Math.round(w(.92, 1.08, .01) * 100) / 100, klang: Math.round(w(-.4, .4, .05) * 100) / 100, ...(Math.random() < .5 ? { kette: { koerper: Math.round(w(-.35, .35, .05) * 100) / 100, ...(Math.random() < .4 ? { hauch: .2 } : {}) } } : {}) }; zeigeBauen(); hoerBau(); }
/* Mischpult: bis zu vier Grundstimmen, jede mit ihrem Anteil */
function mischpult() {
  const d = el('div', 'mischpult'), neu = () => { zeig(); stand(); gleichHoeren(); }, namen = zutaten().map(s => [s.id, s.name + ', ' + s.wie]); for (const k in bau.mix) if (!namen.some(x => x[0] === k)) namen.push([k, stimme(k).name + ', ' + stimme(k).wie]);
  const zeig = () => { const l = Object.entries(bau.mix), frei = namen.filter(([k]) => !(k in bau.mix)), ganz = l.reduce((s, x) => s + x[1], 0) || 1, zeilen = l.map(([k, w]) => { const z = el('div', 'spur'), prozent = () => Math.round(bau.mix[k] / (Object.values(bau.mix).reduce((s, x) => s + x, 0) || 1) * 100) + ' %', x = l.length > 1 && regler({ name: 'Anteil von ' + stimme(k).name, min: 5, max: 100, schritt: 5, wert: w, norm: 5, sag: prozent, nach: v => { bau.mix[k] = v; for (const y of d.querySelectorAll('.spur')) y.frisch?.(); stand(); gleichHoeren(); } }), a = auswahl({ name: l.length > 1 ? 'Stimme' : 'Grundstimme', werte: namen.filter(([y]) => y === k || !(y in bau.mix)), wert: k, nach: v => { bau.mix = Object.fromEntries(Object.entries(bau.mix).map(([y, n]) => [y === k ? v : y, n])); if (bau.takt === k) bau.takt = null; neu(); } }); z.append(a); if (x) { z.frisch = () => setze(x.querySelector('output'), prozent()); const w2 = knopf('Weg', () => { delete bau.mix[k]; if (bau.takt === k) bau.takt = null; neu(); }, 'link'); w2.setAttribute('aria-label', stimme(k).name + ' aus der Mischung nehmen'); a.append(w2); z.append(x); } return z; });
    d.replaceChildren(...zeilen, ...(l.length < 4 ? [knopf(l.length > 1 ? 'Noch eine Stimme dazu' : 'Mit anderer Stimme mischen', () => { const h = g(haupt()); bau.mix[(frei.find(([k]) => g(k) === h) || frei[0])[0]] = Math.max(5, Math.round(ganz * .5 / 5) * 5); neu(); })] : []), ...(l.length > 1 ? [auswahl({ name: 'Sprechrhythmus von', werte: [['', 'Allen, nach Anteil'], ...l.map(([k]) => [k, stimme(k).name])], wert: bau.takt || '', nach: v => { bau.takt = v || null; stand(); gleichHoeren(); } })] : [])); }; zeig(); return d;
}

export function zeigeBauen() {
  if (!bau) { baue(null); return; } const i = $('#bauinhalt'), f = $('#baufuss'), r = bau.reg, teile = []; kern.sag = null;
  $('#bauzurueck').hidden = !bau.von; $('#bereiche').hidden = !!bau.von;
  if (!bau.von) { const u = el('div', 'umschalter'); u.setAttribute('role', 'radiogroup'); u.setAttribute('aria-label', 'Wie willst du bauen?'); for (const [k, t] of [['beschreiben', 'Beschreiben'], ['mischen', 'Selbst mischen']]) { const b = knopf(t, () => { weise = k; if (k === 'mischen') bau.fertig = true; else if (!bau.beschrieben) bau.fertig = false; zeigeBauen(); }, ''); b.setAttribute('role', 'radio'); b.setAttribute('aria-checked', weise === k); u.append(b); } teile.push(u); }
  if (bau.art === 'bau' && !voll()) {
    const d = el('div', 'feld'), l = el('label', '', 'Wie soll sie klingen?'), t = el('textarea'); l.htmlFor = t.id = 'bautext'; t.rows = 2; t.placeholder = 'Ältere Frau, warm und ruhig, liest ein Märchen vor'; t.value = bau.text; const w = el('div', 'wolke'); t.oninput = () => { bau.text = t.value; wachse(t); knoepfe(); }; d.append(l, t); requestAnimationFrame(() => wachse(t));
    for (const x of WOERTER) { const b = el('button', '', x); b.type = 'button'; const an = () => new RegExp('(^|[ ,])' + x + '($|[ ,])', 'i').test(bau.text); b.setAttribute('aria-pressed', an()); b.onclick = () => { bau.text = an() ? bau.text.split(/\s*,\s*/).filter(y => y.toLowerCase() !== x.toLowerCase()).join(', ') : (bau.text.trim() ? bau.text.trim().replace(/,$/, '') + ', ' : '') + x; t.value = bau.text; b.setAttribute('aria-pressed', an()); wachse(t); knoepfe(); }; w.append(b); } teile.push(d); if (!bau.beschrieben) teile.push(w);
  }
  const zug = (name, min, max, schritt, k, sag, norm = LEER[k]) => regler({ name, min, max, schritt, wert: r[k] ?? norm, sag, norm, nach: v => { if (v === norm && !(k in LEER)) delete r[k]; else r[k] = v; stand(); gleichHoeren(); } }), vz = v => (v > 0 ? '+' : '') + komma(v);
  if (voll()) {
    const eigen = bau.art === 'eigen', kette = r.kette ||= {}, nach = () => { stand(); gleichHoeren(); }, probe = el('div', 'feld'), pl = el('label', '', 'Satz zum Anhören'), pt = el('textarea'); pl.htmlFor = pt.id = 'bauprobe'; pt.rows = 1; pt.placeholder = PROBE; pt.value = bau.probe; pt.maxLength = 300; pt.oninput = () => { bau.probe = pt.value; wachse(pt); }; requestAnimationFrame(() => wachse(pt)); probe.append(pl, pt);
    if (!eigen) teile.push(fach('Mischpult', [mischpult(), knopf('Zufällige Stimme', wuerfle)], { auf: true, stand: () => { const n = Object.keys(bau.mix).length; return n > 1 ? n + ' Stimmen' : stimme(haupt()).name; } }));
    teile.push(fach('Sprechweise', [zug('Höhe', -7, 7, .5, 'hoehe', v => v ? vz(v) + (Math.abs(v) === 1 ? ' Halbton' : ' Halbtöne') : 'normal'), haken({ text: 'Beim Verschieben die Körpergröße behalten. Ohne Haken klingt höher auch kleiner.', an: !!r.natur, nach: v => { if (v) r.natur = 1; else delete r.natur; nach(); } }), zug('Tempo', .7, 1.35, .01, 'tempo', v => v === 1 ? 'normal' : komma(v, 2) + '-fach'), ...(istQwen() ? [] : [eigen ? zug('Ausdruck', .1, .8, .05, 'ausdruck', v => v <= .2 ? 'gleichmäßig' : v <= .4 ? 'ausgewogen' : v <= .6 ? 'lebhaft' : 'sehr lebhaft, manchmal undeutlich', .3) : zug('Lebendigkeit', .7, 1.2, .02, 'leben', v => v < .85 ? 'sehr gleichmäßig' : v < .97 ? 'gleichmäßig' : v <= 1.03 ? 'normal' : v <= 1.1 ? 'lebhaft' : 'sehr lebhaft', 1)]), zug('Lautstärke', -6, 3, .5, 'laut', v => v ? vz(v) + ' dB' : 'normal')], { auf: eigen || !!bau.von, stand: () => [r.hoehe ? vz(r.hoehe) : '', r.tempo !== 1 ? komma(r.tempo, 2) + '-fach' : ''].filter(Boolean).join(', ') }),
      fach('Klangfarbe', [zug('Hell oder dunkel', -1, 1, .05, 'klang', v => v < -.6 ? 'sehr dunkel' : v < -.1 ? 'dunkel' : v <= .1 ? 'neutral' : v <= .6 ? 'hell' : 'sehr hell'), ...kettenRegler(kette, nach, ['koerper', 'hauch', 'rau', 'zittern', 'bass', 'mitte', 'hoehen'])], { stand: () => kettenText(Object.fromEntries(Object.entries(kette).filter(([k]) => k !== 'dichte' && k !== 'raum'))) || (r.klang ? r.klang < 0 ? 'dunkler' : 'heller' : '') }),
      fach('Raum und Effekt', [...kettenRegler(kette, nach, ['dichte', 'raum']), auswahl({ name: 'Effekt', werte: FX, wert: r.fx || '', nach: v => { r.fx = v; nach(); } })], { stand: () => FX.find(x => x[0] && x[0] === r.fx)?.[1] || (kette.raum ? 'Raum' : '') }), probe);
    if (bau.von) teile.push(knopf('Zum Vergleich: ' + (bau.alt ? 'wie gesichert' : bau.von.name), () => hoer('bauvor', satz(), fuerMotor(bau.von), { sag: t => t ? setze($('#bauneben'), t) : stand() })));
  }
  let feld = null; if (bau.fertig) { const d = el('div', 'feld'), l = el('label', '', 'Name'), n = el('input'), hin = el('p', 'hin', 'Gib der Stimme einen Namen.'); hin.hidden = true; n.type = 'text'; n.maxLength = 40; n.autocomplete = 'off'; l.htmlFor = n.id = 'bauname'; n.value = bau.name; n.placeholder = bau.von && !bau.alt ? bau.von.name + ' 2' : ''; n.oninput = () => { bau.name = n.value; d.classList.remove('falsch'); hin.hidden = true; }; d.append(l, n, hin); teile.push(d); feld = { d, n, hin }; }
  /* Nach dem Bauen zählt der Name, die Regler kommen danach */
  if (feld && bau.beschrieben && !voll()) teile.push(knopf('Mit Reglern feiner einstellen', () => { weise = 'mischen'; zeigeBauen(); }));
  if (bau.alt) teile.push(knopf('Stimme löschen', async () => { if (await loesche(bau.alt)) { bau = null; location.hash = 'stimmen'; } }));
  i.replaceChildren(...teile);
  const sichere = async () => {
    const name = bau.name.trim() || feld.n.placeholder; if (!name) { feld.d.classList.add('falsch'); feld.hin.hidden = false; feld.n.focus(); return; } const s = bau.alt || { id: 'b' + Date.now().toString(36), angelegt: Date.now() };
    if (r.kette && !Object.keys(r.kette).length) delete r.kette; delete s.grund; delete s.zweite; delete s.anteil; Object.assign(s, bau.art === 'eigen' ? { name, reg: structuredClone(r) } : { name, art: 'bau', mix: bau.mix, takt: bau.takt, reg: structuredClone(r), g: g(haupt()), wie: (bau.beschrieben || (bau.alt ? s.wie : '') || werk()).slice(0, 80) });
    try { await lager.lege('stimmen', s); } catch { melde('Die Stimme ließ sich nicht speichern.'); return; } if (!bau.alt) { kern.eigene.unshift(s); if (kern.waehlt) kern.waehlt.jetzt = s.id; } halt(); bau = null; gruppe = 'alle'; geaendert(true); location.hash = 'stimmen';
  };
  function knoepfe() { const neu = bau.art === 'bau' && !voll() && bau.text.trim() && bau.text !== bau.beschrieben; f.replaceChildren(...(!bau.fertig || neu ? [knopf('Stimme bauen', () => erfinde(true), 'wichtig')] : bau.art === 'bau' && bau.beschrieben && !voll() ? [knopf('Andere Variante', () => erfinde(false)), knopf('Stimme sichern', sichere, 'wichtig')] : [knopf('Stimme sichern', sichere, 'wichtig')])); const b = f.querySelector('.wichtig'); if (!bau.fertig) b.disabled = !bau.text.trim(); f.classList.toggle('eins', f.children.length === 1); }
  knoepfe(); stand(); requestAnimationFrame(stand); zeigeHoerer();
}
/* Ein Entwurf bleibt liegen, eine angefangene Anpassung nicht */
export const baueNicht = () => { clearTimeout(uhrwerk); if (bau?.von) bau = null; };
export function stimmenAn() { $('#bauhoer').onclick = () => hoerBau(); new ResizeObserver(stand).observe($('#baubild')); }
