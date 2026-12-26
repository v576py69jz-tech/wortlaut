/* node tests/klang.test.js */
import { fluestern, hall, funk, waage, entrausche, raum, bearbeite, mische, blech, umrechnen, lautheit, angleichen, zuschneiden, tempo, stille, zu16, balken, wav, pruefe, vorlage, pausenKuerzen } from '../motor/klang.js';
let gut = 0, schlecht = 0; const ok = (b, was) => { if (b) gut++; else { schlecht++; console.log('FALSCH', was); } };
const ton = (hz, s, rate, a = .3) => Float32Array.from({ length: Math.round(s * rate) }, (_, i) => a * Math.sin(2 * Math.PI * hz * i / rate));
const hoehe = (x, rate) => { let n = 0; for (let i = 1; i < x.length; i++) if (x[i - 1] < 0 && x[i] >= 0) n++; return n / (x.length / rate); };
const rms = x => Math.sqrt(x.reduce((s, v) => s + v * v, 0) / x.length);

for (const [a, b] of [[24000, 44100], [44100, 24000], [48000, 24000], [48000, 44100], [24000, 48000], [22050, 24000], [16000, 24000], [44099, 24000]]) {
  const x = ton(1000, 1, a), y = umrechnen(x, a, b); ok(Math.abs(y.length - b) <= 2, `Länge ${a}→${b}: ${y.length}`); ok(Math.abs(hoehe(y, b) - 1000) < 2, `Tonhöhe ${a}→${b}: ${hoehe(y, b)}`);
  const mitte = y.subarray(b * .2 | 0, b * .8 | 0); ok(Math.abs(rms(mitte) - .3 / Math.SQRT2) < .002, `Pegel ${a}→${b}: ${rms(mitte)}`);
}
{ const y = umrechnen(ton(15000, 1, 44100), 44100, 24000); ok(rms(y.subarray(2000, 20000)) < .003, 'Spiegelfrequenz bleibt draußen: ' + rms(y.subarray(2000, 20000))); }

/* Bezugspunkt der Norm: 997 Hz, Vollausschlag, ein Kanal = -3,01 LUFS */
ok(Math.abs(lautheit(ton(997, 3, 48000, 1), 48000) + 3.01) < .1, 'Lautheit 48k ' + lautheit(ton(997, 3, 48000, 1), 48000));
ok(Math.abs(lautheit(ton(997, 3, 44100, .1), 44100) + 23.01) < .15, 'Lautheit 44k ' + lautheit(ton(997, 3, 44100, .1), 44100));
ok(lautheit(stille(1, 44100), 44100) === -Infinity, 'Stille hat keine Lautheit');
{ const y = angleichen(ton(400, 2, 44100, .02), 44100, -18, 40); ok(Math.abs(lautheit(y, 44100) + 18) < .3, 'Angleichen ' + lautheit(y, 44100)); ok(Math.max(...y) <= 1, 'keine Übersteuerung'); }
{ const y = angleichen(stille(.5, 44100), 44100); ok(y.length === 22050 && y.every(v => v === 0), 'Stille bleibt Stille'); }

{ const x = new Float32Array(44100 * 2); x.set(ton(300, 1, 44100), 22050); const y = zuschneiden(x, 44100); ok(Math.abs(y.length / 44100 - 1.09) < .03, 'Zuschneiden ' + y.length / 44100); ok(Math.abs(y[0]) < 1e-6, 'weiche Kante'); }
for (const f of [.7, .85, 1.2, 1.5]) { const x = ton(220, 2, 24000), y = tempo(x, 24000, f); ok(Math.abs(y.length - x.length / f) < 3, 'Tempo Länge ' + f); ok(Math.abs(hoehe(y.subarray(2000, y.length - 2000), 24000) - 220) < 4, 'Tempo Tonhöhe ' + f + ': ' + hoehe(y.subarray(2000, y.length - 2000), 24000)); ok(Math.abs(rms(y.subarray(2000, y.length - 2000)) - .212) < .02, 'Tempo Pegel ' + f + ': ' + rms(y.subarray(2000, y.length - 2000))); }

{ const b = wav(zu16(ton(440, .5, 44100)), 44100), v = new DataView(b); ok(v.getUint32(24, true) === 44100 && v.getUint32(40, true) === 44100 && b.byteLength === 44 + 44100, 'WAV-Kopf'); }
{ const b = balken(zu16(ton(440, 1, 44100, .3)), 50); ok(b.length === 50 && b.every(v => v > .6 && v < .8), 'Balken ' + b[10]); }

