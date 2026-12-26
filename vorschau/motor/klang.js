/* Klangwerkzeuge: umrechnen, Lautheit angleichen, Tempo ändern, Stille schneiden, WAV schreiben.
   Alles rechnet auf Mono-Float32. Läuft ohne Browser (tests/klang.test.js). */

/* Abtastrate ändern, mit gefenstertem Sinc. Kein Rauschen, keine Spiegelfrequenzen. */
export function umrechnen(x, von, nach) {
  if (von === nach) return x;
  const g = (a, b) => b ? g(b, a % b) : a, t = g(von, nach), L = nach / t, M = von / t;
  if (L > 1200) { /* krumme Verhältnisse: einmal linear auf ein nahes glattes Verhältnis verzichten, direkt rechnen */ return direkt(x, von, nach); }
  const halb = 16, grenz = Math.min(1, nach / von) * .94, breite = Math.ceil(halb / grenz), n = 2 * breite, bank = new Float32Array(L * n);
  for (let p = 0; p < L; p++) {
    let s = 0; const d = p / L;
    for (let i = 0; i < n; i++) { const u = i - breite + 1 - d, w = Math.abs(u) < breite ? kaiser(u / breite) : 0, z = u * grenz, v = (Math.abs(z) < 1e-8 ? 1 : Math.sin(Math.PI * z) / (Math.PI * z)) * w; bank[p * n + i] = v; s += v; }
    for (let i = 0; i < n; i++) bank[p * n + i] /= s;
  }
  const m = Math.floor(x.length * L / M), y = new Float32Array(m);
  for (let k = 0, pos = 0, ph = 0; k < m; k++) {
    let s = 0; const a = pos - breite + 1, o = ph * n;
    for (let i = Math.max(0, -a), e = Math.min(n, x.length - a); i < e; i++) s += x[a + i] * bank[o + i];
    y[k] = s; ph += M; while (ph >= L) { ph -= L; pos++; }
  }
  return y;
}
const BESSEL8 = bessel(8.6);
function bessel(x) { let s = 1, t = 1; for (let k = 1; k < 30; k++) { t *= (x / 2 / k) ** 2; s += t; } return s; }
const kaiser = u => bessel(8.6 * Math.sqrt(Math.max(0, 1 - u * u))) / BESSEL8;
function direkt(x, von, nach) {
  const q = von / nach, m = Math.floor(x.length / q), y = new Float32Array(m), grenz = Math.min(1, nach / von) * .94, breite = Math.ceil(16 / grenz);
  for (let k = 0; k < m; k++) {
    const p = k * q, a = Math.floor(p) - breite + 1; let s = 0, g = 0;
    for (let i = a; i < a + 2 * breite; i++) { const u = i - p, z = u * grenz, v = (Math.abs(z) < 1e-8 ? 1 : Math.sin(Math.PI * z) / (Math.PI * z)) * (Math.abs(u) < breite ? kaiser(u / breite) : 0); g += v; if (i >= 0 && i < x.length) s += x[i] * v; }
    y[k] = s / g;
  }
  return y;
}

/* Lautheit nach ITU-R BS.1770 (K-Gewichtung, mit Tor), in LUFS */
export function lautheit(x, rate) {
  const biquad = (b0, b1, b2, a1, a2) => { let x1 = 0, x2 = 0, y1 = 0, y2 = 0; return v => { const y = b0 * v + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2; x2 = x1; x1 = v; y2 = y1; y1 = y; return y; }; };
  const hoch = (() => { const f = 1681.974450955533, G = 3.999843853973347, Q = .7071752369554196, K = Math.tan(Math.PI * f / rate), V = 10 ** (G / 20), Vb = V ** .4996667741545416, a = 1 + K / Q + K * K; return biquad((V + Vb * K / Q + K * K) / a, 2 * (K * K - V) / a, (V - Vb * K / Q + K * K) / a, 2 * (K * K - 1) / a, (1 - K / Q + K * K) / a); })();
  const tief = (() => { const f = 38.13547087602444, Q = .5003270373238773, K = Math.tan(Math.PI * f / rate), a = 1 + K / Q + K * K; return biquad(1, -2, 1, 2 * (K * K - 1) / a, (1 - K / Q + K * K) / a); })();
  const block = Math.round(.1 * rate), e = []; let s = 0, n = 0;
  for (let i = 0; i < x.length; i++) { const v = tief(hoch(x[i])); s += v * v; if (++n === block) { e.push(s / block); s = 0; n = 0; } }
  if (n > block / 2) e.push(s / n);
  const fenster = []; for (let i = 0; i < Math.max(1, e.length - 3); i++) { const f = e.slice(i, i + 4); fenster.push(f.reduce((a, b) => a + b, 0) / f.length); }
  const L = p => -.691 + 10 * Math.log10(p + 1e-12), mittel = a => a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0;
  const laut = fenster.filter(p => L(p) > -70); if (!laut.length) return -Infinity;
  const tor = L(mittel(laut)) - 10; return L(mittel(laut.filter(p => L(p) > tor)));
}
/* Auf eine Ziel-Lautheit bringen, Spitzen weich begrenzen */
export function angleichen(x, rate, ziel = -18, hoechstens = 18) {
  const l = lautheit(x, rate); if (!Number.isFinite(l)) return x;
  const g = 10 ** (Math.max(-hoechstens, Math.min(hoechstens, ziel - l)) / 20), y = new Float32Array(x.length), k = .82, D = .985;
  for (let i = 0; i < x.length; i++) { const v = x[i] * g, a = Math.abs(v); y[i] = a <= k ? v : Math.sign(v) * (k + (D - k) * Math.tanh((a - k) / (D - k))); }
  return y;
}

