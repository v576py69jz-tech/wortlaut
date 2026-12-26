/* Holt die Sprachmodelle einmal aus dem Netz und legt sie im Browser ab.
   Bricht die Verbindung ab, geht es an derselben Stelle weiter. Jede Datei wird per Prüfsumme
   kontrolliert, deshalb darf sie auch von einer Ausweichadresse kommen. */
const HF = (wo, stand, pfad) => `https://huggingface.co/${wo}/resolve/${stand}/${pfad}`;
const ORIGINAL = p => [HF('supertone-oss-archive/supertonic-3', 'aafc6e32416a594460b32413efc49d7fe4ce6d46', p), HF('Supertone/supertonic-3', '3cadd1ee6394adea1bd021217a0e650ede09a323', p)];
const KLEIN = p => [HF('soniqo/Supertonic-3-ONNX-INT8', '11f5965fd0bc7dfb191a16d83772fc658a3c03d8', p)];
const EIGEN = p => [HF('KevinAHM/pocket-tts-onnx', '58a6d00cf13d239b6748cb0769f35c580a8f606c', 'onnx/german/' + p)];
const d = (id, bytes, sha, urls) => ({ id, bytes, sha, urls });
/* Qwen3-TTS (0.6B Base), übersetzt für den Browser von fusor: Rechenkern und Gewichte gehören fest zusammen */
const Q_KERN = p => [HF('spaces/fusorlabs/qwen3-tts-wasm', 'b3f37b4c4f85f2fb21dd67f6ac102592703f57ed', 'engine/dist/' + p)];
export const Q_WO = HF('fusorlabs/qwen3-tts-12hz-0.6b-base-web', '5b70db4fa8c56549063892c301a2d8131e7b5d07', ''), Q_GROSS = 1067787981, Q_ORDNER = 'wortlaut-qwen';
/* git: Prüfsumme, wie Git sie für kleine Dateien bildet */
const g = (id, bytes, git, urls) => ({ id, bytes, git, urls });

