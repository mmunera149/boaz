// Datos de ejemplo para el modo de prueba. Se crean relativos a la fecha de hoy.
import { hoy, addDays, iso } from './util.js';

export const AREAS_INICIALES = [
  { nombre: 'Trabajo', color: '#8FB08A', orden: 1 },
  { nombre: 'Estudios', color: '#E3C27E', orden: 2 },
  { nombre: 'Personal', color: '#CDD17E', orden: 3 },
];

export function seedDemo() {
  const h = hoy();
  const id = n => 'demo-' + n;
  const areas = AREAS_INICIALES.map((a, i) => ({ id: id('a' + i), user_id: 'demo', ...a }));
  const [T, E, P] = areas.map(a => a.id);
  const t = (n, area, titulo, extra = {}) => ({
    id: id('t' + n), user_id: 'demo', area_id: area, titulo, notas: null, fecha: h, fecha_limite: null, hora: null,
    duracion_min: null, prioridad: 2, repetir: null, hecha: false, hecha_en: null, dias_arrastrada: 0,
    eliminada_en: null, creado_en: new Date().toISOString(), ...extra,
  });
  const tareas = [
    t(1, T, 'Revisar correos', { hora: '08:30', duracion_min: 30, hecha: true, hecha_en: new Date().toISOString() }),
    t(2, T, 'Informe trimestral', { hora: '15:00', duracion_min: 90, prioridad: 3, fecha_limite: h }),
    t(3, T, 'Preparar presentación para cliente', { duracion_min: 60, fecha_limite: addDays(h, 1) }),
    t(4, E, 'Repasar cálculo, capítulo 4', { fecha: addDays(h, -5), duracion_min: 60 }),
    t(5, E, 'Clase de inglés', { hora: '19:00', duracion_min: 45, repetir: 'semanal' }),
    t(6, P, 'Pagar la tarjeta', { hecha: true, hecha_en: new Date().toISOString(), prioridad: 3 }),
    t(7, P, 'Llamar a mamá', { hora: '20:00', duracion_min: 15 }),
    t(8, P, 'Comprar regalo de Navidad', { fecha: addDays(h, 1) }),
    t(9, T, 'Planear el próximo trimestre', { fecha: addDays(h, 2), duracion_min: 120 }),
    t(10, E, 'Inscribirme al curso de inglés B2', { fecha: addDays(h, 3) }),
    t(11, P, 'Renovar el pasaporte', { fecha: null }),
    t(12, P, 'Aprender a hacer pan', { fecha: null, prioridad: 1 }),
    t(13, T, 'Ordenar carpetas del drive', { fecha: addDays(h, -1), hecha: true, hecha_en: new Date().toISOString() }),
  ];
  const subtareas = [
    { id: id('s1'), user_id: 'demo', tarea_id: id('t3'), titulo: 'Reunir cifras del trimestre', hecha: true, orden: 1 },
    { id: id('s2'), user_id: 'demo', tarea_id: id('t3'), titulo: 'Armar diapositivas', hecha: false, orden: 2 },
    { id: id('s3'), user_id: 'demo', tarea_id: id('t3'), titulo: 'Ensayar', hecha: false, orden: 3 },
  ];
  return { areas, tareas, subtareas, ...seedFinanzas(h, id) };
}