/* Leises vorn und hinten abschneiden, etwas Luft lassen, Kanten weich */
export function zuschneiden(x, rate, { boden = 42, vorn = .03, hinten = .06 } = {}) {
  const f = Math.max(1, Math.round(.01 * rate)), n = Math.floor(x.length / f); if (n < 3) return x;
  const e = new Float32Array(n); let max = 0;
  for (let i = 0; i < n; i++) { let s = 0; for (let j = i * f; j < (i + 1) * f; j++) s += x[j] * x[j]; e[i] = Math.sqrt(s / f); if (e[i] > max) max = e[i]; }
  if (max < 1e-5) return new Float32Array(0);
  const t = Math.max(max * 10 ** (-boden / 20), 2e-4); let a = 0, b = n - 1; while (a < b && e[a] < t) a++; while (b > a && e[b] < t) b--;
  const von = Math.max(0, a * f - Math.round(vorn * rate)), bis = Math.min(x.length, (b + 1) * f + Math.round(hinten * rate)), y = x.slice(von, bis), r = Math.min(Math.round(.008 * rate), y.length >> 1);
  for (let i = 0; i < r; i++) { y[i] *= i / r; y[y.length - 1 - i] *= i / r; }
  return y;
}

/* Schneller oder langsamer, Tonhöhe bleibt (WSOLA) */
export function tempo(x, rate, faktor) {
  if (Math.abs(faktor - 1) < .01 || x.length < rate * .1) return x;
  const N = Math.round(.03 * rate) & ~1, H = N >> 1, such = Math.round(.008 * rate), m = Math.floor(x.length / faktor), y = new Float32Array(m + N), fenster = new Float32Array(N);
  for (let i = 0; i < N; i++) fenster[i] = .5 - .5 * Math.cos(2 * Math.PI * i / N);
  let vor = 0;
  for (let k = 0; k * H < m; k++) {
    const soll = Math.round(k * H * faktor); let p = soll;
    if (k) {
      const w = vor + H; let best = -Infinity;
      for (let d = -such; d <= such; d += 2) { const q = soll + d; if (q < 0 || q + H >= x.length) continue; let c = 0, e = 1e-9; for (let i = 0; i < H; i += 3) { const a = x[q + i], b = x[w + i] || 0; c += a * b; e += a * a; } c /= Math.sqrt(e); if (c > best) { best = c; p = q; } }
    }
    for (let i = 0; i < N; i++) y[k * H + i] += (x[p + i] || 0) * (k === 0 && i < H ? 1 : fenster[i]);
    vor = p;
  }
  return y.slice(0, m);
}

