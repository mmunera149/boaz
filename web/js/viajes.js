// Viajes: ideas, planes y viajes hechos, con presupuesto, itinerario, pendientes y ahorro (Finanzas).
import * as db from './db.js';
import { hoy, parseISO, diffDays, addDays } from './util.js';

export const ESTADOS = [['idea', 'Idea'], ['plan', 'En plan'], ['hecho', 'Hecho']];
export const MONEDAS = ['COP', 'USD', 'EUR'];

export const todos = () => db.select('viajes', { order: ['inicio', 'asc'] });
export async function uno(id) { return (await db.select('viajes', { where: [['id', 'eq', id]] }))[0] || null; }
export const guardar = v => { const { id, ...x } = v; return id ? db.update('viajes', id, x) : db.insert('viajes', x); };
export async function borrar(id) {
  for (const it of await itemsDe(id)) await db.remove('viaje_items', it.id); // en modo de prueba no hay cascada
  return db.remove('viajes', id);
}
export const itemsDe = id => db.select('viaje_items', { where: [['viaje_id', 'eq', id]], order: ['orden', 'asc'] });
export const todosItems = () => db.select('viaje_items', { order: ['orden', 'asc'] });
export const guardarItem = it => { const { id, ...x } = it; return id ? db.update('viaje_items', id, x) : db.insert('viaje_items', x); };
export const borrarItem = id => db.remove('viaje_items', id);

// Un viaje en plan cuyas fechas ya pasaron cuenta como hecho
export function estadoDe(v, h = hoy()) {
  if (v.estado === 'plan' && v.fin && v.fin < h) return 'hecho';
  return v.estado || 'idea';
}
export const noches = v => v.inicio && v.fin ? Math.max(0, diffDays(v.fin, v.inicio)) : null;
export const anioDe = v => v.anio_meta || (v.inicio ? +v.inicio.slice(0, 4) : null);

const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const MES3 = m => MESES[m].slice(0, 3);
// "12 – 22 de junio 2027", "28 jun – 3 jul 2027"
export function rango(v) {
  if (!v.inicio) return 'sin fecha';
  const a = parseISO(v.inicio), b = v.fin ? parseISO(v.fin) : a;
  if (+a === +b) return `${a.getDate()} de ${MESES[a.getMonth()]} ${a.getFullYear()}`;
  if (a.getMonth() === b.getMonth() && a.getFullYear() === b.getFullYear()) return `${a.getDate()} – ${b.getDate()} de ${MESES[a.getMonth()]} ${a.getFullYear()}`;
  if (a.getFullYear() === b.getFullYear()) return `${a.getDate()} ${MES3(a.getMonth())} – ${b.getDate()} ${MES3(b.getMonth())} ${b.getFullYear()}`;
  return `${a.getDate()} ${MES3(a.getMonth())} ${a.getFullYear()} – ${b.getDate()} ${MES3(b.getMonth())} ${b.getFullYear()}`;
}
// "12–22 jun"
export function rangoCorto(v) {
  if (!v.inicio) return 'sin fecha';
  const a = parseISO(v.inicio), b = v.fin ? parseISO(v.fin) : a;
  if (+a === +b) return `${a.getDate()} ${MES3(a.getMonth())}`;
  if (a.getMonth() === b.getMonth()) return `${a.getDate()}–${b.getDate()} ${MES3(a.getMonth())}`;
  return `${a.getDate()} ${MES3(a.getMonth())} – ${b.getDate()} ${MES3(b.getMonth())}`;
}
export const mesDe = v => v.inicio ? MESES[parseISO(v.inicio).getMonth()] : '';
export function duracionTxt(v) {
  const n = noches(v);
  if (n === null) return '';
  if (n === 0) return 'un día';
  if (n <= 2 && v.inicio && [5, 6].includes(parseISO(v.inicio).getDay())) return 'fin de semana';
  return `${n} ${n === 1 ? 'noche' : 'noches'}`;
}
// Cuánto falta / en qué día del viaje vas
export function cuenta(v, h = hoy()) {
  if (!v.inicio) return null;
  const falta = diffDays(v.inicio, h);
  if (falta > 0) return { tipo: 'falta', n: falta, txt: falta === 1 ? 'mañana' : `faltan ${falta} días` };
  const fin = v.fin || v.inicio;
  if (h <= fin) { const d = diffDays(h, v.inicio) + 1; return { tipo: 'en', n: d, txt: `estás de viaje · día ${d}` }; }
  const hace = diffDays(h, fin);
  return { tipo: 'paso', n: hace, txt: hace < 31 ? `hace ${hace} ${hace === 1 ? 'día' : 'días'}` : hace < 365 ? `hace ${Math.round(hace / 30)} ${Math.round(hace / 30) === 1 ? 'mes' : 'meses'}` : `hace ${Math.round(hace / 365)} ${Math.round(hace / 365) === 1 ? 'año' : 'años'}` };
}

