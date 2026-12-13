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
  return { areas, tareas, subtareas, ...seedFinanzas(h, id), ...seedGym(h, id), ...seedHabitos(h, id, P), ...seedJournal(h, id), ...seedMetas(h, id), ...seedViajes(h, id), ...seedCosas(h, id) };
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
    { id: id('c4'), ...U, nombre: 'Mastercard', tipo: 'tarjeta', moneda: 'COP', saldo_inicial: 0, orden: 4, cupo: 5000000, dia_corte: 10, dia_pago: 25, interes_ea: 27.9 },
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
    mov('gasto', 230000, 'COP', 1, 'k6', 'c4', dm(5), 'Tiquetes de bus'),
    mov('gasto', 89000, 'COP', 1, 'k4', 'c4', dm(1), 'Libros'),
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
    { id: id('g1'), ...U, nombre: `Madrid ${+h.slice(0, 4) + 1}`, moneda: 'EUR', objetivo: 2000, ahorrado: 600, fecha_meta: `${+h.slice(0, 4) + 1}-06-12`, viaje_id: id('vj1') },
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

// Gym de ejemplo: 4 rutinas, 8 semanas de entrenos con progreso y el peso corporal.
// Hábitos con ~10 semanas de historia; el de Gym se marca solo con los entrenos.
function seedHabitos(h, id, area) {
  const U = { user_id: 'demo', activo: true };
  const L = [
    ['Leer la Biblia', 'biblia', 'cantidad', 1, 'capítulo', 'manana', '06:30', null, 0.97],
    ['Orar', 'orar', 'tiempo', 10, 'min', 'manana', null, null, 0.96],
    ['Sin celular antes de las 9', 'sincel', 'si_no', 1, null, 'manana', null, null, 0.75],
    ['Tomar agua', 'agua', 'cantidad', 8, 'vasos', 'dia', null, null, 0.8],
    ['Gym', 'gym', 'si_no', 1, null, 'dia', null, 'gym', 0],
    ['Practicar inglés', 'idioma', 'tiempo', 15, 'min', 'dia', null, null, 0.5],
    ['Leer 20 minutos', 'leer', 'si_no', 1, null, 'noche', '21:30', null, 0.82],
    ['Dormir antes de las 11', 'luna', 'si_no', 1, null, 'noche', null, null, 0.5],
  ];
  const habitos = [], habito_registros = [];
  let k = 0, sem = 7;
  const azar = () => { sem = (sem * 9301 + 49297) % 233280; return sem / 233280; };
  L.forEach(([nombre, icono, tipo, meta, unidad, momento, recordatorio, automatico, p], i) => {
    const x = { id: id('hb' + i), ...U, nombre, icono, tipo, meta, unidad, momento, recordatorio, automatico, area_id: i < 2 ? area : null, dias: automatico ? [1, 2, 4, 5] : [1, 2, 3, 4, 5, 6, 7], orden: i, creado_en: addDays(h, -75) + 'T08:00:00Z' };
    habitos.push(x);
    if (automatico) return;
    for (let dd = 75; dd >= 0; dd--) {
      const f = addDays(h, -dd);
      if (dd === 0 && momento !== 'manana') continue; // hoy: solo los de la mañana van hechos
      const r = azar();
      if (r < p) habito_registros.push({ id: id('hr' + (k++)), user_id: 'demo', habito_id: x.id, fecha: f, valor: meta });
      else if (tipo === 'cantidad' && meta > 1 && r < p + 0.12) habito_registros.push({ id: id('hr' + (k++)), user_id: 'demo', habito_id: x.id, fecha: f, valor: Math.max(1, Math.round(meta * 0.6)) });
    }
  });
  // Agua de hoy a medias
  habito_registros.push({ id: id('hr' + (k++)), user_id: 'demo', habito_id: habitos[3].id, fecha: h, valor: 5 });
  return { habitos, habito_registros };
}

