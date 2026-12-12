// Gym: rutinas, entrenos en vivo, récords, volumen, racha y peso corporal.
import * as db from './db.js';
import { hoy, iso, addDays, weekStart, weekday, parseISO, diffDays } from './util.js';

export const MUSCULOS = ['Pecho', 'Espalda', 'Hombro', 'Bíceps', 'Tríceps', 'Cuádriceps', 'Femoral', 'Glúteo', 'Gemelo', 'Core', 'Cardio'];
// Para el resumen de "series por músculo"
export const GRUPO = { Pecho: 'Pecho', Espalda: 'Espalda', Hombro: 'Hombro', 'Bíceps': 'Brazos', 'Tríceps': 'Brazos', 'Cuádriceps': 'Pierna', Femoral: 'Pierna', 'Glúteo': 'Pierna', Gemelo: 'Pierna', Core: 'Core', Cardio: 'Cardio' };
export const GRUPOS = ['Pecho', 'Espalda', 'Pierna', 'Hombro', 'Brazos', 'Core'];
export const DIAS_SEMANA = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'];

// ---------- datos ----------
let cache = null;
export const olvidar = () => { cache = null; };
export async function todo() {
  if (cache) return cache;
  const [ejercicios, rutinas, rutEj, entrenos, series, pesos] = await Promise.all([
    db.select('ejercicios', { order: ['nombre', 'asc'] }),
    db.select('rutinas', { order: ['orden', 'asc'] }),
    db.select('rutina_ejercicios', { order: ['orden', 'asc'] }),
    db.select('entrenos', { order: ['inicio', 'asc'] }),
    db.select('series', { order: ['n', 'asc'] }),
    db.select('peso_corporal', { order: ['fecha', 'asc'] }),
  ]);
  return (cache = { ejercicios, rutinas, rutEj, entrenos, series, pesos });
}
const guardar = async (tabla, fila) => { olvidar(); const { id, ...x } = fila; return id ? db.update(tabla, id, x) : db.insert(tabla, x); };
export const guardarRutina = r => guardar('rutinas', r);
export const guardarEjercicio = e => guardar('ejercicios', e);
export const guardarRutEj = x => guardar('rutina_ejercicios', x);
export const guardarSerie = s => guardar('series', s);
export const guardarEntreno = e => guardar('entrenos', e);
export const guardarPeso = p => guardar('peso_corporal', p);
export const borrar = (tabla, id) => { olvidar(); return db.remove(tabla, id); };

// ---------- utilidades ----------
export const fechaDe = ts => iso(new Date(ts));                       // fecha local de un timestamp
export const kg = v => (Math.round(Number(v) * 10) / 10).toLocaleString('es-CO', { maximumFractionDigits: 1 });
export const unoRM = (k, r) => k > 0 && r > 0 ? k * (1 + r / 30) : 0;    // Epley
export const diaISO = f => weekday(f) + 1;                            // 1 = lunes … 7 = domingo
export const minutos = s => Math.round(s / 60);
export const mmss = s => `${Math.floor(Math.max(0, s) / 60)}:${String(Math.max(0, Math.round(s)) % 60).padStart(2, '0')}`;
export const repsTxt = x => x.reps_min && x.reps_max && x.reps_min !== x.reps_max ? `${x.reps_min}–${x.reps_max}` : `${x.reps_max || x.reps_min || '—'}`;
export const serieTxt = s => s ? `${kg(s.kg)} × ${s.reps}` : '';
export function hace(f, hoyF = hoy()) {
  const d = diffDays(hoyF, f);
  return d <= 0 ? 'hoy' : d === 1 ? 'ayer' : d < 7 ? `hace ${d} días` : d < 14 ? 'hace 1 semana' : d < 60 ? `hace ${Math.floor(d / 7)} semanas` : `hace ${Math.floor(d / 30)} meses`;
}

// Ejercicios de una rutina, en orden, con su ejercicio
export const deRutina = (d, rid) => d.rutEj.filter(x => x.rutina_id === rid).sort((a, b) => a.orden - b.orden).map(x => ({ ...x, ej: d.ejercicios.find(e => e.id === x.ejercicio_id) })).filter(x => x.ej);
export const musculosDe = (d, rid) => [...new Set(deRutina(d, rid).map(x => x.ej.musculo).filter(Boolean))];
export const duracionEstimada = items => Math.round(items.reduce((s, x) => s + x.series * (45 + (Number(x.descanso_seg) || 90)), 0) / 60 / 5) * 5;

