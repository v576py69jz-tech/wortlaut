/* Seite „Stimmen“: anhören und aussuchen. Seite „Bauen“: eine Stimme beschreiben oder von Hand einstellen. */
import { FERTIG, GRUPPEN, fuerMotor, grundtonVon, hoehenWort, beschreibe, teileVon, mischId, hertz } from '../motor/stimmen.js?v=20261226-144915';
import * as lager from './lager.js?v=20261226-144915';
import { maleStimmbild } from './welle.js?v=20261226-144915';
import { z, kern, spieler, erweitert, stimme, findeStimme, hoer, hoerStimme, halt, zeigeHoerer, PROBE } from './kern.js?v=20261226-144915';
import { $, el, komma, zahl, setze, melde, frage, knopf, regler, auswahl, css, wachse } from './helfer.js?v=20261226-144915';
import { geaendert } from './sprechen.js?v=20261226-144915';

let gruppe = 'alle', offen = false;
export const stimmenZu = () => { gruppe = 'alle'; offen = false; };
export const bildVon = (s, mehr = {}) => { const v = fuerMotor(s, {}, mehr); return { hz: (grundtonVon(s) || 130) * 2 ** ((mehr.hoehe || 0) / 12), laut: v.laut, klang: v.klang, fx: v.fx }; };
const wann = s => s.art === 'eigen' ? 'geklont am ' + new Date(s.angelegt).toLocaleDateString('de-DE', { day: 'numeric', month: 'long' }) : s.wie;

export function zeigeStimmen() {
  const w = kern.waehlt, jetzt = w ? w.jetzt : z.stimme, l = $('#stimmliste'), g = $('#gruppen'), eigene = kern.eigene, ruhe = zahl(FERTIG.length, 'fertige Stimme', 'fertige Stimmen') + (eigene.length ? ' und ' + zahl(eigene.length, 'eigene', 'eigene') : '') + '. Tippe auf eine, um sie zu nehmen.';
  setze($('#stimmkopf'), w?.kopf || stimme(jetzt).name + ' spricht'); setze($('#stimmneben'), w?.hinweis || ruhe); kern.sag = t => setze($('#stimmneben'), t || w?.hinweis || ruhe);
  const da = [['alle', 'Alle'], ...(eigene.length ? [['eigene', 'Eigene']] : []), ...Object.entries(GRUPPEN)]; if (!da.some(x => x[0] === gruppe)) gruppe = 'alle'; g.replaceChildren(...da.map(([k, t]) => { const b = el('button', '', t); b.setAttribute('role', 'tab'); b.setAttribute('aria-selected', k === gruppe); b.onclick = () => { gruppe = k; zeigeStimmen(); $('#stimmen .rollt').scrollTop = 0; }; return b; }));
  const eintrag = s => {
    const r = el('div', 'eintrag stimme' + (s.id === jetzt ? ' ist' : '')), h = el('button', 'hoer'), n = el('button', 'name'), c = el('canvas', 'kleinbild'); h.dataset.q = (w?.probe ? 'rolle:' : 'stimme:') + s.id; h.setAttribute('aria-label', s.name + ' anhören'); h.onclick = () => w?.probe ? hoer('rolle:' + s.id, w.probe, fuerMotor(s)) : hoerStimme(s); c.setAttribute('aria-hidden', 'true');
    n.append(el('b', '', s.name), el('span', '', s.id === jetzt ? 'gewählt, ' + wann(s) : wann(s))); if (s.id === jetzt) n.setAttribute('aria-current', 'true'); n.onclick = () => { if (w) { w.nimm(s.id); kern.waehlt = null; location.hash = w.zurueck; } else { z.stimme = s.id; geaendert(true); zeigeStimmen(); } }; r.append(h, n, c);
    if (s.angelegt || erweitert()) { const a = el('button', 'link', s.angelegt ? 'Ändern' : 'Anpassen'); a.setAttribute('aria-label', s.name + (s.angelegt ? ' ändern' : ' anpassen')); a.onclick = () => erweitert() ? baue(s) : aendere(s); r.append(a); } return r;
  };
  const teil = (k, t, liste) => liste.length && (gruppe === 'alle' || gruppe === k) ? [...(gruppe === 'alle' ? [el('h2', 'gruppe', t)] : []), ...liste.map(eintrag)] : [];
  l.replaceChildren(...teil('eigene', 'Eigene', eigene), ...Object.entries(GRUPPEN).flatMap(([k, t]) => teil(k, t, FERTIG.filter(s => s.gruppe === k)))); zeigeHoerer();
  requestAnimationFrame(() => { const farbe = css('--text'), alle = [...eigene, ...FERTIG].filter(s => gruppe === 'alle' || (s.gruppe || 'eigene') === gruppe); l.querySelectorAll('canvas').forEach((c, i) => maleStimmbild(c, bildVon(alle[i]), farbe)); });
  /* Beim Öffnen steht die gewählte Stimme im Blick */
  if (!offen) { offen = true; const r = $('#stimmen .rollt'), e = l.querySelector('.ist'); r.scrollTop = e ? Math.max(0, e.offsetTop - r.offsetTop - r.clientHeight / 2 + e.clientHeight / 2) : 0; if (r.scrollTop < 200) r.scrollTop = 0; }
}
async function loesche(s) {
  if ((await frage({ text: s.name + ' löschen?', mehr: 'Die Stimme ist danach weg. Deine Aufnahmen mit ihr bleiben.' })).wahl !== 'ja') return false;
  await lager.weg('stimmen', s.id); kern.eigene = kern.eigene.filter(x => x !== s); if (z.stimme === s.id) z.stimme = 'F1'; for (const r in z.rollen) if (z.rollen[r].id === s.id) delete z.rollen[r]; geaendert(true); return true;
}
async function aendere(s) { const a = await frage({ text: 'Name der Stimme', ja: 'Sichern', nein: 'Löschen', feld: s.name, max: 40 }); if (a.wahl === 'ja' && a.feld) { s.name = a.feld; await lager.lege('stimmen', s); geaendert(true); } else if (a.wahl === 'nein') await loesche(s); zeigeStimmen(); }

