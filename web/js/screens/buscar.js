// Buscar en todo: tareas, finanzas (tarjetas, cuentas, créditos, inversiones, metas, bienes, pagos fijos,
// categorías, movimientos), gym, journal, personas, documentos, viajes, metas, hábitos y las secciones de la app.
// Cada resultado trae su ficha: la información de eso que buscaste, sin tener que ir a buscarla.
import * as db from '../db.js';
import * as C from '../cosas.js';
import { esc, icon, hoy, openOverlay, closeOverlay } from '../util.js';
import { CARD, MONO, LINEA, ORO, ROJO, UP, h2, nota, barra } from './estilo.js';
import { cabeza, vacio } from './vida-form.js';
import { MODULOS } from './mas.js';

const norm = s => String(s ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const VACIAS = new Set(['de', 'del', 'la', 'el', 'los', 'las', 'mi', 'mis', 'un', 'una', 'y', 'en', 'a', 'con', 'que']);

// Parecido entre dos palabras (para que "davibank" encuentre "Davivienda" o un error de dedo)
function distancia(a, b) {
  if (Math.abs(a.length - b.length) > 2) return 9;
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    for (let j = 1; j <= b.length; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    prev = cur;
  }
  return prev[b.length];
}
const parecida = (p, palabras) => palabras.some(w => w.startsWith(p) || (p.length >= 4 && (distancia(p, w.slice(0, p.length)) <= 1 || distancia(p, w) <= (p.length >= 7 ? 2 : 1))));

// ---------- piezas de la ficha ----------
const dato = (l, v, col = '#F2F2EE') => `<div style="padding: 12px 14px; border-radius: 18px; background: rgba(255,255,255,0.05); min-width: 0"><div style="${MONO}; font-size: 9px">${l}</div><div style="margin-top: 4px; font-size: 17px; color: ${col}; overflow-wrap: anywhere">${v}</div></div>`;
const datos = xs => `<div style="margin-top: 14px; display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px">${xs.filter(Boolean).join('')}</div>`;
const linea = (l, v) => `<div style="display: flex; justify-content: space-between; gap: 12px; padding: 10px 0; ${LINEA} font-size: 14px"><span style="color: rgba(255,255,255,0.6)">${l}</span><span style="text-align: right">${v}</span></div>`;
const texto = t => t ? `<p style="margin: 14px 0 0; font-size: 14px; line-height: 1.5; color: rgba(255,255,255,0.75); white-space: pre-wrap">${esc(t)}</p>` : '';
const titulo = (sub) => `<div style="margin-top: 18px; ${MONO}">${sub}</div>`;
const enDias = n => n === 0 ? 'hoy' : n === 1 ? 'mañana' : n < 0 ? `hace ${-n} días` : `en ${n} días`;

async function finanzasBase() {
  const F = await import('../finanzas.js');
  const [cats, ctas, t, movs] = await Promise.all([F.categorias(), F.cuentas(), F.tasas(), F.todosMovimientos()]);
  return { F, cats, ctas, t, movs };
}

function filasMov(F, movs, cats, ctas) {
  if (!movs.length) return `<p style="margin: 10px 0 0; font-size: 13px; color: rgba(255,255,255,0.5)">Sin movimientos todavía.</p>`;
  return movs.map(m => {
    const c = cats.find(x => x.id === m.categoria_id), cta = ctas.find(x => x.id === m.cuenta_id);
    const nombre = m.descripcion || (m.tipo === 'transferencia' ? 'Transferencia' : c?.nombre || 'Movimiento');
    const v = m.tipo === 'transferencia' ? F.dinero(m.monto, m.moneda) : F.dinero((m.tipo === 'ingreso' ? 1 : -1) * m.monto, m.moneda, { signo: true });
    return `<div style="display: flex; gap: 12px; align-items: baseline; padding: 10px 0; ${LINEA}"><div style="flex: 1; min-width: 0"><div style="font-size: 14px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap">${esc(nombre)}</div><div style="font-size: 12px; color: rgba(255,255,255,0.5)">${C.fechaConAnio(m.fecha)}${cta ? ' · ' + esc(cta.nombre) : ''}</div></div><div style="font-size: 14px; color: ${m.tipo === 'ingreso' ? UP : '#F2F2EE'}">${v}</div></div>`;
  }).join('');
}

// ---------- fichas de cada cosa ----------
const FICHAS = {
  async cuenta(c) {
    const { F, cats, ctas, t, movs } = await finanzasBase();
    const s = (await F.saldos([c], t))[c.id] || 0;
    const mias = movs.filter(m => m.cuenta_id === c.id || m.cuenta_destino_id === c.id);
    const mes = hoy().slice(0, 7), delMes = mias.filter(m => m.fecha.startsWith(mes));
    const salio = delMes.filter(m => m.cuenta_id === c.id && m.tipo !== 'ingreso').reduce((a, m) => a + Number(m.monto), 0);
    const entro = delMes.filter(m => (m.tipo === 'ingreso' && m.cuenta_id === c.id) || m.cuenta_destino_id === c.id).reduce((a, m) => a + Number(m.monto), 0);
    let html;
    if (c.tipo === 'tarjeta') {
      const deuda = Math.max(0, -s), cupo = Number(c.cupo) || 0, ex = F.estadoTarjeta(c, movs, t);
      html = datos([
        dato('DEUDA HOY', F.dinero(deuda, c.moneda)),
        cupo ? dato('DISPONIBLE', F.dinero(Math.max(0, cupo - deuda), c.moneda), UP) : dato('GASTADO ESTE MES', F.dinero(salio, c.moneda)),
        ex ? dato(ex.vencida ? 'PAGO VENCIDO' : 'PRÓXIMO PAGO', `${C.fechaMedia(ex.pago)}<div style="font-size: 12px; color: ${ex.vencida ? ROJO : 'rgba(255,255,255,0.55)'}">${ex.estado === 'pagada' ? 'pagada' : enDias(ex.diasParaPagar)}</div>`, ex.vencida ? ROJO : '#F2F2EE') : '',
        ex ? dato('PAGO MÍNIMO', `${F.dinero(ex.faltaMinimo, c.moneda)}<div style="font-size: 12px; color: rgba(255,255,255,0.55)">total ${F.dinero(ex.faltaTotal, c.moneda)}</div>`, ORO) : '',
      ]) + (cupo ? `<div style="margin-top: 14px">${barra(Math.min(100, deuda / cupo * 100), deuda / cupo > 0.8 ? ORO : '#8C9A55')}<div style="margin-top: 6px; font-size: 12px; color: rgba(255,255,255,0.55)">Usas el ${Math.round(deuda / cupo * 100)} % de un cupo de ${F.dinero(cupo, c.moneda)}</div></div>` : '')
        + titulo('DATOS') + [c.dia_corte ? linea('Corte', `día ${c.dia_corte} de cada mes`) : '', c.dia_pago ? linea('Pago', `día ${c.dia_pago} de cada mes`) : '', c.interes_ea ? linea('Interés', `${String(c.interes_ea).replace('.', ',')} % E.A.`) : '', linea('Compras este mes', F.dinero(salio, c.moneda)), linea('Moneda', c.moneda)].join('');
    } else {
      const TIPO = { ahorros: 'Ahorros / banco', efectivo: 'Efectivo', inversion: 'Plata guardada' };
      html = datos([dato('SALDO', F.dinero(s, c.moneda), s < 0 ? ROJO : '#F2F2EE'), dato('ESTE MES', `<span style="color: ${UP}">+${F.dinero(entro, c.moneda)}</span><div style="font-size: 13px">−${F.dinero(salio, c.moneda)}</div>`)])
        + titulo('DATOS') + linea('Tipo', TIPO[c.tipo] || c.tipo) + linea('Moneda', c.moneda) + linea('Movimientos', String(mias.length));
    }
    return { html: html + titulo('ÚLTIMOS MOVIMIENTOS') + filasMov(F, mias.slice(0, 5), cats, ctas), ir: ['Ver en Finanzas', '#/finanzas'], editar: async () => { const { abrirCuenta } = await import('./fin-hojas.js'); abrirCuenta({ cuenta: c, alGuardar: () => {} }); } };
  },
  async credito(c) {
    const [F, CR, pagos] = await Promise.all([import('../finanzas.js'), import('../creditos.js'), import('../creditos.js').then(m => m.todosPagos())]);
    const s = CR.saldo(c, pagos), base = CR.base(c), cu = CR.cuota(c), pp = CR.proximoPago(c, pagos), mios = pagos.filter(p => p.credito_id === c.id);
    const meDeben = c.sentido === 'me_deben';
    const html = datos([
      dato(meDeben ? 'TE DEBEN' : 'DEBES', F.dinero(s, c.moneda)),
      cu ? dato('CUOTA', F.dinero(cu, c.moneda), ORO) : dato('PAGADO', F.dinero(Math.max(0, base - s), c.moneda), UP),
      pp ? dato(pp.vencida ? 'PAGO VENCIDO' : 'PRÓXIMO PAGO', `${C.fechaMedia(pp.fecha)}<div style="font-size: 12px; color: rgba(255,255,255,0.55)">${pp.pagadaEsteMes ? 'ya pagaste este mes' : enDias(pp.dias)}</div>`, pp.vencida ? ROJO : '#F2F2EE') : '',
    ]) + (base ? `<div style="margin-top: 14px">${barra(Math.min(100, (base - s) / base * 100), '#8C9A55')}<div style="margin-top: 6px; font-size: 12px; color: rgba(255,255,255,0.55)">${meDeben ? 'Te han devuelto' : 'Has pagado'} el ${Math.round((base - s) / base * 100)} % de ${F.dinero(base, c.moneda)}</div></div>` : '')
      + titulo('DATOS') + [linea('Tipo', CR.nombreTipo(c)), c.entidad ? linea(meDeben ? 'Quién' : 'Con', esc(c.entidad)) : '', c.interes_ea ? linea('Interés', `${String(c.interes_ea).replace('.', ',')} % E.A.`) : '', c.plazo_meses ? linea('Plazo', `${c.plazo_meses} meses`) : '', c.fecha_inicio ? linea('Desde', C.fechaConAnio(c.fecha_inicio)) : '', linea('Pagos registrados', String(mios.length)), c.cerrado ? linea('Estado', 'Cerrado') : ''].join('') + texto(c.notas);
    return { html, ir: ['Abrir crédito', `#/finanzas/credito/${c.id}`] };
  },
  async inversion(x) {
    const F = await import('../finanzas.js');
    const [aportes, t] = await Promise.all([F.aportesDe(x.id), F.tasas()]);
    const puesto = aportes.reduce((s, a) => s + Number(a.monto), 0), valor = Number(x.valor_actual) || 0, gan = valor - puesto;
    const html = datos([dato('VALE HOY', F.dinero(valor, x.moneda)), dato('PUSISTE', F.dinero(puesto, x.moneda)), puesto ? dato('GANANCIA', `${F.dinero(gan, x.moneda, { signo: true })}<div style="font-size: 12px; color: rgba(255,255,255,0.55)">${(gan / puesto * 100).toFixed(1).replace('.', ',')} %</div>`, gan >= 0 ? UP : ROJO) : '', x.moneda !== 'COP' ? dato('EN PESOS', F.cop(valor * F.tasaDe(t, x.moneda))) : ''])
      + titulo('DATOS') + [x.aporte_mensual ? linea('Aporte mensual', F.dinero(x.aporte_mensual, x.moneda)) : '', x.dia_aporte ? linea('Día de aporte', String(x.dia_aporte)) : '', linea('Aportes', String(aportes.length)), x.actualizado_en ? linea('Actualizado', C.fechaConAnio(x.actualizado_en)) : ''].join('');
    return { html, ir: ['Abrir inversión', `#/finanzas/inversion/${x.id}`] };
  },
  async meta_ahorro(g) {
    const F = await import('../finanzas.js');
    const obj = Number(g.objetivo) || 0, ah = Number(g.ahorrado) || 0;
    const html = datos([dato('AHORRADO', F.dinero(ah, g.moneda), UP), dato('META', F.dinero(obj, g.moneda)), dato('FALTA', F.dinero(Math.max(0, obj - ah), g.moneda), ORO), g.fecha_meta ? dato('PARA', C.fechaConAnio(g.fecha_meta)) : ''])
      + (obj ? `<div style="margin-top: 14px">${barra(Math.min(100, ah / obj * 100), '#8C9A55')}<div style="margin-top: 6px; font-size: 12px; color: rgba(255,255,255,0.55)">Llevas el ${Math.round(ah / obj * 100)} %</div></div>` : '');
    return { html, ir: ['Ver en Finanzas', '#/finanzas/inversiones'] };
  },
  async bien(b) {
    const [F, B, CR] = await Promise.all([import('../finanzas.js'), import('../bienes.js'), import('../creditos.js')]);
    const [creds, pagos] = await Promise.all([CR.creditos(), CR.todosPagos()]);
    const p = B.participacion(b, creds, pagos);
    const html = datos([dato('VALE', F.dinero(p.valor, b.moneda)), dato('ES TUYO', `${F.dinero(p.tuyo, b.moneda)}<div style="font-size: 12px; color: rgba(255,255,255,0.55)">${Math.round(p.pct * 100)} %</div>`, UP), p.deuda ? dato('FALTA DEL CRÉDITO', F.dinero(p.deuda, b.moneda), ORO) : '', b.valor_compra ? dato('LO COMPRASTE EN', F.dinero(b.valor_compra, b.moneda)) : ''])
      + titulo('DATOS') + [linea('Tipo', B.nombreTipo(b)), b.fecha_compra ? linea('Fecha de compra', C.fechaConAnio(b.fecha_compra)) : '', p.credito ? linea('Crédito', esc(p.credito.nombre)) : ''].join('') + texto(b.notas);
    return { html, ir: ['Ver bienes', '#/finanzas/bienes'] };
  },
  async recurrente(r) {
    const [F, PL] = await Promise.all([import('../finanzas.js'), import('../plan.js')]);
    const html = datos([dato(r.tipo === 'ingreso' ? 'RECIBES' : 'PAGAS', F.dinero(r.monto, r.moneda || 'COP'), r.tipo === 'ingreso' ? UP : '#F2F2EE'), dato('CUÁNDO', PL.cadaCuanto(r))]);
    return { html, ir: ['Ver el plan', '#/finanzas/plan'] };
  },
  async categoria(c) {
    const { F, cats, ctas, movs } = await finanzasBase();
    const mes = hoy().slice(0, 7), suyos = movs.filter(m => m.categoria_id === c.id), delMes = suyos.filter(m => m.fecha.startsWith(mes) && m.tipo === 'gasto');
    const gastado = delMes.reduce((s, m) => s + F.montoCop(m), 0), tope = Number(c.presupuesto) || 0;
    const html = datos([dato('ESTE MES', F.cop(gastado)), tope ? dato('PRESUPUESTO', `${F.cop(tope)}<div style="font-size: 12px; color: rgba(255,255,255,0.55)">quedan ${F.cop(Math.max(0, tope - gastado))}</div>`, gastado > tope ? ROJO : UP) : dato('MOVIMIENTOS', String(suyos.length))])
      + (tope ? `<div style="margin-top: 14px">${barra(Math.min(100, gastado / tope * 100), gastado > tope ? ROJO : '#8C9A55')}</div>` : '')
      + titulo('ÚLTIMOS MOVIMIENTOS') + filasMov(F, suyos.slice(0, 5), cats, ctas);
    return { html, ir: ['Ver presupuesto', '#/finanzas/presupuesto'] };
  },
  async movimiento(m) {
    const { F, cats, ctas } = await finanzasBase();
    const c = cats.find(x => x.id === m.categoria_id), cta = ctas.find(x => x.id === m.cuenta_id), dest = ctas.find(x => x.id === m.cuenta_destino_id);
    const TIPO = { gasto: 'Gasto', ingreso: 'Ingreso', transferencia: 'Transferencia' };
    const html = datos([dato('VALOR', F.dinero(m.monto, m.moneda), m.tipo === 'ingreso' ? UP : '#F2F2EE'), dato('FECHA', C.fechaConAnio(m.fecha))])
      + titulo('DATOS') + [linea('Tipo', TIPO[m.tipo] || m.tipo), c ? linea('Categoría', esc(c.nombre)) : '', cta ? linea(m.tipo === 'transferencia' ? 'Desde' : 'Cuenta', esc(cta.nombre)) : '', dest ? linea('Hacia', esc(dest.nombre)) : '', m.cuotas > 1 ? linea('Cuotas', String(m.cuotas)) : '', m.moneda !== 'COP' ? linea('En pesos', F.cop(F.montoCop(m))) : ''].join('');
    return { html, ir: ['Ver ese mes', `#/finanzas/movimientos/${m.fecha.slice(0, 7)}`] };
  },
  async persona(p) {
    const cu = C.cumple(p);
    const html = datos([cu ? dato('CUMPLEAÑOS', `${C.fechaMedia(cu.fecha)}<div style="font-size: 12px; color: ${cu.dias === 0 ? ORO : 'rgba(255,255,255,0.55)'}">${cu.dias === 0 ? '¡es hoy!' : enDias(cu.dias)}</div>`, cu.dias === 0 ? ORO : '#F2F2EE') : '', cu?.cumpleAnios ? dato('CUMPLE', `${cu.cumpleAnios} años`) : '', p.estado ? dato('GRUPO', esc(p.estado)) : '']) + texto(p.texto);
    return { html, ir: ['Ver personas', '#/personas'] };
  },
  async documento(d) {
    const v = C.vence(d);
    const col = v.estado === 'vencido' ? ROJO : v.estado === 'pronto' ? ORO : UP;
    const html = datos([d.fecha ? dato(v.estado === 'vencido' ? 'VENCIÓ' : 'VENCE', `${C.fechaConAnio(d.fecha)}<div style="font-size: 12px; color: ${col}">${enDias(v.dias)}</div>`) : dato('VENCE', 'Sin fecha'), d.estado ? dato('TIPO', esc(d.estado)) : '']) + texto(d.texto);
    return { html, ir: ['Ver documentos', '#/documentos'] };
  },
  async hogar(x) {
    const F = await import('../finanzas.js');
    const p = C.pagoHogar(x);
    const html = datos([x.estado === 'mantenimiento' ? dato('TOCA', x.fecha ? C.fechaConAnio(x.fecha) : 'Sin fecha') : dato('VALOR', F.cop(x.numero || 0)), dato('ESTADO', esc(p.txt), p.toca ? ORO : '#F2F2EE')]) + texto(x.texto);
    return { html, ir: ['Ver hogar', '#/hogar'] };
  },
  async cosa(x) {
    const N = { nota: 'Nota', libro: 'Libro', curso: 'Curso', logro: 'Logro', cita: 'Cita', comida: 'Comida' };
    const RUTA = { nota: '#/notas', libro: '#/lecturas', curso: '#/estudios', logro: '#/logros', cita: '#/salud', comida: '#/nutricion' };
    const EST = { leyendo: 'Leyendo', leido: 'Leído', por_leer: 'Por leer', en_curso: 'En curso', terminado: 'Terminado' };
    const extra = [];
    if (x.tipo === 'libro' && x.numero && x.numero2) extra.push(dato('VAS EN', `pág. ${x.numero} de ${x.numero2}`));
    if (x.tipo === 'curso' && x.numero) extra.push(dato('AVANCE', `${x.numero} %`));
    if (x.tipo === 'comida' && x.numero) extra.push(dato('CALORÍAS', `${x.numero} kcal`));
    if (x.fecha) extra.push(dato(x.tipo === 'cita' ? 'CITA' : 'FECHA', `${C.fechaConAnio(x.fecha)}${x.tipo === 'cita' && x.estado ? `<div style="font-size: 12px; color: rgba(255,255,255,0.55)">${esc(x.estado)}</div>` : ''}`));
    if (x.estado && x.tipo !== 'cita' && x.tipo !== 'comida') extra.push(dato('ESTADO', esc(EST[x.estado] || x.estado)));
    return { html: (extra.length ? datos(extra) : '') + texto(x.texto), ir: [`Ver ${(N[x.tipo] || 'sección').toLowerCase() === 'nota' ? 'notas' : 'sección'}`, RUTA[x.tipo] || '#/mas'] };
  },
  async viaje(v) {
    const [V, F] = await Promise.all([import('../viajes.js'), import('../finanzas.js')]);
    const [items, ahorros] = await Promise.all([V.itemsDe(v.id), F.metasAhorro().catch(() => [])]);
    const est = V.estadoDe(v), EST = { idea: 'Idea', plan: 'En plan', hecho: 'Hecho' };
    const cu = V.cuenta(v), p = V.presupuesto(v, items), pe = V.pendientes(items), ds = V.dias(items), a = V.ahorroDe(v, ahorros);
    const mon = v.moneda || 'COP', av = V.avance(v, items, ahorros);
    let html = datos([
      v.inicio && dato('FECHAS', `${esc(V.rango(v))}${V.duracionTxt(v) ? `<div style="font-size: 12px; color: rgba(255,255,255,0.55)">${V.duracionTxt(v)}</div>` : ''}`),
      dato('ESTADO', cu ? `${EST[est]}<div style="font-size: 12px; color: ${cu.tipo === 'falta' ? ORO : 'rgba(255,255,255,0.55)'}">${cu.txt}</div>` : EST[est], est === 'plan' ? ORO : '#F2F2EE'),
      v.pais && v.pais !== v.destino ? dato('PAÍS', esc(v.pais)) : '',
      p.total ? dato('PRESUPUESTO', F.dinero(p.total, mon)) : '',
      p.total ? dato('POR PAGAR', `${F.dinero(p.porPagar, mon)}<div style="font-size: 12px; color: rgba(255,255,255,0.55)">pagado ${F.dinero(p.pagado, mon)}${p.reservado ? ` · reservado ${F.dinero(p.reservado, mon)}` : ''}</div>`, ORO) : '',
      a ? dato('AHORRO', `${F.dinero(a.ahorrado, a.moneda)}<div style="font-size: 12px; color: rgba(255,255,255,0.55)">de ${F.dinero(a.objetivo, a.moneda)}</div>`, UP) : '',
      pe.total ? dato('PENDIENTES', `${pe.hechos} de ${pe.total} listos`) : '',
    ]);
    if (est !== 'hecho' && (p.total || pe.total || a)) html += `<div style="margin-top: 14px">${barra(Math.round(av * 100), '#8C9A55')}<div style="margin-top: 6px; font-size: 12px; color: rgba(255,255,255,0.55)">El viaje está listo en un ${Math.round(av * 100)} %</div></div>`;
    if (p.rubros.length) html += titulo('PRESUPUESTO') + p.rubros.map(r => linea(esc(r.titulo), `${F.dinero(r.monto || 0, mon)}${r.estado ? `<div style="font-size: 11px; color: ${r.estado === 'pagado' ? UP : ORO}">${r.estado}</div>` : ''}`)).join('');
    const faltan = pe.lista.filter(x => !x.hecho);
    if (faltan.length) html += titulo('FALTA POR HACER') + faltan.slice(0, 6).map(x => linea(esc(x.titulo), x.fecha ? C.fechaMini(x.fecha) : '')).join('');
    if (ds.length) html += titulo('ITINERARIO') + ds.slice(0, 6).map(d => linea(esc(d.titulo), d.fecha ? C.fechaMini(d.fecha) : '')).join('') + (ds.length > 6 ? `<div style="padding: 8px 0; font-size: 12px; color: rgba(255,255,255,0.5)">y ${ds.length - 6} días más</div>` : '');
    return { html: html + texto(v.notas), ir: V.soloPais(v) ? ['Ver mi mapa', '#/viajes/mapa'] : ['Abrir viaje', `#/viajes/${v.id}`] };
  },
  async rutina(r) {
    const G = await import('../gym.js');
    const d = await G.todo(), items = G.deRutina(d, r.id), u = G.ultimaVez(d, r.id);
    const html = datos([dato('EJERCICIOS', String(items.length)), dato('ÚLTIMA VEZ', u ? G.hace(u) : 'Nunca'), dato('DURACIÓN', `~${G.duracionEstimada(items)} min`), G.musculosDe(d, r.id).length ? dato('MÚSCULOS', esc(G.musculosDe(d, r.id).slice(0, 3).join(', '))) : ''])
      + titulo('EJERCICIOS') + items.map(x => linea(esc(x.ej?.nombre || ''), `${x.series} × ${G.repsTxt(x)}`)).join('');
    return { html, ir: ['Abrir rutina', `#/gym/rutina/${r.id}`] };
  },
  async ejercicio(e) {
    const G = await import('../gym.js');
    const d = await G.todo(), top = G.mejor(d, e.id), veces = G.historia(d, e.id) || [];
    const html = datos([top ? dato('MEJOR SERIE', `${G.serieTxt(top)} kg<div style="font-size: 12px; color: rgba(255,255,255,0.55)">${C.fechaConAnio(top.fecha)}</div>`, ORO) : dato('MEJOR SERIE', 'Aún no'), top ? dato('1RM ESTIMADO', `${G.kg(top.rm)} kg`) : '', e.musculo ? dato('MÚSCULO', esc(e.musculo)) : '', dato('ENTRENOS', String(veces.length || 0))]);
    return { html, ir: ['Ver progreso', `#/gym/progreso/${e.id}`] };
  },
};

// ---------- todo lo que se puede buscar ----------
async function cargarTodo() {
  const xs = [];
  const add = (grupo, ic, items) => items.forEach(it => xs.push({ grupo, ic, ...it }));
  const N = { nota: 'Nota', libro: 'Libro', curso: 'Curso', logro: 'Logro', persona: 'Persona', documento: 'Documento', hogar: 'Hogar', cita: 'Cita', comida: 'Comida' };
  await Promise.all([
    // Secciones de la app: escribir "tarjetas" o "ajustes" te lleva ahí
    (async () => add('Secciones', 'next', [
      ...MODULOS.map(m => ({ t: m[1], s: 'Sección', href: m[2], ic2: m[3] })),
      ['Inicio', '#/inicio', 'inicio'], ['Agenda', '#/agenda', 'cal'], ['Finanzas', '#/finanzas', 'finanzas'], ['Gym', '#/gym', 'gym'],
      ['Movimientos', '#/finanzas/movimientos', 'finanzas', 'gastos ingresos'], ['Créditos y préstamos', '#/finanzas/creditos', 'banco', 'deudas te deben'], ['Inversiones y ahorro', '#/finanzas/inversiones', 'invest', 'metas de ahorro'],
      ['Presupuesto', '#/finanzas/presupuesto', 'finanzas', 'categorias'], ['Plan del mes', '#/finanzas/plan', 'cal', 'pagos fijos recurrentes'], ['Bienes', '#/finanzas/bienes', 'hogar', 'patrimonio'],
      ['Configuración', '#/configuracion', 'engrane', 'cuenta'], ['Ajustes', '#/ajustes', 'engrane', 'preferencias'], ['Papelera', '#/papelera', 'trash', 'borrado'], ['Algún día', '#/agenda/algun-dia', 'check', 'tareas sin fecha'],
    ].map(x => Array.isArray(x) ? { t: x[0], s: 'Sección', href: x[1], ic2: x[2], extra: x[3] || '' } : x).map(x => ({ ...x, ic: x.ic2, txt: `${x.t} ${x.extra || ''} seccion` }))))(),
    db.select('tareas', { where: [['eliminada_en', 'is', null]] }).then(ts => add('Tareas', 'check', ts.map(t => ({ t: t.titulo, s: [t.hecha ? 'Hecha' : t.fecha ? C.fechaMini(t.fecha) : 'Algún día', t.notas].filter(Boolean).join(' · '), txt: `${t.titulo} ${t.notas || ''} tarea`, tarea: t })))).catch(() => {}),
    (async () => {
      const F = await import('../finanzas.js');
      const [CR, B, PL] = await Promise.all([import('../creditos.js'), import('../bienes.js'), import('../plan.js')]);
      const [cats, ctas, movs, t, invs, metas, creds, pagos, bienes, recs] = await Promise.all([F.categorias(), F.cuentas(), F.todosMovimientos(), F.tasas(), F.inversiones().catch(() => []), F.metasAhorro().catch(() => []), CR.creditos(), CR.todosPagos(), B.bienes(), PL.recurrentes().catch(() => [])]);
      const sal = await F.saldos(ctas, t);
      add('Tarjetas y cuentas', 'finanzas', ctas.map(c => {
        const tj = c.tipo === 'tarjeta';
        return { t: c.nombre, s: tj ? `Tarjeta de crédito · debes ${F.dinero(Math.max(0, -sal[c.id]), c.moneda)}` : `Cuenta · ${F.dinero(sal[c.id], c.moneda)}`, txt: `${c.nombre} ${tj ? 'tarjeta credito' : 'cuenta ' + c.tipo} ${c.moneda}`, ic: tj ? 'tarjeta' : 'banco', ficha: 'cuenta', dato: c };
      }));
      add('Créditos y préstamos', 'banco', creds.map(c => ({ t: c.nombre, s: `${c.sentido === 'me_deben' ? 'Te debe' : 'Debes'} ${F.dinero(CR.saldo(c, pagos), c.moneda)}${c.entidad ? ' · ' + c.entidad : ''}`, txt: `${c.nombre} ${c.entidad || ''} ${CR.nombreTipo(c)} ${c.sentido === 'me_deben' ? 'me deben prestamo' : 'credito deuda'} ${c.notas || ''}`, ic: CR.iconoTipo(c), ficha: 'credito', dato: c })));
      add('Inversiones y ahorro', 'invest', [
        ...invs.map(x => ({ t: x.nombre, s: `Inversión · ${F.dinero(x.valor_actual, x.moneda)}`, txt: `${x.nombre} ${x.tipo || ''} inversion`, ficha: 'inversion', dato: x })),
        ...metas.map(g => ({ t: g.nombre, s: `Meta de ahorro · ${F.dinero(g.ahorrado, g.moneda)} de ${F.dinero(g.objetivo, g.moneda)}`, txt: `${g.nombre} meta ahorro`, ficha: 'meta_ahorro', dato: g })),
      ]);
      add('Bienes', 'hogar', bienes.map(b => ({ t: b.nombre, s: `${B.nombreTipo(b)} · ${F.dinero(b.valor_actual, b.moneda)}`, txt: `${b.nombre} ${B.nombreTipo(b)} bien ${b.notas || ''}`, ic: B.iconoTipo(b), ficha: 'bien', dato: b })));
      add('Pagos fijos', 'repeat', recs.map(r => ({ t: r.nombre, s: `${F.dinero(r.monto, r.moneda || 'COP')} · ${PL.cadaCuanto(r)}`, txt: `${r.nombre} ${r.clase || ''} pago fijo recurrente`, ficha: 'recurrente', dato: r })));
      add('Categorías', 'otros', cats.map(c => ({ t: c.nombre, s: 'Categoría de gastos', txt: `${c.nombre} categoria`, ic: c.icono || 'otros', ficha: 'categoria', dato: c })));
      add('Movimientos', 'finanzas', movs.filter(m => m.descripcion || m.tipo !== 'transferencia').map(m => {
        const c = cats.find(x => x.id === m.categoria_id), cta = ctas.find(x => x.id === m.cuenta_id);
        return { t: m.descripcion || c?.nombre || 'Movimiento', s: `${F.dinero(m.monto, m.moneda)} · ${C.fechaConAnio(m.fecha)}${cta ? ' · ' + cta.nombre : ''}`, txt: `${m.descripcion || ''} ${c?.nombre || ''} ${Math.round(m.monto)}`, ficha: 'movimiento', dato: m, fecha: m.fecha };
      }));
    })().catch(e => console.error(e)),
    C.todas().then(cs => cs.filter(x => N[x.tipo]).forEach(x => {
      const ficha = ['persona', 'documento', 'hogar'].includes(x.tipo) ? x.tipo : 'cosa';
      const ICON = { nota: 'note', libro: 'leer', curso: 'estudio', logro: 'trofeo', persona: 'user', documento: 'documento', hogar: 'hogar', cita: 'salud', comida: 'comida' };
      const G = { persona: 'Personas', documento: 'Documentos', hogar: 'Hogar' }[x.tipo] || 'Notas, lecturas y más';
      add(G, ICON[x.tipo], [{ t: x.titulo || (x.texto || '').slice(0, 60) || N[x.tipo], s: [x.tipo === 'persona' && x.estado ? x.estado : N[x.tipo], x.texto && x.titulo ? x.texto.slice(0, 60) : ''].filter(Boolean).join(' · '), txt: `${x.titulo} ${x.texto || ''} ${x.estado || ''} ${N[x.tipo]}`, ficha, dato: x }]);
    })).catch(() => {}),
    import('../gym.js').then(async G => { const d = await G.todo(); add('Gym', 'gym', [...d.rutinas.map(r => ({ t: r.nombre, s: `Rutina${r.etiqueta ? ' · ' + r.etiqueta : ''}`, txt: `${r.nombre} ${r.etiqueta || ''} rutina`, ficha: 'rutina', dato: r })), ...d.ejercicios.map(e => ({ t: e.nombre, s: `Ejercicio${e.musculo ? ' · ' + e.musculo : ''}`, txt: `${e.nombre} ${e.musculo || ''} ejercicio`, ficha: 'ejercicio', dato: e }))]); }).catch(() => {}),
    import('../journal.js').then(async J => add('Journal', 'journal', (await J.todas()).map(e => ({ t: (e.texto || '').slice(0, 80), s: `${C.fechaConAnio(J.fechaDe(e))}${(e.etiquetas || []).length ? ' · ' + e.etiquetas.join(', ') : ''}`, txt: `${e.texto} ${e.pregunta || ''} ${(e.etiquetas || []).join(' ')}`, href: `#/journal/${e.id}` })))).catch(() => {}),
    import('../viajes.js').then(async V => { const EST = { idea: 'Idea', plan: 'En plan', hecho: 'Hecho' }; const its = await V.todosItems().catch(() => []); const dentro = v => its.filter(i => i.viaje_id === v.id).map(i => `${i.titulo || ''} ${i.detalle || ''}`).join(' '); add('Viajes', 'viaje', (await V.todos()).filter(v => !V.esCasa(v)).map(v => ({ t: v.destino, s: [v.pais !== v.destino ? v.pais : '', EST[V.estadoDe(v)], v.inicio ? V.rangoCorto(v) + ' ' + v.inicio.slice(0, 4) : ''].filter(Boolean).join(' · '), txt: `${v.destino} ${v.pais || ''} viaje ${EST[V.estadoDe(v)]} ${v.inicio ? V.mesDe(v) + ' ' + v.inicio.slice(0, 4) : ''} ${v.notas || ''} ${dentro(v)}`, ficha: 'viaje', dato: v, fecha: v.inicio }))); }).catch(() => {}),
    import('../metas.js').then(async M => add('Metas', 'meta', (await M.todas()).map(m => ({ t: m.titulo, s: `${m.anio === M.LARGO ? 'Largo plazo' : m.anio}${m.grupo ? ' · ' + m.grupo : ''}`, txt: `${m.titulo} ${m.grupo || ''} meta`, href: '#/metas' })))).catch(() => {}),
    import('../habitos.js').then(async H => add('Hábitos', 'habito', (await H.todo()).habitos.map(x => ({ t: x.nombre, s: 'Hábito', txt: `${x.nombre} habito`, href: '#/habitos' })))).catch(() => {}),
  ]);
  for (const x of xs) { x.nt = norm(x.t); x.palabras = norm(`${x.t} ${x.txt}`).split(/[^a-z0-9ñ]+/).filter(Boolean); x.n = x.palabras.join(' '); }
  return xs;
}

// Qué tan bien coincide: el nombre exacto gana, luego que empiece igual, luego que esté en cualquier parte.
function puntaje(x, q, partes) {
  if (!partes.every(p => x.n.includes(p))) {
    if (!partes.every(p => x.n.includes(p) || parecida(p, x.palabras))) return 0;
    return partes.some(p => parecida(p, x.nt.split(/[^a-z0-9ñ]+/))) ? 32 : 5; // escrito parecido ("mastercad", "davibank")
  }
  let s = 10;
  if (x.nt === q) s = 100;
  else if (x.nt.startsWith(q)) s = 80;
  else if (partes.every(p => x.nt.includes(p))) s = 50;
  else if (partes.some(p => x.nt.includes(p))) s = 30;
  if (x.ficha && x.grupo !== 'Movimientos') s += 5;
  if (x.grupo === 'Movimientos') s -= 3;
  return s;
}

const fila = (x, i, primera) => `<button data-i="${i}" style="width: 100%; text-align: left; display: flex; align-items: center; gap: 12px; padding: 12px 0; ${primera ? '' : LINEA}"><span style="width: 34px; height: 34px; flex: none; border-radius: 11px; background: rgba(255,255,255,0.07); display: grid; place-items: center">${icon(x.ic, 16)}</span><div style="flex: 1; min-width: 0"><div style="font-size: 15px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis">${esc(x.t)}</div><div style="font-size: 12px; color: rgba(255,255,255,0.55); white-space: nowrap; overflow: hidden; text-overflow: ellipsis">${esc(x.s)}</div></div><span style="opacity: .4">${icon('next', 14)}</span></button>`;

const botones = (f) => `<div style="margin-top: 18px; display: flex; gap: 8px">${f.ir ? `<a href="${f.ir[1]}" data-ir class="bt-pri" style="flex: 1; height: 44px; border-radius: 22px; background: #8C9A55; color: #0A0A08; display: inline-flex; align-items: center; justify-content: center; gap: 6px; font-size: 14px; font-weight: 500">${esc(f.ir[0])}${icon('next', 14)}</a>` : ''}${f.editar ? `<button data-editar style="flex: none; height: 44px; padding: 0 18px; border-radius: 22px; background: rgba(255,255,255,0.08); display: inline-flex; align-items: center; gap: 6px; font-size: 14px">${icon('pencil', 14)}Editar</button>` : ''}</div>`;

async function fichaDe(x) {
  try { return await FICHAS[x.ficha](x.dato); }
  catch (e) { console.error(e); return { html: nota('No pude cargar los detalles.'), ir: null }; }
}
function conectar(cont, f) {
  cont.querySelector('[data-ir]')?.addEventListener('click', () => closeOverlay());
  cont.querySelector('[data-editar]')?.addEventListener('click', () => { closeOverlay(); setTimeout(f.editar, 280); });
}

// La ficha completa en una hoja que sube
async function abrirFicha(x) {
  const f = await fichaDe(x);
  const { el } = openOverlay(`<div style="display: flex; align-items: center; gap: 12px"><span style="width: 44px; height: 44px; flex: none; border-radius: 14px; background: rgba(140,154,85,0.2); color: #C6D08F; display: grid; place-items: center">${icon(x.ic, 20)}</span><div style="flex: 1; min-width: 0"><div style="${MONO}">${esc(x.grupo.toUpperCase())}</div><h2 style="margin: 2px 0 0; font-size: 24px; font-weight: 400; letter-spacing: -0.02em; overflow-wrap: anywhere">${esc(x.t)}</h2></div></div>${f.html}${botones(f)}`);
  conectar(el, f);
}

export async function renderBuscar(el, resto) {
  let q = decodeURIComponent(resto[0] || '');
  el.innerHTML = `<div class="screen vd">
    ${cabeza('Buscar', { nuevo: '', atras: '#/inicio' })}
    <label style="margin-top: 16px; height: 50px; border-radius: 25px; background: rgba(255,255,255,0.06); border: 1px solid rgba(255,255,255,0.1); display: flex; align-items: center; gap: 10px; padding: 0 18px; color: rgba(255,255,255,0.55)">${icon('search', 17)}<input data-q value="${esc(q)}" placeholder="Busca lo que sea: una tarjeta, una persona, un gasto…" aria-label="Buscar en todo" autocomplete="off" enterkeyhint="search" style="flex: 1; min-width: 0; border: 0; background: transparent; outline: none; color: #F2F2EE; font-size: 16px"></label>
    <div data-res><p style="margin: 18px 4px; font-size: 13px; color: rgba(255,255,255,0.5)">Cargando…</p></div>
  </div>`;
  const inp = el.querySelector('[data-q]'), res = el.querySelector('[data-res]');
  setTimeout(() => inp.focus(), 50);
  const todo = await cargarTodo();
  let turno = 0;

  const pintar = async () => {
    const yo = ++turno;
    const qn = norm(q.trim()).replace(/\s+/g, ' ');
    if (qn.length < 2) { res.innerHTML = nota('Escribe al menos dos letras. Busca en todo: tarjetas, cuentas, créditos, inversiones, gastos, tareas, personas, documentos, gym, journal, viajes, metas, hábitos y las secciones de la app. Toca un resultado para ver su información.'); return; }
    const partes = qn.split(' ').filter(p => p && !VACIAS.has(p));
    if (!partes.length) partes.push(qn);
    const hallados = todo.map((x, i) => ({ x, i, p: puntaje(x, qn, partes) })).filter(r => r.p > 0)
      .sort((a, b) => b.p - a.p || (b.x.fecha || '').localeCompare(a.x.fecha || ''));
    if (!hallados.length) { res.innerHTML = vacio(`Nada con “${esc(q)}”`, 'Prueba con otra palabra.'); return; }
    // El mejor resultado se muestra con toda su información aquí mismo
    const top = hallados[0], empatados = hallados.filter(r => r.p === top.p && r.x.ficha).length;
    const mejor = top.x.ficha && (top.p >= 30 || empatados === 1) ? top : null;
    const grupos = [];
    for (const r of hallados) { if (r === mejor) continue; let g = grupos.find(g => g.n === r.x.grupo); if (!g) grupos.push(g = { n: r.x.grupo, xs: [] }); g.xs.push(r); }
    const lista = grupos.map(g => `${h2(esc(g.n), `<span style="font-size: 13px; color: rgba(255,255,255,0.6)">${g.xs.length}</span>`)}<section style="margin-top: 12px; padding: 2px 18px; ${CARD}">${g.xs.slice(0, 12).map((r, k) => fila(r.x, r.i, k === 0)).join('')}${g.xs.length > 12 ? `<div style="padding: 10px 0; ${LINEA} font-size: 12px; color: rgba(255,255,255,0.5)">y ${g.xs.length - 12} más… escribe algo más preciso</div>` : ''}</section>`).join('');
    let cab = '';
    if (mejor) {
      const f = await fichaDe(mejor.x);
      if (yo !== turno) return;
      cab = `<div style="margin-top: 22px; ${MONO}">MEJOR RESULTADO</div><section data-mejor style="margin-top: 10px; padding: 20px; ${CARD}"><div style="display: flex; align-items: center; gap: 12px"><span style="width: 44px; height: 44px; flex: none; border-radius: 14px; background: rgba(140,154,85,0.2); color: #C6D08F; display: grid; place-items: center">${icon(mejor.x.ic, 20)}</span><div style="flex: 1; min-width: 0"><div style="${MONO}">${esc(mejor.x.grupo.toUpperCase())}</div><div style="margin-top: 2px; font-size: 22px; letter-spacing: -0.02em; overflow-wrap: anywhere">${esc(mejor.x.t)}</div></div></div>${f.html}${botones(f)}</section>`;
      res.innerHTML = cab + lista;
      conectar(res.querySelector('[data-mejor]'), f);
    } else res.innerHTML = lista;
    res.querySelectorAll('[data-i]').forEach(b => b.addEventListener('click', async () => {
      const x = todo[+b.dataset.i];
      if (x.tarea) { const { abrirTarea } = await import('./tarea.js'); abrirTarea({ tarea: x.tarea, alGuardar: pintar }); }
      else if (x.ficha) abrirFicha(x);
      else location.hash = x.href;
    }));
  };
  let espera;
  inp.addEventListener('input', () => { q = inp.value; history.replaceState(null, '', '#/buscar' + (q ? '/' + encodeURIComponent(q) : '')); clearTimeout(espera); espera = setTimeout(pintar, 120); });
  pintar();
}
