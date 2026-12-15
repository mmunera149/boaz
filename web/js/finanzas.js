// Datos de Finanzas: cuentas, categorías, movimientos, tasas, presupuesto e inversiones.
import * as db from './db.js';
import { hoy, addDays, parseISO, iso } from './util.js';

export const MONEDAS = ['COP', 'USD', 'EUR'];
export const COLOR_MONEDA = { COP: '#8C9A55', USD: '#C9A24A', EUR: '#CDD17E' };

// ---------- formato de dinero ----------
const nf = (dec) => new Intl.NumberFormat('es-CO', { minimumFractionDigits: dec, maximumFractionDigits: dec });
export function dinero(v, moneda = 'COP', { signo = false, decimales } = {}) {
  const n = Number(v) || 0;
  const abs = Math.abs(n);
  const dec = decimales ?? (moneda === 'COP' ? 0 : (abs % 1 ? 2 : 0));
  const pre = moneda === 'USD' ? 'US$ ' : moneda === 'EUR' ? '€' : '$';
  const s = n < 0 ? '−' : signo ? '+' : '';
  return s + pre + nf(dec).format(abs);
}
export const cop = (v, o) => dinero(v, 'COP', o);
export const montoCop = m => Number(m.monto_cop ?? m.monto * (m.tasa ?? 1));

// ---------- tasas (pesos por 1 USD / 1 EUR) ----------
const TASAS_LOCAL = 'boaz-tasas';
const POR_DEFECTO = { USD: 3900, EUR: 4250 };
let tasasMem = null, buscando = null, intentoEn = 0;
// Busca las tasas del día en internet (máximo 5 s por fuente). Devuelve las nuevas o null.
async function tasasDeInternet() {
  intentoEn = Date.now();
  const fuentes = [
    async () => { const r = await (await fetch('https://open.er-api.com/v6/latest/USD')).json(); return { USD: r.rates.COP, EUR: r.rates.COP / r.rates.EUR }; },
    async () => { const r = await (await fetch('https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@latest/v1/currencies/usd.min.json')).json(); return { USD: r.usd.cop, EUR: r.usd.cop / r.usd.eur }; },
  ];
  for (const f of fuentes) {
    try {
      const v = await Promise.race([f(), new Promise((_, no) => setTimeout(() => no(new Error('tiempo')), 5000))]);
      const USD = Math.round(Number(v.USD)), EUR = Math.round(Number(v.EUR));
      if (USD > 100 && USD < 100000 && EUR > 100 && EUR < 100000) {
        const t = { fecha: hoy(), USD, EUR, fuente: 'auto' };
        localStorage.setItem(TASAS_LOCAL, JSON.stringify(t));
        for (const m of ['USD', 'EUR']) db.insertIgnore('tasas', { fecha: hoy(), moneda: m, cop: t[m] }, 'fecha,moneda').catch(() => {});
        return t;
      }
    } catch {}
  }
  return null;
}
const buscar = () => (buscando ||= tasasDeInternet().finally(() => { buscando = null; }));
export async function tasas() {
  if (tasasMem?.fecha === hoy()) return tasasMem;
  let t = null;
  try { t = JSON.parse(localStorage.getItem(TASAS_LOCAL)); } catch {}
  if (t?.fecha === hoy()) return (tasasMem = t);
  if (t) {
    // Ya hay unas de otro día: se usan ya (la pantalla no espera) y se actualizan por detrás
    tasasMem = t;
    if (Date.now() - intentoEn > 10 * 60000) buscar().then(n => {
      if (!n) return;
      const antes = tasasMem; tasasMem = n;
      if (n.USD !== antes.USD || n.EUR !== antes.EUR) window.dispatchEvent(new Event('boaz-datos'));
    });
    return t;
  }
  // Primera vez en este dispositivo: toca esperar
  const n = await buscar();
  if (n) return (tasasMem = n);
  try {
    const filas = await db.select('tasas', { order: ['fecha', 'desc'], limit: 6 });
    const u = filas.find(r => r.moneda === 'USD'), e = filas.find(r => r.moneda === 'EUR');
    if (u && e) t = { fecha: u.fecha, USD: Number(u.cop), EUR: Number(e.cop), fuente: 'guardada' };
  } catch {}
  return (tasasMem = t || { fecha: null, ...POR_DEFECTO, fuente: 'por defecto' });
}
export function fijarTasas(USD, EUR) {
  tasasMem = { fecha: hoy(), USD: Number(USD), EUR: Number(EUR), fuente: 'manual' };
  localStorage.setItem(TASAS_LOCAL, JSON.stringify(tasasMem));
  return tasasMem;
}
export const tasaDe = (t, moneda) => moneda === 'COP' ? 1 : t[moneda];