export const DATEIEN = {
  /* Fertige Stimmen: Supertonic 3. Jedes Teil hat eine kleine Fassung und das Original als Ausweg. */
  dauer: d('dauer', 1281963, 'e83ca3cadfcd91a3919c4dc62280cbfbe28c57a71319e7539e792a8d756bfe9e', KLEIN('onnx/duration_predictor.onnx')),
  text: d('text', 9805085, '40cec03cc9944f1718a24b46089e4c56af7ada8972bf0f54b6e145ed6eeb595d', KLEIN('onnx/text_encoder.onnx')),
  form: d('form', 498874, '679860b1e33b178e493aeb8e911ff268055e4c8266cc76c317b56190850806c0', [HF('thuongvv/Supertonic-3-ONNX-Web', '42fe934b5493ef3368d59c93bd2c2b048078a6b0', 'vector_estimator.onnx')]),
  gewichte: d('gewichte', 65035156, '6b8d7b533b739cff2f0f7aa583a2c8079a239f31654ada98b624c98b65221d4c', [HF('thuongvv/Supertonic-3-ONNX-Web', '42fe934b5493ef3368d59c93bd2c2b048078a6b0', 'vector_estimator.q8')]),
  klang: d('klang', 32089907, '4c8a1c9e3003fc2e872f45be19b2f42a6068dace3cf18e578f333fd3287c0483', [HF('thuongvv/Supertonic-3-Vocoder-ONNX-W8', 'aaba209cc119bcbe1358cba843ccea088fd02ebe', 'vocoder.onnx')]),
  dauerGross: d('dauerGross', 3700147, 'c3eb91414d5ff8a7a239b7fe9e34e7e2bf8a8140d8375ffb14718b1c639325db', ORIGINAL('onnx/duration_predictor.onnx')),
  textGross: d('textGross', 36416150, 'c7befd5ea8c3119769e8a6c1486c4edc6a3bc8365c67621c881bbb774b9902ff', ORIGINAL('onnx/text_encoder.onnx')),
  formGross: d('formGross', 256534781, '883ac868ea0275ef0e991524dc64f16b3c0376efd7c320af6b53f5b780d7c61c', ORIGINAL('onnx/vector_estimator.onnx')),
  klangGross: d('klangGross', 101424195, '085de76dd8e8d5836d6ca66826601f615939218f90e519f70ee8a36ed2a4c4ba', ORIGINAL('onnx/vocoder.onnx')),
  zeichen: d('zeichen', 277676, null, [...ORIGINAL('onnx/unicode_indexer.json'), ...KLEIN('onnx/unicode_indexer.json')]),
  /* Eigene Stimmen: Pocket TTS, deutsches Paket */
  eText: d('eText', 16388384, 'de27b06fcd3901d50fdd95d669ba7a59e8311e4dba4120635eca3f3a898871b7', EIGEN('text_conditioner_int8.onnx')),
  eHaupt: d('eHaupt', 76341079, '3d5e9cd303ecd26fc75b91e2766bce6de3d274d397d3ee9a392f6299366681ef', EIGEN('flow_lm_main_int8.onnx')),
  eFluss: d('eFluss', 9962530, '2b0eb8381c49672ac1050c50221db02033b5dc6c346ab45c67bd05344257f06c', EIGEN('flow_lm_flow_int8.onnx')),
  eKlang: d('eKlang', 22684077, '3fe868810d66fa0c26bb3ae0d5ee65cae83028c0fe83398bcf3d96478f68083b', EIGEN('mimi_decoder_int8.onnx')),
  /* Genauere Fassungen, größer (nur für Vergleiche auf der Prüfseite) */
  eFlussGross: d('eFlussGross', 39097095, '3b6dceddb6ea594f25d871d5466112b1c7a18bad0ef43b967a7a857b518143a1', EIGEN('flow_lm_flow.onnx')),
  eKlangGross: d('eKlangGross', 41471926, 'e068e4b2a30e721a48171f15f09bdc082ad9f531434e9e2bcee2b2cd4e3e77f6', EIGEN('mimi_decoder.onnx')),
  eHauptGross: d('eHauptGross', 302742149, '368c05f4b2752a9624ae380fffa065ba46db261ee8fac6019994c6a78c307f6c', EIGEN('flow_lm_main.onnx')),
  eOhr: d('eOhr', 39768446, '71a00b2c6270af5f99389609bcd3d4682bf692fccb8f0ff9b21c3d2e473a204b', EIGEN('mimi_encoder.onnx')),
  eWoerter: d('eWoerter', 59837, '389079b9c67cd17ff1c565d53bc695df390b4ca8abf2300947e659585edd9d2a', EIGEN('tokenizer.model')),
  eAnfang: d('eAnfang', 4224, '8c866aec4bcd5f0e6ca788f4b24eacba799b02262905e9f5d6f967409872f8df', EIGEN('bos_before_voice.npy')),
  eBau: d('eBau', 24362, null, EIGEN('bundle.json')),
  /* Qwen: je nach Browser einer von vier Rechenkernen, dazu das Verzeichnis der Gewichte */
  'web-threaded-relaxed': d('qTR', 4076109, 'b9cb8b0d0cfa480e94a0f3e84046b464e1fde5e17011bea7834f9388e20d47c0', Q_KERN('web-threaded-relaxed/qwen3_tts_runtime_bg.wasm')),
  'web-threaded': d('qT', 3982335, 'e7e767fa0441b69befd7552d75a590f3c8ed7abeedf2d0a4638d3c7f239c9fc9', Q_KERN('web-threaded/qwen3_tts_runtime_bg.wasm')),
  'web-single-relaxed': d('qSR', 4042573, '4ab8187d45ff96fb3e1284692a0faa0a9380fdaab9bdc63e6de1a45649a93ab5', Q_KERN('web-single-relaxed/qwen3_tts_runtime_bg.wasm')),
  'web-single': d('qS', 3951248, '3d3bbeb0d01adedf42cbaa008e885119f7c6d7eb2f140234a81229035c51014c', Q_KERN('web-single/qwen3_tts_runtime_bg.wasm')),
  qMehrere: g('qMehrere', 18965, '6af2821bbc74a4b8f0ccb7690d217a8d59d16f6d', Q_KERN('web-threaded/qwen3_tts_runtime.js')),
  qEiner: g('qEiner', 14285, 'f3e0de7d5e9660e1329bd8b6e9b4f022c8d2e3e6', Q_KERN('web-single/qwen3_tts_runtime.js')),
  qPlan: g('qPlan', 118042, '389219439e8d315c28945ae46a5b1c8926cb3fe2', [Q_WO + 'manifest.json'])
};
/* Kann der Browser „Relaxed SIMD“? Dann gibt es einen schnelleren Rechenkern. Die Probe stammt aus fusor-ai (MIT). */
export const RELAXED = WebAssembly.validate(new Uint8Array([0, 97, 115, 109, 1, 0, 0, 0, 1, 5, 1, 96, 0, 1, 123, 3, 2, 1, 0, 10, 19, 1, 17, 0, 65, 1, 253, 15, 65, 2, 253, 15, 65, 3, 253, 15, 253, 147, 2, 11])) ? '-relaxed' : '';
export const stil = id => d('stil-' + id, 0, null, [...ORIGINAL(`voice_styles/${id}.json`), ...KLEIN(`voice_styles/${id}.json`)]);
export const PAKETE = {
  fertig: ['dauer', 'text', 'form', 'gewichte', 'klang', 'zeichen'],
  eigen: ['eText', 'eHaupt', 'eFluss', 'eKlang', 'eWoerter', 'eAnfang', 'eBau'],
  klonen: ['eOhr', 'eText', 'eHaupt', 'eFluss', 'eKlang', 'eWoerter', 'eAnfang', 'eBau']
};
export const groesse = namen => namen.reduce((s, n) => s + DATEIEN[n].bytes, 0);