function seedJournal(h, id) {
  const E = [
    [0, '07:10', 4, '¿Por qué estás agradecido hoy?', 'Empecé el día leyendo el Salmo 42. Hay una paz distinta cuando lo primero que hago no es mirar el celular.\n\nAgradezco por la salud y por el entreno de ayer.', ['Gratitud', 'Fe'], 'Cual ciervo jadeante en busca del agua, así te busca, oh Dios, todo mi ser. — Salmo 42:1'],
    [1, '22:40', 2, null, 'Semana pesada en el trabajo, pero el entreno de pierna salió muy bien. Récord en sentadilla.', ['Gym', 'Trabajo'], null],
    [3, '21:15', 3, '¿Qué aprendiste hoy?', 'Que organizar las finanzas con tiempo me quita mucho estrés. Ya sé cuánto tengo libre hasta fin de mes.', ['Finanzas'], null],
    [4, '06:50', 5, '¿Dónde viste a Dios hoy?', 'En una conversación larga con mi familia. Hace rato no nos reíamos así.', ['Familia', 'Fe'], null],
    [6, '20:30', 4, null, 'Planeando el viaje del próximo año. Quiero ir sin afán, caminar mucho y conocer con calma.', ['Viajes'], null],
    [9, '22:05', 3, '¿Qué harías distinto mañana?', 'Dormir más temprano. Me acosté tarde viendo videos y lo sentí todo el día.', [], null],
    [2, '06:20', 3, null, 'Soñé que estaba en una estación de tren enorme y no encontraba el andén. Al final aparecía mi papá con los tiquetes y nos reíamos.', ['Sueño', 'Familia'], null],
    [5, '12:00', null, 'Charles Spurgeon', 'No es tu agarre de Cristo lo que te salva, es Cristo.', ['Frase', 'Fe'], null],
    [8, '18:30', null, 'Un libro de hábitos', 'No subes al nivel de tus metas, caes al nivel de tus sistemas.', ['Frase', 'Motivación'], null],
    [33, '21:00', 4, null, 'Primer mes con el plan de finanzas. Cuesta, pero se siente bien saber a dónde va la plata.', ['Finanzas', 'Gratitud'], null],
  ];
  return { journal: E.map(([d, hr, animo, pregunta, texto, etiquetas, versiculo], i) => ({ id: id('jr' + i), user_id: 'demo', creado_en: new Date(`${addDays(h, -d)}T${hr}:00`).toISOString(), animo, pregunta, texto, etiquetas, versiculo })) };
}

function seedMetas(h, id) {
  const a = +h.slice(0, 4), U = { user_id: 'demo' };
  const M = [
    ['Leer 12 libros', 'Crecer', 'lecturas', null, 0, 12, 'libros'],
    ['Inglés nivel B2', 'Crecer', null, null, 6, 10, 'módulos'],
    ['Press banca 100 kg', 'Cuerpo', 'gym_1rm', 'ge1', 0, 100, null],
    ['Bajar a 72 kg', 'Cuerpo', 'peso', null, 76, 72, null],
    ['150 entrenos en el año', 'Cuerpo', 'entrenos', null, 0, 150, null],
    ['Leer la Biblia todos los días', 'Fe', 'habito', 'hb0', 0, 365, 'días'],
    ['Escribir 100 veces en el journal', 'Crecer', 'journal', null, 0, 100, null],
  ];
  return {
    metas: M.map(([titulo, grupo, fuente, ref, actual, objetivo, unidad], i) => ({ id: id('mt' + i), ...U, anio: a, titulo, grupo, fuente, fuente_ref: ref ? id(ref) : null, actual, objetivo, unidad })),
    palabra_anio: [{ ...U, anio: a, palabra: 'Brave', cita: 'Josué 1:9' }],
  };
}

