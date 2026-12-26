/* Sorgt dafür, dass der Motor alles über eine Stimme weiß, bevor er mit ihr spricht.
   Qwen ahmt nach und braucht je Stimme ein kurzes Vorbild. Bei geklonten Stimmen ist das die Aufnahme selbst.
   Bei fertigen und gebauten entsteht es einmal aus kurzen Stellen gemeinfreier Hörbücher und bleibt danach im Browser liegen. */
import { FERTIG, VORBILD, vorbildPlan, fuerMotor } from '../motor/stimmen.js?v=20261226-224005';
import { QUELLEN, quellLink, abRahmen, rezept } from '../motor/quellen.js?v=20261226-224005';
import { umrechnen, zuFloat, zu16, zuschneiden, angleichen, versetze } from '../motor/klang.js?v=20261226-224005';
import { PAKETE, fehlt, groesse, qFehlt } from '../motor/laden.js?v=20261226-224005';
import * as lager from './lager.js?v=20261226-224005';
import { sicher, auftrag, platzFuer, qwenPaket, geladen, belegt } from './motoren.js?v=20261226-224005';
import { melde as meldeText } from './helfer.js?v=20261226-224005';

export const VORBILDTEXT = 'Guten Tag. Ich lese dir jetzt etwas vor, ganz ruhig und deutlich. Manche Geschichten sind kurz, andere brauchen etwas mehr Zeit.';
export const kern = { eigene: [], fehlend: { fertig: 0, eigen: 0, klonen: 0, qwen: 0 }, quelle: null, rechnet: null, band: null, sag: null };
const RATE = 24000, bekannt = new Set(), da = new Map(), eigene = id => kern.eigene.find(s => s.id === id);
export async function pruefeModelle() { try { for (const a of ['fertig', 'eigen', 'klonen']) kern.fehlend[a] = geladen(a) ? 0 : groesse(await fehlt(PAKETE[a])); kern.fehlend.qwen = geladen('qwen') ? 0 : await qFehlt() + groesse(await fehlt(qwenPaket())); } catch {} }
/* Vorbilder früherer Fassungen räumt der Start weg, und von selbst gebauten Stimmen bleiben nur die ersten 150 */
export async function kenneVorbilder() { try { const k = await lager.schluessel('proben', 'vorbild:'), gut = k.filter(x => x.endsWith('~' + VORBILD)), weg = [...k.filter(x => !gut.includes(x)), ...gut.slice(150)]; if (weg.length) await lager.wegMit('proben', weg); for (const x of gut.slice(0, 150)) bekannt.add(x.slice(8)); } catch {} }

/* Eine kurze Stelle aus einem Hörbuch, auf gleiche Lautstärke gebracht */
const frist = ms => { const a = new AbortController(); setTimeout(() => a.abort(), ms); return a.signal; }, clips = new Map(), warte = ms => new Promise(r => setTimeout(r, ms));
async function ladeStelle(k) {
  const q = QUELLEN[k], C = window.OfflineAudioContext || window.webkitOfflineAudioContext; let letzter;
  for (let mal = 0; mal < 4; mal++) try {
    if (mal) await warte(600 * 2 ** mal); const a = await fetch(quellLink(q), { headers: { Range: `bytes=${q.von}-${q.von + q.laenge - 1}` }, credentials: 'omit', referrerPolicy: 'no-referrer', signal: frist(25000) }); if (!a.ok) throw new Error('Antwort ' + a.status); let b = new Uint8Array(await a.arrayBuffer()); if (a.status === 200) b = b.slice(q.von, q.von + q.laenge);
    const d = await new C(1, 1, 44100).decodeAudioData(abRahmen(b).slice().buffer), x = angleichen(zuschneiden(umrechnen(d.getChannelData(0), d.sampleRate, RATE), RATE), RATE, -20); if (x.length < RATE * 2) throw new Error('zu kurz'); return x;
  } catch (e) { letzter = e; if (navigator.onLine === false) break; }
  throw Object.assign(new Error('Vorbild ' + k + ': ' + letzter?.message), { name: 'VorbildFehler' });
}
const stelle = k => { if (!clips.has(k)) clips.set(k, ladeStelle(k).catch(e => { clips.delete(k); throw e; })); return clips.get(k); }, wenigerClips = n => { for (const k of clips.keys()) { if (clips.size <= n) break; clips.delete(k); } };
const haenge = l => { const y = new Float32Array(l.reduce((s, x) => s + x.length + RATE * .2, 0)); let o = 0; for (const x of l) { y.set(x, o); o += x.length + RATE * .2; } return y; };
export async function baueVorbild(id, sek = 11) {
  const p = vorbildPlan(id), teile = []; await Promise.all(p.teile.flatMap(t => rezept(t.rezept).teile.map(([k]) => stelle(k))));
  for (const t of p.teile) { const r = rezept(t.rezept), l = []; for (const [k, w] of r.teile) l.push((await stelle(k)).slice(0, Math.max(RATE * .6, Math.round(sek * t.anteil * w * RATE)))); teile.push(versetze(haenge(l), RATE, r.hoehe, r.koerper)); }
  return zu16(versetze(teile.length > 1 ? haenge(teile) : teile[0], RATE, p.hoehe, p.koerper, p.natur));
}
/* Nach dem ersten Sprechen mit Qwen kommen nebenbei auch die anderen Vorbilder aufs Gerät, zusammen etwa so viel wie zwei Lieder. Dann geht alles ohne Internet. */
let vorrat = null; export const holeVorrat = () => vorrat ||= (async () => { await warte(4000); for (const s of FERTIG) { while (belegt()) await warte(1000); wenigerClips(6); const id = fuerMotor(s, {}, {}, 'qwen').stimme; if (bekannt.has(id)) continue; try { const x = await baueVorbild(id); await lager.lege('proben', { id: 'vorbild:' + id, x, angelegt: Date.now() }); bekannt.add(id); } catch { if (navigator.onLine === false) break; } await warte(150); } clips.clear(); })().finally(() => { vorrat = null; });

