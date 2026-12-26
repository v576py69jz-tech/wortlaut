/* Kleiner WebAssembly-Leser: sucht feste Zahlen im Rechenkern und zeigt die Befehle ringsum */
const N = {0:'unreachable',1:'nop',2:'block',3:'loop',4:'if',5:'else',0xb:'end',0xc:'br',0xd:'br_if',0xe:'br_table',0xf:'return',0x10:'call',0x11:'call_indirect',0x1a:'drop',0x1b:'select',0x20:'local.get',0x21:'local.set',0x22:'local.tee',0x23:'global.get',0x24:'global.set',0x28:'i32.load',0x29:'i64.load',0x36:'i32.store',0x37:'i64.store',0x3f:'memory.size',0x40:'memory.grow',0x41:'i32.const',0x42:'i64.const',0x43:'f32.const',0x44:'f64.const',0x45:'eqz',0x46:'eq',0x47:'ne',0x48:'lt_s',0x49:'lt_u',0x4a:'gt_s',0x4b:'gt_u',0x4c:'le_s',0x4d:'le_u',0x4e:'ge_s',0x4f:'ge_u',0x6a:'add',0x6b:'sub',0x6c:'mul',0x6d:'div_s',0x6e:'div_u',0x6f:'rem_s',0x70:'rem_u',0x71:'and',0x72:'or',0x73:'xor',0x74:'shl',0x75:'shr_s',0x76:'shr_u'};
export function lies(b) {
  let p = 8; const u = () => { let r = 0, s = 0, x; do { x = b[p++]; r += (x & 127) * 2 ** s; s += 7; } while (x & 128); return r; };
  const si = bits => { let r = 0n, s = 0n, x; do { x = b[p++]; r |= BigInt(x & 127) << s; s += 7n; } while (x & 128); if (x & 64) r -= 1n << s; return Number(r); };
  const aus = { fns: [], importe: 0, sektionen: [] };
  while (p < b.length) {
    const id = b[p++], len = u(), ende = p + len; aus.sektionen.push([id, p, len]);
    if (id === 2) { let n = u(); while (n--) { let l = u(); p += l; l = u(); p += l; const k = b[p++]; if (k === 0) { u(); aus.importe++; } else if (k === 1) { p++; const f = b[p++]; u(); if (f & 1) u(); } else if (k === 2) { const f = b[p++]; u(); if (f & 1) u(); } else if (k === 3) p += 2; } }
    if (id === 10) { let n = u(); while (n--) { const g = u(), a = p; aus.fns.push([a, a + g]); p = a + g; } }
    p = ende;
  }
  return aus;
}
export function befehle(b, von, bis) {
  let p = von; const u = () => { let r = 0, s = 0, x; do { x = b[p++]; r += (x & 127) * 2 ** s; s += 7; } while (x & 128); return r; };
  const si = () => { let r = 0n, s = 0n, x; do { x = b[p++]; r |= BigInt(x & 127) << s; s += 7n; } while (x & 128); if (x & 64) r -= 1n << s; return Number(r); };
  let n = u(); while (n--) { u(); p++; } const aus = [], mem = () => { const a = u(); if (a & 64) u(); return u(); };
  while (p < bis) {
    const at = p, o = b[p++]; let name = N[o] || 'op' + o.toString(16), arg;
    if (o === 2 || o === 3 || o === 4) { if (b[p] === 0x40 || b[p] >= 0x7b) p++; else si(); }
    else if (o === 0xc || o === 0xd || o === 0x10 || o >= 0x20 && o <= 0x26) arg = u();
    else if (o === 0xe) { let k = u(); arg = []; while (k-- >= 0) arg.push(u()); }
    else if (o === 0x11) { arg = u(); u(); } else if (o === 0x1c) { let k = u(); p += k; }
    else if (o >= 0x28 && o <= 0x3e) arg = mem(); else if (o === 0x3f || o === 0x40) p++;
    else if (o === 0x41 || o === 0x42) arg = si(); else if (o === 0x43) { arg = new DataView(b.buffer, b.byteOffset + p, 4).getFloat32(0, true); p += 4; } else if (o === 0x44) { arg = new DataView(b.buffer, b.byteOffset + p, 8).getFloat64(0, true); p += 8; }
    else if (o === 0xd0) p++; else if (o === 0xd2) u();
    else if (o === 0xfc) { const k = u(); name = 'fc' + k; if (k === 8) { u(); p++; } else if (k === 9) u(); else if (k === 10) { p += 2; name = 'memory.copy'; } else if (k === 11) { p++; name = 'memory.fill'; } else if (k === 12 || k === 14) { u(); u(); } else if (k >= 13 && k <= 17) u(); }
    else if (o === 0xfd) { const k = u(); name = 'v' + k; if (k <= 11 || k === 92 || k === 93) arg = mem(); else if (k === 12 || k === 13) p += 16; else if (k >= 21 && k <= 34) arg = b[p++]; else if (k >= 84 && k <= 91) { arg = mem(); p++; } }
    else if (o === 0xfe) { const k = u(); name = 'atom' + k; if (k === 3) p++; else arg = mem(); }
    aus.push([at, name, arg]);
  }
  if (p !== bis) throw new Error('Lesefehler bei ' + von + ': ' + p + ' statt ' + bis); return aus;
}
/* halb: Zahl, die in einer Hälfte einer 64-Bit-Zahl steckt. re: Ausdruck, der auf die Befehle ringsum passen muss */
export function suche(b, zahlen, umkreis = 14, { halb, re } = {}) {
  const passt = x => zahlen.includes(x[2]) || halb && x[1] === 'i64.const' && x[2] > 4294967295 && (x[2] % 4294967296 === halb || Math.floor(x[2] / 4294967296) === halb);
  const m = lies(b), aus = []; m.fehler = 0;
  for (const [i, [a, e]] of m.fns.entries()) { let l; try { l = befehle(b, a, e); } catch { m.fehler++; continue; } for (let k = 0; k < l.length; k++) if ((l[k][1] === 'i32.const' || l[k][1] === 'i64.const') && passt(l[k])) aus.push({ fn: i + m.importe, laenge: e - a, k, von: a, text: l.slice(Math.max(0, k - umkreis), k + umkreis + 1).map(x => (x === l[k] ? '>>' : '') + x[1] + (x[2] !== undefined ? ' ' + x[2] : '')).join('; '), at: l[k][0] }); }
  return { m, treffer: re ? aus.filter(t => re.test(t.text)) : aus };
}
