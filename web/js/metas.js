// Metas del año: manuales o conectadas (avanzan solas con Gym, Hábitos, Finanzas y Journal).
import * as db from './db.js';
import { hoy, iso, addDays, parseISO, diffDays } from './util.js';

export const LARGO = 9999; // "Largo plazo"
export const GRUPOS = [['Crecer', 'estudio'], ['Cuerpo', 'gym'], ['Dinero', 'escudo'], ['Fe', 'biblia'], ['Familia', 'heart'], ['Viajes', 'viaje'], ['Otro', 'meta']];
export const icoGrupo = g => (GRUPOS.find(x => x[0] === g) || GRUPOS[GRUPOS.length - 1])[1];
// Cómo avanza cada meta
export const FUENTES = [
  ['', 'La actualizo yo'],
  ['gym_1rm', 'Fuerza en un ejercicio (Gym)'],
  ['peso', 'Peso corporal (Gym)'],
  ['entrenos', 'Número de entrenos del año (Gym)'],
  ['habito', 'Un hábito (Hábitos)'],
  ['cuenta', 'Saldo de una cuenta (Finanzas)'],
  ['ahorro', 'Una meta de ahorro (Finanzas)'],
  ['journal', 'Entradas del journal'],
  ['viaje', 'Un viaje (Viajes)'],
  ['lecturas', 'Libros leídos (Lecturas)'],
];
export const DESDE = { gym_1rm: 'Gym', peso: 'Gym', entrenos: 'Gym', habito: 'Hábitos', cuenta: 'Finanzas', ahorro: 'Finanzas', journal: 'Journal', viaje: 'Viajes', lecturas: 'Lecturas' };

export const todas = () => db.select('metas', { order: ['titulo', 'asc'] });
export const guardar = m => { const { id, _p, ...x } = m; return id ? db.update('metas', id, x) : db.insert('metas', x); };
export const borrar = id => db.remove('metas', id);
export async function palabra(anio) { try { return (await db.select('palabra_anio', { where: [['anio', 'eq', anio]] }))[0] || null; } catch { return null; } }
export const guardarPalabra = (anio, palabra, cita) => db.upsert('palabra_anio', { anio, palabra, cita: cita || null }, 'user_id,anio');

// Lo que hace falta para calcular las metas conectadas (se carga solo lo que se usa)
export async function fuentes(ms) {
  const usa = f => ms.some(m => m.fuente === f);
  const out = {};
  const tareas = [];
  if (usa('gym_1rm') || usa('peso') || usa('entrenos')) tareas.push(import('./gym.js').then(async G => { G.olvidar(); out.gym = await G.todo(); out.G = G; }));
  if (usa('habito')) tareas.push(import('./habitos.js').then(async H => { H.olvidar(); out.hab = await H.todo(); out.H = H; }));
  if (usa('cuenta')) tareas.push(import('./finanzas.js').then(async F => { const [cs, t] = await Promise.all([F.cuentas(), F.tasas()]); out.cuentas = cs; out.saldos = await F.saldos(cs, t); }));
  if (usa('ahorro')) tareas.push(import('./finanzas.js').then(async F => { out.ahorros = await F.metasAhorro(); }));
  if (usa('viaje')) tareas.push(import('./viajes.js').then(async V => { const [vs, its, ahs] = await Promise.all([V.todos(), V.todosItems(), import('./finanzas.js').then(F => F.metasAhorro()).catch(() => [])]); out.V = V; out.viajes = vs; out.vitems = its; out.vahorros = ahs; }));
  if (usa('lecturas')) tareas.push(import('./cosas.js').then(async C => { out.libros = await C.deTipo('libro'); }));
  if (usa('journal')) tareas.push(import('./journal.js').then(async J => { out.journal = await J.todas(); }));
  await Promise.all(tareas.map(t => t.catch(e => console.error(e))));
  return out;
}
// Opciones para conectar (listas de ejercicios, hábitos, cuentas…)
export async function opciones() {
  const out = { ejercicios: [], habitos: [], cuentas: [], ahorros: [], viajes: [] };
  await Promise.all([
    import('./gym.js').then(async G => { const d = await G.todo(); out.ejercicios = G.principales(d, 40).concat(d.ejercicios).filter((e, i, a) => e && a.indexOf(e) === i); }).catch(() => {}),
    import('./habitos.js').then(async H => { out.habitos = (await H.todo()).habitos; }).catch(() => {}),
    import('./viajes.js').then(async V => { const ord = { plan: 0, idea: 1, hecho: 2 }; out.viajes = (await V.todos()).filter(v => !V.soloPais(v)).sort((x, y) => ord[V.estadoDe(x)] - ord[V.estadoDe(y)]); }).catch(() => {}),
    import('./finanzas.js').then(async F => { out.cuentas = (await F.cuentas()).filter(c => c.tipo !== 'tarjeta'); out.ahorros = await F.metasAhorro(); }).catch(() => {}),
  ]);
  return out;
}