function seedGym(h, id) {
  const U = { user_id: 'demo' };
  const R = [
    ['Torso A', 'Empuje', [1], [['Press banca', 'Pecho', 4, 6, 8, 150, 72], ['Press inclinado mancuernas', 'Pecho', 3, 8, 10, 120, 24], ['Press militar', 'Hombro', 3, 6, 8, 120, 40], ['Aperturas en polea', 'Pecho', 3, 12, 15, 75, 12.5], ['Elevaciones laterales', 'Hombro', 4, 12, 15, 60, 8], ['Extensión tríceps polea', 'Tríceps', 3, 10, 12, 60, 22.5]]],
    ['Pierna A', 'Cuádriceps', [2], [['Sentadilla', 'Cuádriceps', 4, 5, 8, 180, 90], ['Prensa', 'Cuádriceps', 3, 10, 12, 120, 160], ['Extensión de cuádriceps', 'Cuádriceps', 3, 12, 15, 75, 45], ['Curl femoral', 'Femoral', 3, 10, 12, 75, 40], ['Gemelo de pie', 'Gemelo', 4, 12, 15, 60, 60]]],
    ['Torso B', 'Tirón', [4], [['Dominadas', 'Espalda', 4, 6, 10, 150, 0], ['Remo con barra', 'Espalda', 4, 6, 8, 120, 60], ['Jalón al pecho', 'Espalda', 3, 10, 12, 90, 55], ['Remo en polea', 'Espalda', 3, 10, 12, 90, 50], ['Curl con barra', 'Bíceps', 3, 8, 10, 60, 30], ['Curl martillo', 'Bíceps', 3, 10, 12, 60, 14]]],
    ['Pierna B', 'Posterior', [5], [['Peso muerto', 'Femoral', 3, 5, 6, 180, 110], ['Peso muerto rumano', 'Femoral', 3, 8, 10, 120, 70], ['Hip thrust', 'Glúteo', 3, 8, 12, 90, 80], ['Zancadas', 'Cuádriceps', 3, 10, 12, 90, 20], ['Plancha', 'Core', 3, 30, 60, 60, 0]]],
  ];
  const ejercicios = [], rutinas = [], rutina_ejercicios = [], entrenos = [], series = [], peso_corporal = [];
  let ne = 0, nx = 0, ns = 0;
  const base = {};
  R.forEach(([nombre, etiqueta, dias, items], ri) => {
    const rid = id('gr' + ri);
    rutinas.push({ id: rid, ...U, nombre, etiqueta, dias, orden: ri + 1 });
    items.forEach(([en, mus, ser, rmin, rmax, desc, kg0], k) => {
      const eid = id('ge' + (++ne));
      ejercicios.push({ id: eid, ...U, nombre: en, musculo: mus });
      base[eid] = kg0;
      rutina_ejercicios.push({ id: id('gx' + (++nx)), ...U, rutina_id: rid, ejercicio_id: eid, orden: k + 1, series: ser, reps_min: rmin, reps_max: rmax, descanso_seg: desc, nota: en === 'Press banca' ? 'Agarre un poco más cerrado, codos a 45°' : null });
    });
  });
  // 8 semanas hacia atrás, en los días de cada rutina (se salta alguno de vez en cuando)
  const hoyD = new Date(h + 'T12:00:00');
  let ent = 0;
  for (let w = 8; w >= 0; w--) {
    R.forEach(([, , dias], ri) => {
      const lunes = new Date(hoyD); lunes.setDate(hoyD.getDate() - ((hoyD.getDay() + 6) % 7) - 7 * w);
      const f = new Date(lunes); f.setDate(lunes.getDate() + dias[0] - 1);
      const fi = iso(f);
      if (fi >= h || (w === 5 && ri === 3) || (w === 2 && ri === 1)) return;
      const eid = id('gt' + (++ent));
      const ini = new Date(fi + 'T18:10:00');
      entrenos.push({ id: eid, ...U, rutina_id: id('gr' + ri), inicio: ini.toISOString(), fin: new Date(ini.getTime() + (55 + (ent % 4) * 4) * 60000).toISOString(), nota: null });
      for (const x of rutina_ejercicios.filter(y => y.rutina_id === id('gr' + ri))) {
        const prog = (8 - w) * (base[x.ejercicio_id] >= 60 ? 1.25 : base[x.ejercicio_id] >= 20 ? 0.5 : 0.25);
        const kg = base[x.ejercicio_id] ? Math.round((base[x.ejercicio_id] + prog) * 4) / 4 : 0;
        for (let n = 1; n <= x.series; n++) series.push({ id: id('gs' + (++ns)), ...U, entreno_id: eid, ejercicio_id: x.ejercicio_id, n, kg, reps: Math.max(x.reps_min, x.reps_max - ((n + w) % 3)), hecha: true });
      }
    });
  }
  for (let k = 9; k >= 0; k--) peso_corporal.push({ id: id('gp' + k), ...U, fecha: addDays(h, -7 * k), kg: Math.round((76 - (9 - k) * 0.2 + (k % 2 ? 0.1 : 0)) * 10) / 10 });
  return { ejercicios, rutinas, rutina_ejercicios, entrenos, series, peso_corporal };
}