/* ---------- Klangfarben für Rollen und Regie ---------- */
/* Höher oder tiefer, samt Klangfarbe der Stimme: schneller abspielen und umrechnen. Die Dauer gleicht vorher das Tempo aus. */
export const hoeheRate = (rate, halbtoene) => Math.round(rate * 2 ** (halbtoene / 12) / 300) * 300;
const filter = (art, f, rate, q = .7071) => { const w = 2 * Math.PI * f / rate, c = Math.cos(w), a = Math.sin(w) / (2 * q), a0 = 1 + a, b1 = art === 'tief' ? 1 - c : -(1 + c), b0 = Math.abs(b1) / 2; let x1 = 0, x2 = 0, y1 = 0, y2 = 0; return v => { const y = (b0 * v + b1 * x1 + b0 * x2 + 2 * c * y1 - (1 - a) * y2) / a0; x2 = x1; x1 = v; y2 = y1; y1 = y; return y; }; };
/* Gedankenstimme: vier leiser und dumpfer werdende Wiederholungen */
export function hall(x, rate) {
  const y = new Float32Array(x.length + Math.round(.8 * rate)); y.set(x); let q = x;
  for (const [s, g] of [[.12, .4], [.25, .26], [.39, .16], [.55, .09]]) { const t = filter('tief', 2600, rate), h = filter('hoch', 220, rate), n = Math.round(s * rate), z = new Float32Array(q.length); for (let i = 0; i < q.length; i++) { z[i] = h(t(q[i])); y[i + n] += z[i] * g; } q = z; }
  return y;
}
/* Wie aus Funkgerät oder Telefon */
export function funk(x, rate) { const f = [filter('hoch', 380, rate), filter('hoch', 380, rate), filter('tief', 2900, rate), filter('tief', 2900, rate)], y = new Float32Array(x.length); for (let i = 0; i < x.length; i++) { let v = x[i]; for (const g of f) v = g(v); y[i] = Math.tanh(v * 5) * .3; } return y; }
/* Roboter: eine starre Schwingung und ein kurzes Rohr */
export function blech(x, rate) { const n = Math.round(.0065 * rate), y = new Float32Array(x.length), h = filter('hoch', 200, rate); for (let i = 0; i < x.length; i++) { const v = x[i] * (.45 + .55 * Math.sin(2 * Math.PI * 52 * i / rate)); y[i] = v + (i >= n ? y[i - n] * .62 : 0); } for (let i = 0; i < y.length; i++) y[i] = h(y[i]) * .7; return y; }
/* Klangwaage: Bässe und Höhen getrennt anheben oder absenken, je −1 bis 1 */
const kante = (art, f, db, rate) => { const A = 10 ** (db / 40), w = 2 * Math.PI * f / rate, c = Math.cos(w), a = Math.sin(w) / 2 * Math.SQRT2, q = 2 * Math.sqrt(A) * a, s = art === 'tief' ? 1 : -1, a0 = (A + 1) + s * (A - 1) * c + q, b0 = A * ((A + 1) - s * (A - 1) * c + q) / a0, b1 = s * 2 * A * ((A - 1) - s * (A + 1) * c) / a0, b2 = A * ((A + 1) - s * (A - 1) * c - q) / a0, a1 = -s * 2 * ((A - 1) + s * (A + 1) * c) / a0, a2 = ((A + 1) + s * (A - 1) * c - q) / a0; let x1 = 0, x2 = 0, y1 = 0, y2 = 0; return v => { const y = b0 * v + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2; x2 = x1; x1 = v; y2 = y1; y1 = y; return y; }; };
export function waage(x, rate, tief, hoch) { if (!tief && !hoch) return x; const t = kante('tief', 260, tief * 7, rate), h = kante('hoch', 3200, hoch * 8, rate), y = new Float32Array(x.length); for (let i = 0; i < x.length; i++) y[i] = h(t(x[i])); return y; }
export const faerbung = (x, rate, k) => k ? waage(x, rate, -k * .8, k) : x;
/* Flüstern: Der Klang des Mundes bleibt (lineare Vorhersage), statt der Stimmbänder klingt Luft */
export function fluestern(x, rate) {
  const N = Math.round(.03 * rate) & ~1, H = N >> 1, P = Math.min(48, 4 + Math.round(rate / 1000)), y = new Float32Array(x.length + N), w = new Float32Array(N), f = new Float64Array(N), r = new Float64Array(P + 1), a = new Float64Array(P + 1), b = new Float64Array(P + 1), von = Math.round(rate / 400), bis = Math.round(rate / 75); let s = 1234567, rest = 0;
  for (let i = 0; i < N; i++) w[i] = .5 - .5 * Math.cos(2 * Math.PI * (i + .5) / N); const luft = () => { s = Math.imul(s, 1664525) + 1013904223 | 0; return s / 2147483648; };
  for (let p = -H; p < x.length; p += H) {
    for (let i = 0; i < N; i++) f[i] = (x[p + i] || 0) * w[i]; for (let k = 0; k <= P; k++) { let c = 0; for (let i = k; i < N; i++) c += f[i] * f[i - k]; r[k] = c; } if (r[0] < 1e-7) continue;
    let st = 0; for (let k = von; k <= bis && k < N * .8; k += 2) { let c = 0; for (let i = k; i < N; i += 2) c += f[i] * f[i - k]; c = 2 * c / r[0] / (1 - k / N); if (c > st) st = c; } const stimmhaft = Math.max(0, Math.min(1, (st - .3) / .25)); rest += (stimmhaft - rest) * .6;
    r[0] *= 1.0001; let e = r[0]; a.fill(0); a[0] = 1; for (let i = 1; i <= P; i++) { let k = r[i]; for (let j = 1; j < i; j++) k += a[j] * r[i - j]; k = -k / e; for (let j = 1; j < i; j++) b[j] = a[j] + k * a[i - j]; for (let j = 1; j < i; j++) a[j] = b[j]; a[i] = k; e *= 1 - k * k; }
    const g = Math.sqrt(Math.max(0, e) * 3 / N / .375), z = new Float64Array(P); let zi = 0; for (let i = 0; i < N; i++) { let v = luft() * g; for (let j = 1; j <= P; j++) v -= a[j] * z[(zi - j + P) % P]; z[zi] = v; zi = (zi + 1) % P; const q = p + i; if (q >= 0 && q < y.length) y[q] += (v * rest + (x[q] || 0) * (1 - rest)) * w[i]; }
  }
  const h = filter('hoch', 320, rate), aus = y.slice(0, x.length); for (let i = 0; i < aus.length; i++) aus[i] = h(aus[i]); return aus;
}
/* Mehrere Stimmen gleichzeitig, leicht versetzt */
export function mische(teile, rate) { const n = Math.max(...teile.map(t => t.length)) + Math.round(.12 * rate), y = new Float32Array(n), g = 1 / Math.sqrt(teile.length); teile.forEach((t, k) => { const v = Math.round((k * 37 % 90) / 1000 * rate); for (let i = 0; i < t.length; i++) y[i + v] += t[i] * g; }); return y; }

