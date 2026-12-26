/* Sorgt dafür, dass der Motor alles über eine Stimme weiß, bevor er mit ihr spricht.
   Qwen ahmt nach und braucht je Stimme ein kurzes Vorbild. Bei geklonten Stimmen ist das die Aufnahme selbst.
   Bei fertigen und gebauten spricht das leichte Modell einmal ein paar Sätze, die danach im Browser liegen bleiben. */
import { vorbildMotor } from '../motor/stimmen.js?v=20261226-201940';
import { umrechnen, zuFloat, zu16 } from '../motor/klang.js?v=20261226-201940';
import { PAKETE, fehlt, groesse, qFehlt } from '../motor/laden.js?v=20261226-201940';
import * as lager from './lager.js?v=20261226-201940';
import { sicher, auftrag, platzFuer, qwenPaket, geladen } from './motoren.js?v=20261226-201940';
import { melde as meldeText } from './helfer.js?v=20261226-201940';

export const VORBILDTEXT = 'Guten Tag. Ich lese dir jetzt etwas vor, ganz ruhig und deutlich. Manche Geschichten sind kurz, andere brauchen etwas mehr Zeit.';
export const kern = { eigene: [], fehlend: { fertig: 0, eigen: 0, klonen: 0, qwen: 0 }, quelle: null, rechnet: null, band: null, sag: null };
const RATE = 24000, bekannt = new Set(), da = new Map(), eigene = id => kern.eigene.find(s => s.id === id);
export async function pruefeModelle() { try { for (const a of ['fertig', 'eigen', 'klonen']) kern.fehlend[a] = geladen(a) ? 0 : groesse(await fehlt(PAKETE[a])); kern.fehlend.qwen = geladen('qwen') ? 0 : await qFehlt() + groesse(await fehlt(qwenPaket())); } catch {} }
export async function kenneVorbilder() { try { const k = await lager.schluessel('proben', 'vorbild:'); if (k.length > 120) { const a = (await lager.alle('proben')).filter(x => x.id.startsWith('vorbild:')).slice(60).map(x => x.id); await lager.wegMit('proben', a); for (const x of k) if (!a.includes(x)) bekannt.add(x.slice(8)); } else for (const x of k) bekannt.add(x.slice(8)); } catch {} }