// ---------- categorías y cuentas iniciales ----------
export const CATEGORIAS_INICIALES = [
  ['Comida', 'comida'], ['Transporte', 'transporte'], ['Hogar', 'hogar'], ['Ocio', 'ocio'],
  ['Salud', 'salud'], ['Viajes', 'viajes'], ['Estudios', 'estudios'], ['Otros', 'otros'],
];
const INGRESOS_INICIALES = [['Salario', 'ingreso'], ['Otros ingresos', 'ingreso']];
const CUENTAS_INICIALES = [['Ahorros', 'ahorros'], ['Efectivo', 'efectivo'], ['Tarjeta', 'tarjeta']];

let cacheCat = null, cacheCta = null;
export function olvidar() { cacheCat = null; cacheCta = null; }
export async function categorias() {
  if (cacheCat) return cacheCat;
  let c = await db.select('categorias', { order: ['orden', 'asc'] });
  if (!c.length) {
    let i = 0;
    for (const [nombre, icono] of CATEGORIAS_INICIALES) c.push(await db.insert('categorias', { nombre, icono, tipo: 'gasto', orden: ++i }));
    for (const [nombre, icono] of INGRESOS_INICIALES) c.push(await db.insert('categorias', { nombre, icono, tipo: 'ingreso', orden: ++i }));
  }
  return (cacheCat = c);
}
export async function cuentas() {
  if (cacheCta) return cacheCta;
  let c = await db.select('cuentas', { order: ['orden', 'asc'] });
  if (!c.length) {
    let i = 0;
    for (const [nombre, tipo] of CUENTAS_INICIALES) c.push(await db.insert('cuentas', { nombre, tipo, moneda: 'COP', saldo_inicial: 0, orden: ++i }));
  }
  return (cacheCta = c);
}

// ---------- fechas del mes ----------
export function mesDe(fecha = hoy()) { const d = parseISO(fecha); return { y: d.getFullYear(), m: d.getMonth() }; }
export function inicioMes({ y, m }) { return iso(new Date(y, m, 1)); }
export function finMes({ y, m }) { return iso(new Date(y, m + 1, 0)); }
export function sumarMes({ y, m }, n) { const d = new Date(y, m + n, 1); return { y: d.getFullYear(), m: d.getMonth() }; }
export function nombreMes({ y, m }) { const t = new Date(y, m, 1).toLocaleDateString('es-CO', { month: 'long', year: 'numeric' }).replace(' de ', ' '); return t.charAt(0).toUpperCase() + t.slice(1); }
const mesesEntre = (a, b) => (b.y - a.y) * 12 + (b.m - a.m);

// ---------- movimientos ----------
export const movimientosEntre = (desde, hasta) => db.select('movimientos', { where: [['fecha', 'gte', desde], ['fecha', 'lte', hasta]], order: ['fecha', 'desc'] });
export const todosMovimientos = () => db.select('movimientos', { order: ['fecha', 'desc'] });
export const guardarMovimiento = (m) => m.id ? db.update('movimientos', m.id, (({ id, monto_cop, user_id, creado_en, ...r }) => r)(m)) : db.insert('movimientos', m);
export const borrarMovimiento = (id) => db.remove('movimientos', id);

// Lo que pesa un gasto en un mes: si es a cuotas, la cuota de ese mes; si no, todo en su mes.
export function pesoEnMes(mov, mes) {
  const k = mesesEntre(mesDe(mov.fecha), mes);
  const n = mov.cuotas || 1;
  if (n <= 1) return k === 0 ? montoCop(mov) : 0;
  return k >= 0 && k < n ? montoCop(mov) / n : 0;
}