/* Welche Modelle diese Sprechstücke brauchen, und wie viele Bytes davon noch fehlen. v ist, was fuerMotor liefert. */
export function zuLaden(vs) {
  const a = new Set(); for (const v of vs) { a.add(v.art); if (v.art !== 'qwen') { if (v.art === 'eigen' && !eigene(v.stimme)?.abdruck) a.add('klonen'); continue; } const s = eigene(v.stimme); if (s && !s.vorlage) a.add('eigen'); }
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
  const merke = async (id, x) => { const s = eigene(id); aus[id] = { x }; if (s) { s.vorlage = x; await lager.lege('stimmen', s).catch(() => {}); } else { da.set(id, x); if (da.size > 24) da.delete(da.keys().next().value); await lager.lege('proben', { id: 'vorbild:' + id, x, angelegt: Date.now() }).then(() => bekannt.add(id), () => {}); } };
  const e = { ...lager.VORGABE, sprache: 'de', qualitaet: 'normal' }, frei = offen.filter(id => !eigene(id)), alt = offen.filter(eigene), teile = []; let n = 0; const zaehle = () => melde({ art: 'vorbild', n: Math.min(offen.length, ++n), von: offen.length }), hoert = d => { if (d.art === 'teil') { teile[d.nr] = d.pcm; zaehle(); } else melde(d); };
  /* Die Stellen aller Stimmen kommen gleichzeitig, sechs auf einmal lässt der Browser zu */
  for (const id of frei) for (const x of vorbildPlan(id).teile) for (const [k] of rezept(x.rezept).teile) stelle(k).catch(() => {});
  for (const id of frei) { zaehle(); await merke(id, await baueVorbild(id)); }
  wenigerClips(12);
  /* Klone aus der Zeit vor Qwen haben nur einen Abdruck. Ihr altes Modell spricht das Vorbild. */
  if (alt.length) { platzFuer('eigen'); await sicher('eigen', { tun: 'sprechen', stuecke: alt.map((id, i) => mitText(i, { stimme: id, tempo: 1 })), stimmen: await besorge('eigen', alt, melde, still), e }, hoert, undefined, still); for (const [i, id] of alt.entries()) await merke(id, zu16(umrechnen(zuFloat(teile[i]), 44100, RATE))); }
  return aus;
}
/* Stürzt der ganze Tab ab, weil Qwen zu groß ist, bleibt diese Marke stehen. Dann bietet Wortlaut beim nächsten Start das leichte Modell an. */
const MARKE = 'wortlaut-qwen-laeuft'; let laeuft = 0, stand = ''; const marke = () => { try { laeuft && !document.hidden ? localStorage.setItem(MARKE, Date.now() + ' ' + stand) : localStorage.removeItem(MARKE); } catch {} }, steht = s => { if (s !== stand) { stand = s; marke(); } };
/* Liefert, wobei es abgebrochen ist, sonst nichts */
export const abgestuerzt = () => { try { const [t, ...s] = (localStorage.getItem(MARKE) || '').split(' '); localStorage.removeItem(MARKE); return Number(t) > 0 && Date.now() - t < 36e5 ? s.join(' ') || 'beim Laden von Qwen' : ''; } catch { return ''; } };
addEventListener('pagehide', () => { try { localStorage.removeItem(MARKE); } catch {} }); document.addEventListener('visibilitychange', marke);

let gesagt = false;
/* Ein Auftrag mit allem, was er vorher braucht. Der Ladefortschritt zählt über alle Modelle zusammen. */
export async function sprecheMit(art, stuecke, e, melde, still, auch) {
  const ganz = zuLaden(stuecke.map(s => ({ art, stimme: s.stimme }))); let vorher = 0, jetzt = 0, schluss = false; const zaehle = d => { if (d.art !== 'laden') return d; jetzt = d.alles; const alles = Math.max(ganz, vorher + d.alles); return { ...d, da: schluss && d.da >= d.alles ? alles : vorher + d.da, alles }; };
  if (ganz > 1e8) try { await navigator.storage?.persist?.(); } catch {}
  if (art === 'qwen') { laeuft++; stand = ''; steht('beim Vorbereiten der Stimme'); } const wo = d => { if (art === 'qwen') { if (d.art === 'laden') steht(d.alles ? `beim Herunterladen von Qwen (${Math.floor(d.da / d.alles * 20) * 5}\u202f%)` : 'beim Laden von Qwen'); else if (d.art === 'bereit' || d.art === 'schritt') steht('beim Sprechen'); } return d; }; try {
    const stimmen = await besorge(art, [...new Set(stuecke.map(s => s.stimme))], d => { if (d.art === 'laden' || d.art === 'vorbild') melde(zaehle(d)); }, still, auch); vorher = jetzt; schluss = true; platzFuer(art); const r = await sicher(art, { tun: 'sprechen', stuecke, stimmen, e }, d => melde(zaehle(wo(d))), undefined, still); if (art === 'qwen') holeVorrat();
    if (art === 'qwen' && ganz > 5e8 && !gesagt && await qFehlt() > 2e6) { gesagt = true; meldeText('Auf diesem Gerät ist zu wenig Platz, um Qwen zu behalten. Beim nächsten Mal lädt es deshalb wieder. Mit etwa 2 GB freiem Speicher passiert das nicht.'); } return r;
  } finally { if (art === 'qwen') { laeuft--; marke(); } }
}
