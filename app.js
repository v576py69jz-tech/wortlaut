/* Wortlaut: Start, Menü und Modus. Jede Seite hat ihre eigene Datei in teile/, gerechnet wird in motor/. */
import { schluessel, wegMit, alle } from './teile/lager.js?v=20261227-123423';
import { z, kern, spieler, merken, pruefeModelle } from './teile/kern.js?v=20261227-123423';
import { belegt, istApfel } from './teile/motoren.js?v=20261227-123423';
import { $, frage } from './teile/helfer.js?v=20261227-123423';
import { abgestuerzt, kenneVorbilder } from './teile/vorbild.js?v=20261227-123423';
import { blattAn, oeffneBlatt } from './teile/blatt.js?v=20261227-123423';
import { einstellungenAn, wechsle } from './teile/einstellungen.js?v=20261227-123423';
import { sprechenAn, zeigeSprechen, planen, geaendert, neueAufnahme, maleWelle, spricht } from './teile/sprechen.js?v=20261227-123423';
import { stimmenAn, zeigeStimmen, zeigeBauen, baueNicht, stimmenZu } from './teile/stimmseite.js?v=20261227-123423';
import { zeigeKlon, klonVerlassen, klonNeu, klonRechnet } from './teile/klonen.js?v=20261227-123423';
import { aufnahmenAn, zeigeAufnahmen } from './teile/aufnahmen.js?v=20261227-123423';
import { stueckeAn, zeigeStuecke, zeigeStueck, stueckVerlassen, maleStueck } from './teile/stuecke.js?v=20261227-123423';
import { sicherungAn } from './teile/sicherung.js?v=20261227-123423';
import { leisteAn, maleLeiste } from './teile/leiste.js?v=20261227-123423';

