// "Cosas" de la pantalla Más: notas, libros, cursos, logros, personas, documentos, hogar,
// citas de salud, sueño y comidas. Todas viven en una sola tabla (cosas) con un "tipo".
// Al borrar se van a la Papelera (30 días).
import * as db from './db.js';
import { hoy, parseISO, diffDays, addDays, iso } from './util.js';

export const TIPOS = ['nota', 'libro', 'curso', 'logro', 'persona', 'documento', 'hogar', 'cita', 'sueno', 'comida'];
const vivas = [['eliminada_en', 'is', null]];

let cache = null;
export const olvidar = () => { cache = null; };
export async function todas() {
  if (!cache) cache = db.select('cosas', { where: vivas, order: ['creado_en', 'desc'] }).catch(e => { cache = null; throw e; });
  return cache;
}
export const deTipo = async t => (await todas()).filter(c => c.tipo === t);
export async function guardar(c) {
  olvidar();
  const { id, ...x } = c;
  return id ? db.update('cosas', id, x) : db.insert('cosas', { etiquetas: [], fijada: false, titulo: '', ...x });
}
export const borrar = id => { olvidar(); return db.update('cosas', id, { eliminada_en: new Date().toISOString() }); };
export const restaurar = id => { olvidar(); return db.update('cosas', id, { eliminada_en: null }); };
export const borrarDeVerdad = id => { olvidar(); return db.remove('cosas', id); };
export const enPapelera = () => db.select('cosas', { where: [['eliminada_en', 'not.is', null]], order: ['eliminada_en', 'desc'] });

// ---------- fechas ----------
const MES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
export const fechaMini = f => { const d = parseISO(f); return `${d.getDate()} ${MES[d.getMonth()]}`; };
export const fechaMedia = f => { const d = parseISO(f); return `${d.getDate()} de ${MESES[d.getMonth()]}`; };
export const fechaConAnio = f => { const d = parseISO(f); return `${d.getDate()} ${MES[d.getMonth()]} ${d.getFullYear()}`; };
export function enDias(n) {
  if (n === 0) return 'hoy';
  if (n === 1) return 'mañana';
  if (n === -1) return 'ayer';
  if (n < 0) return `hace ${-n} días`;
  if (n < 45) return `en ${n} días`;
  if (n < 365) return `en ${Math.round(n / 30)} meses`;
  return `en ${Math.round(n / 365)} ${Math.round(n / 365) === 1 ? 'año' : 'años'}`;
}

// ---------- personas: cumpleaños ----------
export const ANIO_DESCONOCIDO = 1904; // cuando no sabes en qué año nació (bisiesto, por si es 29 de feb)
export function proximaFecha(f, h = hoy()) {
  if (!f) return null;
  const d = parseISO(f), y = +h.slice(0, 4);
  const en = yy => { const x = new Date(yy, d.getMonth(), d.getDate()); if (x.getMonth() !== d.getMonth()) x.setDate(0); return iso(x); };
  let p = en(y);
  if (p < h) p = en(y + 1);
  return p;
}
export function cumple(p, h = hoy()) {
  if (!p.fecha) return null;
  const prox = proximaFecha(p.fecha, h);
  const anioN = +p.fecha.slice(0, 4);
  const cumpleAnios = anioN !== ANIO_DESCONOCIDO ? +prox.slice(0, 4) - anioN : null;
  return { fecha: prox, dias: diffDays(prox, h), cumpleAnios };
}

// ---------- documentos ----------
export function vence(d, h = hoy()) {
  if (!d.fecha) return { estado: 'sin', dias: null };
  const dias = diffDays(d.fecha, h);
  const aviso = Number(d.numero) || 30;
  return { dias, estado: dias < 0 ? 'vencido' : dias <= aviso ? 'pronto' : 'ok' };
}

