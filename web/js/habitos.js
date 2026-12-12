// Hábitos: qué toca cada día, registros, rachas (con 1 día de gracia por semana) y el mes.
import * as db from './db.js';
import { hoy, iso, addDays, weekStart, weekday, parseISO, diffDays } from './util.js';

export const MOMENTOS = [['manana', 'Mañana', 'sun'], ['dia', 'Durante el día', 'atardecer'], ['noche', 'Noche', 'luna']];
export const TIPOS = [['si_no', 'Sí / No'], ['cantidad', 'Cantidad'], ['tiempo', 'Tiempo']];
// Íconos para elegir (los primeros 7 salen a la vista, el resto en "Más")
export const ICONOS = ['biblia', 'orar', 'agua', 'gym', 'caminar', 'leer', 'luna', 'idioma', 'sincel', 'journal', 'comida', 'estudio', 'heart', 'sun', 'bolt', 'invest', 'cama', 'musica'];

// Hábitos para empezar con un toque
export const SUGERIDOS = [
  { nombre: 'Leer la Biblia', icono: 'biblia', tipo: 'cantidad', meta: 1, unidad: 'capítulo', momento: 'manana' },
  { nombre: 'Orar', icono: 'orar', tipo: 'tiempo', meta: 10, unidad: 'min', momento: 'manana' },
  { nombre: 'Tomar agua', icono: 'agua', tipo: 'cantidad', meta: 8, unidad: 'vasos', momento: 'dia' },
  { nombre: 'Gym', icono: 'gym', tipo: 'si_no', meta: 1, momento: 'dia', automatico: 'gym', dias: [1, 2, 4, 5] },
  { nombre: 'Caminar 8.000 pasos', icono: 'caminar', tipo: 'si_no', meta: 1, momento: 'dia' },
  { nombre: 'Practicar inglés', icono: 'idioma', tipo: 'tiempo', meta: 15, unidad: 'min', momento: 'dia' },
  { nombre: 'Leer 20 minutos', icono: 'leer', tipo: 'si_no', meta: 1, momento: 'noche', recordatorio: '21:30' },
  { nombre: 'Dormir antes de las 11', icono: 'luna', tipo: 'si_no', meta: 1, momento: 'noche' },
];

// ---------- datos ----------
let cache = null;
export const olvidar = () => { cache = null; };
const LS_DESDE = 'boaz-habitos-desde';
const desdeLocal = () => { try { return JSON.parse(localStorage.getItem(LS_DESDE)) || {}; } catch { return {}; } };
const marcarDesde = (id, f) => { const m = desdeLocal(); m[id] = f; localStorage.setItem(LS_DESDE, JSON.stringify(m)); };

export async function todo() {
  if (cache) return cache;
  const h = hoy();
  const [habitos, registros] = await Promise.all([
    db.select('habitos', { order: ['orden', 'asc'] }),
    db.select('habito_registros', { where: [['fecha', 'gte', addDays(h, -430)]], order: ['fecha', 'asc'] }),
  ]);
  // Los automáticos de gym se marcan con los entrenos terminados
  const auto = habitos.filter(x => x.automatico === 'gym' && x.activo);
  if (auto.length) {
    try {
      const entrenos = await db.select('entrenos', { where: [['fin', 'not.is', null]] });
      const dias = new Set(entrenos.map(e => iso(new Date(e.inicio))).filter(f => f >= addDays(h, -60)));
      for (const x of auto) for (const f of dias) {
        if (registros.some(r => r.habito_id === x.id && r.fecha === f)) continue;
        const r = await db.insert('habito_registros', { habito_id: x.id, fecha: f, valor: 1 }).catch(() => null);
        if (r) registros.push(r);
      }
    } catch (e) { console.error(e); }
  }
  const loc = desdeLocal();
  for (const x of habitos) {
    const primero = registros.find(r => r.habito_id === x.id)?.fecha;
    const creado = x.creado_en ? iso(new Date(x.creado_en)) : null;
    x._desde = [loc[x.id], primero, creado].filter(Boolean).sort()[0] || h;
  }
  return (cache = { habitos, registros, activos: habitos.filter(x => x.activo) });
}

export async function guardar(x) {
  olvidar();
  const { id, _desde, ...fila } = x;
  if (id) return db.update('habitos', id, fila);
  const n = await db.insert('habitos', fila);
  marcarDesde(n.id, hoy());
  return n;
}
export async function borrar(id) { olvidar(); return db.remove('habitos', id); }

// Pone el valor de un día (0 = borra el registro)
export async function poner(d, x, fecha, valor) {
  olvidar();
  const r = d.registros.find(y => y.habito_id === x.id && y.fecha === fecha);
  if (!valor) { if (r) await db.remove('habito_registros', r.id); return; }
  if (r) return db.update('habito_registros', r.id, { valor });
  if (fecha < x._desde) marcarDesde(x.id, fecha);
  return db.insert('habito_registros', { habito_id: x.id, fecha, valor });
}

// ---------- cálculos ----------
export const diaISO = f => weekday(f) + 1;
export const diario = x => (x.dias || []).length >= 7;
export const toca = (x, f) => f >= x._desde && (x.dias || [1, 2, 3, 4, 5, 6, 7]).includes(diaISO(f));
export const valor = (d, x, f) => Number(d.registros.find(r => r.habito_id === x.id && r.fecha === f)?.valor || 0);
export const meta = x => x.tipo === 'si_no' ? 1 : Math.max(Number(x.meta) || 1, 0.01);
export const hecho = (d, x, f) => valor(d, x, f) >= meta(x);
export const parte = (d, x, f) => Math.min(1, valor(d, x, f) / meta(x));