/* ---------- Bauen ---------- */
let bau = null;
const FARBEN = [...FERTIG].filter(s => s.art === 'fertig'), FX = [['', 'Ohne'], ['f', 'Flüstern'], ['h', 'Nachhall'], ['r', 'Funkgerät'], ['b', 'Roboter']], LEER = { hoehe: 0, tempo: 1, klang: 0, laut: 0, fx: '' };
const WOERTER = ['Frau', 'Mann', 'Kind', 'jung', 'älter', 'tief', 'hell', 'warm', 'rau', 'ruhig', 'lebhaft', 'streng', 'freundlich', 'erzählend', 'wie im Radio', 'langsam', 'schnell', 'flüsternd', 'Riese', 'Kobold', 'Geist'];
/* s: eine Stimme zum Anpassen, sonst beginnt eine neue */
export function baue(s) {
  bau = s ? { alt: s.angelegt ? s : null, art: s.art === 'eigen' ? 'eigen' : 'bau', id: s.id, name: s.angelegt ? s.name : '', text: '', variante: 0, fertig: true, grund: s.grund || (s.art === 'fertig' ? s.id : 'M5'), zweite: s.zweite || null, anteil: s.anteil || 0, reg: { ...LEER, ...s.reg }, von: s } : { art: 'bau', name: '', text: '', variante: 0, fertig: erweitert(), grund: 'F1', zweite: null, anteil: 0, reg: { ...LEER } }; location.hash = 'bauen'; if (!$('#bauen').hidden) zeigeBauen();
}
const ist = () => bau.art === 'eigen' ? { ...bau.von, reg: bau.reg } : { id: 'bau', art: 'bau', name: bau.name, grund: bau.grund, zweite: bau.zweite, anteil: bau.anteil, reg: bau.reg };
const werk = () => { const t = bau.zweite && bau.anteil ? `${100 - bau.anteil} % ${stimme(bau.grund).name}, ${bau.anteil} % ${stimme(bau.zweite).name}` : stimme(bau.grund).name; return bau.art === 'eigen' ? 'Geklonte Stimme' : `${hoehenWort(grundtonVon(ist()), bau.grund[0] === 'M' ? 'm' : 'w')} aus ${t}`; };
function stand() { if (!bau || $('#bauen').hidden) return; const s = ist(); setze($('#baukopf'), bau.von ? bau.von.name + (bau.alt ? '' : ' anpassen') : bau.fertig ? bau.name || 'Neue Stimme' : 'Beschreibe die Stimme'); setze($('#bauneben'), bau.fertig ? werk() + '.' : 'Wortlaut baut sie aus den fertigen Stimmen. Du kannst dabei nichts falsch machen.'); $('#bauen .stimmbild').hidden = !bau.fertig; if (bau.fertig) maleStimmbild($('#baubild'), bildVon(s), css('--akzent')); }
const hoerBau = () => hoer('bau', PROBE, fuerMotor(ist()), { sag: t => t ? setze($('#bauneben'), t) : stand() });
let uhrwerk; const gleichHoeren = () => { clearTimeout(uhrwerk); uhrwerk = setTimeout(() => { if (bau && !$('#bauen').hidden && !kern.fehlend[bau.art === 'eigen' ? 'eigen' : 'fertig']) { if (spieler.an) spieler.halt(); hoerBau(); } }, 450); };
function erfinde(neu) { bau.variante = neu ? 0 : bau.variante + 1; Object.assign(bau, beschreibe(bau.text || 'Erzähler', bau.variante), { fertig: true, beschrieben: bau.text }); bau.reg = { ...LEER, ...bau.reg }; bau.von = null; zeigeBauen(); hoerBau(); }