/* Welche Modelle diese Sprechstücke brauchen, und wie viele Bytes davon noch fehlen. v ist, was fuerMotor liefert. */
export function zuLaden(vs) {
  const a = new Set(); for (const v of vs) { a.add(v.art); if (v.art !== 'qwen') { if (v.art === 'eigen' && !eigene(v.stimme)?.abdruck) a.add('klonen'); continue; } const s = eigene(v.stimme); if (s ? !s.vorlage : !bekannt.has(v.stimme)) a.add(s ? 'eigen' : 'fertig'); }
  /* Das Paket zum Klonen enthält schon alles zum Sprechen */
  if (a.has('klonen')) a.delete('eigen'); return [...a].reduce((s, x) => s + kern.fehlend[x], 0);
}
const mitText = (nr, m) => ({ nr, text: VORBILDTEXT, start: 77, ...m });
/* auch: weitere Stimmen, die gleich mit vorbereitet werden, damit später kein Modell wechseln muss */
async function besorge(art, ids, melde, still, auch = []) {
  const aus = {};
  if (art === 'eigen') for (const id of ids) {
    const s = eigene(id); if (!s) continue; if (!s.abdruck) { const r = await auftrag('eigen', { tun: 'klonen', pcm: zuFloat(s.vorlage), rate: RATE }, melde, undefined, still); Object.assign(s, { abdruck: r.abdruck, breite: r.breite, laenge: r.laenge, anlauf: r.anlauf }); await lager.lege('stimmen', s).catch(() => {}); } aus[id] = { abdruck: s.abdruck, anlauf: s.anlauf };
  }
  if (art !== 'qwen') return aus; const offen = [];
  for (const id of ids) { const x = eigene(id)?.vorlage || da.get(id) || (await lager.eins('proben', 'vorbild:' + id).catch(() => null))?.x; if (x) { aus[id] = { x }; if (!eigene(id)) da.set(id, x); } else offen.push(id); } for (const id of auch) if (!aus[id] && !offen.includes(id) && !eigene(id) && !bekannt.has(id) && !da.has(id)) offen.push(id);
  const nimm = async (id, pcm) => { const x = zu16(umrechnen(zuFloat(pcm), 44100, RATE)), s = eigene(id); aus[id] = { x }; if (s) { s.vorlage = x; await lager.lege('stimmen', s).catch(() => {}); } else { da.set(id, x); if (da.size > 60) da.delete(da.keys().next().value); await lager.lege('proben', { id: 'vorbild:' + id, x, angelegt: Date.now() }).then(() => bekannt.add(id), () => {}); } };
  const e = { ...lager.VORGABE, sprache: 'de', qualitaet: 'normal' }, frei = offen.filter(id => !eigene(id)), alt = offen.filter(eigene), teile = []; let n = 0; const hoert = d => { if (d.art === 'teil') teile[d.nr] = d.pcm; else melde(d); if (d.art === 'teil' || d.art === 'bereit') melde({ art: 'vorbild', n: Math.min(offen.length, ++n), von: offen.length }); };
  if (frei.length) { platzFuer('fertig'); await sicher('fertig', { tun: 'sprechen', stuecke: frei.map((id, i) => mitText(i, vorbildMotor(id))), stimmen: {}, e }, hoert, undefined, still); for (const [i, id] of frei.entries()) await nimm(id, teile[i]); }
  /* Klone aus der Zeit vor Qwen haben nur einen Abdruck. Ihr altes Modell spricht das Vorbild. */
  if (alt.length) { platzFuer('eigen'); await sicher('eigen', { tun: 'sprechen', stuecke: alt.map((id, i) => mitText(i, { stimme: id, tempo: 1 })), stimmen: await besorge('eigen', alt, melde, still), e }, hoert, undefined, still); for (const [i, id] of alt.entries()) await nimm(id, teile[i]); }
  return aus;
}
/* Stürzt der ganze Tab ab, weil Qwen zu groß ist, bleibt diese Marke stehen. Dann bietet Wortlaut beim nächsten Start das leichte Modell an. */
const MARKE = 'wortlaut-qwen-laeuft'; let laeuft = 0; const marke = () => { try { laeuft && !document.hidden ? localStorage.setItem(MARKE, Date.now()) : localStorage.removeItem(MARKE); } catch {} };
export const abgestuerzt = () => { try { const t = Number(localStorage.getItem(MARKE)); localStorage.removeItem(MARKE); return t > 0 && Date.now() - t < 36e5; } catch { return false; } };
addEventListener('pagehide', () => { try { localStorage.removeItem(MARKE); } catch {} }); document.addEventListener('visibilitychange', marke);

let gesagt = false;
/* Ein Auftrag mit allem, was er vorher braucht. Der Ladefortschritt zählt über alle Modelle zusammen. */
export async function sprecheMit(art, stuecke, e, melde, still, auch) {
  const ganz = zuLaden(stuecke.map(s => ({ art, stimme: s.stimme }))); let vorher = 0, jetzt = 0, schluss = false; const zaehle = d => { if (d.art !== 'laden') return d; jetzt = d.alles; const alles = Math.max(ganz, vorher + d.alles); return { ...d, da: schluss && d.da >= d.alles ? alles : vorher + d.da, alles }; };
  if (ganz > 1e8) try { await navigator.storage?.persist?.(); } catch {}
  if (art === 'qwen') { laeuft++; marke(); } try {
    const stimmen = await besorge(art, [...new Set(stuecke.map(s => s.stimme))], d => { if (d.art === 'laden' || d.art === 'vorbild') melde(zaehle(d)); }, still, auch); vorher = jetzt; schluss = true; platzFuer(art); const r = await sicher(art, { tun: 'sprechen', stuecke, stimmen, e }, d => melde(zaehle(d)), undefined, still);
    if (art === 'qwen' && ganz > 5e8 && !gesagt && await qFehlt() > 2e6) { gesagt = true; meldeText('Auf diesem Gerät ist zu wenig Platz, um Qwen zu behalten. Beim nächsten Mal lädt es deshalb wieder. Mit etwa 2 GB freiem Speicher passiert das nicht.'); } return r;
  } finally { if (art === 'qwen') { laeuft--; marke(); } }
}
