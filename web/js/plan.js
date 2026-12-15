// Plan del mes: ingresos fijos (como el salario de cada domingo), gastos fijos y suscripciones,
// cuotas, ahorro, lo que normalmente gastas en el día a día… y lo que queda libre para ocio.
import * as db from './db.js';
import * as F from './finanzas.js';
import * as C from './creditos.js';
import { hoy, parseISO, iso, addDays, diffDays } from './util.js';

// [clave, nombre, tipo, ícono]
export const CLASES = [
  ['salario', 'Salario', 'ingreso', 'ingreso'],
  ['ingreso', 'Otro ingreso fijo', 'ingreso', 'ingreso'],
  ['fijo', 'Gasto fijo', 'gasto', 'hogar'],
  ['suscripcion', 'Suscripción', 'gasto', 'repeat'],
];
export const FRECUENCIAS = [['semanal', 'Cada semana'], ['quincenal', 'Cada quincena'], ['mensual', 'Cada mes'], ['anual', 'Cada año'], ['repartido', 'Durante el mes (se va gastando)']];
// Un gasto que se va dando en el mes (gasolina, mercado): no tiene fecha, se reparte parejo en cada salario.
export const esRepartido = r => r.frecuencia === 'repartido';
export const DIAS_SEMANA = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
export const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
export const iconoClase = r => (CLASES.find(c => c[0] === r.clase) || CLASES[2])[3];

// ---------- datos ----------
let faltaTabla = false;
export const sinTabla = () => faltaTabla;
export async function recurrentes() {
  try { faltaTabla = false; return await db.select('recurrentes', { order: ['creado_en', 'asc'] }); }
  catch (e) { faltaTabla = true; return []; }
}
export const guardarRecurrente = r => { const { id, ...x } = r; return id ? db.update('recurrentes', id, x) : db.insert('recurrentes', x); };
export const borrarRecurrente = id => db.remove('recurrentes', id);

// Cuándo se repite en la vida: "Cada domingo", "Cada mes, el 5"…
export function cadaCuanto(r) {
  if (r.frecuencia === 'semanal') return `Cada ${DIAS_SEMANA[Number(r.dia) || 0]}`;
  if (r.frecuencia === 'quincenal') return `Los ${r.dia || 15} y ${r.dia2 || 30} de cada mes`;
  if (r.frecuencia === 'anual') return `Cada año, el ${r.dia || 1} de ${MESES[(Number(r.mes) || 1) - 1]}`;
  if (esRepartido(r)) return 'Se va gastando en el mes';
  return `Cada mes, el ${r.dia || 1}`;
}

// Fechas en que toca dentro de un mes.
const enMes = (y, m, d) => iso(new Date(y, m, Math.min(d, new Date(y, m + 1, 0).getDate())));
export function fechasEnMes(r, { y, m }) {
  const desde = (r.creado_en || '').slice(0, 7);
  if (desde && `${y}-${String(m + 1).padStart(2, '0')}` < desde) return [];
  if (r.frecuencia === 'semanal') {
    const out = [], ult = new Date(y, m + 1, 0).getDate();
    for (let d = 1; d <= ult; d++) if (new Date(y, m, d).getDay() === (Number(r.dia) || 0)) out.push(enMes(y, m, d));
    return out;
  }
  if (r.frecuencia === 'quincenal') return [...new Set([enMes(y, m, Number(r.dia) || 15), enMes(y, m, Number(r.dia2) || 30)])].sort();
  if (r.frecuencia === 'anual') return (Number(r.mes) || 1) - 1 === m ? [enMes(y, m, Number(r.dia) || 1)] : [];
  if (esRepartido(r)) return [enMes(y, m, 31)];   // se cuenta al final del mes
  return [enMes(y, m, Number(r.dia) || 1)];
}
// Lo que tocaba antes de que lo agregaras ya está reflejado en tus saldos: no se pide ni se cuenta.
export const desdeDia = r => (r.creado_en || '').slice(0, 10);
const fechasVivas = (r, mes) => { const d = desdeDia(r); return fechasEnMes(r, mes).filter(f => !d || f >= d); };
// Cuánto pesa al mes en promedio (para hablar de "al mes" y "al año").
export function alMes(r, t) {
  const v = Number(r.monto) * F.tasaDe(t, r.moneda);
  return r.frecuencia === 'semanal' ? v * 52 / 12 : r.frecuencia === 'quincenal' ? v * 2 : r.frecuencia === 'anual' ? v / 12 : v;
}

