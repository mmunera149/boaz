// Lógica de la Agenda: áreas, tareas, subtareas y el paso automático al día siguiente.
import * as db from './db.js';
import { hoy, addDays, parseISO, iso } from './util.js';
import { AREAS_INICIALES } from './demo.js';

export const DIAS_ESTANCADA = 3;      // a partir de cuántos días se muestra el aviso

let areasCache = null;
export async function areas() {
  if (areasCache) return areasCache;
  let a = await db.select('areas', { order: ['orden', 'asc'] });
  if (!a.length) {
    for (const x of AREAS_INICIALES) await db.insert('areas', x);
    a = await db.select('areas', { order: ['orden', 'asc'] });
  }
  return (areasCache = a);
}
export function areaDe(lista, id) { return lista.find(a => a.id === id) || { nombre: 'Sin área', color: '#8C8A80' }; }

// Corre una vez por día (y cada vez que la app vuelve a primer plano).
export async function pasarPendientes() {
  const h = hoy();
  if (localStorage.getItem('boaz-paso') === h) return 0;
  const n = await db.pasarPendientes(h);
  localStorage.setItem('boaz-paso', h);
  return n;
}

const vivas = [['eliminada_en', 'is', null]];
export const delDia = fecha => db.select('tareas', { where: [['fecha', 'eq', fecha], ...vivas], order: ['creado_en', 'asc'] });
export const entre = (desde, hasta) => db.select('tareas', { where: [['fecha', 'gte', desde], ['fecha', 'lte', hasta], ...vivas] });
export const algunDia = () => db.select('tareas', { where: [['fecha', 'is', null], ['hecha', 'eq', false], ...vivas], order: ['creado_en', 'asc'] });
export const estancadas = () => db.select('tareas', { where: [['fecha', 'eq', hoy()], ['hecha', 'eq', false], ['dias_arrastrada', 'gte', DIAS_ESTANCADA], ...vivas], order: ['dias_arrastrada', 'desc'] });
export async function una(id) { return (await db.select('tareas', { where: [['id', 'eq', id]] }))[0]; }
export const subtareasDe = id => db.select('subtareas', { where: [['tarea_id', 'eq', id]], order: ['orden', 'asc'] });
export async function subtareasDeVarias(ids) {
  if (!ids.length) return [];
  return db.select('subtareas', { where: [['tarea_id', 'in', ids]], order: ['orden', 'asc'] });
}

// Orden dentro de un área: pendientes primero, luego por prioridad, hora y antigüedad.
export function ordenar(ts) {
  return [...ts].sort((a, b) =>
    (a.hecha - b.hecha) || (b.prioridad - a.prioridad) ||
    ((a.hora || '99') > (b.hora || '99') ? 1 : (a.hora || '99') < (b.hora || '99') ? -1 : 0) ||
    (b.dias_arrastrada - a.dias_arrastrada));
}

function siguiente(fecha, repetir) {
  if (repetir === 'diaria') return addDays(fecha, 1);
  if (repetir === 'semanal') return addDays(fecha, 7);
  if (repetir === 'mensual') { const d = parseISO(fecha); d.setMonth(d.getMonth() + 1); return iso(d); }
  return null;
}

export async function marcar(t, hecha) {
  await db.update('tareas', t.id, { hecha, hecha_en: hecha ? new Date().toISOString() : null });
  // Si se repite, al terminarla se crea la siguiente.
  if (hecha && t.repetir && t.fecha) {
    const prox = siguiente(t.fecha, t.repetir);
    const ya = await db.select('tareas', { where: [['titulo', 'eq', t.titulo], ['fecha', 'eq', prox], ['eliminada_en', 'is', null]] });
    if (!ya.length) {
      const { id, hecha: _h, hecha_en, dias_arrastrada, creado_en, user_id, ...resto } = t;
      await db.insert('tareas', { ...resto, fecha: prox, hecha: false, hecha_en: null, dias_arrastrada: 0 });
    }
  }
}