// Presupuesto: total (el que pusiste, o la suma de los rubros), pagado, reservado y por pagar
export function presupuesto(v, items) {
  const ps = items.filter(i => i.tipo === 'presupuesto');
  const suma = ps.reduce((s, i) => s + (Number(i.monto) || 0), 0);
  const total = Number(v.presupuesto) || suma;
  const pagado = ps.filter(i => i.estado === 'pagado').reduce((s, i) => s + (Number(i.monto) || 0), 0);
  const reservado = ps.filter(i => i.estado === 'reservado').reduce((s, i) => s + (Number(i.monto) || 0), 0);
  return { total, suma, pagado, reservado, porPagar: Math.max(0, total - pagado - reservado), rubros: ps };
}
export function pendientes(items) {
  const ps = items.filter(i => i.tipo === 'pendiente');
  return { lista: ps, hechos: ps.filter(i => i.hecho).length, total: ps.length };
}
export const dias = items => items.filter(i => i.tipo === 'dia').sort((a, b) => (a.fecha || '9').localeCompare(b.fecha || '9') || a.orden - b.orden);

// La meta de ahorro de Finanzas conectada a este viaje
export const ahorroDe = (v, ahorros) => (ahorros || []).find(a => a.viaje_id === v.id) || null;

// Qué tan listo está el viaje (0 a 1): mezcla ahorro (o lo pagado) y pendientes
export function avance(v, items, ahorros, h = hoy()) {
  if (estadoDe(v, h) === 'hecho') return 1;
  const partes = [];
  const a = ahorroDe(v, ahorros);
  const p = presupuesto(v, items);
  if (a && Number(a.objetivo) > 0) partes.push(Math.min(1, Number(a.ahorrado) / Number(a.objetivo)));
  else if (p.total > 0) partes.push(Math.min(1, (p.pagado + p.reservado) / p.total));
  const pe = pendientes(items);
  if (pe.total) partes.push(pe.hechos / pe.total);
  return partes.length ? partes.reduce((s, x) => s + x, 0) / partes.length : 0;
}
export function pctAhorro(v, items, ahorros) {
  const a = ahorroDe(v, ahorros);
  if (a && Number(a.objetivo) > 0) return Math.min(1, Number(a.ahorrado) / Number(a.objetivo));
  const p = presupuesto(v, items);
  return p.total ? Math.min(1, p.pagado / p.total) : 0;
}

// El próximo viaje: el plan con fecha más cercana (o el que estás viviendo); si no, cualquier plan; si no, una idea
export function proximo(vs, h = hoy()) {
  const vivos = vs.filter(v => estadoDe(v, h) !== 'hecho');
  const conFecha = vivos.filter(v => v.inicio && (v.fin || v.inicio) >= h).sort((a, b) => a.inicio.localeCompare(b.inicio));
  return conFecha.find(v => v.estado === 'plan') || conFecha[0] || vivos.find(v => v.estado === 'plan') || vivos[0] || null;
}
// Totales de lo que ya viajaste
export function totales(vs, h = hoy()) {
  const hechos = vs.filter(v => estadoDe(v, h) === 'hecho');
  const anio = +h.slice(0, 4);
  return {
    paises: new Set(hechos.map(v => norm(v.pais)).filter(Boolean)).size,
    ciudades: new Set(hechos.filter(v => !soloPais(v)).map(v => norm(v.destino)).filter(Boolean)).size,
    noches: hechos.filter(v => v.inicio && +v.inicio.slice(0, 4) === anio).reduce((s, v) => s + (noches(v) || 0), 0),
    anio,
  };
}
// El siguiente día del itinerario (para "+ Día")
export function siguienteFecha(v, items) {
  const ds = dias(items).filter(d => d.fecha);
  if (ds.length) return addDays(ds[ds.length - 1].fecha, 1);
  return v.inicio || hoy();
}
// Ícono de un rubro del presupuesto según su nombre
export function icoRubro(t) {
  const s = (t || '').toLowerCase();
  if (/vuelo|avi[oó]n|tiquete/.test(s)) return 'viaje';
  if (/hotel|airbnb|hostal|aloja|noche/.test(s)) return 'cama';
  if (/comida|restaur|cena|almuerzo/.test(s)) return 'comida';
  if (/museo|plan|tour|entrada|paseo/.test(s)) return 'ocio';
  if (/tren|bus|taxi|uber|transporte|metro|carro/.test(s)) return 'transporte';
  if (/seguro/.test(s)) return 'escudo';
  return 'otros';
}