// Resumen de un mes: ingresos, gastos, gasto por categoría y por semana.
export async function resumenMes(mes) {
  const desde = inicioMes(mes), hasta = finMes(mes);
  const [delMes, aCuotas] = await Promise.all([
    movimientosEntre(desde, hasta),
    db.select('movimientos', { where: [['cuotas', 'gt', 1], ['fecha', 'lt', desde]] }),
  ]);
  const gastos = [...delMes.filter(m => m.tipo === 'gasto'), ...aCuotas.filter(m => m.tipo === 'gasto')];
  const ingresos = delMes.filter(m => m.tipo === 'ingreso').reduce((s, m) => s + montoCop(m), 0);
  const porCat = {};
  let gasto = 0;
  const semanas = [0, 0, 0, 0, 0];
  for (const m of gastos) {
    const v = pesoEnMes(m, mes); if (!v) continue;
    gasto += v;
    porCat[m.categoria_id || 'sin'] = (porCat[m.categoria_id || 'sin'] || 0) + v;
    const dia = mesesEntre(mesDe(m.fecha), mes) === 0 ? parseISO(m.fecha).getDate() : 1;
    semanas[Math.min(4, Math.floor((dia - 1) / 7))] += v;
  }
  return { movimientos: delMes, aCuotas, ingresos, gasto, porCat, semanas };
}

// Ingresos y gastos de los últimos n meses (hasta el mes dado), calculados con los movimientos ya cargados.
export function serieMensual(movs, hasta, n) {
  const out = [];
  for (let k = n - 1; k >= 0; k--) {
    const mes = sumarMes(hasta, -k);
    let ingresos = 0, gasto = 0;
    for (const m of movs) {
      if (m.tipo === 'ingreso') { if (mesesEntre(mesDe(m.fecha), mes) === 0) ingresos += montoCop(m); }
      else if (m.tipo === 'gasto') gasto += pesoEnMes(m, mes);
    }
    out.push({ mes, ingresos, gasto });
  }
  return out;
}
// Gasto por categoría en un mes, con los movimientos ya cargados.
export function porCategoriaMes(movs, mes) {
  const out = {};
  for (const m of movs) { if (m.tipo !== 'gasto') continue; const v = pesoEnMes(m, mes); if (v) out[m.categoria_id || 'sin'] = (out[m.categoria_id || 'sin'] || 0) + v; }
  return out;
}

// Próximas cuotas por cobrar (compras a cuotas aún vigentes).
export function proximasCuotas(movs, desdeFecha = hoy()) {
  const hoyM = mesDe(desdeFecha);
  const out = [];
  for (const m of movs) {
    if (m.tipo !== 'gasto' || (m.cuotas || 1) <= 1) continue;
    const ini = parseISO(m.fecha);
    for (let k = 1; k < m.cuotas; k++) {
      const f = iso(new Date(ini.getFullYear(), ini.getMonth() + k, Math.min(ini.getDate(), 28)));
      if (f >= desdeFecha) { out.push({ mov: m, numero: k + 1, fecha: f, valor: montoCop(m) / m.cuotas }); break; }
    }
  }
  return out.sort((a, b) => a.fecha.localeCompare(b.fecha)).filter(c => mesesEntre(hoyM, mesDe(c.fecha)) <= 1);
}

// ---------- saldos de cuentas ----------
export async function saldos(listaCuentas, t) {
  const movs = await todosMovimientos();
  const out = {};
  for (const c of listaCuentas) {
    let s = saldoInicial(c);
    const enMoneda = m => c.moneda === m.moneda ? Number(m.monto) : montoCop(m) / tasaDe(t, c.moneda);
    for (const m of movs) {
      if (m.cuenta_id === c.id) s += (m.tipo === 'ingreso' ? 1 : -1) * enMoneda(m);
      if (m.tipo === 'transferencia' && m.cuenta_destino_id === c.id) s += enMoneda(m);
    }
    out[c.id] = s;
  }
  return out;
}

// Plata guardada (ahorro programado, bolsillos, CDT): no cuenta como plata para gastar.
// Se guarda en la cuenta (tipo 'inversion'); si la base no lo permite, queda marcado en este equipo.
const LS_G = 'boaz-cuentas-guardadas';
export const guardadasLocal = () => { try { return JSON.parse(localStorage.getItem(LS_G) || '[]'); } catch { return []; } };
export function marcarGuardadaLocal(id, si) { const l = guardadasLocal().filter(x => x !== id); if (si) l.push(id); localStorage.setItem(LS_G, JSON.stringify(l)); }
export const esGuardada = c => c.tipo === 'inversion' || guardadasLocal().includes(c.id);
export const paraGastar = c => c.tipo !== 'tarjeta' && !esGuardada(c);