export function zeigeBauen() {
  if (!bau) { baue(null); return; } const i = $('#bauinhalt'), f = $('#baufuss'), r = bau.reg, teile = []; kern.sag = null;
  if (bau.art === 'bau' && !bau.von) {
    const d = el('div', 'feld'), l = el('label', '', 'Wie soll sie klingen?'), t = el('textarea'); l.htmlFor = t.id = 'bautext'; t.rows = 2; t.placeholder = 'Ältere Frau, warm und ruhig, liest ein Märchen vor'; t.value = bau.text; const w = el('div', 'wolke'); t.oninput = () => { bau.text = t.value; wachse(t); knoepfe(); }; d.append(l, t); requestAnimationFrame(() => wachse(t));
    for (const x of WOERTER) { const b = el('button', '', x); b.type = 'button'; const an = () => new RegExp('(^|[ ,])' + x + '($|[ ,])', 'i').test(bau.text); b.setAttribute('aria-pressed', an()); b.onclick = () => { bau.text = an() ? bau.text.split(/\s*,\s*/).filter(y => y.toLowerCase() !== x.toLowerCase()).join(', ') : (bau.text.trim() ? bau.text.trim().replace(/,$/, '') + ', ' : '') + x; t.value = bau.text; b.setAttribute('aria-pressed', an()); wachse(t); knoepfe(); }; w.append(b); } teile.push(d); if (!bau.beschrieben) teile.push(w);
  }
  const zug = (name, min, max, schritt, k, sag) => regler({ name, min, max, schritt, wert: r[k], sag, norm: LEER[k], nach: v => { r[k] = v; stand(); gleichHoeren(); } }), vz = v => (v > 0 ? '+' : '') + komma(v);
  if (erweitert() || bau.von) {
    if (bau.art === 'bau') {
      const namen = FARBEN.map(s => [s.id, s.name + ', ' + s.wie]), m = regler({ name: 'Mischung', min: 0, max: 50, schritt: 5, wert: bau.anteil, sag: v => v ? v + ' % ' + stimme(bau.zweite).name : 'keine', nach: v => { bau.anteil = v; stand(); gleichHoeren(); } }); m.hidden = !bau.zweite;
      teile.push(auswahl({ name: 'Grundstimme', werte: namen, wert: bau.grund, nach: v => { bau.grund = v; stand(); gleichHoeren(); } }), auswahl({ name: 'Gemischt mit', werte: [['', 'Niemand'], ...namen], wert: bau.zweite || '', nach: v => { bau.zweite = v || null; bau.anteil = v ? bau.anteil || 35 : 0; m.hidden = !v; if (v) m.setze(bau.anteil); stand(); gleichHoeren(); } }), m);
    }
    teile.push(zug('Höhe', -7, 7, .5, 'hoehe', v => v ? vz(v) + (Math.abs(v) === 1 ? ' Halbton' : ' Halbtöne') : 'Normal'), zug('Tempo', .7, 1.35, .01, 'tempo', v => v === 1 ? 'Normal' : komma(v, 2) + '-fach'), zug('Klang', -1, 1, .05, 'klang', v => v < -.6 ? 'sehr dunkel' : v < -.1 ? 'dunkel' : v <= .1 ? 'neutral' : v <= .6 ? 'hell' : 'sehr hell'), zug('Lautstärke', -6, 3, .5, 'laut', v => v ? vz(v) + ' dB' : 'Normal'));
    if (bau.art === 'eigen') teile.push(regler({ name: 'Ausdruck', min: .1, max: .8, schritt: .05, wert: r.ausdruck || .3, sag: v => v <= .2 ? 'gleichmäßig' : v <= .4 ? 'ausgewogen' : v <= .6 ? 'lebhaft' : 'sehr lebhaft, manchmal undeutlich', nach: v => { r.ausdruck = v; gleichHoeren(); } }));
    teile.push(auswahl({ name: 'Effekt', werte: FX, wert: r.fx || '', nach: v => { r.fx = v; stand(); gleichHoeren(); } }));
  }
  let feld = null; if (bau.fertig) { const d = el('div', 'feld'), l = el('label', '', 'Name'), n = el('input'), hin = el('p', 'hin', 'Gib der Stimme einen Namen.'); hin.hidden = true; n.type = 'text'; n.maxLength = 40; n.autocomplete = 'off'; l.htmlFor = n.id = 'bauname'; n.value = bau.name; n.placeholder = bau.von && !bau.alt ? bau.von.name + ' 2' : ''; n.oninput = () => { bau.name = n.value; d.classList.remove('falsch'); hin.hidden = true; }; d.append(l, n, hin); teile.push(d); feld = { d, n, hin }; }
  /* Nach dem Bauen zählt der Name, die Regler kommen danach */
  if (feld && bau.beschrieben) teile.splice(1, 0, teile.pop());
  if (bau.alt) teile.push(knopf('Stimme löschen', async () => { if (await loesche(bau.alt)) { bau = null; location.hash = 'stimmen'; } }));
  i.replaceChildren(...teile);
  const sichere = async () => {
    const name = bau.name.trim() || feld.n.placeholder; if (!name) { feld.d.classList.add('falsch'); feld.hin.hidden = false; feld.n.focus(); return; } const s = bau.alt || { id: 'b' + Date.now().toString(36), angelegt: Date.now() };
    Object.assign(s, bau.art === 'eigen' ? { name, reg: { ...r } } : { name, art: 'bau', grund: bau.grund, zweite: bau.zweite, anteil: bau.anteil, reg: { ...r }, g: bau.grund[0] === 'M' ? 'm' : 'w', wie: (bau.beschrieben || (bau.alt ? s.wie : '') || werk()).slice(0, 80) });
    try { await lager.lege('stimmen', s); } catch { melde('Die Stimme ließ sich nicht speichern.'); return; } if (!bau.alt) { kern.eigene.unshift(s); if (kern.waehlt) kern.waehlt.jetzt = s.id; } halt(); bau = null; gruppe = 'alle'; geaendert(true); location.hash = 'stimmen';
  };
  function knoepfe() { const neu = bau.art === 'bau' && !bau.von && bau.text.trim() && bau.text !== bau.beschrieben; f.replaceChildren(...(!bau.fertig || neu ? [knopf('Stimme bauen', () => erfinde(true), 'wichtig')] : bau.art === 'bau' && bau.beschrieben ? [knopf('Andere Variante', () => erfinde(false)), knopf('Stimme sichern', sichere, 'wichtig')] : [knopf('Stimme sichern', sichere, 'wichtig')])); const b = f.querySelector('.wichtig'); if (!bau.fertig) b.disabled = !bau.text.trim(); f.classList.toggle('eins', f.children.length === 1); }
  knoepfe(); stand(); requestAnimationFrame(stand); zeigeHoerer();
}
export const baueNicht = () => { if (bau) { clearTimeout(uhrwerk); } };
export function stimmenAn() { $('#baustart').onclick = () => baue(null); $('#bauhoer').onclick = hoerBau; new ResizeObserver(stand).observe($('#baubild')); }