// ¿Este movimiento es el pago de este fijo? Por nombre, o por categoría y monto parecido.
const norm = s => (s || '').trim().toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
export function coincide(r, m, t) {
  if (m.tipo !== r.tipo) return false;
  const a = norm(m.descripcion), b = norm(r.nombre);
  if (a && b && (a === b || a.startsWith(b + ' ') || a.startsWith(b))) return true;
  const v = Number(r.monto) * F.tasaDe(t, r.moneda);
  if (esRepartido(r)) return !!r.categoria_id && m.categoria_id === r.categoria_id;   // cada tanqueada cuenta, sea del valor que sea
  return !!r.categoria_id && m.categoria_id === r.categoria_id && Math.abs(F.montoCop(m) - v) <= v * 0.03;
}
const ventana = r => r.frecuencia === 'semanal' ? [3, 3] : r.frecuencia === 'quincenal' ? [6, 6] : esRepartido(r) ? [30, 0] : [12, 18];

// Cada fecha del mes con lo que ya registraste. Se puede pagar por partes (300 y luego 200):
// se suman los pagos hasta completar. `mov` solo existe cuando está completo.
// `usados` evita contar un movimiento dos veces.
export function ocurrencias(r, mes, movs, t, usados = new Set()) {
  const [antes, despues] = ventana(r);
  const esperado = Number(r.monto) * F.tasaDe(t, r.moneda);
  return fechasVivas(r, mes).map(fecha => {
    const a = addDays(fecha, -antes);
    // Los pagos por partes pueden llegar más tarde en el mismo mes
    const fm = F.finMes(F.mesDe(fecha)), b0 = addDays(fecha, despues);
    // Un pago mensual hecho con anticipación (desde el 1.º del mes) también cuenta
    const ini = F.inicioMes(F.mesDe(fecha));
    const a2 = esRepartido(r) || ((r.frecuencia === 'mensual' || r.frecuencia === 'anual') && ini < a) ? ini : a;
    const b = r.frecuencia === 'mensual' || r.frecuencia === 'anual' ? (fm > b0 ? fm : b0) : b0;
    const cand = movs.filter(m => !usados.has(m.id) && m.fecha >= a2 && m.fecha <= b && coincide(r, m, t))
      .sort((x, y) => Math.abs(diffDays(x.fecha, fecha)) - Math.abs(diffDays(y.fecha, fecha)));
    const pagos = [];
    let pagado = 0;
    for (const m of cand) {
      if (pagado >= esperado * 0.97) break;
      pagos.push(m); usados.add(m.id); pagado += F.montoCop(m);
    }
    const completo = pagos.length > 0 && pagado >= esperado * 0.97;
    return { r, fecha, pagos, mov: completo ? pagos[0] : null, pagado, falta: completo ? 0 : Math.max(0, esperado - pagado), esperado, valor: completo ? pagado : esperado };
  });
}

// Registra el pago (o la llegada del salario) con un toque.
export async function registrar(r, fecha, t, { monto = Number(r.monto), cuenta_id: cta = null } = {}) {
  const cats = await F.categorias();
  let categoria_id = r.categoria_id;
  if (!categoria_id || !cats.some(c => c.id === categoria_id)) categoria_id = (await categoriaPara(r))?.id || null;
  const ctas = await F.cuentas();
  const cuenta_id = cta || r.cuenta_id || ctas.find(c => c.tipo === 'ahorros' && F.paraGastar(c))?.id || ctas.find(F.paraGastar)?.id || ctas[0]?.id || null;
  return F.guardarMovimiento({ tipo: r.tipo, monto, moneda: r.moneda || 'COP', tasa: F.tasaDe(t, r.moneda || 'COP'), categoria_id, cuenta_id, cuenta_destino_id: null, fecha: fecha > hoy() ? hoy() : fecha, descripcion: r.nombre, cuotas: 1 });
}
// Categoría por defecto: Salario para ingresos, Suscripciones para suscripciones (la crea si no existe).
export async function categoriaPara(r) {
  const cats = await F.categorias();
  if (r.tipo === 'ingreso') return cats.find(c => c.tipo === 'ingreso' && /salari/i.test(c.nombre)) || cats.find(c => c.tipo === 'ingreso');
  if (r.clase === 'suscripcion') {
    const s = cats.find(c => c.tipo === 'gasto' && /suscrip/i.test(c.nombre));
    if (s) return s;
    const nueva = await F.guardarCategoria({ nombre: 'Suscripciones', icono: 'repeat', tipo: 'gasto', orden: cats.length + 1 });
    F.olvidar(); return nueva;
  }
  return cats.find(c => c.tipo === 'gasto' && /hogar|casa/i.test(c.nombre)) || cats.find(c => c.tipo === 'gasto');
}

