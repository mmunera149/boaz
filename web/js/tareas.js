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
  const pon = (H, M = 0) => { if (H >= 0 && H < 24 && M >= 0 && M < 60) out.hora = `${String(H).padStart(2, '0')}:${String(M).padStart(2, '0')}`; };
  if (/\s(!{1,3}|urgente)(?=\s)/i.test(s)) { out.prioridad = 3; quita(/\s(!{1,3}|urgente)(?=\s)/i); }
  // Hora (va primero: "7 de la mañana" es una hora, no el día de mañana)
  let m;
  if ((m = s.match(/\s(?:a las\s|a la\s)?(\d{1,2})(?::(\d{2}))?\s+de la\s+(mañana|madrugada|tarde|noche)(?=\s)/i))) {
    let H = Number(m[1]); const t = m[3].toLowerCase();
    if ((t === 'tarde' || t === 'noche') && H < 12) H += 12;
    if ((t === 'mañana' || t === 'madrugada') && H === 12) H = 0;
    pon(H, Number(m[2] || 0)); quita(m[0]);
  } else if ((m = s.match(/\s(?:a las\s)?(12\s?m|mediod[ií]a)(?=\s)/i))) { pon(12); quita(m[0]); }
  else if ((m = s.match(/\s(?:a las\s|a la\s)?(\d{1,2})(?::(\d{2}))?\s?(am|pm|a\.m\.|p\.m\.)?(?=\s)/i)) && (m[2] || m[3] || /a las?\s/i.test(m[0]))) {
    let H = Number(m[1]); const ap = (m[3] || '').replace(/\./g, '').toLowerCase();
    if (ap === 'pm' && H < 12) H += 12;
    if (ap === 'am' && H === 12) H = 0;
    // "a las 3" sin am/pm: de 1 a 6 se entiende de la tarde
    if (!ap && !m[2] && H >= 1 && H <= 6) H += 12;
    if (!ap && m[2] && H >= 1 && H <= 6 && /a las?\s/i.test(m[0])) H += 12;
    pon(H, Number(m[2] || 0)); quita(m[0]);
  }
  // Fecha
  const MESES_TXT = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
  const h = hoy(), hd = new Date(+h.slice(0, 4), +h.slice(5, 7) - 1, +h.slice(8, 10));
  const proxima = (d, mes, anio) => {
    // La próxima vez que llega ese día (si ya pasó este mes/año, el siguiente)
    if (mes == null) { let x = new Date(hd.getFullYear(), hd.getMonth(), d); if (x < hd) x = new Date(hd.getFullYear(), hd.getMonth() + 1, d); return x; }
    let x = new Date(anio || hd.getFullYear(), mes, d); if (!anio && x < hd) x = new Date(hd.getFullYear() + 1, mes, d); return x;
  };
  const iso2 = x => `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`;
  if (/\spasado mañana(?=\s)/i.test(s)) { out.fecha = addDays(h, 2); quita(/\spasado mañana(?=\s)/i); }
  else if (/\smañana(?=\s)/i.test(s)) { out.fecha = addDays(h, 1); quita(/\smañana(?=\s)/i); }
  else if (/\shoy(?=\s)/i.test(s)) { quita(/\shoy(?=\s)/i); }
  else if (/\salg[uú]n d[ií]a(?=\s)/i.test(s)) { out.fecha = null; quita(/\salg[uú]n d[ií]a(?=\s)/i); }
  else if ((m = s.match(/\sen\s(\d{1,3}|una?|dos|tres|cuatro|cinco)\s(d[ií]as?|semanas?|mes(?:es)?)(?=\s)/i))) {
    const N = { un: 1, una: 1, dos: 2, tres: 3, cuatro: 4, cinco: 5 }[m[1].toLowerCase()] || Number(m[1]);
    const u = m[2].toLowerCase();
    out.fecha = u.startsWith('sem') ? addDays(h, N * 7) : u.startsWith('mes') ? iso2(new Date(hd.getFullYear(), hd.getMonth() + N, hd.getDate())) : addDays(h, N);
    quita(m[0]);
  }
  else if ((m = s.match(new RegExp(`\\s(?:el\\s)?(\\d{1,2})\\sde\\s(${MESES_TXT.join('|')})(?:\\s(?:de\\s)?(\\d{4}))?(?=\\s)`, 'i')))) {
    out.fecha = iso2(proxima(Number(m[1]), MESES_TXT.indexOf(m[2].toLowerCase()), m[3] ? Number(m[3]) : null)); quita(m[0]);
  }
  else if ((m = s.match(/\s(?:el\s)?(\d{1,2})\/(\d{1,2})(?:\/(\d{2,4}))?(?=\s)/))) {
    const y = m[3] ? (m[3].length === 2 ? 2000 + Number(m[3]) : Number(m[3])) : null;
    if (Number(m[2]) >= 1 && Number(m[2]) <= 12) { out.fecha = iso2(proxima(Number(m[1]), Number(m[2]) - 1, y)); quita(m[0]); }
  }
  else if ((m = s.match(/\s(?:el\s)?(lunes|martes|mi[eé]rcoles|jueves|viernes|s[aá]bado|domingo)(?=\s)/i))) {
    const objetivo = DIAS_TXT[m[1].toLowerCase()];
    const wd = (new Date().getDay() + 6) % 7;
    let n = (objetivo - wd + 7) % 7; if (n === 0) n = 7;
    out.fecha = addDays(h, n); quita(m[0]);
  }
  else if ((m = s.match(/\sel\s(\d{1,2})(?=\s)/i)) && Number(m[1]) >= 1 && Number(m[1]) <= 31) { out.fecha = iso2(proxima(Number(m[1]))); quita(m[0]); }
  for (const a of listaAreas) {
    const nombre = a.nombre.replace(/[.*+?^$()|[\]\\{}]/g, '\\$&').replace(/\s+/g, '\\s*');
    const re = new RegExp('\\s#' + nombre + '(?=\\s)', 'i');
    if (re.test(s)) { out.area_id = a.id; quita(re); }
  }
  out.titulo = s.replace(/\s+/g, ' ').trim();
  if (out.titulo) out.titulo = out.titulo.charAt(0).toUpperCase() + out.titulo.slice(1);
  return out;
}
