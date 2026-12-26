/* Das Zahnrad: Farbwelt, hell oder dunkel, Sprachmodell nach Aufwand, Speicher und Sicherung */
import { belegt, wegwerfen } from '../motor/laden.js?v=20261227-000116';
import { stelleModell } from '../motor/stimmen.js?v=20261227-000116';
import { beende } from './motoren.js?v=20261227-000116';
import { vertoner } from './vertoner.js?v=20261227-000116';
import { z, kern, merken, pruefeModelle } from './kern.js?v=20261227-000116';
import { $, el, gross, frage, css } from './helfer.js?v=20261227-000116';

/* Die Farbwerte selbst stehen in stil.css. Jede Kachel trägt ihre Farbwelt und zeigt sie dadurch von allein. */
const FARBEN = [['petrol', 'Petrol & Messing'], ['loden', 'Loden & Camel'], ['marine', 'Marine & Silber'], ['bordeaux', 'Bordeaux & Rosé'], ['anthrazit', 'Anthrazit & Kupfer'], ['espresso', 'Espresso & Eisblau']], LICHT = [['', 'Automatisch'], ['hell', 'Hell'], ['dunkel', 'Dunkel']];
export function stelleFarbe() {
  const d = document.documentElement.dataset; if (!FARBEN.some(f => f[0] === z.farbe)) z.farbe = 'petrol'; d.farbe = z.farbe; if (z.licht) d.licht = z.licht; else delete d.licht;
  document.querySelector('meta[name=theme-color]').content = css('--dunkel2'); dispatchEvent(new Event('farbe'));
}

/* Drei Stufen, zwei Modelle: „Schnell“ und „Ausgewogen“ teilen sich das kleine, „Schnell“ rechnet darin gröber */
const STUFEN = {
  schnell: { name: 'Schnell', modell: 'leicht', guete: 'schnell', text: 'Zum Ausprobieren und für sehr lange Texte. Klingt einfacher.' },
  mittel: { name: 'Ausgewogen', modell: 'leicht', guete: '', text: 'Rechnet genauer, klingt runder. Läuft auch auf älteren Geräten.' },
  beste: { name: 'Beste Stimmen', modell: 'qwen', guete: '', text: 'Qwen3-TTS. Klingt wie ein Hörbuch und klont am genauesten. Braucht ein neueres Gerät, mehr Zeit und mehr Akku.' }
};
const stufe = () => z.modell === 'qwen' ? 'beste' : z.guete === 'schnell' ? 'schnell' : 'mittel';
/* Bei einem Wechsel wird alles neu geplant, gespeicherte Aufnahmen bleiben */
export function wechsle(s) { if (stufe() === s) return; const { modell, guete } = STUFEN[s]; vertoner.halt(); if (z.modell !== modell) beende(); z.modell = modell; z.guete = guete; stelleModell(modell); merken(); dispatchEvent(new Event('eingelesen')); dispatchEvent(new Event('hashchange')); }

/* Eine Reihe zum Auswählen, auch mit den Pfeiltasten */
function gruppe(kasten, liste, jetzt, baue, nimm) {
  const alle = liste.map(([k, ...rest]) => { const b = el('button'); b.type = 'button'; b.dataset.k = k; b.setAttribute('role', 'radio'); b.setAttribute('aria-checked', k === jetzt); b.tabIndex = k === jetzt ? 0 : -1; baue(b, k, ...rest); b.onclick = () => { for (const x of alle) { x.setAttribute('aria-checked', x === b); x.tabIndex = x === b ? 0 : -1; } nimm(k); }; return b; });
  kasten.onkeydown = e => { const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]; if (!d) return; e.preventDefault(); const b = alle[(alle.indexOf(document.activeElement) + d + alle.length) % alle.length]; b.focus(); b.click(); }; kasten.replaceChildren(...alle);
}
function zeige() {
  gruppe($('#farben'), FARBEN, z.farbe, (b, k, name) => { b.dataset.farbe = k; b.append(el('span', 'muster', 'W'), el('span', '', name)); }, k => { z.farbe = k; merken(); stelleFarbe(); });
  gruppe($('#licht'), LICHT, z.licht, (b, k, name) => { b.textContent = name; }, k => { z.licht = k; merken(); stelleFarbe(); });
  gruppe($('#modell'), Object.entries(STUFEN).map(([k, s]) => [k, s]), stufe(), (b, k, s) => { const fehlt = kern.fehlend[s.modell === 'qwen' ? 'qwen' : 'fertig']; b.append(el('b', '', s.name), el('span', 'mass', fehlt > 2e6 ? 'lädt ' + gross(fehlt) : 'ist geladen'), el('span', '', s.text)); }, k => { wechsle(k); });
  $('#modelltext').textContent = 'Schnell und Ausgewogen benutzen dasselbe kleine Modell. Geklonte Stimmen brauchen dafür noch einmal 165 MB und sprechen dort nur Deutsch.';
}
async function zeigePlatz() { let b = 0, g = 0; try { b = await belegt(); g = (await navigator.storage?.estimate?.())?.usage || 0; } catch {} $('#platz').textContent = b ? gross(b) + ' Sprachmodelle' + (g > b + 1e6 ? ', ' + gross(g - b) + ' Aufnahmen, Stücke und Programm' : '') + '.' : 'Noch keine Sprachmodelle geladen.'; $('#modellweg').hidden = !b; }
export function einstellungenAn() {
  stelleFarbe(); $('#rad').onclick = async () => { zeige(); zeigePlatz(); const d = $('#einstell'); d.showModal(); d.querySelector('.blattmitte').scrollTop = 0; await pruefeModelle(); if (d.open) zeige(); };
  $('#modellweg').onclick = async () => { if ((await frage({ text: 'Sprachmodelle löschen?', mehr: 'Beim nächsten Mal werden sie neu geladen. Deine Stimmen und Aufnahmen bleiben.' })).wahl === 'ja') { await wegwerfen(); await pruefeModelle(); zeigePlatz(); zeige(); } };
}