// ---------- grupos de categorías ----------
const PARECE_OCIO = /ocio|salid|entreten|diversi|gusto|rumba|fiesta|restaur|cine|domicil|antoj|juego|hobby/i;
export const esOcio = c => c.grupo ? c.grupo === 'ocio' : (c.icono === 'ocio' || PARECE_OCIO.test(c.nombre));
// Categorías que no son del día a día porque ya se cuentan aparte (cuotas de créditos).
const esDeuda = c => /^cr[eé]ditos$/i.test(c?.nombre || '');
const esDeudaMov = m => /^(intereses|cuota|abono a capital) /i.test(m.descripcion || '');
export async function guardarGrupo(c, grupo) {
  F.olvidar();
  try { await db.update('categorias', c.id, { grupo }); return true; } catch { return false; }
}

// ---------- el plan ----------
// Todo en pesos. `mes` = { y, m }.
export function calcular({ mes, recs, movs, creds, pagosCred, invs, aportes, cats, t, ctas = [], saldos = null, hoyF = hoy() }) {
  const ini = F.inicioMes(mes), fin = F.finMes(mes);
  const diasMes = parseISO(fin).getDate();
  const esActual = ini <= hoyF && hoyF <= fin;
  const futuro = ini > hoyF;
  const diaHoy = esActual ? parseISO(hoyF).getDate() : futuro ? 0 : diasMes;
  const diasQuedan = esActual ? diasMes - diaHoy + 1 : futuro ? diasMes : 0;
  const activos = recs.filter(r => r.activo !== false);
  const usados = new Set();

  // 1. Lo que entra
  const ingRecs = activos.filter(r => r.tipo === 'ingreso');
  const ingOcc = ingRecs.flatMap(r => ocurrencias(r, mes, movs, t, usados));
  const delMes = movs.filter(m => m.fecha >= ini && m.fecha <= fin);
  const ingresosReales = delMes.filter(m => m.tipo === 'ingreso');
  const extra = ingresosReales.filter(m => !usados.has(m.id)).reduce((s, m) => s + F.montoCop(m), 0);
  const esperado = ingOcc.reduce((s, o) => s + o.valor, 0);
  const llegado = ingOcc.reduce((s, o) => s + o.pagado, 0);
  // Sin ingresos fijos: el promedio de los últimos 3 meses (o lo que ya entró, si es más).
  const serie = F.serieMensual(movs, F.sumarMes(mes, -1), 3).filter(x => x.ingresos > 0);
  const promIng = serie.length ? serie.reduce((s, x) => s + x.ingresos, 0) / serie.length : 0;
  const base = ingRecs.length ? esperado + extra : Math.max(promIng, extra);

  // 2. Gastos fijos y suscripciones
  const gasRecs = activos.filter(r => r.tipo === 'gasto');
  // Lo que se paga antes del primer salario de un mes se cubre con la plata del mes anterior
  // (por ejemplo, los intereses del 4 cuando el primer domingo cae el 6).
  const sig = F.sumarMes(mes, 1);
  const primerIngreso = mx => ingRecs.filter(r => r.activo !== false).flatMap(r => fechasEnMes(r, mx)).sort()[0] || null;
  const p0 = primerIngreso(mes), p1 = primerIngreso(sig);
  const fijosOcc = gasRecs.flatMap(r => ocurrencias(r, mes, movs, t, usados)).sort((a, b) => a.fecha.localeCompare(b.fecha));
  for (const o of fijosOcc) o.anterior = !!p0 && o.fecha < p0;
  const fijosReserva = p1 ? gasRecs.flatMap(r => ocurrencias(r, sig, movs, t, usados)).filter(o => o.fecha < p1).map(o => ({ ...o, reserva: true })) : [];
  const fijosCuentan = [...fijosOcc.filter(o => !o.anterior), ...fijosReserva];
  const fijos = fijosCuentan.reduce((s, o) => s + o.valor, 0);
  const fijosPagado = fijosCuentan.reduce((s, o) => s + o.pagado, 0);

  // 3. Cuotas de créditos y de compras a cuotas
  const cuotaEn = mx => creds.filter(c => !c.cerrado && c.sentido !== 'me_deben' && C.cuota(c) > 0 && c.dia_pago).map(c => {
    const fecha = enMes(mx.y, mx.m, Number(c.dia_pago));
    const pagos = pagosCred.filter(p => p.credito_id === c.id && !p.extra && p.fecha >= addDays(fecha, -20) && p.fecha <= addDays(fecha, 10));
    const valor = Math.min(C.cuota(c), C.saldo(c, pagosCred) * 1.05) * F.tasaDe(t, c.moneda);
    return { c, fecha, pagada: pagos.length > 0, valor: pagos.length ? pagos.reduce((s, p) => s + Number(p.monto) * F.tasaDe(t, c.moneda), 0) : valor };
  });
  const cuotasCred = cuotaEn(mes).map(x => ({ ...x, anterior: !!p0 && x.fecha < p0 }));
  const cuotasReserva = p1 ? cuotaEn(sig).filter(x => x.fecha < p1).map(x => ({ ...x, reserva: true })) : [];
  const compras = movs.filter(m => m.tipo === 'gasto' && (m.cuotas || 1) > 1).map(m => ({ m, v: F.pesoEnMes(m, mes) })).filter(x => x.v > 0);
  const cuotasCompras = compras.reduce((s, x) => s + x.v, 0);
  const cuotas = [...cuotasCred.filter(x => !x.anterior), ...cuotasReserva].reduce((s, x) => s + x.valor, 0) + cuotasCompras;

  // 4. Ahorro e inversión (aportes mensuales)
  const ahorroItems = invs.filter(i => Number(i.aporte_mensual) > 0).map(i => {
    const hecho = aportes.filter(a => a.inversion_id === i.id && a.fecha >= ini && a.fecha <= fin);
    return { i, valor: Number(i.aporte_mensual) * F.tasaDe(t, i.moneda), hecho: hecho.length > 0 };
  });
  const ahorro = ahorroItems.reduce((s, x) => s + x.valor, 0);

  // 5. Día a día: lo que normalmente gastas por categoría (sin fijos ni cuotas)
  const esFijoPasado = m => gasRecs.some(r => coincide(r, m, t));
  const variable = (m, mesX) => m.tipo === 'gasto' && (m.cuotas || 1) <= 1 && !esDeudaMov(m) && !esDeuda(cats.find(c => c.id === m.categoria_id)) && mesesIguales(m.fecha, mesX);
  const gastadoCat = {};
  for (const m of delMes) if (variable(m, mes) && !usados.has(m.id)) gastadoCat[m.categoria_id || 'sin'] = (gastadoCat[m.categoria_id || 'sin'] || 0) + F.montoCop(m);
  // Historial: los 3 meses anteriores que tengan movimientos
  const historial = {};
  let mesesCon = 0;
  for (let k = 1; k <= 3; k++) {
    const mx = F.sumarMes(mes, -k), a = F.inicioMes(mx), b = F.finMes(mx);
    const ms = movs.filter(m => m.fecha >= a && m.fecha <= b && variable(m, mx) && !esFijoPasado(m));
    if (!movs.some(m => m.fecha >= a && m.fecha <= b)) continue;
    mesesCon++;
    for (const m of ms) historial[m.categoria_id || 'sin'] = (historial[m.categoria_id || 'sin'] || 0) + F.montoCop(m);
  }
  const catsGasto = cats.filter(c => c.tipo === 'gasto' && !esDeuda(c));
  const filas = [...catsGasto, ...(gastadoCat.sin || historial.sin ? [{ id: 'sin', nombre: 'Sin categoría', icono: 'otros' }] : [])].map(c => {
    const normal = mesesCon ? (historial[c.id] || 0) / mesesCon : 0;
    const tope = Number(c.presupuesto_mensual) || 0;
    const proy = tope || normal;
    const gastado = gastadoCat[c.id] || 0;
    // Ritmo: si sigues así, cuánto gastarías en el mes
    const ritmo = esActual && diaHoy >= 5 ? gastado / diaHoy * diasMes : gastado;
    return { c, normal, tope, proy, gastado, ritmo, fuente: tope ? 'tope' : normal ? 'historial' : 'nada', ocio: c.id !== 'sin' && esOcio(c) };
  }).filter(x => x.proy > 0 || x.gastado > 0);
  const necesarios = filas.filter(x => !x.ocio).sort((a, b) => Math.max(b.proy, b.gastado) - Math.max(a.proy, a.gastado));
  const ocioFilas = filas.filter(x => x.ocio).sort((a, b) => b.gastado - a.gastado || b.normal - a.normal);
  const diaADia = necesarios.reduce((s, x) => s + Math.max(x.proy, x.gastado), 0);
  const diaADiaGastado = necesarios.reduce((s, x) => s + x.gastado, 0);

  // 6. Lo que queda para ocio
  const comprometido = fijos + cuotas + ahorro + diaADia;
  const ocioDisponible = base - comprometido;
  const ocioGastado = ocioFilas.reduce((s, x) => s + x.gastado, 0);
  const ocioNormal = ocioFilas.reduce((s, x) => s + x.normal, 0);
  const ocioQueda = ocioDisponible - ocioGastado;
  // Si sigues gastando en el día a día a este ritmo, ¿cuánto se come del ocio?
  const sobreRitmo = necesarios.filter(x => x.proy > 0 && x.ritmo > x.proy * 1.1).map(x => ({ ...x, exceso: x.ritmo - x.proy }));
  const ocioRitmo = esActual && diaHoy >= 5 ? ocioGastado / diaHoy * diasMes : ocioGastado;

  // 7. Con lo que cuentas de verdad (solo el mes en curso): la plata que tienes hoy en tus cuentas,
  // más lo que falta que te llegue, menos lo que falta pagar hasta fin de mes. Lo que sobra es para ocio.
  let caja = null;
  // Solo la plata para gastar: cuentas y efectivo. No cuentan tarjetas de crédito ni la plata guardada.
  const deDinero = ctas.filter(F.paraGastar);
  if (esActual && saldos && deDinero.length && activos.length) {
    const tienes = deDinero.reduce((s, c) => s + (saldos[c.id] || 0) * F.tasaDe(t, c.moneda), 0);
    const porEntrarOcc = ingOcc.filter(o => !o.mov);
    const porEntrar = porEntrarOcc.reduce((s, o) => s + o.falta, 0);
    const fijosPend = fijosOcc.filter(o => !o.mov);
    const porPagarFijos = fijosPend.reduce((s, o) => s + o.falta, 0);
    const cuotasPend = cuotasCred.filter(x => !x.pagada);
    const tarjetas = ctas.filter(c => c.tipo === 'tarjeta').map(c => ({ c, e: F.estadoTarjeta(c, movs, t, hoyF) }))
      .filter(x => x.e && x.e.pago <= fin && x.e.faltaMinimo > 0).map(x => ({ ...x, valor: x.e.faltaMinimo * F.tasaDe(t, x.c.moneda) }));
    const porPagarCuotas = cuotasPend.reduce((s, x) => s + x.valor, 0) + tarjetas.reduce((s, x) => s + x.valor, 0);
    const ahorroPend = ahorroItems.filter(x => !x.hecho).reduce((s, x) => s + x.valor, 0);
    const diaFalta = necesarios.reduce((s, x) => s + Math.max(0, x.proy - x.gastado), 0);
    // Pagos de los primeros días del mes siguiente, antes de tu primer salario: se guardan desde ya
    const reservaItems = [...fijosReserva.filter(o => !o.mov).map(o => ({ nombre: o.r.nombre, fecha: o.fecha, valor: o.falta })), ...cuotasReserva.filter(x => !x.pagada).map(x => ({ nombre: `Cuota ${x.c.nombre}`, fecha: x.fecha, valor: x.valor }))];
    const reserva = reservaItems.reduce((s, x) => s + x.valor, 0);
    const libre = tienes + porEntrar - porPagarFijos - porPagarCuotas - ahorroPend - diaFalta - reserva;
    const guardadas = ctas.filter(c => c.tipo !== 'tarjeta' && F.esGuardada(c));
    caja = { tienes, porEntrar, nEntrar: porEntrarOcc.length, porPagarFijos, nFijos: fijosPend.length, porPagarCuotas, cuotasPend, tarjetas, ahorroPend, diaFalta, reserva, reservaItems, primerSig: p1, libre, cuentas: deDinero.length, nombres: deDinero.map(c => c.nombre), detalle: deDinero.map(c => ({ c, v: (saldos[c.id] || 0) * F.tasaDe(t, c.moneda) })), guardadas: guardadas.map(c => ({ c, v: (saldos[c.id] || 0) * F.tasaDe(t, c.moneda) })) };
  }
  const queda = caja ? caja.libre : ocioQueda;
  const porDiaF = diasQuedan ? Math.max(0, Math.floor(queda / diasQuedan / 100) * 100) : 0;

  return {
    mes, esActual, futuro, diaHoy, diasMes, diasQuedan,
    ingresos: { esperado, llegado, extra, base, promIng, occ: ingOcc, recs: ingRecs, sinFijos: !ingRecs.length },
    fijos: { total: fijos, pagado: fijosPagado, occ: fijosOcc, reserva: fijosReserva, recs: gasRecs },
    cuotas: { total: cuotas, creditos: cuotasCred, reserva: cuotasReserva, compras: cuotasCompras, nCompras: compras.length },
    primerIngreso: p0, primerIngresoSig: p1, sig,
    ahorro: { total: ahorro, items: ahorroItems },
    diaADia: { total: diaADia, gastado: diaADiaGastado, filas: necesarios, sobreRitmo, mesesCon },
    ocio: { disponible: ocioDisponible, gastado: ocioGastado, queda, quedaMes: ocioQueda, porDia: porDiaF, normal: ocioNormal, filas: ocioFilas, ritmo: ocioRitmo },
    comprometido, caja,
  };
}
const mesesIguales = (fecha, { y, m }) => { const d = parseISO(fecha); return d.getFullYear() === y && d.getMonth() === m; };