export const stille = (s, rate) => new Float32Array(Math.max(0, Math.round(s * rate)));
export function zu16(x) { const y = new Int16Array(x.length); for (let i = 0; i < x.length; i++) { const v = x[i]; y[i] = v <= -1 ? -32768 : v >= 1 ? 32767 : Math.round(v * 32767); } return y; }
export function zuFloat(x) { const y = new Float32Array(x.length); for (let i = 0; i < x.length; i++) y[i] = x[i] / 32768; return y; }

/* Lautstärke je Balken für die Klangfläche, 0 bis 1 */
export function balken(x, n) {
  const y = new Float32Array(n), f = x.length / n, max = x instanceof Int16Array ? 32768 : 1;
  for (let i = 0; i < n; i++) { let s = 0, k = 0; const a = Math.floor(i * f), b = Math.max(a + 1, Math.floor((i + 1) * f)), schritt = Math.max(1, Math.floor((b - a) / 400)); for (let j = a; j < b && j < x.length; j += schritt) { const v = x[j] / max; s += v * v; k++; } y[i] = Math.min(1, Math.sqrt(s / Math.max(1, k)) * 3.4); }
  return y;
}

export function wav(x16, rate) { const b = new ArrayBuffer(44 + x16.length * 2); new Uint8Array(b).set(wavKopf(x16.length, rate)); new Int16Array(b, 44).set(x16); return b; }
export function wavKopf(n, rate) {
  const b = new ArrayBuffer(44), v = new DataView(b), t = (o, s) => { for (let i = 0; i < s.length; i++) v.setUint8(o + i, s.charCodeAt(i)); };
  t(0, 'RIFF'); v.setUint32(4, 36 + n * 2, true); t(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, rate, true); v.setUint32(28, rate * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); t(36, 'data'); v.setUint32(40, n * 2, true);
  return new Uint8Array(b);
}

/* Wie gut taugt eine Aufnahme zum Klonen? Misst Sprechdauer, Pegel, Übersteuerung und Rauschabstand. */
export function pruefe(x, rate) {
  const f = Math.round(.02 * rate), n = Math.floor(x.length / f), e = []; let spitze = 0, zuLaut = 0;
  for (let i = 0; i < n; i++) { let s = 0; for (let j = i * f; j < (i + 1) * f; j++) { const a = Math.abs(x[j]); s += a * a; if (a > spitze) spitze = a; if (a > .985) zuLaut++; } e.push(10 * Math.log10(s / f + 1e-10)); }
  const sort = [...e].sort((a, b) => a - b), q = p => sort[Math.min(n - 1, Math.floor(p * n))] ?? -100, laut = q(.9), boden = q(.08), grenze = Math.max(boden + (laut - boden) * .4, laut - 25);
  const sprache = e.filter(v => v > grenze).length * .02;
  return { dauer: x.length / rate, sprache, pegel: laut, abstand: laut - boden, spitze, uebersteuert: zuLaut / Math.max(1, x.length) > .0004 };
}
/* Vorlage zum Klonen: Tiefbass weg, Stille kürzen, Pegel setzen, immer in einer Pause enden.
   Bricht die Vorlage mitten im Wort ab, stolpert das Modell am Anfang jedes Satzes. */