// ---------- hogar: pagos del mes y mantenimientos ----------
export function pagoHogar(x, h = hoy()) {
  if (x.estado === 'mantenimiento') {
    if (!x.fecha) return { dias: null, txt: 'sin fecha' };
    const dias = diffDays(x.fecha, h);
    return { dias, txt: dias < 0 ? `atrasado ${-dias} días` : enDias(dias), toca: dias <= 7 };
  }
  const dia = Math.min(28, Math.max(1, Number(x.numero2) || 1));
  const mes = h.slice(0, 7);
  const pagadoMes = x.fecha && x.fecha.slice(0, 7) === mes;
  let prox = `${mes}-${String(dia).padStart(2, '0')}`;
  if (pagadoMes) { const d = parseISO(prox); d.setMonth(d.getMonth() + 1); prox = iso(d); }
  const dias = diffDays(prox, h);
  return { pagado: pagadoMes, prox, dias, txt: pagadoMes ? 'pagado este mes' : dias < 0 ? `se pasó hace ${-dias} días` : dias === 0 ? 'se paga hoy' : `se paga ${enDias(dias)}`, toca: !pagadoMes && dias <= 5 };
}
export function siguienteMantenimiento(x, desde = hoy()) {
  const meses = Number(x.numero2) || 6;
  const d = parseISO(desde); d.setMonth(d.getMonth() + meses); return iso(d);
}

// ---------- sueño y comida ----------
export function promedioSueno(xs, dias = 7, h = hoy()) {
  const desde = addDays(h, -dias + 1);
  const ys = xs.filter(x => x.fecha && x.fecha >= desde && x.fecha <= h && Number(x.numero) > 0);
  return ys.length ? ys.reduce((s, x) => s + Number(x.numero), 0) / ys.length : null;
}
export const horasTxt = n => { if (n === null || n === undefined) return '—'; const hh = Math.floor(n), mm = Math.round((n - hh) * 60); return mm ? `${hh} h ${String(mm).padStart(2, '0')}` : `${hh} h`; };
export const kcalDia = (xs, f = hoy()) => xs.filter(x => x.fecha === f).reduce((s, x) => s + (Number(x.numero) || 0), 0);

// ---------- ajustes (se guardan en la misma tabla, así sirven en todos tus equipos) ----------
const LS_AJ = 'boaz-ajustes';
// Tarjetas de Inicio, en el orden por defecto
export const TARJETAS_INICIO = [
  ['versiculo', 'Versículo del día'], ['puntaje', 'Puntaje del día'], ['pagos', 'Pagos de estos días'], ['proximos', 'Recordatorios (cumpleaños, documentos, citas)'],
  ['resumen', 'Finanzas, hábitos y gym'], ['agenda', 'Agenda de hoy'], ['metas', 'Metas del año'], ['viaje', 'Próximo viaje'], ['journal', 'Pregunta del journal'],
];
export const AJUSTES_BASE = { kcal: 2000, sueno: 8, avisoCumple: 7, accesos: ['journal', 'metas', 'viajes'], inicio: TARJETAS_INICIO.map(t => t[0]) };
export const ajustesLocal = () => { try { return { ...AJUSTES_BASE, ...JSON.parse(localStorage.getItem(LS_AJ) || '{}') }; } catch { return { ...AJUSTES_BASE }; } };
// Las que se ven en Inicio, en tu orden (ignora nombres viejos o repetidos)
export const ordenInicio = () => { const xs = ajustesLocal().inicio; return Array.isArray(xs) ? [...new Set(xs)].filter(k => TARJETAS_INICIO.some(t => t[0] === k)) : AJUSTES_BASE.inicio; };
export async function ajustes() {
  try {
    const r = (await db.select('cosas', { where: [['tipo', 'eq', 'ajustes']] }))[0];
    const a = { ...AJUSTES_BASE, ...(r ? JSON.parse(r.texto || '{}') : {}) };
    localStorage.setItem(LS_AJ, JSON.stringify(a));
    return { ...a, _id: r?.id };
  } catch { return ajustesLocal(); }
}
export async function guardarAjustes(a) {
  const { _id, ...x } = a;
  localStorage.setItem(LS_AJ, JSON.stringify(x));
  try {
    if (_id) await db.update('cosas', _id, { texto: JSON.stringify(x) });
    else { const r = await db.insert('cosas', { tipo: 'ajustes', titulo: 'Ajustes', texto: JSON.stringify(x), etiquetas: [], fijada: false }); a._id = r?.id; }
  } catch (e) { console.error(e); }
}