/* Aufnahme beurteilen: Sprache mit Pausen, dazu Rauschen */
const rede = (rate, s, laut, rausch) => { const x = new Float32Array(s * rate); let z = 7; for (let i = 0; i < x.length; i++) { z = (z * 16807) % 2147483647; const t = i / rate, an = t % 1.4 < 1 ? 1 : 0; x[i] = an * laut * Math.sin(2 * Math.PI * 160 * t) * (.6 + .4 * Math.sin(2 * Math.PI * 4 * t)) + rausch * (z / 1073741823 - 1); } return x; };
{ const a = pruefe(rede(48000, 14, .3, .001), 48000); ok(a.sprache > 8 && a.sprache < 11.5, 'Sprechdauer ' + a.sprache); ok(a.abstand > 35, 'sauber ' + a.abstand); const b = pruefe(rede(48000, 14, .3, .05), 48000); ok(b.abstand < 20, 'verrauscht ' + b.abstand); ok(!a.uebersteuert, 'nicht übersteuert'); ok(pruefe(rede(48000, 5, 1.4, 0).map(v => Math.max(-1, Math.min(1, v))), 48000).uebersteuert, 'übersteuert'); ok(pruefe(rede(48000, 5, .004, .0001), 48000).pegel < -45, 'zu leise'); }
{ const y = vorlage(rede(24000, 40, .1, .001), 24000); ok(y.length / 24000 <= 22.2 && y.length / 24000 > 14, 'Vorlage höchstens 22 s: ' + y.length / 24000); ok(y.subarray(y.length - 1900).every(v => v === 0), 'endet auf Stille'); ok(Math.abs(lautheit(y, 24000) + 19) < 1.5, 'Vorlage Pegel ' + lautheit(y, 24000)); }
{ /* Bricht mitten im Ton ab: Die Vorlage endet an der Pause davor */ const x = new Float32Array(24000 * 9); x.set(ton(200, 4, 24000), 0); x.set(ton(200, 2.6, 24000), 24000 * 4.4); x.set(ton(200, 1.7, 24000), 24000 * 7.3); const y = vorlage(x, 24000); ok(y.length / 24000 > 6.8 && y.length / 24000 < 7.4, 'Vorlage endet in der Pause: ' + (y.length / 24000).toFixed(2)); const z = vorlage(x.slice(0, 24000 * 7.2), 24000); ok(Math.abs(z.length / 24000 - 7.1) < .2, 'sauberes Ende bleibt: ' + (z.length / 24000).toFixed(2)); }
{ const x = new Float32Array(24000 * 6); x.set(ton(200, 1, 24000), 0); x.set(ton(200, 1, 24000), 24000 * 5); const y = pausenKuerzen(x, 24000, .4); ok(Math.abs(y.length / 24000 - 2.4) < .1, 'Pause gekürzt ' + y.length / 24000); }
/* Bearbeiten: Rauschen, Höhe, Schnitt, Raum, Flüstern */
{ const R = 24000, zufall = (() => { let s = 7; return () => { s = Math.imul(s, 1103515245) + 12345 | 0; return s / 2147483648; }; })(), kraft = (x, a, b) => { let s = 0; for (let i = Math.round(a * R); i < b * R; i++) s += x[i] ** 2; return 10 * Math.log10(s / ((b - a) * R) + 1e-12); };
  const x = new Float32Array(R * 4); for (let i = 0; i < x.length; i++) { const t = i / R, an = t > 1 && t < 3; x[i] = (an ? .3 * Math.sin(2 * Math.PI * 220 * t) * (.6 + .4 * Math.sin(2 * Math.PI * 4 * t)) : 0) + zufall() * .01; } const y = entrausche(x, R, .8); ok(kraft(x, .2, .8) - kraft(y, .2, .8) > 12, 'Rauschen sinkt: ' + (kraft(x, .2, .8) - kraft(y, .2, .8)).toFixed(1) + ' dB'); ok(Math.abs(kraft(x, 1.3, 2.7) - kraft(y, 1.3, 2.7)) < 1, 'Stimme bleibt: ' + (kraft(x, 1.3, 2.7) - kraft(y, 1.3, 2.7)).toFixed(2) + ' dB');
  const s = bearbeite(x, R, { von: 1, bis: 3 }); ok(Math.abs(s.length / R - 2) < .01, 'Schnitt: ' + s.length / R); const h = bearbeite(ton(200, 2, R), R, { hoehe: 4 }); ok(Math.abs(h.length / R - 2) < .06, 'Höher, gleiche Dauer: ' + (h.length / R).toFixed(2)); const frequenz = (z, r) => { let n = 0; for (let i = Math.round(r * .5); i < r * 1.5; i++) if (z[i] <= 0 && z[i + 1] > 0) n++; return n; }; ok(Math.abs(frequenz(h, R) - 200 * 2 ** (4 / 12)) < 6, 'vier Halbtöne höher: ' + frequenz(h, R)); const l = bearbeite(ton(200, 2, R), R, { tempo: 1.25 }); ok(Math.abs(l.length / R - 1.6) < .05 && Math.abs(frequenz(l, R) - 200) < 4, 'schneller, gleiche Höhe: ' + (l.length / R).toFixed(2) + ' s, ' + frequenz(l, R)); ok(Math.abs(lautheit(bearbeite(x, R, { von: 1, bis: 3, laut: 4 }), R) - lautheit(s, R) - 4) < .6, '4 dB lauter');
  ok(raum(x, R).length > x.length && raum(x, R).every(Number.isFinite), 'Raum klingt nach'); ok(hall(x, R).length > x.length, 'Echo klingt nach'); ok([fluestern, funk, blech].every(f => f(x, R).every(Number.isFinite)), 'alle Klangfarben liefern Zahlen'); ok(mische([x, x.slice(0, R)], R).length >= x.length, 'Chor'); ok(waage(x, R, 0, 0) === x, 'Waage in Mitte ändert nichts'); }
console.log(gut + ' richtig, ' + schlecht + ' falsch'); process.exit(schlecht ? 1 : 0);