// Fijos y salarios pendientes en los próximos días (y los de la última semana que no has registrado).
export function pendientes(recs, movs, t, hoyF = hoy(), dias = 30) {
  const mes = F.mesDe(hoyF), usados = new Set(), out = [];
  for (const k of [-1, 0, 1]) {
    const mx = F.sumarMes(mes, k);
    for (const r of recs.filter(r => r.activo !== false && !esRepartido(r))) for (const o of ocurrencias(r, mx, movs, t, usados)) {
      const d = diffDays(o.fecha, hoyF);
      if (!o.mov && d >= -7 && d <= dias) out.push({ ...o, dias: d });
    }
  }
  return out.sort((a, b) => a.fecha.localeCompare(b.fecha));
}

// Carga todo y calcula el plan del mes (para Inicio y el resumen).
export async function cargar(mes = F.mesDe()) {
  const [recs, movs, creds, pagosCred, invs, aportes, cats, t, ctas] = await Promise.all([recurrentes(), F.todosMovimientos(), C.creditos(), C.todosPagos(), F.inversiones(), F.todosAportes(), F.categorias(), F.tasas(), F.cuentas()]);
  const saldos = await F.saldos(ctas, t);
  return { recs, movs, t, cats, ctas, creds, pagosCred, invs, plan: calcular({ mes, recs, movs, creds, pagosCred, invs, aportes, cats, t, ctas, saldos }) };
}

