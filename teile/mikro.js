/* Nimmt unverändert auf (ohne Rauschfilter des Geräts, der verfälscht die Stimme) und meldet den Pegel.
   iPhone und iPad liefern diesen rohen Ton sehr leise, deshalb gibt es hier keine feste Schwelle.
   Nebenher läuft der eingebaute Rekorder des Browsers mit. Kommt auf dem ersten Weg nichts an, gilt seine Aufnahme. */
import { Satz } from './helfer.js?v=20261226-203730';
const CODE = `registerProcessor('sammler', class extends AudioWorkletProcessor { process(e) { const x = e[0][0]; if (x && x.length) this.port.postMessage(x.slice(0)); return true; } });`, warte = ms => new Promise(r => setTimeout(r, ms));
export async function nimmAuf(melde) {
  if (!navigator.mediaDevices?.getUserMedia) throw new DOMException('', 'NotSupportedError');
  try { if (navigator.audioSession) navigator.audioSession.type = 'play-and-record'; } catch {}
  const strom = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: true, channelCount: 1 } }).catch(e => { if (e.name !== 'OverconstrainedError') throw e; return navigator.mediaDevices.getUserMedia({ audio: true }); });
  const stuecke = []; let rekorder = null; try { rekorder = new MediaRecorder(strom, { audioBitsPerSecond: 256000 }); rekorder.ondataavailable = e => e.data.size && stuecke.push(e.data); rekorder.start(1000); } catch { rekorder = null; }
  const teile = []; let n = 0, summe = 0, zaehl = 0, energie = 0, ctx, q, s, uhr; const los = performance.now(), sag = pegel => melde({ sekunden: (performance.now() - los) / 1000, pegel });
  const nimm = x => { teile.push(x); n += x.length; for (let i = 0; i < x.length; i++) summe += x[i] * x[i]; zaehl += x.length; if (zaehl > ctx.sampleRate * .08) { energie += summe; sag(Math.sqrt(summe / zaehl)); summe = zaehl = 0; } };
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)(); await Promise.race([ctx.resume(), warte(700)]); q = ctx.createMediaStreamSource(strom); const still = ctx.createGain(); still.gain.value = 0; still.connect(ctx.destination);
    try { const url = URL.createObjectURL(new Blob([CODE], { type: 'text/javascript' })); try { await Promise.race([ctx.audioWorklet.addModule(url), warte(2500).then(() => { throw new Error('Worklet'); })]); } finally { URL.revokeObjectURL(url); } s = new AudioWorkletNode(ctx, 'sammler', { numberOfOutputs: 1 }); s.port.onmessage = ({ data }) => nimm(data); }
    catch { s = ctx.createScriptProcessor(4096, 1, 1); s.onaudioprocess = e => nimm(e.inputBuffer.getChannelData(0).slice(0)); }
    q.connect(s); s.connect(still);
  } catch (e) { if (!rekorder) { strom.getTracks().forEach(t => t.stop()); throw e; } }
  /* Die Anzeige läuft auch weiter, wenn gar kein Ton ankommt */
  uhr = setInterval(() => { if (!n) sag(rekorder ? null : 0); }, 150);
  const zu = () => { clearInterval(uhr); if (s) { if (s.port) s.port.onmessage = null; s.onaudioprocess = null; s.disconnect(); } q?.disconnect(); strom.getTracks().forEach(t => t.stop()); const r = ctx?.sampleRate; ctx?.close().catch(() => {}); try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch {} return r; };
  return {
    async stopp() {
      const sek = (performance.now() - los) / 1000, band = rekorder && new Promise(r => { rekorder.onstop = () => r(new File(stuecke, 'aufnahme', { type: rekorder.mimeType || stuecke[0]?.type || '' })); setTimeout(() => r(null), 2500); try { rekorder.stop(); } catch { r(null); } });
      const f = band && await band, rate = zu(); energie += summe; if (n > sek * rate * .6 && energie / n > 1e-11 || !f?.size) { const pcm = new Float32Array(n); let o = 0; for (const t of teile) { pcm.set(t, o); o += t.length; } return { pcm, rate: rate || 48000 }; } return ausDatei(f);
    },
    verwerfen() { try { rekorder?.stop(); } catch {} zu(); }
  };
}
/* Tonspur aus einer Datei, höchstens die ersten zehn Minuten. Ein Browser packt immer die ganze Datei aus,
   deshalb werden lange MP3s vorher gekürzt, das geht dort an jeder Stelle. */
export async function ausDatei(datei) {
  if (datei.size > 400e6) throw new Satz('', 'Die Datei ist zu groß. Nimm einen Ausschnitt von ein paar Minuten.');
  const mp3 = /mpeg|mp3/i.test(datei.type) || /\.mp3$/i.test(datei.name || ''), roh = await (mp3 && datei.size > 24e6 ? datei.slice(0, 24e6) : datei).arrayBuffer();
  const C = window.OfflineAudioContext || window.webkitOfflineAudioContext, ctx = new C(1, 1, 44100), b = await ctx.decodeAudioData(roh), n = Math.min(b.length, Math.round(b.sampleRate * 600)), pcm = new Float32Array(n);
  for (let k = 0; k < b.numberOfChannels; k++) { const d = b.getChannelData(k); for (let i = 0; i < n; i++) pcm[i] += d[i] / b.numberOfChannels; } return { pcm, rate: b.sampleRate };
}