// En una tarjeta el saldo inicial siempre es deuda, aunque se haya escrito en positivo.
export const saldoInicial = c => c.tipo === 'tarjeta' ? -Math.abs(Number(c.saldo_inicial) || 0) : Number(c.saldo_inicial) || 0;

// ---------- tarjetas de crédito ----------
// Interés: se escribe como % efectivo anual (E.A.) y se pasa a mes vencido.
export const tasaMensual = ea => ea > 0 ? Math.pow(1 + ea / 100, 1 / 12) - 1 : 0;
const diaEn = (y, m, dia) => iso(new Date(y, m, Math.min(dia, new Date(y, m + 1, 0).getDate())));
// Fecha de corte del mes (y, m) desplazada n meses.
const corteEn = (c, y, m, n = 0) => { const d = new Date(y, m + n, 1); return diaEn(d.getFullYear(), d.getMonth(), c.dia_corte); };
// El pago de un corte: el mismo mes si el día de pago va después del corte; si no, el mes siguiente.
function pagoDeCorte(c, corte) {
  const d = parseISO(corte);
  return diaEn(d.getFullYear(), d.getMonth() + (c.dia_pago > c.dia_corte ? 0 : 1), c.dia_pago);
}
// Primer corte en o después de una fecha.
function primerCorteDesde(c, fecha) {
  const d = parseISO(fecha);
  const f = corteEn(c, d.getFullYear(), d.getMonth());
  return f >= fecha ? f : corteEn(c, d.getFullYear(), d.getMonth(), 1);
}

// Extracto aproximado de una tarjeta: cuándo es el corte y el pago, cuánto es el mínimo (cuotas + intereses) y el total.
export function estadoTarjeta(c, movs, t, hoyF = hoy()) {
  if (c.tipo !== 'tarjeta' || !c.dia_corte || !c.dia_pago) return null;
  const enMoneda = m => c.moneda === m.moneda ? Number(m.monto) : montoCop(m) / tasaDe(t, c.moneda);
  const im = tasaMensual(Number(c.interes_ea) || 0);
  const d = parseISO(hoyF);
  // Corte que toca pagar: el último corte. Si su pago ya pasó y quedó cubierto, se mira el siguiente (proyectado).
  let corte = corteEn(c, d.getFullYear(), d.getMonth());
  if (corte > hoyF) corte = corteEn(c, d.getFullYear(), d.getMonth(), -1);
  const r = extracto(c, corte, movs, enMoneda, im, hoyF);
  if (r.pago >= hoyF || r.faltaMinimo <= 0) {
    if (r.pago < hoyF) { const p = parseISO(corte); return extracto(c, corteEn(c, p.getFullYear(), p.getMonth(), 1), movs, enMoneda, im, hoyF); }
    return r;
  }
  return { ...r, vencida: true };
}

function extracto(c, corte, movs, enMoneda, im, hoyF) {
  const d = parseISO(hoyF);
  const pago = pagoDeCorte(c, corte);
  const pc = parseISO(corte);
  const corteAnterior = corteEn(c, pc.getFullYear(), pc.getMonth(), -1);
  const proyectado = corte > hoyF;

  let cuotas = 0, intereses = 0, compras = 0;
  const detalle = [];
  for (const m of movs) {
    if (m.cuenta_id !== c.id || m.tipo !== 'gasto' || m.fecha > corte) continue;
    const v = enMoneda(m), n = m.cuotas || 1;
    if (n <= 1) { if (m.fecha > corteAnterior) { compras += v; } continue; }
    const p1 = parseISO(primerCorteDesde(c, m.fecha));
    const i = (pc.getFullYear() - p1.getFullYear()) * 12 + pc.getMonth() - p1.getMonth();
    if (i < 0 || i >= n) continue;
    const capital = v / n, int = v * (n - i) / n * im;
    cuotas += capital; intereses += int;
    detalle.push({ mov: m, numero: i + 1, capital, interes: int });
  }
  // Deuda al corte (sin contar los abonos hechos desde el pago anterior) y lo abonado para este extracto.
  const pagoAnterior = pagoDeCorte(c, corteAnterior);
  let deudaCorte = -saldoInicial(c), pagado = 0;
  for (const m of movs) {
    const entra = (m.tipo === 'transferencia' && m.cuenta_destino_id === c.id) || (m.tipo === 'ingreso' && m.cuenta_id === c.id);
    const sale = m.cuenta_id === c.id && m.tipo !== 'ingreso';
    if (entra && m.fecha > pagoAnterior && m.fecha <= pago) { pagado += enMoneda(m); continue; }
    // Intereses pagados desde otra cuenta (los registra "Pagar tarjeta").
    if (m.tipo === 'gasto' && m.descripcion === `Intereses ${c.nombre}`) { if (m.fecha > pagoAnterior && m.fecha <= pago) pagado += enMoneda(m); continue; }
    if (m.fecha <= corte) deudaCorte += (sale ? enMoneda(m) : 0) - (entra ? enMoneda(m) : 0);
  }
  const minimo = Math.max(0, compras + cuotas + intereses);
  const total = Math.max(0, deudaCorte + intereses);
  const estado = pagado >= total - 1 && total > 0 ? 'pagada' : pagado >= minimo - 1 && minimo > 0 ? 'minimo' : 'pendiente';
  return { corte, pago, proyectado, compras, cuotas, intereses, minimo, total, pagado, faltaMinimo: Math.max(0, minimo - pagado), faltaTotal: Math.max(0, total - pagado), estado, detalle, tasaMes: im, diasParaPagar: Math.round((parseISO(pago) - d) / 86400000) };
}