const terminados = d => d.entrenos.filter(e => e.fin);
export const enCurso = d => [...d.entrenos].reverse().find(e => !e.fin) || null;
export const seriesDe = (d, eid) => d.series.filter(s => s.entreno_id === eid);
const hechas = (d, eid) => seriesDe(d, eid).filter(s => s.hecha && Number(s.reps) > 0);
export const volumenDe = (d, eid) => hechas(d, eid).reduce((s, x) => s + (Number(x.kg) || 0) * Number(x.reps), 0);
export const ultimaVez = (d, rid) => { const e = terminados(d).filter(e => e.rutina_id === rid).pop(); return e ? fechaDe(e.inicio) : null; };

// La última serie hecha de un ejercicio (antes de un entreno), por número de serie
export function anteriores(d, ejercicioId, antesDe = null) {
  const prev = terminados(d).filter(e => e.id !== antesDe && hechas(d, e.id).some(s => s.ejercicio_id === ejercicioId)).pop();
  return prev ? hechas(d, prev.id).filter(s => s.ejercicio_id === ejercicioId).sort((a, b) => a.n - b.n) : [];
}
// Mejor serie de un ejercicio (por 1RM estimado) en los entrenos terminados, opcionalmente antes de una fecha
export function mejor(d, ejercicioId, { excluir = null, hasta = null } = {}) {
  let top = null;
  for (const e of terminados(d)) {
    if (e.id === excluir || (hasta && e.inicio >= hasta)) continue;
    for (const s of hechas(d, e.id)) if (s.ejercicio_id === ejercicioId) {
      const rm = unoRM(Number(s.kg), Number(s.reps));
      if (!top || rm > top.rm) top = { ...s, rm, fecha: fechaDe(e.inicio) };
    }
  }
  return top;
}
// Récords que se rompieron en un entreno
export function recordsDe(d, eid) {
  const e = d.entrenos.find(x => x.id === eid);
  if (!e) return [];
  const out = [];
  for (const ejId of [...new Set(hechas(d, eid).map(s => s.ejercicio_id))]) {
    const antes = mejor(d, ejId, { excluir: eid, hasta: e.inicio });
    const aqui = hechas(d, eid).filter(s => s.ejercicio_id === ejId).map(s => ({ ...s, rm: unoRM(Number(s.kg), Number(s.reps)) })).sort((a, b) => b.rm - a.rm)[0];
    if (antes && aqui && aqui.rm > antes.rm + 0.01) out.push({ ej: d.ejercicios.find(x => x.id === ejId), antes, ahora: aqui, fecha: fechaDe(e.inicio) });
  }
  return out;
}
export function recordsRecientes(d, n = 3) {
  return terminados(d).slice(-12).reverse().flatMap(e => recordsDe(d, e.id)).filter((r, i, a) => a.findIndex(x => x.ej?.id === r.ej?.id) === i).slice(0, n);
}

