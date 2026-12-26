/* Liest PDF, Word und Text ein. Heraus kommt immer dasselbe: eine Liste von Absätzen mit Einzug,
   Ausrichtung, Auszeichnung und Farbe. Was davon Rolle, Rede oder Regie ist, entscheidet stueck.js.
   Läuft ohne Browser (tests/dokument.test.js), das Dokument verlässt das Gerät nie. */

const glatt = s => s.replace(/[\u200B-\u200D\uFEFF\u00AD]/g, '').replace(/[\u00A0\u2000-\u200A\u202F\t]/g, ' ');
const LABEL = /^([\p{Lu}\p{N}][\p{L}\p{N} .,’'&+/()-]{0,38}?)\s*:$/u;

/* Läufe zu einem Absatz: Anteil fett und kursiv, häufigste Farbe */
export function absatz(laeufe, mehr = {}) {
  const l = []; for (const r of laeufe) { const t = r.t.replace(/ {2,}/g, ' '); if (!t) continue; const v = l.at(-1); if (v && v.b === !!r.b && v.i === !!r.i && v.f === (r.f || null)) v.t += t; else l.push({ t, b: !!r.b, i: !!r.i, f: r.f || null }); }
  if (l.length) { l[0].t = l[0].t.trimStart(); l.at(-1).t = l.at(-1).t.trimEnd(); }
  const t = l.map(r => r.t).join('').replace(/ {2,}/g, ' ').trim(), n = l.reduce((s, r) => s + r.t.trim().length, 0) || 1, farben = {}; for (const r of l) farben[r.f] = (farben[r.f] || 0) + r.t.trim().length;
  const f = Object.entries(farben).sort((a, b) => b[1] - a[1])[0]?.[0];
  return { t, laeufe: l.filter(r => r.t), b: l.reduce((s, r) => s + (r.b ? r.t.trim().length : 0), 0) / n, i: l.reduce((s, r) => s + (r.i ? r.t.trim().length : 0), 0) / n, f: f && f !== 'null' ? f : null, label: null, x: 0, mitte: false, gross: 1, seite: 1, ...mehr };
}

/* ---------- PDF ---------- */
/* pdfjs kommt von außen, damit die Seite es erst lädt, wenn jemand ein PDF öffnet */
export async function ausPdf(pdfjs, daten, melde = () => {}) {
  const d = await pdfjs.getDocument({ data: daten, isEvalSupported: false, disableFontFace: true, useSystemFonts: false, stopAtErrors: false, verbosity: 0 }).promise, umk = pdfjs.OPS, seiten = [];
  try {
    for (let n = 1; n <= d.numPages; n++) {
      const s = await d.getPage(n), [t, o] = await Promise.all([s.getTextContent(), s.getOperatorList().catch(() => null)]), [x0, , x1, y1] = s.view, farben = o ? zeichenFarben(o, umk) : [];
      const schrift = {}, art = f => schrift[f] ||= (() => { let name = ''; try { name = s.commonObjs.get(f)?.name || ''; } catch {} return { b: /bold|black|heavy|semib|demi|fett/i.test(name), i: /ital|obliq|kursiv/i.test(name) }; })();
      let z = 0; const stuecke = [];
      for (const i of t.items) {
        const str = glatt(i.str || ''); if (!str) continue; const nackt = str.replace(/\s/g, ''); let f = null;
        if (nackt) { f = farben[Math.min(farben.length - 1, z + (nackt.length >> 1))] || null; z += nackt.length; }
        const gr = Math.hypot(i.transform[2], i.transform[3]) || i.height || 10; stuecke.push({ t: str, x: i.transform[4] - x0, y: y1 - i.transform[5], w: i.width, gr, leer: !nackt, f, ...art(i.fontName) });
      }
      seiten.push({ nr: n, breite: x1 - x0, hoehe: y1 - s.view[1], stuecke }); s.cleanup(); melde(n, d.numPages);
    }
  } finally { await d.destroy?.(); }
  return absaetzeAusSeiten(seiten);
}
/* Farbe jedes sichtbaren Zeichens, in der Reihenfolge, in der die Seite geschrieben ist */
function zeichenFarben(o, OPS) {
  const aus = [], stapel = []; let f = '#000000';
  for (let i = 0; i < o.fnArray.length; i++) {
    const a = o.argsArray[i];
    switch (o.fnArray[i]) {
      case OPS.save: stapel.push(f); break; case OPS.restore: f = stapel.pop() ?? f; break;
      case OPS.setFillRGBColor: f = typeof a[0] === 'string' ? a[0] : '#' + [...a].slice(0, 3).map(v => Math.round(v).toString(16).padStart(2, '0')).join(''); break;
      case OPS.showText: for (const g of a[0]) if (g && typeof g === 'object') for (const c of (g.unicode || '').replace(/[\s\u200B-\u200D\uFEFF\u00AD]/g, '')) aus.push(f); break;
    }
  }
  return aus;
}

export function absaetzeAusSeiten(seiten) {
  /* 1. Zeilen bilden, bei großen Lücken in Spalten teilen */
  const alle = [];
  for (const s of seiten) {
    const zeilen = []; for (const p of s.stuecke) { if (p.leer) continue; const z = zeilen.find(z => Math.abs(z.y - p.y) < Math.max(2, p.gr * .32)); if (z) z.p.push(p); else zeilen.push({ y: p.y, p: [p] }); }
    zeilen.sort((a, b) => a.y - b.y);
    for (const z of zeilen) {
      z.p.sort((a, b) => a.x - b.x); const teile = []; let v = null;
      for (const p of z.p) { const luecke = v ? p.x - (v.x + v.w) : 0; if (!v || luecke > Math.max(9, p.gr * 1.15)) teile.push({ x: p.x, laeufe: [{ ...p }], xe: p.x + p.w }); else { const t = teile.at(-1), l = t.laeufe.at(-1); if (luecke > p.gr * .14 && !/\s$/.test(l.t) && !/^\s/.test(p.t)) l.t += ' '; t.laeufe.push({ ...p }); t.xe = p.x + p.w; } v = p; }
      for (const t of teile) t.t = t.laeufe.map(l => l.t).join('').trim();
      alle.push({ seite: s.nr, y: z.y, hoehe: s.hoehe, breite: s.breite, x: teile[0].x, xe: teile.at(-1).xe, gr: Math.max(...z.p.map(p => p.gr)), teile, t: teile.map(t => t.t).join(' ') });
    }
  }
  /* 2. Seitenzahlen und Kopfzeilen weg. Kopfzeile heißt: gleicher Text an gleicher Stelle auf vielen Seiten, höchstens die Seitenzahl darin zählt mit. */
  const aussen = z => z.y < z.hoehe * .09 || z.y > z.hoehe * .91, platz = z => '|' + Math.round(z.y / 4), rand = {}, mitZahl = {}, genug = Math.max(3, seiten.length * .25);
  for (const z of alle) if (aussen(z)) { (rand[z.t + platz(z)] ||= new Set()).add(z.seite); const n = z.t.match(/\d+/g); if (n) for (const k of n) (mitZahl[z.t.replace(k, '#') + platz(z) + '|' + (Number(k) - z.seite)] ||= new Set()).add(z.seite); }
  const zeilen = alle.filter(z => !aussen(z) || !(/^(?:Seite\s*)?[-–]?\s*\d{1,3}\s*[-–]?(?:\s*(?:von|\/)\s*\d+)?$/i.test(z.t) || rand[z.t + platz(z)].size >= genug || (z.t.match(/\d+/g) || []).some(k => mitZahl[z.t.replace(k, '#') + platz(z) + '|' + (Number(k) - z.seite)].size >= Math.max(3, seiten.length * .5))));
  if (!zeilen.length) return [];
  /* 3. Maße des Dokuments: linker Rand, Textspalte, Zeilenabstand, Schriftgröße */
  const haeufig = (werte, schritt) => { const m = new Map(); for (const w of werte) { const k = Math.round(w / schritt); m.set(k, (m.get(k) || 0) + 1); } return [...m].sort((a, b) => b[1] - a[1]).map(([k, n]) => [k * schritt, n]); };
  const links = Math.min(...haeufig(zeilen.map(z => z.x), 2).filter(([, n]) => n >= Math.max(2, zeilen.length * .01)).map(([x]) => x), Infinity), gr = haeufig(zeilen.map(z => z.gr), .5)[0][0];
  const zweite = haeufig(zeilen.filter(z => z.teile.length > 1 && Math.abs(z.x - links) < 5).map(z => z.teile[1].x), 2)[0], spalte = zweite && zweite[1] >= Math.max(2, zeilen.length * .01) ? zweite[0] : null;
  if (spalte) for (const z of zeilen) if (z.teile.length === 1 && Math.abs(z.x - links) < 5) { const l = z.teile[0].laeufe, i = l.findIndex((p, k) => k && Math.abs(p.x - spalte) < 2.5); if (i > 0) { const kopf = l.slice(0, i).map(p => p.t).join('').trim(); if (/:$/.test(kopf) && kopf.length <= 40) { const t = l.slice(i); z.teile = [{ x: z.x, laeufe: l.slice(0, i), xe: spalte - 4, t: kopf }, { x: t[0].x, laeufe: t, xe: z.xe, t: t.map(p => p.t).join('').trim() }]; } } }
  const ab = []; for (let i = 1; i < zeilen.length; i++) if (zeilen[i].seite === zeilen[i - 1].seite) { const d = zeilen[i].y - zeilen[i - 1].y; if (d > gr * .8 && d < gr * 4) ab.push(d); }
  const abst = haeufig(ab, .5).filter(([, n]) => n >= ab.length * .08).map(([d]) => d), eng = abst.length ? Math.min(...abst) : gr * 1.4, mitAbstand = ab.filter(d => d > eng * 1.22).length > ab.length * .12;
  const rechts = new Map(); for (const z of zeilen) rechts.set(z.seite, Math.max(rechts.get(z.seite) || 0, z.xe)); const rechtsAussen = Math.max(...rechts.values());
  /* 4. Zeilen zu Absätzen */
  const aus = []; let a = null;
  const schluss = () => { if (a) { const p = absatz(a.laeufe, { label: a.label, x: a.x - links, mitte: a.mitte, gross: a.gr / gr, seite: a.seite }); if (p.t || p.label) aus.push(p); } a = null; };
  for (let i = 0; i < zeilen.length; i++) {
    const z = zeilen[i], v = zeilen[i - 1]; let teile = z.teile, label = null, x = z.x;
    if (teile.length > 1 && Math.abs(z.x - links) < 6 && teile[0].t.length <= 40 && (LABEL.test(teile[0].t) || spalte && Math.abs(teile[1].x - spalte) < 6 && !/[.!?]$/.test(teile[0].t))) { label = teile[0].t.replace(/\s*:$/, ''); x = teile[1].x; teile = teile.slice(1); }
    const laeufe = teile.flatMap((t, k) => k ? [{ t: ' ', b: t.laeufe[0].b, i: t.laeufe[0].i, f: t.laeufe[0].f }, ...t.laeufe] : t.laeufe), text = teile.map(t => t.t).join(' '), mitte = !label && z.x > links + 18 && Math.abs((z.x + z.xe) / 2 - z.breite / 2) < 9 && !(spalte && Math.abs(z.x - spalte) < 6);
    const wort = text.split(' ')[0].length / Math.max(1, text.length) * (z.xe - x), voll = v && v.xe + gr * .3 + wort > rechtsAussen - gr * 1.3, stil = l => { const p = absatz(l); return [p.b > .9, p.i > .9 && /^[(\[]/.test(p.t), p.f].join(); };
    const neueSeite = v && v.seite !== z.seite, dicht = v && !neueSeite && z.y - v.y < eng * 1.22, ende = v && /[.!?…:“”"»)\]]$/.test(v.t);
    const weiter = a && !label && !mitte && !a.mitte && (dicht && (voll || mitAbstand) || neueSeite && voll && !ende) && Math.abs(x - (a.xt ?? x)) < 6 && (neueSeite || Math.abs(z.gr - v.gr) < 1) && !(Math.abs(x - links) < 6 && spalte && stil(laeufe) !== stil(a.laeufe));
    const mittig = a && a.mitte && mitte && dicht && /[,–-]$/.test(v.t);
    if (weiter || mittig) { const l = a.laeufe.at(-1); if (/\p{L}-$/u.test(l.t) && /^\p{Ll}/u.test(text)) l.t = l.t.slice(0, -1); else if (!/(?:\p{L}-|\s)$/u.test(l.t)) l.t += ' '; a.laeufe.push(...laeufe.map(l => ({ ...l }))); a.xt = x; }
    else { schluss(); a = { laeufe: laeufe.map(l => ({ ...l })), label, x, xt: label || !spalte ? undefined : x, mitte, gr: z.gr, seite: z.seite }; if (label) a.xt = x; }
  }
  schluss(); return aus;
}

/* ---------- Word ---------- */
async function entpacke(daten, name) {
  const v = new DataView(daten.buffer, daten.byteOffset, daten.byteLength); let e = daten.length - 22; while (e >= 0 && v.getUint32(e, true) !== 0x06054b50) e--; if (e < 0) throw new Error('Keine Word-Datei');
  let p = v.getUint32(e + 16, true); const n = v.getUint16(e + 10, true), dec = new TextDecoder();
  for (let i = 0; i < n; i++) {
    const art = v.getUint16(p + 10, true), gross = v.getUint32(p + 20, true), ln = v.getUint16(p + 28, true), le = v.getUint16(p + 30, true), lk = v.getUint16(p + 32, true), wo = v.getUint32(p + 42, true);
    if (dec.decode(daten.subarray(p + 46, p + 46 + ln)) === name) { const a = wo + 30 + v.getUint16(wo + 26, true) + v.getUint16(wo + 28, true), roh = daten.subarray(a, a + gross); if (!art) return dec.decode(roh); return new Response(new Blob([roh]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).text(); }
    p += 46 + ln + le + lk;
  }
  return null;
}
const wert = (s, n) => s.match(new RegExp('\\b' + n + '="([^"]*)"'))?.[1], an = s => !/w:val="(?:0|false|none)"/.test(s);
const zeichen = s => s.replace(/&(?:amp|lt|gt|quot|apos|#x?[\da-f]+);/gi, m => ({ '&amp;': '&', '&lt;': '<', '&gt;': '>', '&quot;': '"', '&apos;': "'" })[m] || String.fromCodePoint(/x/i.test(m) ? parseInt(m.slice(3), 16) : parseInt(m.slice(2), 10)));
function* marken(xml) { const r = /<(\/?)([\w:]+)([^>]*?)(\/?)>|([^<]+)/g; let m; while ((m = r.exec(xml))) yield m[5] !== undefined ? { text: m[5] } : { zu: !!m[1], n: m[2], a: m[3], leer: !!m[4] }; }
export async function ausWord(daten) {
  const xml = await entpacke(daten, 'word/document.xml'); if (!xml) throw new Error('Keine Word-Datei');
  const stile = {}; { let s = null, tief = false; for (const m of marken(await entpacke(daten, 'word/styles.xml') || '')) { if (m.n === 'w:style') { if (m.zu) s = null; else stile[wert(m.a, 'w:styleId')] = s = {}; } else if (s && !m.zu) { if (m.n === 'w:name') s.name = wert(m.a, 'w:val'); if (m.n === 'w:basedOn') s.auf = wert(m.a, 'w:val'); if (m.n === 'w:b') s.b = an(m.a); if (m.n === 'w:i') s.i = an(m.a); if (m.n === 'w:jc') s.jc = wert(m.a, 'w:val'); if (m.n === 'w:color') s.f = wert(m.a, 'w:val'); if (m.n === 'w:sz') s.sz = Number(wert(m.a, 'w:val')); } } }
  const erbe = (id, k, t = 0) => { const s = stile[id]; return !s || t > 8 ? undefined : s[k] ?? erbe(s.auf, k, t + 1); };
  const roh = []; let p = null, r = null, inP = false, inR = false, zelle = null, zeile = null, stiefe = 0;
  for (const m of marken(xml)) {
    if (m.text !== undefined) { if (inR && r?.t) p?.l.push({ t: zeichen(m.text), ...stil() }); continue; }
    switch (m.n) {
      case 'w:tr': if (m.zu) { zeile && roh.push({ zeile }); zeile = null; } else if (!m.leer) zeile = []; break;
      case 'w:tc': if (m.zu) { zeile?.push(zelle || []); zelle = null; } else if (!m.leer) zelle = []; break;
      case 'w:p': if (m.zu || m.leer) { if (p) (zelle || roh).push(p); p = null; } else p = { l: [], x: 0, haengt: 0 }; break;
      case 'w:pPr': inP = !m.zu && !m.leer; break;
      case 'w:pStyle': if (p) p.stil = wert(m.a, 'w:val'); break;
      case 'w:jc': if (p && inP) p.jc = wert(m.a, 'w:val'); break;
      case 'w:ind': if (p && inP) { p.x = Number(wert(m.a, 'w:left') || wert(m.a, 'w:start') || 0) / 20; p.haengt = (Number(wert(m.a, 'w:hanging') || 0) - Number(wert(m.a, 'w:firstLine') || 0)) / 20; } break;
      case 'w:r': r = m.zu ? null : {}; break;
      case 'w:rPr': inR = false; break;
      case 'w:b': if (r) r.b = an(m.a); break; case 'w:i': if (r) r.i = an(m.a); break; case 'w:sz': if (r) r.sz = Number(wert(m.a, 'w:val')); break;
      case 'w:color': if (r) r.f = wert(m.a, 'w:val'); break;
      case 'w:t': if (r) { r.t = !m.zu && !m.leer; inR = r.t; } break;
      case 'w:tab': if (r && p && !inP) p.l.push({ t: '\t', ...stil() }); break;
      case 'w:br': case 'w:cr': if (r && p) p.l.push({ t: wert(m.a, 'w:type') === 'page' ? '' : '\n', ...stil() }); break;
      case 'w:noBreakHyphen': if (r && p) p.l.push({ t: '-', ...stil() }); break;
    }
  }
  function stil() { const s = p?.stil, f = r?.f ?? erbe(s, 'f'); return { b: r?.b ?? erbe(s, 'b') ?? false, i: r?.i ?? erbe(s, 'i') ?? false, f: f && f !== 'auto' ? '#' + f.toLowerCase() : null, sz: r?.sz ?? erbe(s, 'sz') ?? 22 }; }
  const aus = [], fertig = (q, label) => {
    const teile = [[]]; for (const l of q.l) { const b = l.t.split('\n'); b.forEach((t, i) => { if (i) teile.push([]); if (t) teile.at(-1).push({ ...l, t }); }); }
    teile.forEach((l, nr) => {
      let lab = nr ? null : label, xt = q.x - (nr || lab ? 0 : q.haengt); const ganz = l.map(y => y.t).join(''), tab = ganz.indexOf('\t');
      if (!lab && tab > 0 && tab <= 40 && ganz.slice(0, tab).trim() && ganz.slice(tab).trim()) { lab = glatt(ganz.slice(0, tab)).trim().replace(/\s*:$/, ''); let weg = tab + 1; for (const y of l) { const k = Math.min(weg, y.t.length); y.t = y.t.slice(k); weg -= k; } xt = q.x; }
      const vorn = l.length && /^\t/.test(ganz) ? 36 : 0, ueber = /heading|überschrift|title|titel/i.test(erbeName(q.stil) || ''), pa = absatz(l.map(y => ({ ...y, t: glatt(y.t) })), { label: lab, x: xt + vorn, mitte: (q.jc || erbe(q.stil, 'jc')) === 'center', gross: Math.max(...l.map(y => y.sz), 0) / 22 || 1, kopf: ueber }); if (pa.t || pa.label) aus.push(pa);
    });
  };
  const erbeName = id => stile[id]?.name;
  for (const q of roh) { if (!q.zeile) { fertig(q); continue; } const [a, ...rest] = q.zeile, kopf = glatt((a || []).map(y => y.l.map(l => l.t).join('')).join(' ')).trim(); if (rest.length && kopf && kopf.length <= 40) { const b = rest.flat(); b.forEach((y, i) => { const n = aus.length; fertig(y, i ? null : kopf.replace(/\s*:$/, '')); for (const q of aus.slice(n)) q.spalte = true; }); } else for (const y of q.zeile.flat()) fertig(y); }
  const min = Math.min(...aus.filter(y => !y.mitte).map(y => y.label ? y.x : y.x), Infinity); if (Number.isFinite(min)) for (const y of aus) y.x -= min; return aus;
}

/* ---------- Text ---------- */
export function ausText(s) {
  const z = glatt(s.replace(/\r\n?/g, '\n').replace(/^\uFEFF/, '')).split('\n').map(x => x.trimEnd()), lang = z.filter(x => x.trim()), max = Math.max(0, ...lang.map(x => x.length)), gebrochen = lang.length > 8 && max >= 56 && max <= 100 && lang.filter(x => x.length > max * .72).length > lang.length * .4, aus = []; let a = null, leer = true;
  for (const x of z) {
    if (!x.trim()) { a = null; leer = true; continue; } let t = x.trim(); const kopf = /^#{1,6}\s/.test(t), fett = /^(\*\*|__).+\1$/.test(t); t = t.replace(/^#{1,6}\s+/, '').replace(/^>\s?/, '').replace(/(\*\*|__)(.+?)\1/g, '$2').replace(/(^|[\s(])[*_]([^*_]+)[*_](?=[\s).,!?:;]|$)/g, '$1$2');
    const wort = t.split(' ')[0].length; if (a && gebrochen && !leer && a.breit + 1 + wort > max * .97 && !/^[\p{Lu}][\p{L}\p{N} .-]{0,30}:(\s|$)/u.test(t)) { a.p.t += /\p{L}-$/u.test(a.p.t) && /^\p{Ll}/u.test(t) ? t : ' ' + t; a.p.laeufe = [{ t: a.p.t, b: a.p.b > .5, i: false, f: null }]; a.breit = x.length; continue; }
    const tab = x.match(/^([^\t]{1,40})\t+(\S.*)$/), p = absatz([{ t: tab ? tab[2] : t, b: kopf || fett }], { label: tab ? tab[1].trim().replace(/\s*:$/, '') : null, x: (x.match(/^\s*/)[0].length) * 5, kopf, nachLeer: leer }); aus.push(p); a = { p, breit: x.length }; leer = false;
  }
  return aus;
}
export function entziffere(daten) { try { return new TextDecoder('utf-8', { fatal: true }).decode(daten); } catch { if (daten[0] === 0xff && daten[1] === 0xfe) return new TextDecoder('utf-16le').decode(daten); return new TextDecoder('windows-1252').decode(daten); } }