// Finanzas de ejemplo: cuentas, presupuesto, movimientos en varias monedas, una compra a cuotas e inversiones.
function seedFinanzas(h, id) {
  const U = { user_id: 'demo' };
  const d = n => addDays(h, n);
  const ini = h.slice(0, 8) + '01';
  const dm = n => { const f = addDays(ini, n); return f > h ? h : f; };
  const cuentas = [
    { id: id('c1'), ...U, nombre: 'Ahorros', tipo: 'ahorros', moneda: 'COP', saldo_inicial: 4200000, orden: 1 },
    { id: id('c2'), ...U, nombre: 'Efectivo', tipo: 'efectivo', moneda: 'COP', saldo_inicial: 400000, orden: 2 },
    { id: id('c3'), ...U, nombre: 'Visa', tipo: 'tarjeta', moneda: 'COP', saldo_inicial: 0, orden: 3, cupo: 8000000, dia_corte: 20, dia_pago: 5, interes_ea: 28.5 },
  ];
  const cat = (n, nombre, icono, tope, tipo = 'gasto') => ({ id: id('k' + n), ...U, nombre, icono, tipo, presupuesto_mensual: tope, orden: n });
  const categorias = [
    cat(1, 'Comida', 'comida', 1000000), cat(2, 'Transporte', 'transporte', null), cat(3, 'Hogar', 'hogar', null), cat(4, 'Ocio', 'ocio', null),
    cat(5, 'Salud', 'salud', null), cat(6, 'Viajes', 'viajes', null), cat(7, 'Estudios', 'estudios', null), cat(8, 'Otros', 'otros', null),
    cat(9, 'Salario', 'ingreso', null, 'ingreso'), cat(10, 'Otros ingresos', 'ingreso', null, 'ingreso'), cat(11, 'Suscripciones', 'repeat', null),
  ];
  let k = 0;
  const mov = (tipo, monto, moneda, tasa, cat, cta, fecha, descripcion, cuotas = 1, extra = {}) => ({ id: id('m' + (++k)), ...U, tipo, monto, moneda, tasa, monto_cop: monto * tasa, categoria_id: cat && id(cat), cuenta_id: id(cta), cuenta_destino_id: null, fecha, descripcion, cuotas, creado_en: new Date().toISOString(), ...extra });
  const movimientos = [
    mov('gasto', 25000, 'COP', 1, 'k1', 'c2', h, 'Almuerzo'),
    mov('gasto', 18, 'EUR', 4400, 'k6', 'c3', dm(9), 'Guía de Madrid'),
    mov('gasto', 640000, 'COP', 1, 'k1', 'c3', dm(4), 'Mercado del mes'),
    mov('gasto', 180000, 'COP', 1, 'k2', 'c2', dm(6), 'Gasolina'),
    mov('gasto', 300000, 'COP', 1, 'k4', 'c3', dm(8), 'Concierto'),
    mov('gasto', 90000, 'COP', 1, 'k5', 'c1', dm(2), 'Farmacia'),
    mov('gasto', 4200000, 'COP', 1, 'k8', 'c3', addDays(ini, -95), 'Portátil', 12),
    mov('transferencia', 500000, 'COP', 1, null, 'c1', dm(3), 'Pago tarjeta', 1, { cuenta_destino_id: id('c3') }),
  ];
  // Plan del mes: salario cada domingo, gastos fijos y suscripciones, y 3 meses de historia.
  const Y = Number(h.slice(0, 4)), M = Number(h.slice(5, 7)) - 1;
  const fm = (k, dd) => iso(new Date(Y, M - k, Math.min(dd, new Date(Y, M - k + 1, 0).getDate())));
  const fijos = [['Casa', 500000, 1, 'k3', 'c1'], ['Gimnasio', 120000, 5, 'k5', 'c1'], ['Internet y celular', 95000, 10, 'k3', 'c1'], ['iCloud', 14900, 12, 'k11', 'c3'], ['Spotify', 26900, 18, 'k11', 'c3']];
  for (let k = 3; k >= 0; k--) {
    const ult = new Date(Y, M - k + 1, 0).getDate();
    for (let dd = 1; dd <= ult; dd++) { const f = fm(k, dd); if (f <= h && new Date(Y, M - k, dd).getDay() === 0) movimientos.push(mov('ingreso', 2100000, 'COP', 1, 'k9', 'c1', f, 'Salario')); }
    // La casa de este mes va pagada por partes (300 de 500)
    for (const [n, v, dd, c, cta] of fijos) { const f = fm(k, dd); if (f < h) movimientos.push(mov('gasto', k === 0 && n === 'Casa' ? 300000 : v, 'COP', 1, c, cta, f, n)); }
    if (k === 0) continue;
    const g = (v, c, _cta, dd, n, cta = _cta === 'c3' ? 'c1' : _cta) => movimientos.push(mov('gasto', v + k * 7000, 'COP', 1, c, cta, fm(k, dd), n));
    g(610000, 'k1', 'c3', 4, 'Mercado'); g(35000, 'k1', 'c2', 8, 'Almuerzo'); g(42000, 'k1', 'c2', 15, 'Almuerzo'); g(38000, 'k1', 'c2', 22, 'Almuerzo'); g(120000, 'k1', 'c3', 26, 'Mercado de la semana');
    g(190000, 'k2', 'c2', 6, 'Gasolina'); g(185000, 'k2', 'c2', 20, 'Gasolina'); g(24000, 'k2', 'c2', 13, 'Parqueadero');
    g(65000, 'k4', 'c3', 9, 'Cine'); g(185000, 'k4', 'c3', 16, 'Restaurante'); g(140000, 'k4', 'c2', 24, 'Salida con amigos');
    g(70000, 'k5', 'c1', 14, 'Farmacia'); g(60000, 'k8', 'c2', 19, 'Regalo');
  }
  const creadoPlan = iso(new Date(Y, M - 4, 1)) + 'T12:00:00Z';
  const rec = (n, nombre, tipo, clase, monto, frecuencia, dia, cat, cta) => ({ id: id('r' + n), ...U, nombre, tipo, clase, monto, moneda: 'COP', frecuencia, dia, dia2: null, mes: null, categoria_id: id(cat), cuenta_id: id(cta), activo: true, notas: null, creado_en: creadoPlan });
  const recurrentes = [
    rec(1, 'Salario', 'ingreso', 'salario', 2100000, 'semanal', 0, 'k9', 'c1'),
    ...fijos.map(([n, v, dd, c, cta], i) => rec(i + 2, n, 'gasto', c === 'k11' ? 'suscripcion' : 'fijo', v, 'mensual', dd, c, cta)),
  ];
  const inversiones = [
    { id: id('i1'), ...U, nombre: 'Fondo índice S&P 500', tipo: 'fondo', moneda: 'USD', valor_actual: 1250, aporte_mensual: 100, dia_aporte: 15, actualizado_en: h },
    { id: id('i2'), ...U, nombre: 'CDT a 12 meses', tipo: 'cdt', moneda: 'COP', valor_actual: 5000000, aporte_mensual: null, dia_aporte: null, actualizado_en: h },
    { id: id('i3'), ...U, nombre: 'Euros para Madrid', tipo: 'divisas', moneda: 'EUR', valor_actual: 600, aporte_mensual: null, dia_aporte: null, actualizado_en: h },
  ];
  const aportes = [], inversion_valores = [];
  let v = 300;
  for (let m = 11; m >= 0; m--) {
    const f = addDays(h, -m * 30);
    aportes.push({ id: id('a' + m), ...U, inversion_id: id('i1'), fecha: f, monto: m === 11 ? 300 : 80, tasa: 3900 + ((m * 37) % 140) - 60 });
    v = m === 0 ? 1250 : m === 11 ? 300 : Math.round(v + 78 + ((m * 13) % 25) - 8);
    inversion_valores.push({ id: id('v1' + m), ...U, inversion_id: id('i1'), fecha: f, valor: v });
  }
  aportes.push({ id: id('a20'), ...U, inversion_id: id('i2'), fecha: addDays(h, -170), monto: 4700000, tasa: 1 });
  inversion_valores.push({ id: id('v20'), ...U, inversion_id: id('i2'), fecha: addDays(h, -170), valor: 4700000 }, { id: id('v21'), ...U, inversion_id: id('i2'), fecha: h, valor: 5000000 });
  aportes.push({ id: id('a30'), ...U, inversion_id: id('i3'), fecha: addDays(h, -60), monto: 600, tasa: 4180 });
  inversion_valores.push({ id: id('v30'), ...U, inversion_id: id('i3'), fecha: addDays(h, -60), valor: 600 });
  const metas_ahorro = [
    { id: id('g1'), ...U, nombre: 'Madrid 2027', moneda: 'EUR', objetivo: 2000, ahorrado: 600, fecha_meta: '2027-06-15' },
    { id: id('g2'), ...U, nombre: 'Fondo de emergencia', moneda: 'COP', objetivo: 12000000, ahorrado: 8450000, fecha_meta: null },
  ];
  // Créditos: hipotecario (pagado este mes), vehículo (paga en 3 días), uno con el papá y uno que te deben.
  const dia = n => Number(addDays(h, n).slice(8));
  const creado = addDays(h, -200) + 'T12:00:00Z';
  const creditos = [
    { id: id('cr1'), ...U, nombre: 'Apartamento', tipo: 'hipotecario', sentido: 'debo', entidad: 'Davivienda', moneda: 'COP', monto: 180000000, saldo_inicial: 152000000, fecha_inicio: '2022-03-10', plazo_meses: 180, interes_ea: 11.5, cuota: null, seguro_mensual: 85000, dia_pago: dia(-1), cerrado: false, notas: null, creado_en: creado },
    { id: id('cr2'), ...U, nombre: 'Carro', tipo: 'vehiculo', sentido: 'debo', entidad: 'Banco de Occidente', moneda: 'COP', monto: 60000000, saldo_inicial: 41000000, fecha_inicio: '2024-06-01', plazo_meses: 60, interes_ea: 16.8, cuota: 1480000, seguro_mensual: null, dia_pago: dia(3), cerrado: false, notas: null, creado_en: creado },
    { id: id('cr3'), ...U, nombre: 'Préstamo de papá', tipo: 'persona', sentido: 'debo', entidad: 'Papá', moneda: 'COP', monto: 3000000, saldo_inicial: null, fecha_inicio: addDays(h, -90), plazo_meses: null, interes_ea: null, cuota: null, seguro_mensual: null, dia_pago: null, cerrado: false, notas: 'Sin intereses, le pago cuando pueda.', creado_en: creado },
    { id: id('cr4'), ...U, nombre: 'Préstamo a Juan', tipo: 'persona', sentido: 'me_deben', entidad: 'Juan', moneda: 'COP', monto: 800000, saldo_inicial: null, fecha_inicio: addDays(h, -40), plazo_meses: null, interes_ea: null, cuota: null, seguro_mensual: null, dia_pago: null, cerrado: false, notas: null, creado_en: creado },
  ];
  const pc = (n, cr, fecha, monto, capital, interes = 0, seguro = 0, extra = false) => ({ id: id('pc' + n), ...U, credito_id: id(cr), fecha, monto, capital, interes, seguro, cuenta_id: id('c1'), movimiento_id: null, extra });
  const pagos_credito = [
    pc(1, 'cr1', addDays(h, -62), 2155000, 680000, 1390000, 85000),
    pc(2, 'cr1', addDays(h, -31), 2155000, 686000, 1384000, 85000),
    pc(3, 'cr1', addDays(h, -1), 2155000, 692000, 1378000, 85000),
    pc(4, 'cr2', addDays(h, -27), 1480000, 952000, 528000),
    pc(5, 'cr3', addDays(h, -20), 500000, 500000),
    pc(6, 'cr4', addDays(h, -10), 200000, 200000),
  ];
  const bienes = [
    { id: id('b1'), ...U, nombre: 'Apartamento', tipo: 'inmueble', moneda: 'COP', valor_actual: 210000000, valor_compra: 190000000, fecha_compra: '2022-03-10', credito_id: id('cr1'), actualizado_en: addDays(h, -30), notas: null, creado_en: creado },
    { id: id('b2'), ...U, nombre: 'Mazda 3', tipo: 'vehiculo', moneda: 'COP', valor_actual: 68000000, valor_compra: 82000000, fecha_compra: '2024-06-01', credito_id: id('cr2'), actualizado_en: addDays(h, -30), notas: null, creado_en: creado },
  ];
  return { cuentas, categorias, movimientos, inversiones, aportes, inversion_valores, metas_ahorro, tasas: [], creditos, pagos_credito, bienes, recurrentes };
}