// Guarda la cuenta; si la base aún no tiene las columnas de tarjeta, guarda lo básico y avisa.
export async function guardarCuentaSegura(c) {
  try { await guardarCuenta(c); return true; }
  catch (e) {
    if (!/column|schema cache/i.test(e.message || '')) throw e;
    const { cupo, dia_corte, dia_pago, interes_ea, ...basico } = c;
    await guardarCuenta(basico); return false;
  }
}

// ---------- inversiones ----------
export const inversiones = () => db.select('inversiones', { order: ['nombre', 'asc'] });
export const inversion = async id => (await db.select('inversiones', { where: [['id', 'eq', id]] }))[0];
export const aportesDe = id => db.select('aportes', { where: [['inversion_id', 'eq', id]], order: ['fecha', 'desc'] });
export const todosAportes = () => db.select('aportes', { order: ['fecha', 'asc'] });
export const valoresDe = id => db.select('inversion_valores', { where: [['inversion_id', 'eq', id]], order: ['fecha', 'asc'] }).catch(() => []);
export const todosValores = () => db.select('inversion_valores', { order: ['fecha', 'asc'] }).catch(() => []);
export async function guardarInversion(inv) {
  const { id, ...r } = inv;
  const nueva = id ? await db.update('inversiones', id, r) : await db.insert('inversiones', r);
  if (!id || 'valor_actual' in r) await registrarValor(nueva.id, nueva.valor_actual);
  return nueva;
}
export async function registrarValor(inversion_id, valor) {
  await db.update('inversiones', inversion_id, { valor_actual: valor, actualizado_en: hoy() });
  await db.insert('inversion_valores', { inversion_id, valor, fecha: hoy() }).catch(() => {});
}
export async function registrarAporte(inv, monto, tasa, fecha = hoy()) {
  await db.insert('aportes', { inversion_id: inv.id, monto, tasa, fecha });
  await registrarValor(inv.id, Number(inv.valor_actual) + Number(monto));
}
export const borrarInversion = id => db.remove('inversiones', id);

// Próxima fecha de aporte según el día del mes.
export function proximoAporte(inv, desde = hoy()) {
  if (!inv.dia_aporte || !inv.aporte_mensual) return null;
  const d = parseISO(desde);
  let f = new Date(d.getFullYear(), d.getMonth(), Math.min(inv.dia_aporte, 28));
  if (iso(f) < desde) f = new Date(d.getFullYear(), d.getMonth() + 1, Math.min(inv.dia_aporte, 28));
  return iso(f);
}

// ---------- metas de ahorro ----------
export const metasAhorro = () => db.select('metas_ahorro', { order: ['nombre', 'asc'] });
export const guardarMeta = m => { const { id, ...r } = m; return id ? db.update('metas_ahorro', id, r) : db.insert('metas_ahorro', r); };
export const borrarMeta = id => db.remove('metas_ahorro', id);

export const guardarCuenta = c => { olvidar(); const { id, ...r } = c; return id ? db.update('cuentas', id, r) : db.insert('cuentas', r); };
export const borrarCuenta = id => { olvidar(); return db.remove('cuentas', id); };
export const guardarCategoria = c => { olvidar(); const { id, ...r } = c; return id ? db.update('categorias', id, r) : db.insert('categorias', r); };
export { addDays };