const SEITEN = { sprechen: 'sprechen', stuecke: 'stuecke', stueck: 'stuecke', stimmen: 'stimmen', bauen: 'stimmen', klonen: 'stimmen', aufnahmen: 'aufnahmen' };
/* Seiten, auf denen Auto und Erweitert etwas bewirken */
const MODUS = ['sprechen', 'stueck']; let vorher = null;
function geh() {
  const [name, ...rest] = location.hash.slice(1).split('-'), s = SEITEN[name] ? name : 'sprechen', id = rest.join('-'); for (const x in SEITEN) $('#' + x).hidden = x !== s;
  /* Gelb ist immer genau das, wo man gerade ist: unten der Bereich, bei den Stimmen dazu oben die Seite. Auto und Erweitert stehen nur dort, wo sie etwas ändern. */
  const hier = (l, wo) => { for (const a of document.querySelectorAll(l + ' a')) a.hash === '#' + wo ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'); }; hier('#leiste', SEITEN[s]); hier('#bereiche', s); requestAnimationFrame(maleLeiste);
  $('#bereiche').hidden = SEITEN[s] !== 'stimmen'; $('#modus').hidden = !MODUS.includes(s); $('#rad').hidden = s === 'stueck'; $('#app').classList.toggle('ohnemodus', !MODUS.includes(s));
  /* Wer beim Aussuchen einer Stimme woanders hingeht, hat sich nicht entschieden */
  if (SEITEN[s] !== 'stimmen') kern.waehlt = null; if (vorher === 'klonen' && s !== 'klonen') klonVerlassen(); if (vorher === 'bauen' && s !== 'bauen') { baueNicht(); if (kern.quelle === 'bau') spieler.halt(); } if (vorher === 'stueck') stueckVerlassen(); if (vorher === 'stimmen' && s !== 'stimmen') stimmenZu(); kern.sag = null; if (s === 'klonen' && vorher !== 'klonen') klonNeu(); vorher = s;
  if (s === 'sprechen') zeigeSprechen(); if (s === 'stuecke') zeigeStuecke(); if (s === 'stueck') zeigeStueck(id); if (s === 'stimmen') zeigeStimmen(); if (s === 'bauen') zeigeBauen(); if (s === 'klonen') { pruefeModelle().then(zeigeKlon); zeigeKlon(); } if (s === 'aufnahmen') zeigeAufnahmen();
}
function setzeModus(m, zeigen = true) { z.modus = m; document.body.dataset.modus = m; for (const b of document.querySelectorAll('[data-modus]')) if (b !== document.body) b.setAttribute('aria-checked', b.dataset.modus === m); if (!zeigen) return; merken(); planen(); geh(); }

function an() {
  for (const b of document.querySelectorAll('#modus button')) b.onclick = () => setzeModus(b.dataset.modus); $('#modus').onkeydown = e => { if (['ArrowLeft', 'ArrowRight'].includes(e.key)) { const n = z.modus === 'auto' ? 'erweitert' : 'auto'; setzeModus(n); $(`#modus [data-modus=${n}]`).focus(); } };
  $('#fein').onclick = () => oeffneBlatt({ e: z.e, nach: () => geaendert(true) }); neueAufnahme(() => { if (!$('#aufnahmen').hidden) zeigeAufnahmen(); }); addEventListener('hashchange', geh); document.addEventListener('touchstart', () => {}, { passive: true });
  for (const d of document.querySelectorAll('dialog')) d.addEventListener('click', e => { if (e.target === d) d.close(''); });
  /* Tastatur auf dem Handy: Das Textfeld bekommt den ganzen Platz darüber */
  const t = $('#text'), vv = window.visualViewport, app = $('#app'), passe = () => { if (!vv) return; const tippt = document.activeElement === t && innerWidth < 820 && (vv.height < innerHeight - 120 || vv.height < 520); const ruhe = navigator.standalone && vv.height > innerHeight - 2; ruhe ? app.style.removeProperty('--hoehe') : app.style.setProperty('--hoehe', vv.height + 'px'); app.style.top = ruhe ? '' : vv.offsetTop + 'px'; app.classList.toggle('tippt', tippt); };
  vv?.addEventListener('resize', passe); vv?.addEventListener('scroll', passe); t.addEventListener('focus', () => setTimeout(passe, 60)); t.addEventListener('blur', () => setTimeout(passe, 60)); const neu = () => { maleWelle(); maleStueck(); if (!$('#stimmen').hidden) zeigeStimmen(); if (!$('#bauen').hidden) zeigeBauen(); if (!$('#aufnahmen').hidden) zeigeAufnahmen(); }; matchMedia('(prefers-color-scheme:dark)').addEventListener?.('change', neu); addEventListener('farbe', neu); document.fonts?.ready.then(maleWelle);
}
/* Töne von Stücken, die es nicht mehr gibt (Löschen wurde unterbrochen), belegen nur Platz */
async function raeumeAuf() { try { const da = new Set((await alle('stuecke')).map(s => s.id)), weg = k => k.includes(':') && !da.has(k.split(':')[0]); for (const l of ['zeilen', 'toene']) { const k = (await schluessel(l, 's')).filter(weg); if (k.length) await wegMit(l, k); } } catch {} }
/* Der Dienst im Hintergrund macht die Seite offline nutzbar und schaltet mehrere Rechenkerne frei. Dafür lädt sie beim allerersten Besuch einmal neu. */
async function dienst() {
  if (!('serviceWorker' in navigator) || !isSecureContext) return;
  try { await navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }); await navigator.serviceWorker.ready; let schon = 1; try { schon = sessionStorage.getItem('isoliert'); sessionStorage.setItem('isoliert', '1'); } catch {} if (!crossOriginIsolated && !schon && !spricht() && !belegt() && document.activeElement !== $('#text') && !klonRechnet() && !document.querySelector('dialog[open]')) location.reload(); } catch (e) { console.warn('Kein Hintergrunddienst', e); }
}

if (!window.zuAlt) {
  setzeModus(z.modus, false); an(); sprechenAn(); blattAn(); stimmenAn(); aufnahmenAn(); stueckeAn(); sicherungAn(); einstellungenAn(); leisteAn(); kern.eigene = await alle('stimmen').catch(() => []); await Promise.all([pruefeModelle(), kenneVorbilder()]); planen(); geh(); document.body.dataset.bereit = '1'; dienst(); raeumeAuf();
  const wobei = z.modell === 'qwen' && abgestuerzt(); if (wobei && (await frage({ text: 'Qwen war hier zu viel', mehr: `Safari hat Wortlaut beendet, und zwar ${wobei}. Das kleinere Modell „Ausgewogen“ braucht viel weniger Speicher.`.replace('Safari', istApfel ? 'Safari' : 'Der Browser'), ja: 'Kleineres Modell nehmen', nein: 'Nochmal mit Qwen' })).wahl === 'ja') wechsle('mittel');
}
