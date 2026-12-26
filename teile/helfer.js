/* Kleine Helfer, die jede Seite braucht */
import { wav } from '../motor/klang.js?v=20261226-235519';
import { istQwen } from '../motor/stimmen.js?v=20261226-235519';
import { alsMp3, istApfel } from './motoren.js?v=20261226-235519';

export const RATE = 44100, $ = s => document.querySelector(s), el = (t, k, x) => { const e = document.createElement(t); if (k) e.className = k; if (x !== undefined) e.textContent = x; return e; };
export const komma = (n, s = 1) => n.toLocaleString('de-DE', { maximumFractionDigits: s }), mb = b => Math.max(1, Math.round(b / 1e6)), gross = b => b >= 995e6 ? komma(b / 1e9, 2) + ' GB' : mb(b) + ' MB';
export const uhr = s => { s = Math.max(0, Math.round(s)); return (s >= 3600 ? Math.floor(s / 3600) + ':' + String(Math.floor(s / 60) % 60).padStart(2, '0') : Math.floor(s / 60)) + ':' + String(s % 60).padStart(2, '0'); };
export const zahl = (n, eins, viele) => n + ' ' + (n === 1 ? eins : viele);
export const lang = s => s < 1.5 ? '1 Sekunde' : s < 90 ? Math.round(s) + ' Sekunden' : s < 600 ? uhr(s) + ' Minuten' : Math.round(s / 60) + ' Minuten';
export const reihe = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' und ' + a.at(-1);
export const css = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
export const setze = (e, t) => { if (e.textContent !== t) e.textContent = t; };
export const knopf = (t, tu, art = 'neben') => { const b = el('button', art, t); b.type = 'button'; b.onclick = () => tu(b); return b; };
let meldeUhr; export function melde(t) { const m = $('#meldung'); m.textContent = t; m.hidden = false; const offen = [...document.querySelectorAll('dialog[open]')].at(-1); (offen || document.body).append(m); clearTimeout(meldeUhr); meldeUhr = setTimeout(() => m.hidden = true, 6000); }
export function frage({ text, mehr = '', ja = 'Löschen', nein = 'Abbrechen', feld, lang: vieles, art = 'text', max = 60 }) {
  const d = $('#frage'), f = $('#fragefeld'), l = $('#fragelang'), hier = vieles === undefined ? f : l; $('#fragetext').textContent = text; $('#fragemehr').textContent = mehr; $('#fragemehr').hidden = !mehr; $('#frageja').textContent = ja; d.querySelector('[value=nein]').textContent = nein; d.querySelector('.blattfuss').classList.toggle('eins', ja.length + nein.length > 24); f.hidden = feld === undefined; l.hidden = vieles === undefined; f.inputMode = art; f.autocapitalize = art === 'url' ? 'off' : 'sentences'; f.maxLength = max; f.value = feld || ''; l.value = vieles || ''; d.returnValue = ''; d.showModal(); if (!hier.hidden) { hier.focus(); if (hier === f) f.select(); }
  return new Promise(r => d.addEventListener('close', () => r({ wahl: d.returnValue, feld: hier.value.trim() }), { once: true }));
}
/* Bildschirm an lassen, solange etwas läuft */
let sperre = null, wollen = 0; async function halteWach() { try { sperre ||= await navigator.wakeLock?.request('screen'); sperre?.addEventListener('release', () => { sperre = null; }); if (!wollen) { await sperre?.release(); sperre = null; } } catch { sperre = null; } }
export async function wach(an) { wollen = Math.max(0, wollen + (an ? 1 : -1)); if (wollen) halteWach(); else { try { await sperre?.release(); } catch {} sperre = null; } }
document.addEventListener('visibilitychange', () => { if (!document.hidden && wollen) halteWach(); });
export const dateiname = t => t.normalize('NFC').replace(/[^\p{L}\p{N} ._-]+/gu, ' ').replace(/ +/g, ' ').trim().slice(0, 60).replace(/[. ]+$/, '').trim() || 'Wortlaut';
/* Aus Fehlern werden Sätze */
export function deute(e) {
  const t = String(e.message || e); console.error(e);
  if (e.name === 'Satz') return { kopf: e.kopf, text: t };
  if (e.name === 'QuotaExceededError') return { kopf: 'Kein Platz mehr', text: 'Der Browser darf nichts mehr speichern. Lösche alte Aufnahmen oder Stücke und versuch es nochmal.' };
  if (e.name === 'VorbildFehler') return navigator.onLine === false ? { kopf: 'Kein Internet', text: 'Diese Stimme wird beim ersten Mal kurz geladen. Verbinde dich und versuch es nochmal.' } : { kopf: 'Stimme nicht erreichbar', text: 'Das Hörbucharchiv, aus dem diese Stimme kommt, antwortet gerade nicht. Versuch es gleich nochmal oder nimm eine andere Stimme.' };
  if (e.name === 'NetzFehler' || /fetch|network|Load failed/i.test(t)) return navigator.onLine === false ? { kopf: 'Kein Internet', text: 'Das Sprachmodell muss einmal geladen werden. Verbinde dich und versuch es nochmal.' } : { kopf: 'Laden klappt nicht', text: 'Der Server mit den Sprachmodellen antwortet gerade nicht. Versuch es in ein paar Minuten nochmal.' };
  if (/memory|allocat|RangeError|OOM|abort/i.test(e.name + t)) return { kopf: 'Zu wenig Speicher', text: istQwen() ? 'Schließ andere Tabs und Apps. Hilft das nicht, nimm ein kleineres Sprachmodell. Du findest es in den Einstellungen, beim Zahnrad oben rechts.' : 'Schließ andere Tabs und Apps und versuch es nochmal.' };
  if (e.name === 'StartFehler' || e.name === 'ArbeiterFehler') return { kopf: istQwen() ? 'Qwen startet gerade nicht' : 'Das Sprachmodell startet nicht', text: 'Schließ Wortlaut ganz und öffne es neu. Was schon geladen ist, bleibt liegen.' + (istQwen() ? ' Klappt es dann nicht, nimm in den Einstellungen beim Zahnrad „Ausgewogen“.' : '') + ' (' + t.slice(0, 120) + ')' };
  return { kopf: 'Das ging schief', text: 'Versuch es nochmal. Hilft das nicht, lade die Seite neu. (' + t.slice(0, 120) + ')' };
}
/* Ein Fehler, der schon in verständlichen Worten sagt, was los ist */
export class Satz extends Error { constructor(kopf, text) { super(text); this.name = 'Satz'; this.kopf = kopf; } }
/* Eine Datei übergeben: auf iPhone und iPad über Teilen, sonst als Download */
export async function uebergib(blob, name) {
  const datei = new File([blob], name, { type: blob.type });
  if (istApfel && navigator.canShare?.({ files: [datei] })) { try { await navigator.share({ files: [datei] }); return true; } catch (e) { if (e.name === 'AbortError') return true; if (e.name === 'NotAllowedError') return false; } }
  const a = el('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 120000); return true;
}
export async function sichern(art, x, name, knopf, fertig) {
  const alt = knopf.textContent; try {
    const blob = art === 'wav' ? new Blob([wav(x, RATE)], { type: 'audio/wav' }) : await (fertig || (knopf.textContent = 'Moment', alsMp3(x, RATE, name))); knopf.textContent = alt;
    if (!await uebergib(blob, dateiname(name) + '.' + art)) melde('Tippe nochmal, dann ist die Datei bereit.');
  } catch (e) { console.error(e); knopf.textContent = alt; melde('Die Datei ließ sich nicht erstellen.'); }
}
/* Datei aussuchen lassen */
export const waehleDatei = accept => new Promise(r => { const f = $('#datei'); f.accept = accept; f.value = ''; f.onchange = () => r(f.files[0] || null); f.click(); });
/* Textfeld so hoch wie sein Text */
export const wachse = t => { t.style.height = 'auto'; t.style.height = Math.min(320, t.scrollHeight + 3) + 'px'; };
/* Regler mit Beschriftung: { name, min, max, schritt, wert, sag(v), nach(v) } */
export function regler({ name, min, max, schritt, wert, sag, nach, norm = min < 0 ? 0 : min }) {
  const id = 'r' + Math.random().toString(36).slice(2, 8), d = el('div', 'regler'), l = el('label', '', name), o = el('output'), i = el('input'); l.htmlFor = i.id = id; i.type = 'range'; i.min = min; i.max = max; i.step = schritt; i.value = wert; const zeig = () => { const v = Number(i.value); o.textContent = sag(v); i.setAttribute('aria-valuetext', sag(v)); const p = (v - min) / (max - min) * 100, n = (norm - min) / (max - min) * 100; i.style.setProperty('--a', Math.min(p, n) + '%'); i.style.setProperty('--w', Math.max(p, n) + '%'); }; zeig(); i.oninput = () => { zeig(); nach(Number(i.value)); }; d.append(l, o, i); d.setze = v => { i.value = v; zeig(); }; return d;
}
export function auswahl({ name, werte, wert, nach }) { const id = 'a' + Math.random().toString(36).slice(2, 8), d = el('div', 'feld'), l = el('label', '', name), s = el('select'); l.htmlFor = s.id = id; for (const [k, t] of werte) { const o = el('option', '', t); o.value = k; s.append(o); } s.value = wert; s.onchange = () => nach(s.value); d.append(l, s); d.setze = v => { s.value = v; }; return d; }
export function haken({ text, an, nach }) { const l = el('label', 'haken'), b = el('input'); b.type = 'checkbox'; b.checked = an; b.onchange = () => nach(b.checked); l.append(b, el('span', '', text)); return l; }