export function vorlage(x, rate, hoechstens = 22, pause = .45) {
  let y = new Float32Array(x.length), l = 0, lx = 0; const a = Math.exp(-2 * Math.PI * 60 / rate);
  for (let i = 0; i < x.length; i++) { l = a * (l + x[i] - lx); lx = x[i]; y[i] = l; }
  const { f, n, e, max } = rahmen(y, rate); let ruhig = 0; while (ruhig < n && e[n - 1 - ruhig] < Math.max(max * .04, 3e-4)) ruhig++;
  const mitten = ruhig * f < .1 * rate;
  y = zuschneiden(y, rate, { boden: 36, vorn: .05, hinten: .02 }); y = pausenKuerzen(y, rate, pause);
  if (mitten || y.length > hoechstens * rate) { const p = schlussPause(y, rate, Math.min(hoechstens, y.length / rate)); if (p) y = zuschneiden(y.slice(0, p), rate, { boden: 36, vorn: 0, hinten: .02 }); }
  y = angleichen(y, rate, -19, 50); const aus = new Float32Array(y.length + Math.round(.08 * rate)); aus.set(y);
  const r = Math.min(Math.round(.02 * rate), y.length); for (let i = 0; i < r; i++) aus[y.length - 1 - i] *= i / r;
  return aus;
}
/* Mittlerer Grundton einer Stimme in Hertz, 0 wenn nichts Stimmhaftes da ist */
export function grundton(x, rate) {
  const s = Math.max(1, Math.round(rate / 8000)), r = rate / s, n = Math.floor(x.length / s), y = new Float32Array(n), t = filter('tief', 900, rate); for (let i = 0, k = 0; i < x.length && k < n; i++) { const v = t(x[i]); if (i % s === s - 1) y[k++] = v; } const L = Math.round(.045 * r), H = Math.round(.03 * r), von = Math.floor(r / 420), bis = Math.ceil(r / 58), aus = []; let max = 0; for (let i = 0; i < n; i++) max = Math.max(max, Math.abs(y[i]));
  for (let a = 0; a + L + bis < n; a += H) { let e = 0; for (let i = 0; i < L; i++) e += y[a + i] ** 2; if (Math.sqrt(e / L) < max * .06) continue; const k = new Float32Array(bis + 1); let best = 0; for (let v = von; v <= bis; v++) { let c = 0, f = 0; for (let i = 0; i < L; i++) { c += y[a + i] * y[a + i + v]; f += y[a + i + v] ** 2; } k[v] = c / Math.sqrt(e * f + 1e-12); if (k[v] > best) best = k[v]; } if (best < .6) continue; for (let v = von + 1; v < bis; v++) if (k[v] > best * .9 && k[v] >= k[v - 1] && k[v] >= k[v + 1]) { aus.push(r / v); break; } }
  if (aus.length < 5) return 0; aus.sort((a, b) => a - b); return Math.round(aus[aus.length >> 1]);
}
/* Lange Aufnahme: die Stelle, an der am dichtesten und gleichmäßigsten gesprochen wird. Gibt Anfang und Ende in Sekunden. */
export function besteStelle(x, rate, sek = 24) {
  const ganz = x.length / rate; if (ganz <= sek + 4) return [0, ganz]; const { f, n, e } = rahmen(x, rate), db = Array.from(e, v => 20 * Math.log10(v + 1e-6)), sort = [...db].sort((a, b) => a - b), laut = sort[Math.floor(n * .9)], boden = sort[Math.floor(n * .08)], grenze = Math.max(boden + (laut - boden) * .4, laut - 25), w = Math.round(sek * rate / f), schritt = Math.round(.5 * rate / f); let best = 0, punkte = -Infinity;
  const spricht = new Float64Array(n + 1), summe = new Float64Array(n + 1), quad = new Float64Array(n + 1), still = new Float64Array(n + 1); for (let i = 0; i < n; i++) { const s = db[i] > grenze; spricht[i + 1] = spricht[i] + s; summe[i + 1] = summe[i] + (s ? db[i] : 0); quad[i + 1] = quad[i] + (s ? db[i] ** 2 : 0); still[i + 1] = still[i] + (s ? 0 : db[i]); }
  for (let i = 0; i + w <= n; i += schritt) { const s = spricht[i + w] - spricht[i], m = s ? (summe[i + w] - summe[i]) / s : 0, streu = s ? Math.sqrt(Math.max(0, (quad[i + w] - quad[i]) / s - m * m)) : 9, ruhe = w - s, r = ruhe > 5 ? (still[i + w] - still[i]) / ruhe : m - 20, p = Math.min(.85, s / w) * 40 + (m - r) * .5 - streu * .8 + Math.min(0, m - laut + 8) - (s / w > .97 ? 8 : 0); if (p > punkte) { punkte = p; best = i; } }
  return [best * f / rate, Math.min(ganz, (best + w) * f / rate)];
}
/* Die letzte richtige Pause (ab 0,16 s) vor der Grenze, sonst die leiseste Stelle im letzten Viertel */
function schlussPause(x, rate, sek) {
  const { f, e, max } = rahmen(x, rate), bis = Math.min(e.length, Math.floor(sek * rate / f)), t = Math.max(max * .04, 3e-4); let leise = 0;
  for (let i = bis - 1; i > bis * .5; i--) { if (e[i] < t) leise++; else { if (leise >= 8) return (i + 1 + (leise >> 1)) * f; leise = 0; } }
  let p = bis, m = Infinity; for (let i = Math.floor(bis * .75); i < bis; i++) { const v = e[i] + (e[i - 1] || 0) + (e[i + 1] || 0); if (v < m) { m = v; p = i; } } return p * f;
}
function rahmen(x, rate) { const f = Math.round(.02 * rate), n = Math.floor(x.length / f), e = new Float32Array(n); let max = 0; for (let i = 0; i < n; i++) { let s = 0; for (let j = i * f; j < (i + 1) * f; j++) s += x[j] * x[j]; e[i] = Math.sqrt(s / f); if (e[i] > max) max = e[i]; } return { f, n, e, max }; }
export function pausenKuerzen(x, rate, max = .45) {
  const { f, n, e, max: M } = rahmen(x, rate), t = Math.max(M * .022, 3e-4), darf = Math.round(max * rate / f), teile = []; let leise = 0, von = 0;
  for (let i = 0; i <= n; i++) {
    if (i < n && e[i] < t) { leise++; continue; }
    if (leise > darf) { const a = i - leise + (darf >> 1), b = i - (darf >> 1); teile.push(x.subarray(von * f, a * f)); von = b; }
    leise = 0;
  }
  teile.push(x.subarray(von * f)); const y = new Float32Array(teile.reduce((s, p) => s + p.length, 0)); let o = 0; for (const p of teile) { y.set(p, o); o += p.length; } return y;
}