// Progreso de una meta: { actual, objetivo, pct, txt, inicio }
export function progreso(m, src, h = hoy()) {
  const anio = m.anio === LARGO ? null : m.anio;
  const enAnio = f => !anio || f.slice(0, 4) === String(anio);
  const obj = Number(m.objetivo) || 1;
  const fmt = (n, d = 0) => Number(n).toLocaleString('es-CO', { maximumFractionDigits: d });
  let act = Number(m.actual) || 0, txt = null, ok = true;
  switch (m.fuente) {
    case 'gym_1rm': {
      const b = src.gym && src.G.mejor(src.gym, m.fuente_ref);
      const ej = src.gym?.ejercicios.find(e => e.id === m.fuente_ref);
      act = b ? Math.round(b.rm * 10) / 10 : 0;
      txt = b ? `hoy ${fmt(act, 1)} kg estimado` : `aún sin series${ej ? ' de ' + ej.nombre.toLowerCase() : ''}`;
      break;
    }
    case 'peso': {
      const ps = src.gym?.pesos || [];
      const ult = ps[ps.length - 1];
      const ini = Number(m.actual) || (ps[0] ? Number(ps[0].kg) : 0);
      if (!ult) { ok = false; txt = 'anota tu peso en Gym'; act = 0; break; }
      const kg = Number(ult.kg);
      const tot = Math.abs(ini - obj) || 1;
      const pct = Math.max(0, Math.min(1, (ini > obj ? ini - kg : kg - ini) / tot));
      return fin(m, { actual: kg, objetivo: obj, pct, txt: `hoy ${fmt(kg, 1)} kg · empezaste en ${fmt(ini, 1)}` }, h);
    }
    case 'entrenos': act = (src.gym?.entrenos || []).filter(e => e.fin && enAnio(iso(new Date(e.inicio)))).length; txt = `${fmt(act)} de ${fmt(obj)} entrenos`; break;
    case 'habito': {
      const x = src.hab?.habitos.find(y => y.id === m.fuente_ref);
      if (!x) { ok = false; txt = 'el hábito ya no existe'; break; }
      const regs = src.hab.registros.filter(r => r.habito_id === x.id && enAnio(r.fecha));
      act = x.tipo === 'si_no' ? regs.filter(r => Number(r.valor) >= 1).length : regs.reduce((s, r) => s + Number(r.valor), 0);
      txt = `${fmt(act)} de ${fmt(obj)} ${m.unidad || (x.tipo === 'si_no' ? 'días' : x.unidad || '')}`.trim();
      break;
    }
    case 'cuenta': {
      const c = src.cuentas?.find(y => y.id === m.fuente_ref);
      if (!c) { ok = false; txt = 'la cuenta ya no existe'; break; }
      act = src.saldos[c.id] || 0;
      const sim = c.moneda === 'USD' ? 'US$' : c.moneda === 'EUR' ? '€' : '$';
      txt = `${sim}${fmt(act)} de ${sim}${fmt(obj)}`;
      break;
    }
    case 'ahorro': {
      const a = src.ahorros?.find(y => y.id === m.fuente_ref);
      if (!a) { ok = false; txt = 'la meta de ahorro ya no existe'; break; }
      act = Number(a.ahorrado) || 0;
      const o2 = Number(a.objetivo) || obj;
      const sim = a.moneda === 'USD' ? 'US$' : a.moneda === 'EUR' ? '€' : '$';
      return fin(m, { actual: act, objetivo: o2, pct: Math.min(1, act / o2), txt: `${sim}${fmt(act)} de ${sim}${fmt(o2)}` }, h);
    }
    case 'viaje': {
      const v = src.viajes?.find(y => y.id === m.fuente_ref);
      if (!v) { ok = false; txt = 'el viaje ya no existe'; break; }
      const its = src.vitems.filter(i => i.viaje_id === v.id), V = src.V;
      const hecho = V.estadoDe(v, h) === 'hecho';
      const pe = V.pendientes(its), c = V.cuenta(v, h);
      const partes = hecho ? ['¡viaje hecho!'] : [`${Math.round(V.pctAhorro(v, its, src.vahorros) * 100)}% ${V.ahorroDe(v, src.vahorros) ? 'ahorrado' : 'pagado'}`, pe.total ? `${pe.hechos}/${pe.total} pendientes` : '', c?.tipo === 'falta' ? `faltan ${c.n} días` : v.estado === 'idea' ? 'aún es una idea' : ''];
      return fin(m, { actual: hecho ? 1 : 0, objetivo: 1, pct: V.avance(v, its, src.vahorros, h), txt: partes.filter(Boolean).join(' · ') }, h);
    }
    case 'lecturas': act = (src.libros || []).filter(x => x.estado === 'leido' && x.fecha && enAnio(x.fecha)).length; txt = `${fmt(act)} de ${fmt(obj)} libros`; break;
    case 'journal': act = (src.journal || []).filter(e => enAnio(iso(new Date(e.creado_en)))).length; txt = `${fmt(act)} de ${fmt(obj)} entradas`; break;
    default: txt = `${fmt(act, 1)} de ${fmt(obj, 1)}${m.unidad ? ' ' + m.unidad : ''}`;
  }
  return fin(m, { actual: act, objetivo: obj, pct: ok ? Math.max(0, Math.min(1, act / obj)) : 0, txt }, h);
}
// ¿Va a tiempo? Compara con lo que va del año
function fin(m, p, h) {
  p.cumplida = p.pct >= 1;
  if (m.anio !== LARGO && m.fuente !== 'viaje' && String(m.anio) === h.slice(0, 4) && !p.cumplida) {
    const ini = `${m.anio}-01-01`, dias = diffDays(`${m.anio}-12-31`, ini) + 1;
    const esperado = (diffDays(h, ini) + 1) / dias;
    // Solo avisa si de verdad va muy atrás: menos del 60% de lo esperado a esta altura
    p.lento = esperado > 0.25 && p.pct < esperado * 0.6;
    p.esperado = esperado;
  }
  return p;
}
export function resumen(ms, ps, anio, h = hoy()) {
  const xs = ms.map(m => ps[m.id]).filter(Boolean);
  const pct = xs.length ? xs.reduce((s, p) => s + p.pct, 0) / xs.length : 0;
  const quedan = anio === LARGO ? null : diffDays(`${anio}-12-31`, h);
  return { pct, cumplidas: xs.filter(p => p.cumplida).length, total: xs.length, quedan };
}