function seedViajes(h, id) {
  const a = +h.slice(0, 4), b = a + 1, U = { user_id: 'demo' };
  const v = (n, destino, pais, inicio, fin, estado, anio_meta, presupuesto = null, moneda = 'COP') => ({ id: id('vj' + n), ...U, destino, pais, inicio, fin, estado, anio_meta, presupuesto, moneda });
  const viajes = [
    v(1, 'Madrid', 'España', `${b}-06-12`, `${b}-06-22`, 'plan', b, 2000, 'EUR'),
    v(2, 'Cartagena', 'Colombia', null, null, 'idea', b),
    v(3, 'Lisboa', 'Portugal', null, null, 'idea', b),
    v(4, 'Santa Marta', 'Colombia', `${a}-04-10`, `${a}-04-15`, 'hecho', a),
    v(5, 'Guatapé', 'Colombia', `${a}-08-15`, `${a}-08-17`, 'hecho', a),
    v(6, 'Bogotá', 'Colombia', `${a}-10-06`, `${a}-10-08`, 'hecho', a),
    v(7, 'Estados Unidos', 'Estados Unidos', null, null, 'hecho', null),
    v(10, 'Colombia', 'Colombia', null, null, 'hecho', 0),
    v(8, 'Panamá', 'Panamá', null, null, 'hecho', null),
    v(9, 'México', 'México', null, null, 'hecho', null),
  ];
  let o = 0;
  const it = (tipo, titulo, extra = {}) => ({ id: id('vi' + (++o)), ...U, viaje_id: id('vj1'), tipo, titulo, detalle: null, fecha: null, monto: null, estado: null, hecho: false, orden: o, ...extra });
  const viaje_items = [
    it('presupuesto', 'Vuelos', { monto: 620, estado: 'pagado' }),
    it('presupuesto', 'Hotel · 10 noches', { monto: 480, estado: 'reservado' }),
    it('presupuesto', 'Comida', { monto: 400 }),
    it('presupuesto', 'Museos y planes', { monto: 300 }),
    it('presupuesto', 'Transporte y Toledo', { monto: 200 }),
    it('dia', 'Llegada · Barrio de las Letras', { fecha: `${b}-06-12`, detalle: 'Check-in, caminar al atardecer' }),
    it('dia', 'Museo del Prado y El Retiro', { fecha: `${b}-06-13`, detalle: 'Entradas compradas · 10:00' }),
    it('dia', 'Día en Toledo', { fecha: `${b}-06-14`, detalle: 'Tren 9:20 desde Atocha' }),
    it('pendiente', 'Pasaporte vigente', { detalle: 'Documentos', hecho: true }),
    it('pendiente', 'Comprar vuelos', { hecho: true }),
    it('pendiente', 'Reservar hotel', { hecho: true }),
    it('pendiente', 'Seguro de viaje', { fecha: `${b}-05-01`, detalle: 'Documentos' }),
    it('pendiente', 'Tren a Toledo', { detalle: 'Reservas' }),
  ];
  return { viajes, viaje_items };
}