// ---------- plan por pago: repartir los pagos del mes entre todos tus salarios ----------
// Cada pago fijo (cuota, arriendo, suscripción…) se divide entre los salarios que te llegan desde
// que venció la vez anterior hasta que vuelve a vencer. Así, en cada pago apartas un pedacito y
// ninguna semana se queda sin plata porque le tocó una cuota grande.
// `desde`: el día en que empezaste a apartar (los salarios de antes no cuentan).
export function salarioPrincipal(recs, t) {
  const ings = recs.filter(r => r.activo !== false && r.tipo === 'ingreso');
  return ings.filter(r => r.clase === 'salario').sort((a, b) => alMes(b, t) - alMes(a, t))[0] || ings.sort((a, b) => alMes(b, t) - alMes(a, t))[0] || null;
}
const fechasEntre = (fn, desde, hasta) => {
  const out = []; let mx = F.mesDe(desde);
  const fin = F.mesDe(hasta);
  for (let i = 0; i < 40 && (mx.y < fin.y || (mx.y === fin.y && mx.m <= fin.m)); i++, mx = F.sumarMes(mx, 1)) out.push(...fn(mx));
  return out.filter(f => f >= desde && f <= hasta).sort();
};
export function porPago({ recs, movs, creds, pagosCred, ctas = [], t, ahorroPago = 0, diaADiaMes = 0, desde, hoyF = hoy(), semanas = 8 }) {
  const sal = salarioPrincipal(recs, t);
  if (!sal) return null;
  const valorSal = Number(sal.monto) * F.tasaDe(t, sal.moneda);
  const pagosMes = alMes(sal, t) / valorSal || 1;              // cuántos salarios llegan al mes en promedio
  const ini = desde && desde <= hoyF ? desde : hoyF;
  const lejos = addDays(hoyF, semanas * 7 + 70);
  // Los salarios: el de esta semana (o el último que llegó) y los que vienen
  const salarios = fechasEntre(mx => fechasEnMes({ ...sal, creado_en: null }, mx), addDays(hoyF, -40), lejos);
  const actual = [...salarios].reverse().find(f => f <= hoyF) || salarios.find(f => f > hoyF);
  const visibles = salarios.filter(f => f >= actual).slice(0, semanas);
  const fin = visibles[visibles.length - 1] || hoyF;

  // Todo lo que hay que pagar, con sus fechas (desde un ciclo atrás para saber dónde empieza cada ventana)
  const usados = new Set();
  const pagos = [];
  const repartidos = recs.filter(r => r.activo !== false && r.tipo === 'gasto' && esRepartido(r));
  for (const r of recs.filter(r => r.activo !== false && r.tipo === 'gasto' && !esRepartido(r))) {
    const fechas = fechasEntre(mx => fechasEnMes({ ...r, creado_en: null }, mx), addDays(hoyF, -400), addDays(fin, 400));
    const pagadas = new Set(), abonos = {};
    for (const mx of [F.sumarMes(F.mesDe(hoyF), -1), F.mesDe(hoyF), F.sumarMes(F.mesDe(hoyF), 1)]) for (const o of ocurrencias(r, mx, movs, t, usados)) {
      if (o.mov) pagadas.add(o.fecha); else if (o.pagado > 0) abonos[o.fecha] = { pagado: o.pagado, falta: o.falta };
    }
    pagos.push({ nombre: r.nombre, ic: iconoClase(r), valor: Number(r.monto) * F.tasaDe(t, r.moneda), fechas, pagadas, abonos });
  }
  const faltan = faltanDatos({ creds, pagosCred, ctas, movs });
  for (const c of creds.filter(c => !c.cerrado && c.sentido !== 'me_deben' && C.cuota(c) > 0 && c.dia_pago)) {
    const fechas = fechasEntre(mx => [enMes(mx.y, mx.m, Number(c.dia_pago))], addDays(hoyF, -400), addDays(fin, 400));
    const pagadas = new Set(fechas.filter(f => pagosCred.some(p => p.credito_id === c.id && !p.extra && p.fecha >= addDays(f, -20) && p.fecha <= addDays(f, 10))));
    const valor = Math.min(C.cuota(c), C.saldo(c, pagosCred) * 1.05) * F.tasaDe(t, c.moneda);
    pagos.push({ nombre: `Cuota ${c.nombre}`, ic: 'banco', valor, fechas, pagadas, credito: true });
  }

  // Tarjetas de crédito: el próximo pago es lo que debes hoy (el extracto); los meses siguientes,
  // las cuotas e intereses de las compras a cuotas. Lo que compres de aquí en adelante sale del día a día.
  for (const c of ctas.filter(c => c.tipo === 'tarjeta')) {
    if (!c.dia_corte || !c.dia_pago) continue;
    const e0 = F.estadoTarjeta(c, movs, t, hoyF);
    if (!e0) continue;
    const tasa = F.tasaDe(t, c.moneda);
    const valores = {}, fechas = [];
    // El pago anterior (para saber desde qué salario se empieza a apartar)
    const pAnt = parseISO(e0.pago); fechas.push(enMes(pAnt.getFullYear(), pAnt.getMonth() - 1, Number(c.dia_pago)));
    // Lo que toca pagar: el pago mínimo (compras de contado + la cuota del mes de lo diferido + intereses)
    if (e0.faltaMinimo > 0) { fechas.push(e0.pago); valores[e0.pago] = e0.faltaMinimo * tasa; }
    // Los meses que siguen: cortes futuros con lo que ya está en cuotas
    let corte = e0.corte;
    for (let k = 0; k < 4; k++) {
      const d = parseISO(corte); corte = enMes(d.getFullYear(), d.getMonth() + 1, Number(c.dia_corte));
      const e = F.estadoTarjeta(c, movs, t, corte);
      if (!e || e.pago <= e0.pago) continue;
      fechas.push(e.pago); valores[e.pago] = (e.cuotas + e.intereses) * tasa;
    }
    const fs = [...new Set(fechas)].sort();
    pagos.push({ nombre: `Tarjeta ${c.nombre}`, ic: 'tarjeta', valor: 0, valores, fechas: fs, pagadas: new Set(), tarjeta: true, vencida: e0.vencida });
  }

  // Cada vencimiento se reparte entre los salarios de su ventana (desde el vencimiento anterior)
  const porFecha = Object.fromEntries(visibles.map(f => [f, []]));
  const proximos = [];
  for (const p of pagos) {
    for (let i = 1; i < p.fechas.length; i++) {
      const vence = p.fechas[i], antes = p.fechas[i - 1];
      const abono = p.abonos?.[vence];
      const valor = abono ? abono.falta : p.valores ? p.valores[vence] || 0 : p.valor;
      if (valor < 1 || (vence < hoyF && !p.vencida) || p.pagadas.has(vence)) continue;
      // Los salarios que llegan después del vencimiento anterior y hasta el día que vence.
      // Si ya abonaste una parte, lo que falta se reparte desde este pago.
      let ventana = salarios.filter(f => f > antes && f <= vence && f >= (abono ? actual : ini));
      if (!ventana.length) ventana = [[...salarios].reverse().find(f => f <= vence && f >= ini) || actual].filter(Boolean);
      if (!ventana.length) continue;
      const parte = valor / ventana.length;
      for (const f of ventana) porFecha[f]?.push({ nombre: p.nombre, ic: p.ic, parte, vence, total: valor, n: ventana.length, abonado: abono?.pagado || 0 });
      if (vence <= addDays(hoyF, 45)) proximos.push({ nombre: p.nombre, ic: p.ic, vence, total: valor, ventana, parte });
      if (vence > lejos) break;
    }
  }
  const diaADia = diaADiaMes / pagosMes;
  const semanasOut = visibles.map(f => {
    const ap = [...porFecha[f].sort((a, b) => a.vence.localeCompare(b.vence)), ...repartidos.map(r => {
      const total = alMes(r, t);
      // Este mes: lo que falta (ya descontado lo que gastaste), repartido en los salarios que quedan del mes
      if (f.slice(0, 7) === hoyF.slice(0, 7)) {
        const o = ocurrencias(r, F.mesDe(hoyF), movs, t, new Set())[0];
        const quedan = salarios.filter(x => x >= actual && x.slice(0, 7) === hoyF.slice(0, 7)).length || 1;
        return { nombre: r.nombre, ic: iconoClase(r), parte: (o ? o.falta : total) / quedan, total, durante: true, gastado: o?.pagado || 0 };
      }
      return { nombre: r.nombre, ic: iconoClase(r), parte: total / pagosMes, total, durante: true };
    })];
    const apartar = ap.reduce((s, x) => s + x.parte, 0);
    return { fecha: f, llega: valorSal, ahorro: ahorroPago, apartar, items: ap, diaADia, libre: valorSal - ahorroPago - apartar - diaADia };
  });
  // Lo que en promedio se va al mes en pagos fijos, dividido entre los salarios del mes
  const promedio = pagos.filter(p => !p.valores).reduce((s, p) => s + (p.fechas.length > 1 ? p.valor * 365 / 12 / Math.max(1, diffDays(p.fechas[p.fechas.length - 1], p.fechas[0]) / (p.fechas.length - 1)) : 0), 0) / pagosMes;
  return { sal, valorSal, pagosMes, semanas: semanasOut, proximos: proximos.sort((a, b) => a.vence.localeCompare(b.vence)), promedio, diaADia, ahorroPago, desde: ini, faltan };
}