export const delDia = (d, f) => d.activos.filter(x => toca(x, f));
export function avanceDia(d, f) {
  const xs = delDia(d, f);
  const n = xs.filter(x => hecho(d, x, f)).length;
  return { total: xs.length, hechos: n, pct: xs.length ? n / xs.length : null, parcial: xs.length ? xs.reduce((s, x) => s + parte(d, x, f), 0) / xs.length : null };
}

// Racha: días seguidos (diarios, con 1 día de gracia por semana) o semanas seguidas cumplidas (los de algunos días)
export function racha(d, x, h = hoy()) {
  if (!diario(x)) {
    const porSem = (x.dias || []).length || 1;
    let n = 0, s = weekStart(h);
    const enSem = s0 => Array.from({ length: 7 }, (_, i) => addDays(s0, i)).filter(f => f <= h && hecho(d, x, f)).length;
    if (enSem(s) >= porSem) n++;
    s = addDays(s, -7);
    while (s >= weekStart(x._desde) && enSem(s) >= Math.max(1, porSem - 1)) { n++; s = addDays(s, -7); }
    return { n, unidad: n === 1 ? 'semana' : 'semanas' };
  }
  let n = 0, f = h, gracia = {};
  if (!hecho(d, x, f)) f = addDays(f, -1); // hoy aún no rompe la racha
  while (f >= x._desde) {
    if (!toca(x, f)) { f = addDays(f, -1); continue; }
    if (hecho(d, x, f)) n++;
    else { const w = weekStart(f); if (gracia[w]) break; gracia[w] = true; }
    f = addDays(f, -1);
  }
  return { n, unidad: n === 1 ? 'día' : 'días' };
}
export function mejorRacha(d, h = hoy()) {
  let mejor = null;
  for (const x of d.activos) { const r = racha(d, x, h); if (r.n && (!mejor || r.n > mejor.r.n)) mejor = { x, r }; }
  return mejor;
}

// Semana: avance de cada día (lunes a domingo)
export function semana(d, h = hoy()) {
  const s = weekStart(h);
  const dias = Array.from({ length: 7 }, (_, i) => { const f = addDays(s, i); return { f, futuro: f > h, hoy: f === h, ...avanceDia(d, f) }; });
  const pas = dias.filter(x => !x.futuro && x.total);
  const tot = pas.reduce((a, x) => a + x.total, 0), hec = pas.reduce((a, x) => a + x.hechos, 0);
  return { dias, pct: tot ? Math.round(hec / tot * 100) : null };
}

// Mes: avance por día, cumplido, días completos, comparación con el mes anterior
export const finDeMes = m => iso(new Date(+m.slice(0, 4), +m.slice(5, 7), 0));
export function mes(d, m, h = hoy()) {
  const ini = `${m}-01`, fin = finDeMes(m);
  const dias = [];
  for (let f = ini; f <= fin; f = addDays(f, 1)) dias.push({ f, futuro: f > h, ...avanceDia(d, f) });
  const pasados = dias.filter(x => !x.futuro && x.total);
  const cumplido = pct(pasados);
  // Mes anterior hasta el mismo día
  const ant = iso(new Date(+m.slice(0, 4), +m.slice(5, 7) - 2, 1)).slice(0, 7);
  const corte = h < fin ? +h.slice(8) : 31;
  const diasAnt = [];
  for (let f = `${ant}-01`; f <= finDeMes(ant) && +f.slice(8) <= corte; f = addDays(f, 1)) diasAnt.push(avanceDia(d, f));
  const cumplidoAnt = pct(diasAnt.filter(x => x.total));
  return { dias, cumplido, cumplidoAnt, completos: pasados.filter(x => x.hechos === x.total).length, contados: pasados.length, ant };
}
function pct(xs) { const t = xs.reduce((a, x) => a + x.total, 0); return t ? Math.round(xs.reduce((a, x) => a + x.hechos, 0) / t * 100) : null; }

// Un hábito en el mes: % cumplido (diarios) o "3 de 4 / sem" (los de algunos días)
export function habitoMes(d, x, m, h = hoy()) {
  const ini = `${m}-01`, fin = finDeMes(m);
  let t = 0, n = 0;
  for (let f = ini; f <= fin && f <= h; f = addDays(f, 1)) if (toca(x, f)) { t++; if (hecho(d, x, f)) n++; }
  const pctM = t ? Math.round(n / t * 100) : null;
  if (diario(x)) return { pct: pctM, txt: pctM === null ? '—' : `${pctM}%` };
  const s = weekStart(h <= fin ? h : fin);
  const estaSem = Array.from({ length: 7 }, (_, i) => addDays(s, i)).filter(f => f <= h && hecho(d, x, f)).length;
  return { pct: pctM, txt: `${estaSem} de ${(x.dias || []).length} / sem` };
}

// Texto de la meta: "1 capítulo", "10 min", "5 de 8 vasos"
export function metaTxt(x, v = null) {
  if (x.tipo === 'si_no') return '';
  const u = x.unidad || (x.tipo === 'tiempo' ? 'min' : '');
  const m = Number(x.meta);
  const fmt = n => Number(n).toLocaleString('es-CO', { maximumFractionDigits: 1 });
  if (v !== null && v > 0 && v < m) return `${fmt(v)} de ${fmt(m)} ${u}`.trim();
  return `${fmt(m)} ${u}`.trim();
}
// Cuánto suma cada toque del "+"
export const paso = x => x.tipo === 'tiempo' ? Math.max(5, Math.round(meta(x) / 3 / 5) * 5) : meta(x) >= 1000 ? Math.round(meta(x) / 4 / 500) * 500 || 500 : 1;
