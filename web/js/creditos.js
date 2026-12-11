// Créditos y préstamos: bancarios, hipotecarios, de vehículo, educativos, con personas, y lo que te deben.
import * as db from './db.js';
import * as F from './finanzas.js';
import { hoy, parseISO, iso } from './util.js';

// [clave, nombre, ícono]
export const TIPOS_DEBO = [
  ['libre_inversion', 'Libre inversión', 'banco'],
  ['hipotecario', 'Hipotecario', 'hogar'],
  ['leasing', 'Leasing habitacional', 'hogar'],
  ['vehiculo', 'Vehículo', 'transporte'],
  ['educativo', 'Educativo (ICETEX u otro)', 'estudios'],
  ['libranza', 'Libranza', 'banco'],
  ['rotativo', 'Crédito rotativo', 'repeat'],
  ['persona', 'Préstamo de una persona', 'user'],
  ['otro', 'Otro', 'otros'],
];
export const TIPOS_ME_DEBEN = [
  ['persona', 'Préstamo a una persona', 'user'],
  ['otro', 'Otro', 'otros'],
];
export const nombreTipo = c => ([...TIPOS_DEBO, ...TIPOS_ME_DEBEN].find(t => t[0] === c.tipo) || [, 'Otro'])[1];
export const iconoTipo = c => ([...TIPOS_DEBO, ...TIPOS_ME_DEBEN].find(t => t[0] === c.tipo) || [, , 'otros'])[2];

// ---------- datos ----------
export const creditos = () => db.select('creditos', { order: ['creado_en', 'asc'] }).catch(() => []);
export const credito = async id => (await db.select('creditos', { where: [['id', 'eq', id]] }))[0];
export const todosPagos = () => db.select('pagos_credito', { order: ['fecha', 'desc'] }).catch(() => []);
export const pagosDe = id => db.select('pagos_credito', { where: [['credito_id', 'eq', id]], order: ['fecha', 'desc'] }).catch(() => []);
export const guardarCredito = c => { const { id, ...r } = c; return id ? db.update('creditos', id, r) : db.insert('creditos', r); };
export async function borrarCredito(id) {
  // Los movimientos de sus pagos se conservan: ya salieron de tus cuentas.
  await db.remove('creditos', id);
}

// ---------- cálculos ----------
const i = c => F.tasaMensual(Number(c.interes_ea) || 0);
export const tasaMensual = i;
export const base = c => Number(c.saldo_inicial ?? c.monto) || 0;
export const saldo = (c, pagos) => Math.max(0, base(c) - pagos.filter(p => p.credito_id === c.id).reduce((s, p) => s + Number(p.capital || 0), 0));

// Cuota mensual: la escrita, o la de un crédito de cuota fija (sistema francés) con el monto y el plazo.
export function cuota(c) {
  if (Number(c.cuota) > 0) return Number(c.cuota);
  const n = Number(c.plazo_meses), P = Number(c.monto), r = i(c);
  if (!n || !P) return 0;
  const amort = r ? P * r / (1 - Math.pow(1 + r, -n)) : P / n;
  return amort + (Number(c.seguro_mensual) || 0);
}

// Simula el crédito mes a mes con la cuota actual: cuántas cuotas faltan y cuánto interés falta.
export function proyeccion(c, saldoHoy, extra = 0) {
  const r = i(c), seguro = Number(c.seguro_mensual) || 0, amort = cuota(c) - seguro;
  let s = Math.max(0, saldoHoy - extra), n = 0, interes = 0;
  if (s <= 0) return { cuotas: 0, interes: 0, fin: hoy() };
  if (amort <= 0 || amort <= s * r) return null; // sin cuota definida, o la cuota no alcanza ni para el interés
  while (s > 0.5 && n < 720) { const int = s * r; interes += int; s -= amort - int; n++; }
  const d = parseISO(hoy());
  return { cuotas: n, interes, fin: iso(new Date(d.getFullYear(), d.getMonth() + n, Math.min(Number(c.dia_pago) || d.getDate(), 28))) };
}

// Qué pasa si abonas a capital: cuántas cuotas menos y cuánto interés te ahorras.
export function simularAbono(c, saldoHoy, abono) {
  const a = proyeccion(c, saldoHoy), b = proyeccion(c, saldoHoy, abono);
  if (!a || !b) return null;
  return { cuotasMenos: a.cuotas - b.cuotas, ahorro: a.interes - b.interes, fin: b.fin };
}

