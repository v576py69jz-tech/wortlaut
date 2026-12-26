/* Untertitel aus Sprechzeiten: [{ von, bis, roh, rolle }] → SRT, WebVTT oder Textbuch mit Zeiten */
const zz = (n, l = 2) => String(n).padStart(l, '0');
export const marke = (s, k = ',') => { const ms = Math.max(0, Math.round(s * 1000)); return `${zz(Math.floor(ms / 3600000))}:${zz(Math.floor(ms / 60000) % 60)}:${zz(Math.floor(ms / 1000) % 60)}${k}${zz(ms % 1000, 3)}`; };
/* Lange Stücke in lesbare Häppchen teilen, die Zeit nach Zeichen verteilt */
export function haeppchen(zeiten, max = 80) {
  const aus = []; for (const z of zeiten) { const t = (z.roh || '').trim(); if (!t) continue; const w = t.split(/\s+/), teile = []; let j = ''; for (const x of w) { if (j && (j + ' ' + x).length > max || j.length > max * .45 && /[.!?…]["“”»]?$/.test(j)) { teile.push(j); j = x; } else j = j ? j + ' ' + x : x; } if (j) teile.push(j);
    const ganz = teile.reduce((s, x) => s + x.length, 0); let o = z.von; for (const x of teile) { const e = o + (z.bis - z.von) * x.length / ganz; aus.push({ von: o, bis: e, text: x, rolle: z.rolle }); o = e; } } return aus;
}
const zeilig = t => { if (t.length <= 42) return t; const m = t.length / 2; let b = -1; for (let i = t.indexOf(' '); i >= 0; i = t.indexOf(' ', i + 1)) if (b < 0 || Math.abs(i - m) < Math.abs(b - m)) b = i; return b < 0 ? t : t.slice(0, b) + '\n' + t.slice(b + 1); };
export const srt = (zeiten, namen) => haeppchen(zeiten).map((h, i) => `${i + 1}\n${marke(h.von)} --> ${marke(h.bis)}\n${zeilig((namen && h.rolle ? h.rolle + ': ' : '') + h.text)}\n`).join('\n');
export const vtt = (zeiten, namen) => 'WEBVTT\n\n' + haeppchen(zeiten).map(h => `${marke(h.von, '.')} --> ${marke(h.bis, '.')}\n${namen && h.rolle ? `<v ${h.rolle}>` : ''}${zeilig(h.text)}\n`).join('\n');
export const textbuch = zeiten => zeiten.filter(z => z.roh).map(z => `[${marke(z.von).slice(0, 8)}] ${z.rolle ? z.rolle + ': ' : ''}${z.roh}`).join('\n');