// Créditos y tarjetas a los que les falta un dato para poder contarlos en el plan (se avisan, no se ignoran en silencio)
export function faltanDatos({ creds, pagosCred, ctas, movs }) {
  const out = [];
  for (const c of creds.filter(c => !c.cerrado && c.sentido !== 'me_deben' && C.saldo(c, pagosCred) > 0 && !(C.cuota(c) > 0 && c.dia_pago) && !(['persona', 'otro'].includes(c.tipo) && !(C.cuota(c) > 0) && !c.dia_pago)))
    out.push({ tipo: 'credito', id: c.id, nombre: c.nombre, falta: [!(C.cuota(c) > 0) && 'la cuota mensual', !c.dia_pago && 'el día de pago'].filter(Boolean) });
  for (const c of ctas.filter(c => c.tipo === 'tarjeta')) {
    const falta = [!c.dia_corte && 'el día de corte', !c.dia_pago && 'el día de pago'].filter(Boolean);
    if (falta.length && !(Number(c.saldo_inicial) || movs.some(m => m.cuenta_id === c.id))) continue;
    // La deuda que ya traía la tarjeta: hay que saber a cuántas cuotas está para apartar solo la del mes
    if (Number(c.saldo_inicial)) falta.push(`a cuántas cuotas está la deuda de ${F.dinero(Math.abs(c.saldo_inicial), c.moneda)}`);
    if (falta.length) out.push({ tipo: 'tarjeta', id: c.id, nombre: c.nombre, falta });
  }
  return out;
}