const diaEn = (y, m, dia) => iso(new Date(y, m, Math.min(dia, new Date(y, m + 1, 0).getDate())));
// Próximo pago: fecha, si ya pagaste la de este mes, o si está vencida.
export function proximoPago(c, pagos, hoyF = hoy()) {
  if (!c.dia_pago || c.cerrado) return null;
  const d = parseISO(hoyF), dia = Number(c.dia_pago);
  const ven = diaEn(d.getFullYear(), d.getMonth(), dia);
  const anterior = diaEn(d.getFullYear(), d.getMonth() - 1, dia);
  const siguiente = diaEn(d.getFullYear(), d.getMonth() + 1, dia);
  const mios = pagos.filter(p => p.credito_id === c.id && !p.extra);
  const pagoEn = (a, b) => mios.some(p => p.fecha > a && p.fecha <= b);
  const registrado = (c.creado_en || '').slice(0, 10) || c.fecha_inicio || hoyF;
  if (hoyF <= ven) {
    if (pagoEn(anterior, hoyF)) return { fecha: siguiente, pagadaEsteMes: true, dias: dias(siguiente, hoyF) };
    return { fecha: ven, dias: dias(ven, hoyF) };
  }
  if (pagoEn(anterior, hoyF) || registrado > ven) return { fecha: siguiente, pagadaEsteMes: pagoEn(anterior, hoyF), dias: dias(siguiente, hoyF) };
  return { fecha: ven, vencida: true, dias: dias(ven, hoyF) };
}
const dias = (a, b) => Math.round((parseISO(a) - parseISO(b)) / 86400000);

// Cómo se reparte un pago: primero seguro e interés del mes; lo demás baja la deuda.
export function repartir(c, saldoHoy, monto, tipo) {
  if (tipo === 'extra') return { interes: 0, seguro: 0, capital: Math.min(monto, saldoHoy) };
  const interes = Math.round(saldoHoy * i(c));
  const seguro = Number(c.seguro_mensual) || 0;
  const capital = Math.max(0, Math.min(monto - interes - seguro, saldoHoy));
  return { interes: Math.min(interes, monto), seguro: Math.min(seguro, Math.max(0, monto - interes)), capital };
}

// Categoría para las cuotas (gasto) o para lo que te devuelven (ingreso).
async function categoria(tipo) {
  const nombre = tipo === 'gasto' ? 'Créditos' : 'Préstamos cobrados';
  const cats = await F.categorias();
  let c = cats.find(x => x.tipo === tipo && x.nombre === nombre);
  if (!c) { c = await F.guardarCategoria({ nombre, icono: tipo === 'gasto' ? 'banco' : 'ingreso', tipo, orden: 50 }); }
  return c;
}

// Registra un pago. Si eliges cuenta, también queda como movimiento de esa cuenta.
export async function registrarPago(c, { monto, interes, seguro, capital, fecha = hoy(), cuenta_id = null, extra = false }, saldoHoy) {
  const t = await F.tasas();
  let movimiento_id = null;
  if (cuenta_id) {
    const tipo = c.sentido === 'me_deben' ? 'ingreso' : 'gasto';
    const cat = await categoria(tipo);
    const desc = c.sentido === 'me_deben' ? `Pago de ${c.entidad || c.nombre}` : extra ? `Abono a capital · ${c.nombre}` : `Cuota ${c.nombre}`;
    const mov = await F.guardarMovimiento({ tipo, monto, moneda: c.moneda, tasa: F.tasaDe(t, c.moneda), categoria_id: cat.id, cuenta_id, cuenta_destino_id: null, fecha, descripcion: desc, cuotas: 1 });
    movimiento_id = mov?.id || null;
  }
  await db.insert('pagos_credito', { credito_id: c.id, fecha, monto, capital, interes, seguro, cuenta_id, movimiento_id, extra });
  const queda = saldoHoy - capital;
  if (queda <= 0.5) await db.update('creditos', c.id, { cerrado: true });
  return queda;
}

export async function borrarPago(p) {
  await db.remove('pagos_credito', p.id);
  if (p.movimiento_id) await F.borrarMovimiento(p.movimiento_id).catch(() => {});
  await db.update('creditos', p.credito_id, { cerrado: false });
}

// Totales en pesos para el resumen y el patrimonio.
export function totales(lista, pagos, t) {
  let debes = 0, teDeben = 0, cuotasMes = 0;
  for (const c of lista) {
    if (c.cerrado) continue;
    const s = saldo(c, pagos) * F.tasaDe(t, c.moneda);
    if (c.sentido === 'me_deben') teDeben += s;
    else { debes += s; cuotasMes += Math.min(cuota(c), saldo(c, pagos)) * F.tasaDe(t, c.moneda); }
  }
  return { debes, teDeben, cuotasMes, activos: lista.filter(c => !c.cerrado).length };
}