/* ---------- Bearbeiten ---------- */
/* Schnelle Fouriertransformation an Ort und Stelle, n ist eine Zweierpotenz */
function fft(re, im, rueck) {
  const n = re.length; for (let i = 1, j = 0; i < n; i++) { let b = n >> 1; for (; j & b; b >>= 1) j ^= b; j ^= b; if (i < j) { let t = re[i]; re[i] = re[j]; re[j] = t; t = im[i]; im[i] = im[j]; im[j] = t; } }
  for (let l = 2; l <= n; l <<= 1) { const w = (rueck ? 2 : -2) * Math.PI / l, cw = Math.cos(w), sw = Math.sin(w), h = l >> 1; for (let i = 0; i < n; i += l) { let c = 1, s = 0; for (let k = 0; k < h; k++) { const a = i + k, b = a + h, x = re[b] * c - im[b] * s, y = re[b] * s + im[b] * c; re[b] = re[a] - x; im[b] = im[a] - y; re[a] += x; im[a] += y; const q = c * cw - s * sw; s = c * sw + s * cw; c = q; } } }
  if (rueck) for (let i = 0; i < n; i++) { re[i] /= n; im[i] /= n; }
}
/* Rauschen entfernen: lernt aus den leisesten Stellen, wie das Rauschen klingt, und zieht es ab. staerke 0 bis 1 */
export function entrausche(x, rate, staerke = .7) {
  if (!staerke || x.length < rate * .4) return x; const N = 2 ** Math.round(Math.log2(rate * .032)), H = N >> 2, B = (N >> 1) + 1, w = new Float32Array(N), re = new Float64Array(N), im = new Float64Array(N), T = Math.ceil((x.length + N) / H); for (let i = 0; i < N; i++) w[i] = .5 - .5 * Math.cos(2 * Math.PI * i / N);
  const lies = t => { for (let i = 0, p = t * H - N + H; i < N; i++) { re[i] = (x[p + i] || 0) * w[i]; im[i] = 0; } fft(re, im); };
  /* Grundrauschen je Frequenz: Mittel der leisesten 15 % von höchstens 600 Rahmen */
  const probe = [], schritt = Math.max(1, Math.floor(T / 600)); for (let t = 3; t < T - 3; t += schritt) { lies(t); const m = new Float32Array(B); let e = 0; for (let k = 0; k < B; k++) { m[k] = Math.hypot(re[k], im[k]); e += m[k] ** 2; } if (e > 1e-9) probe.push({ m, e }); }
  if (probe.length < 6) return x; probe.sort((a, b) => a.e - b.e); const ruhig = probe.slice(0, Math.max(4, Math.ceil(probe.length * .15))), boden = new Float32Array(B); for (const p of ruhig) for (let k = 0; k < B; k++) boden[k] += p.m[k] / ruhig.length;
  const y = new Float32Array(x.length), alt = new Float32Array(B).fill(1), g = new Float32Array(B), rest = 10 ** (-(6 + 20 * staerke) / 20), ueber = 1.2 + 1.3 * staerke;
  for (let t = 0; t < T; t++) {
    lies(t); for (let k = 0; k < B; k++) { const m = Math.hypot(re[k], im[k]) + 1e-12, v = Math.max(rest, 1 - (ueber * boden[k] / m) ** 2); alt[k] = v > alt[k] ? v * .7 + alt[k] * .3 : v * .35 + alt[k] * .65; } for (let k = 0; k < B; k++) g[k] = (alt[Math.max(0, k - 1)] + 2 * alt[k] + alt[Math.min(B - 1, k + 1)]) / 4;
    for (let k = 0; k < B; k++) { re[k] *= g[k]; im[k] *= g[k]; if (k && k < N - k) { re[N - k] = re[k]; im[N - k] = -im[k]; } } fft(re, im, true); for (let i = 0, p = t * H - N + H; i < N; i++) if (p + i >= 0 && p + i < y.length) y[p + i] += re[i] * w[i] / 1.5;
  }
  return y;
}
/* Raumklang: vier Kammfilter und zwei Allpässe, kurz und dezent */
export function raum(x, rate, anteil = .22) {
  const n = x.length + Math.round(.9 * rate), nass = new Float32Array(n), t = filter('tief', 4200, rate), h = filter('hoch', 180, rate); for (const [ms, g] of [[29.7, .74], [37.1, .7], [41.1, .68], [43.7, .66]]) { const d = Math.round(ms / 1000 * rate), p = new Float32Array(d); for (let i = 0, k = 0; i < n; i++, k = (k + 1) % d) { const v = (x[i] || 0) + p[k] * g; nass[i] += p[k] / 4; p[k] = v; } }
  for (const ms of [5, 1.7]) { const d = Math.round(ms / 1000 * rate), p = new Float32Array(d); for (let i = 0, k = 0; i < n; i++, k = (k + 1) % d) { const v = nass[i] - .7 * p[k], a = p[k] + .7 * v; p[k] = v; nass[i] = a; } } for (let i = 0; i < n; i++) nass[i] = (x[i] || 0) * (1 - anteil * .3) + h(t(nass[i])) * anteil * 1.6; return nass;
}
/* ---------- Klangkette ----------
   Alles, was eine Stimme oder Aufnahme formt, in fester Reihenfolge. 0 heißt jeweils: unverändert. */
