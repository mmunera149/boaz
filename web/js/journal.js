// Journal: entradas con ánimo, pregunta del día, etiquetas y versículo adjunto.
import * as db from './db.js';
import { hoy, iso, addDays, weekStart, parseISO } from './util.js';

export const PREGUNTAS = ['¿Por qué estás agradecido hoy?', '¿Qué te dio paz hoy?', '¿Dónde viste a Dios hoy?', '¿Qué aprendiste hoy?', '¿Qué harías distinto mañana?', '¿A quién quieres agradecerle algo?', '¿Qué te dio fuerza hoy?', '¿Qué oración tienes en el corazón?', '¿Qué te preocupa y puedes soltar?', '¿Qué hiciste hoy de lo que te sientes orgulloso?'];
export const preguntaDe = (f = hoy()) => PREGUNTAS[Math.floor(parseISO(f) / 86400000) % PREGUNTAS.length];

// 5 = Pleno … 1 = Difícil (solo verdes y dorados)
export const ANIMOS = [[5, 'Pleno', '#A9B677'], [4, 'Bien', '#8C9A55'], [3, 'Normal', '#6E7B4F'], [2, 'Cansado', '#B8923A'], [1, 'Difícil', '#7E6A3A']];
export const animo = n => ANIMOS.find(a => a[0] === Number(n)) || null;
export const ETIQUETAS_BASE = ['Gratitud', 'Fe', 'Familia', 'Trabajo', 'Gym', 'Viajes', 'Finanzas', 'Ideas'];

let cache = null;
export const olvidar = () => { cache = null; };
export async function todas() {
  if (cache) return cache;
  return (cache = await db.select('journal', { order: ['creado_en', 'desc'] }));
}
export async function guardar(e) {
  olvidar();
  const { id, ...x } = e;
  return id ? db.update('journal', id, x) : db.insert('journal', x);
}
export async function borrar(id) { olvidar(); return db.remove('journal', id); }

export const fechaDe = e => iso(new Date(e.creado_en));
export const delDia = (xs, f) => xs.filter(e => fechaDe(e) === f);
export const etiquetasUsadas = xs => { const c = {}; for (const e of xs) for (const t of e.etiquetas || []) c[t] = (c[t] || 0) + 1; return Object.keys(c).sort((a, b) => c[b] - c[a]); };

// Ánimo de cada día de la semana (promedio redondeado)
export function semana(xs, h = hoy()) {
  const s = weekStart(h);
  return Array.from({ length: 7 }, (_, i) => {
    const f = addDays(s, i), es = delDia(xs, f).filter(e => e.animo);
    const prom = es.length ? Math.round(es.reduce((a, e) => a + Number(e.animo), 0) / es.length) : null;
    return { f, futuro: f > h, hoy: f === h, animo: prom, n: delDia(xs, f).length };
  });
}
// Días seguidos escribiendo (hoy aún no rompe)
export function racha(xs, h = hoy()) {
  const dias = new Set(xs.map(fechaDe));
  let f = dias.has(h) ? h : addDays(h, -1), n = 0;
  while (dias.has(f)) { n++; f = addDays(f, -1); }
  return n;
}
// Lo que escribiste hace un año (±3 días); si no, hace un mes
export function recuerdo(xs, h = hoy()) {
  for (const [atras, txt] of [[365, 'HACE UN AÑO'], [30, 'HACE UN MES']]) {
    const c = addDays(h, -atras);
    const e = xs.find(e => { const f = fechaDe(e); return f >= addDays(c, -3) && f <= addDays(c, 3); });
    if (e) return { e, txt };
  }
  return null;
}
// Borrador de la entrada nueva (por si se cierra la app a mitad)
const LS_B = 'boaz-journal-borrador';
export const borrador = () => { try { return JSON.parse(localStorage.getItem(LS_B)); } catch { return null; } };
export const guardarBorrador = b => b ? localStorage.setItem(LS_B, JSON.stringify(b)) : localStorage.removeItem(LS_B);
