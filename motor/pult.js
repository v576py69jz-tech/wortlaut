/* Bearbeitet Aufnahmen im Hintergrund: schneiden, entrauschen, Tempo, Höhe, Klang, Raum */
import { bearbeite, zuFloat, zu16 } from './klang.js?v=20261226-155332';
onmessage = ({ data: { id, x, rate, o, als } }) => { try { const y = bearbeite(x instanceof Int16Array ? zuFloat(x) : x, rate, o), a = als === 'roh' ? y : zu16(y); postMessage({ id, blob: a }, [a.buffer]); } catch (e) { postMessage({ id, fehler: String(e) }); } };