export const KETTE = { koerper: 0, hauch: 0, rau: 0, zittern: 0, bass: 0, mitte: 0, hoehen: 0, dichte: 0, raum: 0 };
const GRENZE = { koerper: 1, hauch: 1, rau: 1, zittern: 1, bass: 12, mitte: 12, hoehen: 12, dichte: 1, raum: 1 };
/* Mehrere Ketten zusammenzählen: Stimme, Rolle, Zeile und Gesamtklang. Nur was nicht 0 ist, bleibt stehen. */
export function mischeKette(...k) { const aus = {}; for (const n in KETTE) { const s = k.reduce((s, x) => s + (x?.[n] || 0), 0), v = Math.round(Math.max(n === 'koerper' || GRENZE[n] === 12 ? -GRENZE[n] : 0, Math.min(GRENZE[n], s)) * 100) / 100; if (v) aus[n] = v; } return Object.keys(aus).length ? aus : null; }
const glocke = (f, db, rate, q = .9) => { const A = 10 ** (db / 40), w = 2 * Math.PI * f / rate, c = Math.cos(w), a = Math.sin(w) / (2 * q), a0 = 1 + a / A, b0 = (1 + a * A) / a0, b1 = -2 * c / a0, b2 = (1 - a * A) / a0, a2 = (1 - a / A) / a0; let x1 = 0, x2 = 0, y1 = 0, y2 = 0; return v => { const y = b0 * v + b1 * x1 + b2 * x2 - b1 * y1 - a2 * y2; x2 = x1; x1 = v; y2 = y1; y1 = y; return y; }; };
/* Körpergröße: verschiebt die Klangfarbe (Formanten), der Grundton bleibt. faktor über 1 klingt kleiner und heller. */
export function formanten(x, rate, faktor) {
  if (Math.abs(faktor - 1) < .01 || x.length < rate * .05) return x; const N = 2 ** Math.round(Math.log2(rate * .045)), H = N >> 2, B = (N >> 1) + 1, L = Math.round(rate * .0027), w = new Float32Array(N), re = new Float64Array(N), im = new Float64Array(N), er = new Float64Array(N), ei = new Float64Array(N), g = new Float64Array(B), y = new Float32Array(x.length), T = Math.ceil((x.length + N) / H); for (let i = 0; i < N; i++) w[i] = .5 - .5 * Math.cos(2 * Math.PI * i / N);
  for (let t = 0; t < T; t++) {
    const p = t * H - N + H; let e = 0; for (let i = 0; i < N; i++) { re[i] = (x[p + i] || 0) * w[i]; im[i] = 0; e += re[i] ** 2; } if (e < 1e-8) continue; fft(re, im);
    /* Hüllkurve: Logarithmus des Spektrums glätten */
    for (let k = 0; k < N; k++) { er[k] = Math.log(Math.hypot(re[k], im[k]) + 1e-7); ei[k] = 0; } fft(er, ei, true); for (let q = L; q <= N - L; q++) er[q] = 0; ei.fill(0); er[L - 1] *= .5; er[N - L + 1] *= .5; fft(er, ei);
    for (let k = 0; k < B; k++) { const q = k / faktor, a = Math.min(B - 2, Math.floor(q)), z = Math.min(1, q - a); g[k] = Math.exp(Math.max(-3.2, Math.min(2.6, er[a] * (1 - z) + er[a + 1] * z - er[k]))); }
    for (let k = 0; k < B; k++) { re[k] *= g[k]; im[k] *= g[k]; if (k && k < N - k) { re[N - k] = re[k]; im[N - k] = -im[k]; } } fft(re, im, true); for (let i = 0; i < N; i++) if (p + i >= 0 && p + i < y.length) y[p + i] += re[i] * w[i] / 1.5;
  }
  return y;
}
/* Rau: die Stimmbänder schwingen unregelmäßig. Zittern: langsames Schwanken von Höhe und Lautstärke. */
function rauh(x, rate, a) { const y = new Float32Array(x.length), t = filter('tief', 55, rate); let s = 99; for (let i = 0; i < x.length; i++) { s = Math.imul(s, 1664525) + 1013904223 | 0; const m = t(s / 2147483648) * 9 + .35 * Math.sin(2 * Math.PI * 68 * i / rate); y[i] = Math.tanh(x[i] * (1 + a * .75 * Math.max(-1.2, Math.min(1.2, m))) * (1 + a * 1.6)) / (1 + a * .9); } return y; }
function zittern(x, rate, a) { const y = new Float32Array(x.length), tiefe = a * .0011 * rate; for (let i = 0; i < x.length; i++) { const t = i / rate, m = Math.sin(2 * Math.PI * 5.3 * t + 1.4 * Math.sin(2 * Math.PI * .7 * t)), p = i - tiefe * (1 + m), k = Math.floor(p), z = p - k; y[i] = ((x[k] || 0) * (1 - z) + (x[k + 1] || 0) * z) * (1 - a * .28 * (.5 + .5 * m)); } return y; }
/* Dichte: leise Stellen näher an die lauten holen, wie im Tonstudio */
export function verdichte(x, rate, a) { let e = 0; const an = Math.exp(-1 / (.004 * rate)), ab = Math.exp(-1 / (.12 * rate)), y = new Float32Array(x.length), g = 1 - 1 / (1 + 3.5 * a), schwelle = -34 + 8 * (1 - a); for (let i = 0; i < x.length; i++) { const v = Math.abs(x[i]); e = v > e ? an * e + (1 - an) * v : ab * e + (1 - ab) * v; const db = 20 * Math.log10(e + 1e-6); y[i] = x[i] * 10 ** (-Math.max(0, db - schwelle) * g / 20); } return y; }
export function formeKette(x, rate, k, halbtoeneZurueck = 0) {
  k = { ...KETTE, ...k }; const f = 2 ** ((-k.koerper * 4 - halbtoeneZurueck) / 12); if (f !== 1) x = formanten(x, rate, f);
  if (k.hauch) { const w = fluestern(x, rate), y = new Float32Array(x.length); for (let i = 0; i < y.length; i++) y[i] = x[i] * (1 - .55 * k.hauch) + w[i] * .9 * k.hauch; x = y; }
  if (k.rau) x = rauh(x, rate, k.rau); if (k.zittern) x = zittern(x, rate, k.zittern);
  const eq = [k.bass && kante('tief', 220, k.bass, rate), k.mitte && glocke(1500, k.mitte, rate), k.hoehen && kante('hoch', 3800, k.hoehen, rate)].filter(Boolean); if (eq.length) { const y = new Float32Array(x.length); for (let i = 0; i < y.length; i++) { let v = x[i]; for (const g of eq) v = g(v); y[i] = v; } x = y; }
  return k.dichte ? verdichte(x, rate, k.dichte) : x;
}
/* Eine Aufnahme als andere Stimme: Halbtöne und Körpergröße. natur: Beim Verschieben bleibt die Körpergröße. */
export function versetze(x, rate, hoehe, koerper = 0, natur = true) { if (hoehe) x = umrechnen(tempo(x, rate, 1 / 2 ** (hoehe / 12)), hoeheRate(rate, hoehe), rate); return koerper || natur && hoehe ? formeKette(x, rate, { koerper }, natur ? hoehe : 0) : x; }
/* Alles, was der Bearbeiter kann, in fester Reihenfolge. Zeiten in Sekunden, laut in dB. weg: Bereiche, die herausgeschnitten sind, [[von, bis], …] */
export const ROH = { von: 0, bis: 0, weg: null, rauschen: 0, tempo: 1, hoehe: 0, natur: false, laut: 0, ziel: -18, fx: '', pausen: false, ein: 0, aus: 0, kette: null };
/* Die Teile, die nach dem Schneiden übrig bleiben */
export function bleibt(ganz, weg) { const w = [...(weg || [])].sort((a, b) => a[0] - b[0]), aus = []; let o = 0; for (const [a, b] of w) { if (a > o) aus.push([o, a]); o = Math.max(o, b); } if (o < ganz) aus.push([o, ganz]); return aus; }
export function schneideHeraus(x, rate, weg) {
  if (!weg?.length) return x; const teile = bleibt(x.length / rate, weg).map(([a, b]) => x.slice(Math.round(a * rate), Math.round(b * rate))).filter(t => t.length), r = Math.round(.006 * rate), y = new x.constructor(teile.reduce((s, t) => s + t.length, 0)); let o = 0;
  teile.forEach((t, n) => { const m = Math.min(r, t.length >> 1); if (n) for (let i = 0; i < m; i++) t[i] *= i / m; if (n < teile.length - 1) for (let i = 0; i < m; i++) t[t.length - 1 - i] *= i / m; y.set(t, o); o += t.length; }); return y;
}
export function bearbeite(x, rate, o, melde = () => {}) {
  o = { ...ROH, ...o }; let y = schneideHeraus(x.slice(Math.max(0, Math.round(o.von * rate)), o.bis ? Math.min(x.length, Math.round(o.bis * rate)) : x.length), rate, o.weg); if (o.rauschen) y = entrausche(y, rate, o.rauschen); melde(.4); if (o.pausen) y = pausenKuerzen(y, rate, .45);
  const f = 2 ** (o.hoehe / 12); if (o.hoehe) y = umrechnen(y, hoeheRate(rate, o.hoehe), rate); if (Math.abs(o.tempo / f - 1) > .005) y = tempo(y, rate, o.tempo / f); melde(.6);
  if (o.kette || o.natur && o.hoehe) y = formeKette(y, rate, o.kette, o.natur ? o.hoehe : 0); if (o.fx === 'f') y = fluestern(y, rate); if (o.fx === 'b') y = blech(y, rate); if (o.fx === 'r') y = funk(y, rate);
  y = angleichen(y, rate, o.ziel + o.laut, 30); if (o.fx === 'h') y = hall(y, rate); if (o.kette?.raum) y = raum(y, rate, o.kette.raum * .6);
  const blende = (s, v) => { const n = Math.min(y.length, Math.round(Math.max(.004, s) * rate)); for (let i = 0; i < n; i++) y[v ? i : y.length - 1 - i] *= .5 - .5 * Math.cos(Math.PI * i / n); }; blende(o.ein, true); blende(o.aus, false); melde(1); return y;
}