// ===================== Mapa: países donde has estado =====================
export const CONTINENTES = { SA: 'Sudamérica', NA: 'Norte y Centroamérica', EU: 'Europa', AS: 'Asia', AF: 'África', OC: 'Oceanía' };
export const TOTAL_MUNDO = 195;
const norm = s => (s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z]/g, '');
const ALIAS = {
  eeuu: 'US', eua: 'US', usa: 'US', estadosunidosdeamerica: 'US', gringolandia: 'US', inglaterra: 'GB', escocia: 'GB', gales: 'GB', uk: 'GB', granbretana: 'GB', irlandadelnorte: 'GB',
  holanda: 'NL', corea: 'KR', coreadelsur: 'KR', coreadelnorte: 'KP', rusia: 'RU', vaticano: 'VA', ciudaddelvaticano: 'VA', republicacheca: 'CZ', chequia: 'CZ',
  emiratos: 'AE', emiratosarabes: 'AE', dubai: 'AE', abudabi: 'AE', taiwan: 'TW', birmania: 'MM', costademarfil: 'CI', suiza: 'CH', turquia: 'TR', turkiye: 'TR',
  puertorico: 'PR', curazao: 'CW', bolivia: 'BO', venezuela: 'VE', iran: 'IR', siria: 'SY', laos: 'LA', vietnam: 'VN', tanzania: 'TZ', moldavia: 'MD', macedonia: 'MK',
};
// Índice nombre → código, hecho una sola vez a partir de los datos del mapa
let indice = null;
function indexar(PAISES) {
  if (indice) return indice;
  indice = { ...ALIAS };
  for (const p of PAISES) for (const n of p[7].split('|')) if (!indice[n]) indice[n] = p[0];
  for (const p of PAISES) indice[p[0].toLowerCase()] = indice[p[0].toLowerCase()] || p[0];
  return indice;
}
export function codigoDe(texto, PAISES) {
  const n = norm(texto);
  if (!n) return null;
  const ix = indexar(PAISES);
  if (ix[n]) return ix[n];
  // "España (Madrid)", "Italia y Francia"… toma el primero que reconozca
  for (const parte of String(texto).split(/[,/()·\-y]+/)) { const c = ix[norm(parte)]; if (c) return c; }
  return null;
}
export const bandera = c => c && c.length === 2 ? String.fromCodePoint(...[...c.toUpperCase()].map(l => 0x1F1A5 + l.charCodeAt(0))) : '';
// Un país marcado en el mapa sin viaje (lo guardamos como viaje hecho sin fechas cuyo destino es el país)
// El país donde vives: una marca del mapa con anio_meta = 0
export const esCasa = v => soloPais(v) && v.anio_meta === 0;
export const soloPais = v => v.estado === 'hecho' && !v.inicio && norm(v.destino) === norm(v.pais);
// Qué países has visitado (verde) y cuáles tienes en plan o idea (oro)
export function mapa(vs, PAISES, h = hoy()) {
  const visitados = new Map(), planes = new Map();
  for (const v of vs) {
    const c = codigoDe(v.pais, PAISES) || codigoDe(v.destino, PAISES);
    if (!c) continue;
    const dest = V_ESTADO(v, h) === 'hecho' ? visitados : planes;
    if (!dest.has(c)) dest.set(c, []);
    dest.get(c).push(v);
  }
  const filaCasa = vs.find(esCasa);
  const casa = filaCasa ? codigoDe(filaCasa.pais, PAISES) : null;
  for (const c of visitados.keys()) planes.delete(c);
  const info = Object.fromEntries(PAISES.map(p => [p[0], p]));
  const cont = {};
  for (const k of Object.keys(CONTINENTES)) cont[k] = { total: PAISES.filter(p => p[2] === k).length, n: 0 };
  for (const c of visitados.keys()) { const k = info[c]?.[2]; if (cont[k]) cont[k].n++; }
  return { casa, filaCasa, visitados, planes, info, cont, pct: visitados.size / TOTAL_MUNDO, continentes: Object.values(cont).filter(x => x.n).length };
}
const V_ESTADO = (v, h) => estadoDe(v, h);