// ---------- semana, racha, volumen ----------
// Meta de entrenos por semana: los días que tienen rutina asignada (o cuántas rutinas hay)
export function metaSemana(d) {
  const dias = new Set(d.rutinas.flatMap(r => r.dias || []));
  return dias.size || Math.min(d.rutinas.length, 7) || 3;
}
export const entrenosEn = (d, desde, hasta) => terminados(d).filter(e => { const f = fechaDe(e.inicio); return f >= desde && f <= hasta; });
export function semana(d, hoyF = hoy()) {
  const ini = weekStart(hoyF);
  const dias = Array.from({ length: 7 }, (_, i) => addDays(ini, i));
  const hechos = entrenosEn(d, ini, addDays(ini, 6));
  const planeado = new Set(d.rutinas.flatMap(r => r.dias || []));
  return { ini, dias: dias.map((f, i) => ({ f, entreno: hechos.some(e => fechaDe(e.inicio) === f), planeado: planeado.has(i + 1), hoy: f === hoyF })), n: hechos.length, meta: metaSemana(d) };
}
export function racha(d, hoyF = hoy()) {
  const meta = metaSemana(d);
  let n = 0, ini = weekStart(hoyF);
  // La semana en curso cuenta si ya cumpliste; si no, no rompe la racha todavía
  if (entrenosEn(d, ini, addDays(ini, 6)).length >= meta) n++;
  for (let k = 1; k < 104; k++) {
    const a = addDays(ini, -7 * k);
    if (entrenosEn(d, a, addDays(a, 6)).length >= meta) n++; else break;
  }
  const ult = Array.from({ length: 7 }, (_, k) => { const a = addDays(ini, -7 * (6 - k)); return entrenosEn(d, a, addDays(a, 6)).length >= meta; });
  return { n, ult, meta };
}
export function volumenSemanas(d, hoyF = hoy(), n = 5) {
  const ini = weekStart(hoyF);
  return Array.from({ length: n }, (_, k) => { const a = addDays(ini, -7 * (n - 1 - k)); return entrenosEn(d, a, addDays(a, 6)).reduce((s, e) => s + volumenDe(d, e.id), 0); });
}
// Series hechas por grupo muscular esta semana, frente a lo planeado en tus rutinas
export function seriesPorGrupo(d, hoyF = hoy()) {
  const ini = weekStart(hoyF), out = Object.fromEntries(GRUPOS.map(g => [g, { hechas: 0, meta: 0 }]));
  for (const e of entrenosEn(d, ini, addDays(ini, 6))) for (const s of hechas(d, e.id)) {
    const g = GRUPO[d.ejercicios.find(x => x.id === s.ejercicio_id)?.musculo]; if (out[g]) out[g].hechas++;
  }
  for (const r of d.rutinas) {
    const veces = Math.max(1, (r.dias || []).length);
    for (const x of deRutina(d, r.id)) { const g = GRUPO[x.ej.musculo]; if (out[g]) out[g].meta += x.series * veces; }
  }
  return GRUPOS.map(g => ({ g, ...out[g] })).filter(x => x.meta > 0 || x.hechas > 0);
}

// Qué rutina toca hoy (o la próxima que toque)
export function hoyToca(d, hoyF = hoy()) {
  if (!d.rutinas.length) return null;
  const dia = diaISO(hoyF);
  const hoyR = d.rutinas.find(r => (r.dias || []).includes(dia));
  if (hoyR) return { r: hoyR, cuando: 'hoy' };
  for (let k = 1; k <= 7; k++) {
    const f = addDays(hoyF, k), r = d.rutinas.find(x => (x.dias || []).includes(diaISO(f)));
    if (r) return { r, cuando: k === 1 ? 'mañana' : DIAS_SEMANA[weekday(f)].toLowerCase(), descanso: true };
  }
  // Sin días asignados: la que hace más tiempo no haces
  const r = [...d.rutinas].sort((a, b) => (ultimaVez(d, a.id) || '0').localeCompare(ultimaVez(d, b.id) || '0'))[0];
  return { r, cuando: 'hoy' };
}

// ---------- progreso de un ejercicio ----------
export function historia(d, ejercicioId) {
  return terminados(d).map(e => {
    const ss = hechas(d, e.id).filter(s => s.ejercicio_id === ejercicioId);
    if (!ss.length) return null;
    const top = ss.map(s => ({ ...s, rm: unoRM(Number(s.kg), Number(s.reps)) })).sort((a, b) => b.rm - a.rm)[0];
    return { fecha: fechaDe(e.inicio), rm: top.rm, top, volumen: ss.reduce((s, x) => s + Number(x.kg) * Number(x.reps), 0) };
  }).filter(Boolean);
}
// Ejercicios que más haces (para los botones de Progreso)
// Primero el ejercicio principal de cada rutina (el primero), luego los demás que más haces
export function principales(d, n = 8) {
  const cuenta = {};
  for (const s of d.series) if (s.hecha) cuenta[s.ejercicio_id] = (cuenta[s.ejercicio_id] || 0) + 1;
  const primeros = d.rutinas.map(r => deRutina(d, r.id)[0]?.ejercicio_id).filter(id => id && cuenta[id]);
  const resto = d.ejercicios.filter(e => cuenta[e.id] && !primeros.includes(e.id)).sort((a, b) => cuenta[b.id] - cuenta[a.id]).map(e => e.id);
  return [...new Set([...primeros, ...resto])].slice(0, n).map(id => d.ejercicios.find(e => e.id === id));
}