function seedCosas(h, id) {
  const a = h.slice(0, 4), U = { user_id: 'demo', etiquetas: [], fijada: false, eliminada_en: null };
  let n = 0;
  const c = (tipo, titulo, x = {}) => ({ id: id('co' + (++n)), ...U, tipo, titulo, texto: null, fecha: null, fecha2: null, numero: null, numero2: null, estado: null, creado_en: new Date(Date.now() - n * 36e5).toISOString(), ...x });
  const mesDia = (dias) => addDays(h, dias).slice(4); // -MM-DD
  const cosas = [
    c('nota', 'Ideas para el negocio', { texto: 'Café de especialidad con tienda online\nAsesorías de finanzas personales\nCurso corto de hábitos', fijada: true }),
    c('nota', 'Regalos de Navidad', { texto: 'Mamá: libro de cocina\nPapá: reloj\nSofi: audífonos' }),
    c('nota', '', { texto: 'Llamar al contador antes del 20 para la declaración de renta.' }),
    c('libro', 'Hábitos atómicos', { texto: 'James Clear', estado: 'leyendo', numero: 180, numero2: 320 }),
    c('libro', 'El hombre en busca de sentido', { texto: 'Viktor Frankl', estado: 'leido', fecha: addDays(h, -40) }),
    c('libro', 'Mero cristianismo', { texto: 'C. S. Lewis', estado: 'leido', fecha: addDays(h, -100) }),
    c('libro', 'La psicología del dinero', { texto: 'Morgan Housel', estado: 'por_leer' }),
    c('curso', 'Inglés B2', { texto: 'Academia online', estado: 'en_curso', numero: 60, fecha: `${+a + 1}-06-01` }),
    c('curso', 'Excel avanzado', { texto: 'Platzi', estado: 'terminado', numero: 100, fecha2: addDays(h, -20) }),
    c('logro', 'Primera media maratón', { texto: '21 km en 2 h 05', fecha: addDays(h, -75) }),
    c('persona', 'Mamá', { estado: 'Familia', fecha: `1962${mesDia(5)}`, texto: 'Le gustan las orquídeas y el café.' }),
    c('persona', 'Andrés', { estado: 'Amigos', fecha: `1904${mesDia(19)}` }),
    c('persona', 'Laura', { estado: 'Amigos', fecha: `1996${mesDia(0)}` }),
    c('persona', 'Pastor Juan', { estado: 'Iglesia', fecha: `1975${mesDia(80)}` }),
    c('persona', 'Sofi', { estado: 'Familia', fecha: `1998${mesDia(140)}`, texto: 'Talla S. Le encanta leer.' }),
    c('documento', 'Pasaporte', { estado: 'Identidad', fecha: addDays(h, 700), numero: 90, texto: 'Cajón del escritorio' }),
    c('documento', 'SOAT del carro', { estado: 'Vehículo', fecha: addDays(h, 18), numero: 30 }),
    c('documento', 'Licencia de conducción', { estado: 'Identidad', fecha: addDays(h, 1500), numero: 60 }),
    c('hogar', 'Energía', { estado: 'pago', numero: 180000, numero2: Math.min(28, +h.slice(8) + 3) }),
    c('hogar', 'Administración', { estado: 'pago', numero: 320000, numero2: 5, fecha: h.slice(0, 8) + '05' <= h ? h.slice(0, 8) + '05' : null }),
    c('hogar', 'Internet', { estado: 'pago', numero: 95000, numero2: 15 }),
    c('hogar', 'Cambiar filtro del agua', { estado: 'mantenimiento', numero2: 6, fecha: addDays(h, 4) }),
    c('cita', 'Odontólogo', { fecha: addDays(h, 6), estado: '15:30', texto: 'Clínica del centro' }),
    c('cita', 'Control general', { fecha: addDays(h, -45), estado: '08:00' }),
    ...[7.5, 6.75, 7, 8, 6.5, 7.25, 8.25, 7, 6.5, 7.75, 7, 8, 6.75, 7.5].map((n2, i) => c('sueno', 'Sueño', { fecha: addDays(h, -i), numero: n2, numero2: n2 >= 7.5 ? 4 : n2 >= 7 ? 3 : 2 })),
    c('comida', 'Avena con banano', { estado: 'desayuno', numero: 350, fecha: h }),
    c('comida', 'Pollo, arroz y ensalada', { estado: 'almuerzo', numero: 650, fecha: h }),
    c('comida', 'Café con pan', { estado: 'algo', numero: 220, fecha: h }),
    c('comida', 'Avena con banano', { estado: 'desayuno', numero: 350, fecha: addDays(h, -1) }),
    c('comida', 'Bandeja paisa', { estado: 'almuerzo', numero: 1100, fecha: addDays(h, -1) }),
  ];
  return { cosas };
}