export async function guardar(datos, subtareas = []) {
  let t;
  if (datos.id) {
    const { id, ...patch } = datos;
    t = await db.update('tareas', id, patch);
  } else {
    t = await db.insert('tareas', { hecha: false, dias_arrastrada: 0, ...datos });
  }
  const actuales = await subtareasDe(t.id);
  const quedan = new Set(subtareas.filter(s => s.id).map(s => s.id));
  for (const s of actuales) if (!quedan.has(s.id)) await db.remove('subtareas', s.id);
  let orden = 1;
  for (const s of subtareas) {
    if (!s.titulo.trim()) continue;
    if (s.id) await db.update('subtareas', s.id, { titulo: s.titulo, hecha: s.hecha, orden });
    else await db.insert('subtareas', { tarea_id: t.id, titulo: s.titulo, hecha: !!s.hecha, orden });
    orden++;
  }
  return t;
}

export const marcarSubtarea = (s, hecha) => db.update('subtareas', s.id, { hecha });
export const moverA = (t, fecha) => db.update('tareas', t.id, { fecha, dias_arrastrada: 0 });
export const eliminar = t => db.update('tareas', t.id, { eliminada_en: new Date().toISOString() });

// Lectura rápida tipo "estudiar cálculo viernes" o "llamar a mamá mañana 8pm !!"
const DIAS_TXT = { lunes: 0, martes: 1, miercoles: 2, 'miércoles': 2, jueves: 3, viernes: 4, sabado: 5, 'sábado': 5, domingo: 6 };
export function leerRapido(texto, listaAreas) {
  let s = ' ' + texto.trim() + ' ';
  const out = { fecha: hoy(), prioridad: 2, area_id: null, hora: null };
  const quita = re => { s = s.replace(re, ' '); };
  if (/\s(!!|urgente)\s/i.test(s)) { out.prioridad = 3; quita(/\s(!!|urgente)\s/i); }
  if (/\spasado mañana\s/i.test(s)) { out.fecha = addDays(hoy(), 2); quita(/\spasado mañana\s/i); }
  else if (/\smañana\s/i.test(s)) { out.fecha = addDays(hoy(), 1); quita(/\smañana\s/i); }
  else if (/\shoy\s/i.test(s)) { quita(/\shoy\s/i); }
  else if (/\salg[uú]n d[ií]a\s/i.test(s)) { out.fecha = null; quita(/\salg[uú]n d[ií]a\s/i); }
  else {
    const m = s.match(/\s(?:el\s)?(lunes|martes|mi[eé]rcoles|jueves|viernes|s[aá]bado|domingo)\s/i);
    if (m) {
      const objetivo = DIAS_TXT[m[1].toLowerCase()];
      const wd = (new Date().getDay() + 6) % 7;
      let n = (objetivo - wd + 7) % 7; if (n === 0) n = 7;
      out.fecha = addDays(hoy(), n); quita(m[0]);
    }
  }
  const hm = s.match(/\s(?:a las\s)?(\d{1,2})(?::(\d{2}))?\s?(am|pm)?\s/i);
  if (hm && (hm[2] || hm[3])) {
    let H = Number(hm[1]); const M = hm[2] || '00';
    if (hm[3]?.toLowerCase() === 'pm' && H < 12) H += 12;
    if (hm[3]?.toLowerCase() === 'am' && H === 12) H = 0;
    if (H < 24) { out.hora = `${String(H).padStart(2, '0')}:${M}`; quita(hm[0]); }
  }
  for (const a of listaAreas) {
    const re = new RegExp(`\\s#${a.nombre}\\s`, 'i');
    if (re.test(s)) { out.area_id = a.id; quita(re); }
  }
  out.titulo = s.replace(/\s+/g, ' ').trim();
  if (out.titulo) out.titulo = out.titulo.charAt(0).toUpperCase() + out.titulo.slice(1);
  return out;
}