// ---------- entreno en vivo ----------
export async function empezar(d, rutinaId) {
  const e = await db.insert('entrenos', { rutina_id: rutinaId, inicio: new Date().toISOString() });
  const items = deRutina(d, rutinaId);
  for (const x of items) {
    const prev = anteriores(d, x.ejercicio_id);
    for (let n = 1; n <= x.series; n++) {
      const p = prev.find(s => s.n === n) || prev[prev.length - 1];
      await db.insert('series', { entreno_id: e.id, ejercicio_id: x.ejercicio_id, n, kg: p ? Number(p.kg) : null, reps: null, hecha: false });
    }
  }
  olvidar(); return e;
}
export async function terminar(d, eid) {
  // Las series que no hiciste se borran para que no ensucien el historial
  for (const s of seriesDe(d, eid)) if (!s.hecha) await db.remove('series', s.id);
  await db.update('entrenos', eid, { fin: new Date().toISOString() });
  olvidar();
}
export async function descartar(d, eid) {
  await db.remove('entrenos', eid);
  for (const s of seriesDe(d, eid)) await db.remove('series', s.id).catch(() => {});
  olvidar();
}

// ---------- plantilla para empezar ----------
const PLANTILLA = [
  ['Torso A', 'Empuje', [1], [['Press banca', 'Pecho', 4, 6, 8, 150], ['Press inclinado mancuernas', 'Pecho', 3, 8, 10, 120], ['Press militar', 'Hombro', 3, 6, 8, 120], ['Aperturas en polea', 'Pecho', 3, 12, 15, 75], ['Elevaciones laterales', 'Hombro', 4, 12, 15, 60], ['Extensión tríceps polea', 'Tríceps', 3, 10, 12, 60]]],
  ['Pierna A', 'Cuádriceps', [2], [['Sentadilla', 'Cuádriceps', 4, 5, 8, 180], ['Prensa', 'Cuádriceps', 3, 10, 12, 120], ['Extensión de cuádriceps', 'Cuádriceps', 3, 12, 15, 75], ['Curl femoral', 'Femoral', 3, 10, 12, 75], ['Gemelo de pie', 'Gemelo', 4, 12, 15, 60]]],
  ['Torso B', 'Tirón', [4], [['Dominadas', 'Espalda', 4, 6, 10, 150], ['Remo con barra', 'Espalda', 4, 6, 8, 120], ['Jalón al pecho', 'Espalda', 3, 10, 12, 90], ['Remo en polea', 'Espalda', 3, 10, 12, 90], ['Curl con barra', 'Bíceps', 3, 8, 10, 60], ['Curl martillo', 'Bíceps', 3, 10, 12, 60]]],
  ['Pierna B', 'Posterior', [5], [['Peso muerto', 'Femoral', 3, 5, 6, 180], ['Peso muerto rumano', 'Femoral', 3, 8, 10, 120], ['Hip thrust', 'Glúteo', 3, 8, 12, 90], ['Zancadas', 'Cuádriceps', 3, 10, 12, 90], ['Plancha', 'Core', 3, 30, 60, 60]]],
];
export async function crearPlantilla(d) {
  const ejs = [...d.ejercicios];
  let orden = d.rutinas.length;
  for (const [nombre, etiqueta, dias, items] of PLANTILLA) {
    const r = await db.insert('rutinas', { nombre, etiqueta, dias, orden: ++orden });
    let i = 0;
    for (const [en, mus, series, rmin, rmax, desc] of items) {
      let e = ejs.find(x => x.nombre.toLowerCase() === en.toLowerCase());
      if (!e) { e = await db.insert('ejercicios', { nombre: en, musculo: mus }); ejs.push(e); }
      await db.insert('rutina_ejercicios', { rutina_id: r.id, ejercicio_id: e.id, orden: ++i, series, reps_min: rmin, reps_max: rmax, descanso_seg: desc });
    }
  }
  olvidar();
}

// Meta de peso (se guarda en este equipo)
export const metaPeso = () => Number(localStorage.getItem('boaz-gym-meta-peso')) || null;
export const guardarMetaPeso = v => v ? localStorage.setItem('boaz-gym-meta-peso', String(v)) : localStorage.removeItem('boaz-gym-meta-peso');
export { hoy, parseISO };
