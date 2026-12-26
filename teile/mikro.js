/* Nimmt unverändert auf (ohne Rauschfilter des Geräts, der verfälscht die Stimme) und meldet den Pegel */
import { Satz } from './helfer.js?v=20261226-154124';
const CODE = `registerProcessor('sammler', class extends AudioWorkletProcessor { process(e) { const x = e[0][0]; if (x && x.length) this.port.postMessage(x.slice(0)); return true; } });`;
export async function nimmAuf(melde) {
  if (!navigator.mediaDevices?.getUserMedia) throw new DOMException('', 'NotSupportedError');
  try { if (navigator.audioSession) navigator.audioSession.type = 'play-and-record'; } catch {}
  const strom = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: true, channelCount: 1 } });
  const ctx = new (window.AudioContext || window.webkitAudioContext)(); await ctx.resume();
  const url = URL.createObjectURL(new Blob([CODE], { type: 'text/javascript' })); try { await ctx.audioWorklet.addModule(url); } finally { URL.revokeObjectURL(url); }
  const q = ctx.createMediaStreamSource(strom), s = new AudioWorkletNode(ctx, 'sammler', { numberOfOutputs: 1 }), still = ctx.createGain(); still.gain.value = 0; q.connect(s); s.connect(still); still.connect(ctx.destination);
  const teile = []; let n = 0, spitze = 0, rms = 0, zaehl = 0;
  s.port.onmessage = ({ data: x }) => { teile.push(x); n += x.length; for (let i = 0; i < x.length; i++) { const a = Math.abs(x[i]); if (a > spitze) spitze = a; rms += a * a; } zaehl += x.length; if (zaehl > ctx.sampleRate * .08) { melde({ sekunden: n / ctx.sampleRate, pegel: Math.sqrt(rms / zaehl), spitze }); spitze = rms = zaehl = 0; } };
  const zu = () => { s.port.onmessage = null; strom.getTracks().forEach(t => t.stop()); q.disconnect(); s.disconnect(); const r = ctx.sampleRate; ctx.close(); try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch {} return r; };
  return { stopp() { const rate = zu(), pcm = new Float32Array(n); let o = 0; for (const t of teile) { pcm.set(t, o); o += t.length; } return { pcm, rate }; }, verwerfen: zu };
}
/* Tonspur aus einer Datei, höchstens die ersten zehn Minuten. Ein Browser packt immer die ganze Datei aus,
   deshalb werden lange MP3s vorher gekürzt, das geht dort an jeder Stelle. */
export async function ausDatei(datei) {
  if (datei.size > 400e6) throw new Satz('', 'Die Datei ist zu groß. Nimm einen Ausschnitt von ein paar Minuten.');
  const mp3 = /mpeg|mp3/i.test(datei.type) || /\.mp3$/i.test(datei.name || ''), roh = await (mp3 && datei.size > 24e6 ? datei.slice(0, 24e6) : datei).arrayBuffer();
  const C = window.OfflineAudioContext || window.webkitOfflineAudioContext, ctx = new C(1, 1, 44100), b = await ctx.decodeAudioData(roh), n = Math.min(b.length, Math.round(b.sampleRate * 600)), pcm = new Float32Array(n);
  for (let k = 0; k < b.numberOfChannels; k++) { const d = b.getChannelData(k); for (let i = 0; i < n; i++) pcm[i] += d[i] / b.numberOfChannels; } return { pcm, rate: b.sampleRate };
}
