/* Feineinstellung (nur im Modus Erweitert): gilt für den Text oder für das geöffnete Stück */
import * as lager from './lager.js?v=20261226-144915';
import { belegt, wegwerfen } from '../motor/laden.js?v=20261226-144915';
import { z, kern, merken, pruefeModelle } from './kern.js?v=20261226-144915';
import { $, el, komma, mb, frage } from './helfer.js?v=20261226-144915';

export const SPRACHEN = { de: 'Deutsch', en: 'Englisch', fr: 'Französisch', es: 'Spanisch', it: 'Italienisch', pt: 'Portugiesisch', nl: 'Niederländisch', pl: 'Polnisch', cs: 'Tschechisch', da: 'Dänisch', sv: 'Schwedisch', fi: 'Finnisch', et: 'Estnisch', lv: 'Lettisch', lt: 'Litauisch', hu: 'Ungarisch', ro: 'Rumänisch', bg: 'Bulgarisch', hr: 'Kroatisch', sl: 'Slowenisch', sk: 'Slowakisch', el: 'Griechisch', tr: 'Türkisch', ru: 'Russisch', uk: 'Ukrainisch', ar: 'Arabisch', hi: 'Hindi', id: 'Indonesisch', vi: 'Vietnamesisch', ja: 'Japanisch', ko: 'Koreanisch' };
const sek = v => v ? komma(v, 2) + ' Sekunden' : 'keine', REGLER = { tempo: v => v === 1 ? 'Normal' : komma(v, 2) + '-fach', pauseSatz: sek, pauseWechsel: sek, pauseAbsatz: sek };
let ziel = null;
function fuelle() {
  const { e, stueck } = ziel; for (const k in REGLER) { const r = $('#' + k), v = e[k] ?? .45; r.value = v; $('#' + k + 'W').textContent = REGLER[k](v); r.style.setProperty('--w', (v - r.min) / (r.max - r.min) * 100 + '%'); r.setAttribute('aria-valuetext', REGLER[k](v)); }
  for (const r of document.querySelectorAll('[name=qualitaet]')) r.checked = r.value === e.qualitaet; $('#sprache').value = e.sprache; $('#aussprache').value = z.e.aussprache; $('#gleich').checked = !!e.gleich; $('#ansagen').checked = !!stueck?.ansagen; $('#ansagenfeld').hidden = $('#wechselfeld').hidden = !stueck; $('#gleichfeld').hidden = !!stueck; $('#sprachhinweis').hidden = ['de', 'auto'].includes(e.sprache) || !kern.eigene.some(s => s.art === 'eigen');
}
/* ziel: { e, stueck, nach() } */
export function oeffneBlatt(neu) { ziel = neu; fuelle(); $('#blatt').showModal(); $('#blatt form').scrollTop = 0; }
export function blattAn() {
  const s = $('#sprache'), auto = el('option', '', 'Automatisch erkennen'); auto.value = 'auto'; s.append(auto); for (const k in SPRACHEN) { const o = el('option', '', SPRACHEN[k]); o.value = k; s.append(o); }
  for (const k in REGLER) $('#' + k).oninput = ev => { ziel.e[k] = Number(ev.target.value); fuelle(); }; for (const r of document.querySelectorAll('[name=qualitaet]')) r.onchange = () => { ziel.e.qualitaet = r.value; };
  s.onchange = () => { ziel.e.sprache = s.value; fuelle(); }; $('#aussprache').oninput = ev => { z.e.aussprache = ev.target.value; if (ziel.stueck) ziel.e.aussprache = ev.target.value; }; $('#gleich').onchange = ev => { ziel.e.gleich = ev.target.checked; }; $('#ansagen').onchange = ev => { ziel.stueck.ansagen = ev.target.checked; };
  $('#zurueck').onclick = () => { for (const k in ziel.e) if (!(k in lager.VORGABE)) delete ziel.e[k]; Object.assign(ziel.e, lager.VORGABE, { aussprache: z.e.aussprache }); if (ziel.stueck) ziel.stueck.ansagen = false; fuelle(); }; $('#blatt').addEventListener('close', () => { merken(); ziel?.nach(); ziel = null; });
  $('#modellweg').onclick = async () => { if ((await frage({ text: 'Sprachmodelle löschen?', mehr: 'Beim nächsten Mal werden sie neu geladen. Deine Stimmen und Aufnahmen bleiben.' })).wahl === 'ja') { await wegwerfen(); await pruefeModelle(); zeigePlatz(); } };
}
async function zeigePlatz() { let b = 0, g = 0; try { b = await belegt(); g = (await navigator.storage?.estimate?.())?.usage || 0; } catch {} $('#platz').textContent = b ? mb(b) + ' MB Sprachmodelle' + (g > b + 1e6 ? ', ' + mb(g - b) + ' MB Aufnahmen, Stücke und Programm' : '') + '.' : 'Noch keine Sprachmodelle geladen.'; $('#modellweg').hidden = !b; }
export function oeffneGeraet() { zeigePlatz(); $('#geraet').showModal(); }