export const SPEICHER = 'wortlaut-modelle-1';
const schluessel = id => new URL('../modell/' + id, import.meta.url).href;
const lager = async () => { try { return await caches.open(SPEICHER); } catch { return null; } };

export async function liegtDa(dt) { const c = await lager(); return !!(c && await c.match(schluessel(dt.id))); }
export async function fehlt(namen) { const f = []; for (const n of namen) if (!await liegtDa(DATEIEN[n])) f.push(n); return f; }
/* Die Gewichte von Qwen liegen als Dateien im privaten Speicher der Seite, eine je Teil */
export async function qOrdner(anlegen) { try { return await (await navigator.storage.getDirectory()).getDirectoryHandle(Q_ORDNER, { create: !!anlegen }); } catch { return null; } }
async function qDa() { let s = 0; const o = await qOrdner(); if (o) try { for await (const h of o.values()) s += (await h.getFile()).size; } catch {} return s; }
export const qFehlt = async () => Math.max(0, Q_GROSS - await qDa());
export async function belegt() { let s = await qDa(); const c = await lager(); if (c) for (const k of await c.keys()) s += Number((await c.match(k))?.headers.get('x-groesse') || 0); return s; }
export async function wegwerfen() { try { await (await navigator.storage.getDirectory()).removeEntry(Q_ORDNER, { recursive: true }); } catch {} try { return await caches.delete(SPEICHER); } catch { return false; } }

export class NetzFehler extends Error { constructor(m, status) { super(m); this.name = 'NetzFehler'; this.status = status; } }
const warte = (ms, signal) => new Promise((r, x) => { const t = setTimeout(r, ms); signal?.addEventListener('abort', () => { clearTimeout(t); x(new DOMException('', 'AbortError')); }, { once: true }); });

async function ziehe(url, dt, melde, signal) {
  let puffer = dt.bytes ? new Uint8Array(dt.bytes) : null, da = 0, versuche = 0; const lose = [];
  for (;;) {
    const vorher = da;
    try {
      const a = await fetch(url, { headers: da ? { Range: `bytes=${da}-` } : {}, signal, credentials: 'omit', cache: 'no-store' });
      if (da && a.status === 200) da = 0;
      if (!a.ok) throw Object.assign(new NetzFehler('Antwort ' + a.status, a.status), { hart: a.status < 500 && a.status !== 429 && a.status !== 408 });
      const l = a.body.getReader();
      for (;;) {
        const { done, value } = await l.read(); if (done) break;
        if (puffer) { if (da + value.length > puffer.length) throw Object.assign(new NetzFehler('Datei ist länger als erwartet'), { hart: true }); puffer.set(value, da); } else lose.push(value);
        da += value.length; melde(da);
      }
      if (puffer && da < puffer.length) throw new NetzFehler('Verbindung abgebrochen');
      if (!puffer) { puffer = new Uint8Array(da); let o = 0; for (const x of lose) { puffer.set(x, o); o += x.length; } }
      return puffer;
    } catch (e) {
      if (signal?.aborted || e.hart) throw e;
      if (!puffer) { lose.length = 0; da = 0; }
      if (da > vorher) versuche = 0;
      if (++versuche > 5) throw e instanceof NetzFehler ? e : new NetzFehler(e.message);
      await warte(500 * 2 ** versuche, signal);
    }
  }
}
const hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');

/* Eine Datei holen: aus dem Lager, sonst aus dem Netz */
export async function hole(dt, melde = () => {}, signal) {
  const c = await lager(), k = schluessel(dt.id), alt = c && await c.match(k);
  if (alt) { const b = new Uint8Array(await alt.arrayBuffer()); if (!dt.bytes || b.length === dt.bytes) { melde(b.length, true); return b; } await c.delete(k); }
  let letzter;
  for (const url of dt.urls) {
    try {
      const b = await ziehe(url, dt, melde, signal);
      if (dt.sha && hex(await crypto.subtle.digest('SHA-256', b)) !== dt.sha) throw new NetzFehler('Prüfsumme passt nicht');
      if (dt.git) { const kopf = new TextEncoder().encode(`blob ${b.length}\0`), x = new Uint8Array(kopf.length + b.length); x.set(kopf); x.set(b, kopf.length); if (hex(await crypto.subtle.digest('SHA-1', x)) !== dt.git) throw new NetzFehler('Prüfsumme passt nicht'); }
      if (c) try { await c.put(k, new Response(b, { headers: { 'content-type': 'application/octet-stream', 'x-groesse': String(b.length) } })); } catch (e) { console.warn('Kein Platz zum Ablegen', e); }
      return b;
    } catch (e) { if (signal?.aborted) throw e; letzter = e; melde(0); }
  }
  throw letzter instanceof NetzFehler ? letzter : new NetzFehler(letzter?.message || 'nicht erreichbar');
}
/* Mehrere Dateien mit gemeinsamem Fortschritt. Eine Gruppe ist eine Liste von Fassungen,
   die erste, die sich laden lässt, gewinnt: [[['form','gewichte'],['formGross']], [['dauer'],['dauerGross']]] */
export async function holeGruppen(gruppen, melde, signal) {
  const stand = {}, soll = {}, aus = {}; for (const g of gruppen) for (const n of g[0]) soll[n] = DATEIEN[n].bytes;
  /* Gezählt wird nur, was wirklich aus dem Netz kommt */
  const c = await lager(), schon = new Set(); if (c) for (const n of Object.keys(soll)) if (await c.match(schluessel(DATEIEN[n].id))) schon.add(n);
  const neu = () => Object.keys(soll).filter(n => !schon.has(n)), sag = () => melde(neu().reduce((s, n) => s + Math.min(stand[n] || 0, soll[n]), 0), neu().reduce((s, n) => s + soll[n], 0));
  for (const g of gruppen) {
    let letzter, ok = false;
    for (const fassung of g) {
      try { const b = {}; for (const n of fassung) { soll[n] = DATEIEN[n].bytes; b[n] = await hole(DATEIEN[n], x => { stand[n] = x; sag(); }, signal); stand[n] = soll[n]; sag(); } Object.assign(aus, b); ok = true; break; }
      catch (e) { if (signal?.aborted) throw e; letzter = e; for (const n of fassung) { delete soll[n]; delete stand[n]; } if (!e.status) throw e; }
    }
    if (!ok) throw letzter;
  }
  return aus;
}
