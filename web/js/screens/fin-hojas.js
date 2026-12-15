// Hojas de Finanzas: nuevo movimiento, cuenta, inversión, aporte, valor, meta de ahorro, presupuesto y tasas.
import * as F from '../finanzas.js';
import { openOverlay, esc, icon, hoy, toast, confirmar, fechaCorta, cuando } from '../util.js';
import { ACC, MONO } from './estilo.js';

// Lee un número escrito a la colombiana (1.234.567,5), también negativo (-2.283.000 o −2.283.000)
export const numero = s => { let t = String(s ?? '').trim().replace(/\s|\$|€|US/g, ''); if (!t) return 0; const neg = /^[-−]/.test(t); t = t.replace(/^[-−]/, ''); const n = Number(t.includes(',') ? t.replace(/\./g, '').replace(',', '.') : /^\d{1,3}(\.\d{3})+$/.test(t) ? t.replace(/\./g, '') : t) || 0; return neg ? -n : n; };
export const fmtInput = v => { const n = typeof v === 'number' ? v : numero(v); return n ? n.toLocaleString('es-CO', { maximumFractionDigits: 2 }) : ''; };
export const encabezado = (titulo, guardar = 'Guardar') => `<div class="between mt12"><button class="muted" data-cancel style="font-size:15px">Cancelar</button><span style="${MONO}; font-size: 11px">${titulo}</span><button class="link" data-ok style="font-size:15px;font-weight:600">${guardar}</button></div>`;
export const campo = (ic, label, control) => `<div class="field">${icon(ic)}<label class="lbl">${label}</label>${control}</div>`;
export const sel = (name, opts, val) => `<select name="${name}">${opts.map(([v, n]) => `<option value="${esc(v)}" ${String(v) === String(val ?? '') ? 'selected' : ''}>${esc(n)}</option>`).join('')}</select>`;
const pillsMoneda = (actual) => `<div class="row" style="justify-content:center;gap:6px" data-monedas>${F.MONEDAS.map(m => `<button type="button" data-moneda="${m}" style="height:30px;padding:0 14px;border-radius:15px;font-size:12px;font-family:'Geist Mono',monospace;${m === actual ? 'background:rgba(201,162,74,0.22);border:1px solid #C9A24A' : 'color:rgba(255,255,255,0.7);background:rgba(255,255,255,0.05);border:1px solid transparent'}">${m}</button>`).join('')}</div>`;
const prefijo = m => m === 'USD' ? 'US$' : m === 'EUR' ? '€' : '$';

// Si al salir de un campo la hoja se vuelve a pintar justo cuando tocas Guardar o Cancelar,
// el botón que presionaste ya no existe y el clic se pierde: aquí se recupera.
export function cerrarCon(el, close, fn) {
  el._cc = { ok: fn, cancel: () => close() };
  const una = k => () => { if (Date.now() - (el._ccHecho || 0) < 600) return; el._ccHecho = Date.now(); el._cc[k](); };
  el.querySelector('[data-cancel]')?.addEventListener('click', una('cancel'));
  el.querySelector('[data-ok]')?.addEventListener('click', una('ok'));
  if (el._ccOn) return; el._ccOn = true;
  let abajo = null;
  el.addEventListener('pointerdown', e => { abajo = e.target.closest?.('[data-ok], [data-cancel]') || null; }, true);
  el.addEventListener('pointerup', e => {
    const b = abajo; abajo = null;
    if (!b || b.isConnected) return;
    const k = b.matches('[data-ok]') ? 'ok' : 'cancel';
    if (!e.target.closest?.(k === 'ok' ? '[data-ok]' : '[data-cancel]')) return;
    setTimeout(una(k), 0);
  }, true);
}

// ===================== Movimiento =====================
export async function abrirMovimiento({ mov = null, tipo = 'gasto', alGuardar, prefill = null } = {}) {
  const [cats, ctas, t] = await Promise.all([F.categorias(), F.cuentas(), F.tasas()]);
  const m = mov ? { ...mov, monto: fmtInput(mov.monto) } : { tipo, moneda: 'COP', monto: '', categoria_id: null, cuenta_id: ctas.find(c => c.tipo === (tipo === 'ingreso' ? 'ahorros' : 'efectivo') && F.paraGastar(c))?.id || ctas.find(F.paraGastar)?.id || ctas[0]?.id, cuenta_destino_id: null, fecha: hoy(), descripcion: '', cuotas: 1 };
  if (!mov && prefill) { const { monto, categoria, ...r } = prefill; Object.assign(m, r); if (monto) m.monto = fmtInput(monto); if (categoria) m.categoria_id = cats.find(c => c.tipo === 'gasto' && c.nombre === categoria)?.id || null; }
  if (!m.categoria_id) m.categoria_id = cats.find(c => c.tipo === (m.tipo === 'ingreso' ? 'ingreso' : 'gasto'))?.id;

  const html = () => {
    const catsTipo = cats.filter(c => c.tipo === (m.tipo === 'ingreso' ? 'ingreso' : 'gasto'));
    const tasa = mov && mov.moneda === m.moneda ? Number(mov.tasa) : F.tasaDe(t, m.moneda);
    return `
    ${encabezado(mov ? 'EDITAR MOVIMIENTO' : 'NUEVO MOVIMIENTO')}
    <div class="seg mt16">${[['gasto', 'Gasto'], ['ingreso', 'Ingreso'], ['transferencia', 'Transferencia']].map(([k, n]) => `<button type="button" data-tipo="${k}" class="${m.tipo === k ? 'on' : ''}">${n}</button>`).join('')}</div>
    <div style="margin-top: 24px; text-align: center">
      ${pillsMoneda(m.moneda)}
      <label style="margin-top: 14px; display: flex; justify-content: center; align-items: baseline; gap: 4px">
        <span style="font-weight: 300; font-size: 32px; color: rgba(255,255,255,0.6)">${prefijo(m.moneda)}</span>
        <input name="monto" inputmode="decimal" autocomplete="off" value="${esc(m.monto)}" placeholder="0" aria-label="Monto" ${mov ? '' : 'autofocus'}
          style="width: ${Math.max(2, String(m.monto || '0').length) + 0.5}ch; max-width: 80%; border: 0; background: transparent; outline: none; text-align: left; font-weight: 300; font-size: 64px; letter-spacing: -0.05em; line-height: 1; color: #F2F2EE; padding: 0">
      </label>
      <div data-conv style="margin-top: 10px; font-size: 14px; color: #D3B36A; min-height: 20px">${m.moneda !== 'COP' ? `≈ ${F.cop(numero(m.monto) * tasa)} COP <span style="color: rgba(255,255,255,0.55)">· tasa ${mov ? 'del día' : 'de hoy'} ${Math.round(tasa).toLocaleString('es-CO')}</span>` : ''}</div>
    </div>
    ${m.tipo !== 'transferencia' ? `<div style="margin-top: 22px; ${MONO}">CATEGORÍA</div>
    <div style="margin-top: 10px; display: grid; grid-template-columns: repeat(4, 1fr); gap: 8px">${catsTipo.map(c => `<button type="button" data-cat="${c.id}" style="display: flex; flex-direction: column; align-items: center; gap: 6px; padding: 12px 2px; border-radius: 20px; ${c.id === m.categoria_id ? `background: rgba(140,154,85,0.28); border: 1px solid ${ACC}` : 'background: rgba(255,255,255,0.05); border: 1px solid rgba(255,255,255,0.08); color: rgba(255,255,255,0.8)'}; font-size: 11px">${icon(c.icono || 'otros', 20)}<span style="max-width: 100%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap">${esc(c.nombre)}</span></button>`).join('')}</div>` : ''}
    <div class="group mt16">
      ${campo('note', 'Descripción', `<input name="descripcion" value="${esc(m.descripcion || '')}" placeholder="Opcional" style="color:#F2F2EE">`)}
      ${campo('tarjeta', m.tipo === 'transferencia' ? 'Desde' : 'Cuenta', sel('cuenta_id', ctas.map(c => [c.id, c.nombre]), m.cuenta_id))}
      ${m.tipo === 'transferencia' ? campo('transfer', 'Hacia', sel('cuenta_destino_id', [['', 'Elegir'], ...ctas.map(c => [c.id, c.nombre])], m.cuenta_destino_id)) : ''}
      ${campo('cal', 'Fecha', `<input type="date" name="fecha" value="${m.fecha}">`)}
      ${m.tipo === 'gasto' ? campo('cuotas', 'Cuotas', sel('cuotas', [[1, '1 (de contado)'], ...Array.from({ length: 47 }, (_, i) => [i + 2, (i + 2) + ' cuotas']), ...(m.cuotas > 48 ? [[m.cuotas, m.cuotas + ' cuotas']] : [])], m.cuotas)) : ''}
    </div>
    <button class="btn primary block mt16" data-ok2>${mov ? 'Guardar cambios' : m.tipo === 'gasto' ? 'Guardar gasto' : m.tipo === 'ingreso' ? 'Guardar ingreso' : 'Guardar transferencia'}</button>
    ${mov ? `<button class="btn glass block mt8" data-borrar style="color:var(--text-2)">${icon('trash', 16)} Eliminar</button>` : ''}`;
  };

  const { el, close } = openOverlay(html());
  const sheet = el.querySelector('.sheet');
  const leer = () => sheet.querySelectorAll('[name]').forEach(i => { m[i.name] = i.name === 'cuotas' ? Number(i.value) : i.value || (i.name.endsWith('_id') ? null : i.value); });
  const pintar = () => { leer(); sheet.innerHTML = '<span class="handle" aria-hidden="true"></span>' + html(); enlazar(); };
  const guardar = async () => {
    leer();
    const monto = numero(m.monto);
    if (!(monto > 0)) { toast('Escribe el monto'); sheet.querySelector('[name=monto]').focus(); return; }
    if (m.tipo === 'transferencia' && (!m.cuenta_destino_id || m.cuenta_destino_id === m.cuenta_id)) { toast('Elige a qué cuenta pasa'); return; }
    const tasa = mov && mov.moneda === m.moneda && mov.fecha === m.fecha ? Number(mov.tasa) : F.tasaDe(t, m.moneda);
    const datos = { tipo: m.tipo, monto, moneda: m.moneda, tasa, categoria_id: m.tipo === 'transferencia' ? null : m.categoria_id, cuenta_id: m.cuenta_id, cuenta_destino_id: m.tipo === 'transferencia' ? m.cuenta_destino_id : null, fecha: m.fecha || hoy(), descripcion: (m.descripcion || '').trim() || null, cuotas: m.tipo === 'gasto' ? Number(m.cuotas) || 1 : 1 };
    if (mov) datos.id = mov.id;
    try { await F.guardarMovimiento(datos); close(); toast(mov ? 'Movimiento guardado' : m.tipo === 'gasto' ? 'Gasto guardado' : m.tipo === 'ingreso' ? 'Ingreso guardado' : 'Transferencia guardada'); alGuardar?.(); }
    catch (e) { console.error(e); toast('No se pudo guardar'); }
  };
  function enlazar() {
    cerrarCon(sheet, close, guardar);
    sheet.querySelector('[data-ok2]').onclick = guardar;
    sheet.querySelectorAll('[data-tipo]').forEach(b => b.onclick = () => { leer(); m.tipo = b.dataset.tipo; m.categoria_id = cats.find(c => c.tipo === (m.tipo === 'ingreso' ? 'ingreso' : 'gasto'))?.id; pintar(); });
    sheet.querySelectorAll('[data-moneda]').forEach(b => b.onclick = () => { leer(); m.moneda = b.dataset.moneda; pintar(); });
    sheet.querySelectorAll('[data-cat]').forEach(b => b.onclick = () => { leer(); m.categoria_id = b.dataset.cat; pintar(); });
    const inp = sheet.querySelector('[name=monto]');
    inp.oninput = () => {
      inp.style.width = Math.max(2, inp.value.length) + 0.5 + 'ch';
      if (m.moneda !== 'COP') { const tasa = F.tasaDe(t, m.moneda); sheet.querySelector('[data-conv]').innerHTML = `≈ ${F.cop(numero(inp.value) * tasa)} COP <span style="color: rgba(255,255,255,0.55)">· tasa de hoy ${Math.round(tasa).toLocaleString('es-CO')}</span>`; }
    };
    inp.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); guardar(); } };
    sheet.querySelector('[data-borrar]')?.addEventListener('click', async () => {
      if (await confirmar('¿Eliminar este movimiento?', 'Eliminar')) { await F.borrarMovimiento(mov.id); toast('Movimiento eliminado'); alGuardar?.(); }
    });
  }
  enlazar();
}

// ===================== Cuenta =====================
const TIPOS_CUENTA = [['ahorros', 'Ahorros / banco'], ['efectivo', 'Efectivo'], ['inversion', 'Plata guardada (no para gastar)'], ['tarjeta', 'Tarjeta de crédito']];
export async function abrirCuenta({ cuenta = null, tipo = 'ahorros', alGuardar } = {}) {
  const c = cuenta ? { ...cuenta } : { nombre: '', tipo, moneda: 'COP', saldo_inicial: 0 };
  const dias = [['', '—'], ...Array.from({ length: 31 }, (_, i) => [i + 1, `Día ${i + 1}`])];
  const leer = el => el.querySelectorAll('[name]').forEach(i => { c[i.name] = i.value; });
  const html = () => {
    const tj = c.tipo === 'tarjeta';
    const im = F.tasaMensual(numero(c.interes_ea));
    return `
    ${encabezado(cuenta ? (tj ? 'EDITAR TARJETA' : 'EDITAR CUENTA') : tj ? 'NUEVA TARJETA' : 'NUEVA CUENTA')}
    <input name="nombre" value="${esc(c.nombre)}" placeholder="${tj ? 'Ej: Visa Bancolombia' : 'Nombre de la cuenta'}" ${cuenta ? '' : 'autofocus'} style="width:100%;margin-top:16px;border:0;background:transparent;font-size:24px;letter-spacing:-0.03em;outline:none;padding:0;color:#F2F2EE">
    <div class="group mt16">
      ${campo('banco', 'Tipo', sel('tipo', TIPOS_CUENTA, c.tipo))}
      ${campo('finanzas', 'Moneda', sel('moneda', F.MONEDAS.map(m => [m, m]), c.moneda))}
      ${tj ? campo('alerta', 'Lo que debes hoy', `<input name="saldo_inicial" inputmode="decimal" value="${fmtInput(Math.abs(numero(c.saldo_inicial)) || '')}" placeholder="0">`)
        + campo('cuotas', '¿A cuántas cuotas?', sel('cuotas_deuda', [['', 'Elegir'], [1, 'Se paga completa'], ...Array.from({ length: 71 }, (_, i) => [i + 2, `${i + 2} cuotas`])], c.cuotas_deuda || ''))
        : campo('efectivo', 'Saldo inicial', `<input name="saldo_inicial" inputmode="decimal" value="${fmtInput(c.saldo_inicial)}" placeholder="0">`)}
    </div>
    ${tj ? `
    <div style="margin: 18px 4px 8px; ${MONO}">FECHAS E INTERÉS</div>
    <div class="group">
      ${campo('tarjeta', 'Cupo total', `<input name="cupo" inputmode="decimal" value="${fmtInput(c.cupo)}" placeholder="Opcional">`)}
      ${campo('cal', 'Fecha de corte', sel('dia_corte', dias, c.dia_corte))}
      ${campo('clock', 'Pagar antes del', sel('dia_pago', dias, c.dia_pago))}
      ${campo('cuotas', 'Interés (% E.A.)', `<input name="interes_ea" inputmode="decimal" value="${fmtInput(c.interes_ea)}" placeholder="Ej: 28,5">`)}
    </div>
    <p class="tiny faint" style="margin:10px 4px 0;line-height:1.5">Lo que debes hoy es la deuda que ya tenía la tarjeta antes de empezar a registrar compras aquí. Si está diferida (por ejemplo a 36 meses), elige las cuotas: así el plan aparta solo la cuota de cada mes y no la deuda completa. El interés lo encuentras en tu extracto como "tasa E.A."${im ? ` · equivale a <span style="color:#D3B36A">${(im * 100).toLocaleString('es-CO', { maximumFractionDigits: 2 })}% al mes</span>` : ''}. Las compras de 1 cuota no pagan interés si pagas el total.</p>`
    : `<p class="tiny faint" style="margin:10px 4px 0;line-height:1.5">El saldo inicial es lo que tenía la cuenta antes de empezar a registrar movimientos.</p>`}
    ${cuenta ? `<button class="btn glass block mt16" data-borrar style="color:var(--text-2)">${icon('trash', 16)} Eliminar cuenta</button>` : ''}`;
  };
  const { el, close } = openOverlay(html());
  const sheet = el.querySelector('.sheet');
  const guardar = async () => {
    leer(sheet);
    if (!String(c.nombre).trim()) return toast('Ponle un nombre');
    const tj = c.tipo === 'tarjeta';
    const datos = { ...(cuenta ? { id: cuenta.id } : { orden: 99 }), nombre: c.nombre.trim(), tipo: c.tipo, moneda: c.moneda,
      saldo_inicial: tj ? -Math.abs(numero(c.saldo_inicial)) : numero(c.saldo_inicial) };
    if (tj) Object.assign(datos, { cupo: numero(c.cupo) || null, dia_corte: Number(c.dia_corte) || null, dia_pago: Number(c.dia_pago) || null, interes_ea: numero(c.interes_ea) || null });
    // La deuda que traía, a cuotas: queda como una compra diferida en la tarjeta (el saldo no cambia)
    const deuda = tj ? Math.abs(numero(c.saldo_inicial)) : 0, nCuotas = Number(c.cuotas_deuda) || 0;
    if (tj && deuda > 0 && nCuotas) datos.saldo_inicial = 0;
    try {
      const completo = await F.guardarCuentaSegura(datos);
      if (tj && deuda > 0 && nCuotas) {
        const id = cuenta?.id || completo?.id || (await F.cuentas()).find(x => x.nombre === datos.nombre && x.tipo === 'tarjeta')?.id;
        const t = await F.tasas();
        await F.guardarMovimiento({ tipo: 'gasto', monto: deuda, moneda: c.moneda, tasa: F.tasaDe(t, c.moneda), categoria_id: null, cuenta_id: id, cuenta_destino_id: null, fecha: hoy(), descripcion: 'Deuda que traía la tarjeta', cuotas: nCuotas });
        F.olvidar();
      }
      close(); toast(completo ? 'Cuenta guardada' : 'Guardada, pero falta un paso en Supabase para las fechas de la tarjeta'); alGuardar?.();
    } catch (e) { console.error(e); toast('No se pudo guardar'); }
  };
  function enlazar() {
    cerrarCon(sheet, close, guardar);
    sheet.querySelector('[name=tipo]').onchange = () => { leer(sheet); sheet.innerHTML = '<span class="handle" aria-hidden="true"></span>' + html(); enlazar(); };
    const ea = sheet.querySelector('[name=interes_ea]');
    if (ea) ea.onchange = () => { leer(sheet); sheet.innerHTML = '<span class="handle" aria-hidden="true"></span>' + html(); enlazar(); };
    sheet.querySelector('[data-borrar]')?.addEventListener('click', async () => {
      if (await confirmar('¿Eliminar la cuenta? Sus movimientos se conservan, pero quedan sin cuenta.', 'Eliminar')) { await F.borrarCuenta(cuenta.id); toast('Cuenta eliminada'); alGuardar?.(); }
    });
  }
  enlazar();
}

// ===================== Pagar tarjeta =====================
// Registra el pago como transferencia desde otra cuenta; los intereses quedan como gasto de la tarjeta.
export async function abrirPagoTarjeta({ tarjeta, estado, alGuardar }) {
  const [ctas, cats] = await Promise.all([F.cuentas(), F.categorias()]);
  const origenes = ctas.filter(c => c.id !== tarjeta.id && c.tipo !== 'tarjeta');
  const opciones = [['minimo', 'Mínimo', estado.faltaMinimo], ['total', 'Total', estado.faltaTotal]].filter(o => o[2] > 0);
  let elegido = opciones[opciones.length > 1 && estado.estado === 'pendiente' ? 0 : opciones.length - 1]?.[0] || 'otro';
  const m = { monto: fmtInput(Math.round(opciones.find(o => o[0] === elegido)?.[2] || 0)), interes: fmtInput(Math.round(estado.intereses)), cuenta_id: origenes.find(c => c.tipo === 'ahorros')?.id || origenes[0]?.id, fecha: hoy() };
  const html = () => `
    ${encabezado('PAGAR TARJETA', 'Pagar')}
    <div style="margin-top: 14px; font-size: 22px; letter-spacing: -0.03em">${esc(tarjeta.nombre)}</div>
    <div style="font-size: 13px; color: rgba(255,255,255,0.6)">Pagar antes del ${fechaCorta(estado.pago)}</div>
    <div class="seg mt16">${opciones.map(([k, n, v]) => `<button type="button" data-opcion="${k}" class="${elegido === k ? 'on' : ''}">${n} · ${F.dinero(v, tarjeta.moneda)}</button>`).join('')}<button type="button" data-opcion="otro" class="${elegido === 'otro' ? 'on' : ''}">Otro</button></div>
    <div class="group mt16">
      ${campo('efectivo', `Monto (${tarjeta.moneda})`, `<input name="monto" inputmode="decimal" value="${esc(m.monto)}" placeholder="0">`)}
      ${campo('banco', 'Desde', sel('cuenta_id', origenes.map(c => [c.id, c.nombre]), m.cuenta_id))}
      ${campo('cuotas', 'De eso, intereses', `<input name="interes" inputmode="decimal" value="${esc(m.interes)}" placeholder="0">`)}
      ${campo('cal', 'Fecha', `<input type="date" name="fecha" value="${m.fecha}">`)}
    </div>
    <p class="tiny faint" style="margin:10px 4px 0;line-height:1.5">El pago sale de la cuenta que elijas y baja la deuda de la tarjeta. Los intereses se guardan como un gasto aparte, así sabes cuánto te cuesta la tarjeta. Revisa el valor exacto en el extracto de tu banco.</p>`;
  const { el, close } = openOverlay(html());
  const sheet = el.querySelector('.sheet');
  const leer = () => sheet.querySelectorAll('[name]').forEach(i => { m[i.name] = i.value; });
  const guardar = async () => {
    leer();
    const monto = numero(m.monto), interes = Math.min(numero(m.interes), monto);
    if (!(monto > 0)) return toast('Escribe el monto');
    if (!m.cuenta_id) return toast('Primero crea una cuenta de ahorros o efectivo');
    const tasa = F.tasaDe(await F.tasas(), tarjeta.moneda);
    try {
      // A la tarjeta llega solo el abono a la deuda; los intereses son un gasto que sale de la misma cuenta.
      if (monto - interes > 0) await F.guardarMovimiento({ tipo: 'transferencia', monto: monto - interes, moneda: tarjeta.moneda, tasa, cuenta_id: m.cuenta_id, cuenta_destino_id: tarjeta.id, categoria_id: null, fecha: m.fecha || hoy(), descripcion: `Pago ${tarjeta.nombre}`, cuotas: 1 });
      if (interes > 0) {
        const cat = cats.find(c => c.tipo === 'gasto' && /inter[eé]s|banco/i.test(c.nombre)) || cats.find(c => c.tipo === 'gasto' && c.nombre === 'Otros');
        await F.guardarMovimiento({ tipo: 'gasto', monto: interes, moneda: tarjeta.moneda, tasa, cuenta_id: m.cuenta_id, cuenta_destino_id: null, categoria_id: cat?.id || null, fecha: m.fecha || hoy(), descripcion: `Intereses ${tarjeta.nombre}`, cuotas: 1 });
      }
      close(); toast('Pago registrado'); alGuardar?.();
    } catch (e) { console.error(e); toast('No se pudo guardar'); }
  };
  function enlazar() {
    cerrarCon(sheet, close, guardar);
    sheet.querySelectorAll('[data-opcion]').forEach(b => b.onclick = () => {
      leer(); elegido = b.dataset.opcion;
      const o = opciones.find(x => x[0] === elegido);
      if (o) { m.monto = fmtInput(Math.round(o[2])); m.interes = fmtInput(Math.round(estado.intereses)); } else m.monto = '';
      sheet.innerHTML = '<span class="handle" aria-hidden="true"></span>' + html(); enlazar();
      if (!o) sheet.querySelector('[name=monto]').focus();
    });
  }
  enlazar();
}

// ===================== Inversión =====================
const TIPOS_INV = [['fondo', 'Fondo / ETF'], ['cdt', 'CDT'], ['pension', 'Pensión voluntaria'], ['acciones', 'Acciones'], ['divisas', 'Divisas'], ['cripto', 'Cripto'], ['otra', 'Otra']];
export async function abrirInversion({ inv = null, alGuardar } = {}) {
  const t = await F.tasas();
  const i = inv ? { ...inv } : { nombre: '', tipo: 'fondo', moneda: 'USD', valor_actual: '', aporte_mensual: '', dia_aporte: '' };
  const { el, close } = openOverlay(`
    ${encabezado(inv ? 'EDITAR INVERSIÓN' : 'NUEVA INVERSIÓN')}
    <input name="nombre" value="${esc(i.nombre)}" placeholder="Ej: Fondo índice S&P 500" ${inv ? '' : 'autofocus'} style="width:100%;margin-top:16px;border:0;background:transparent;font-size:24px;letter-spacing:-0.03em;outline:none;padding:0;color:#F2F2EE">
    <div class="group mt16">
      ${campo('invest', 'Tipo', sel('tipo', TIPOS_INV, i.tipo))}
      ${campo('finanzas', 'Moneda', sel('moneda', F.MONEDAS.map(m => [m, m]), i.moneda))}
      ${campo('efectivo', 'Valor hoy', `<input name="valor_actual" inputmode="decimal" value="${fmtInput(i.valor_actual)}" placeholder="0">`)}
      ${inv ? '' : campo('ingreso', 'Lo que has puesto', `<input name="puesto" inputmode="decimal" placeholder="Igual al valor">`)}
      ${campo('repeat', 'Aporte mensual', `<input name="aporte_mensual" inputmode="decimal" value="${fmtInput(i.aporte_mensual)}" placeholder="Opcional">`)}
      ${campo('cal', 'Día del aporte', sel('dia_aporte', [['', '—'], ...Array.from({ length: 28 }, (_, k) => [k + 1, 'Día ' + (k + 1)])], i.dia_aporte))}
    </div>
    <p class="tiny faint" style="margin:10px 4px 0;line-height:1.5">Se guarda en su moneda. En pesos se calcula con la tasa del día (US$ ${t.USD.toLocaleString('es-CO')} · € ${t.EUR.toLocaleString('es-CO')}).</p>
    ${inv ? `<button class="btn glass block mt16" data-borrar style="color:var(--text-2)">${icon('trash', 16)} Eliminar inversión</button>` : ''}`);
  cerrarCon(el, close, async () => {
    const f = n => el.querySelector(`[name=${n}]`)?.value ?? '';
    if (!f('nombre').trim()) return toast('Ponle un nombre');
    const datos = { nombre: f('nombre').trim(), tipo: f('tipo'), moneda: f('moneda'), aporte_mensual: numero(f('aporte_mensual')) || null, dia_aporte: Number(f('dia_aporte')) || null };
    const valor = numero(f('valor_actual'));
    if (inv) { datos.id = inv.id; if (valor !== Number(inv.valor_actual)) datos.valor_actual = valor; }
    else datos.valor_actual = valor;
    const g = await F.guardarInversion(datos);
    if (!inv) { const puesto = numero(f('puesto')) || valor; if (puesto) await (await import('../db.js')).insert('aportes', { inversion_id: g.id, monto: puesto, tasa: F.tasaDe(t, datos.moneda), fecha: hoy() }); }
    close(); toast('Inversión guardada'); alGuardar?.(g);
  });
  el.querySelector('[data-borrar]')?.addEventListener('click', async () => {
    if (await confirmar('¿Eliminar esta inversión y sus aportes?', 'Eliminar')) { await F.borrarInversion(inv.id); toast('Inversión eliminada'); location.hash = '#/finanzas/inversiones'; }
  });
}

export async function abrirAporte({ inv, alGuardar }) {
  const t = await F.tasas();
  const tasa = F.tasaDe(t, inv.moneda);
  const { el, close } = openOverlay(`
    ${encabezado('REGISTRAR APORTE')}
    <div style="margin-top:8px;font-size:15px" class="muted">${esc(inv.nombre)}</div>
    <div class="group mt16">
      ${campo('efectivo', `Monto (${inv.moneda})`, `<input name="monto" inputmode="decimal" autofocus value="${fmtInput(inv.aporte_mensual)}" placeholder="0">`)}
      ${inv.moneda !== 'COP' ? campo('repeat', 'Tasa', `<input name="tasa" inputmode="decimal" value="${tasa}">`) : ''}
      ${campo('cal', 'Fecha', `<input type="date" name="fecha" value="${hoy()}">`)}
    </div>
    <p class="tiny faint" style="margin:10px 4px 0;line-height:1.5">El aporte se suma al valor de la inversión.</p>`, {});
  cerrarCon(el, close, async () => {
    const f = n => el.querySelector(`[name=${n}]`)?.value;
    const monto = numero(f('monto')); if (!(monto > 0)) return toast('Escribe el monto');
    await F.registrarAporte(inv, monto, inv.moneda === 'COP' ? 1 : numero(f('tasa')) || tasa, f('fecha') || hoy());
    close(); toast('Aporte registrado'); alGuardar?.();
  });
}

export async function abrirValor({ inv, alGuardar }) {
  const { el, close } = openOverlay(`
    ${encabezado('ACTUALIZAR VALOR')}
    <div style="margin-top:8px;font-size:15px" class="muted">${esc(inv.nombre)}</div>
    <div class="group mt16">${campo('invest', `Valor hoy (${inv.moneda})`, `<input name="valor" inputmode="decimal" autofocus value="${fmtInput(inv.valor_actual)}">`)}</div>
    <p class="tiny faint" style="margin:10px 4px 0;line-height:1.5">Mira el valor en la app de tu banco o plataforma y escríbelo aquí. Así se arma la gráfica.</p>`);
  cerrarCon(el, close, async () => {
    const v = numero(el.querySelector('[name=valor]').value);
    await F.registrarValor(inv.id, v); close(); toast('Valor actualizado'); alGuardar?.();
  });
}

// ===================== Meta de ahorro =====================
export async function abrirMeta({ meta = null, alGuardar } = {}) {
  const m = meta ? { ...meta } : { nombre: '', moneda: 'COP', objetivo: '', ahorrado: '', fecha_meta: '' };
  const { el, close } = openOverlay(`
    ${encabezado(meta ? 'META DE AHORRO' : 'NUEVA META DE AHORRO')}
    <input name="nombre" value="${esc(m.nombre)}" placeholder="Ej: Madrid 2027" ${meta ? '' : 'autofocus'} style="width:100%;margin-top:16px;border:0;background:transparent;font-size:24px;letter-spacing:-0.03em;outline:none;padding:0;color:#F2F2EE">
    <div class="group mt16">
      ${campo('finanzas', 'Moneda', sel('moneda', F.MONEDAS.map(x => [x, x]), m.moneda))}
      ${campo('flag', 'Meta', `<input name="objetivo" inputmode="decimal" value="${fmtInput(m.objetivo)}" placeholder="0">`)}
      ${campo('efectivo', 'Ahorrado', `<input name="ahorrado" inputmode="decimal" value="${fmtInput(m.ahorrado)}" placeholder="0">`)}
      ${meta ? campo('plus', 'Abonar ahora', `<input name="abono" inputmode="decimal" placeholder="0">`) : ''}
      ${campo('cal', 'Para cuándo', `<input type="date" name="fecha_meta" value="${m.fecha_meta || ''}">`)}
    </div>
    ${meta ? `<button class="btn glass block mt16" data-borrar style="color:var(--text-2)">${icon('trash', 16)} Eliminar meta</button>` : ''}`);
  cerrarCon(el, close, async () => {
    const f = n => el.querySelector(`[name=${n}]`)?.value ?? '';
    if (!f('nombre').trim()) return toast('Ponle un nombre');
    const objetivo = numero(f('objetivo')); if (!(objetivo > 0)) return toast('Escribe cuánto quieres ahorrar');
    await F.guardarMeta({ ...(meta ? { id: meta.id } : {}), nombre: f('nombre').trim(), moneda: f('moneda'), objetivo, ahorrado: numero(f('ahorrado')) + numero(f('abono')), fecha_meta: f('fecha_meta') || null });
    close(); toast('Meta guardada'); alGuardar?.();
  });
  el.querySelector('[data-borrar]')?.addEventListener('click', async () => {
    if (await confirmar('¿Eliminar esta meta?', 'Eliminar')) { await F.borrarMeta(meta.id); toast('Meta eliminada'); alGuardar?.(); }
  });
}

// ===================== Presupuesto por categoría =====================
export async function abrirPresupuestos({ alGuardar } = {}) {
  const cats = (await F.categorias()).filter(c => c.tipo === 'gasto');
  const { el, close } = openOverlay(`
    ${encabezado('PRESUPUESTO MENSUAL')}
    <p class="small muted" style="margin:12px 2px 0;line-height:1.5">Cuánto quieres gastar al mes en cada categoría, en pesos. Déjalo vacío si no quieres límite.</p>
    <div class="group mt16">${cats.map(c => campo(c.icono || 'otros', esc(c.nombre), `<input data-cat="${c.id}" inputmode="numeric" value="${c.presupuesto_mensual ? Number(c.presupuesto_mensual).toLocaleString('es-CO') : ''}" placeholder="Sin límite">`)).join('')}</div>
    <div class="row mt12"><input class="input" data-nueva placeholder="Nueva categoría" style="height:46px"><button class="btn glass sm" data-agregar style="height:46px">Agregar</button></div>`);
  el.querySelector('[data-agregar]').onclick = async () => {
    const n = el.querySelector('[data-nueva]').value.trim(); if (!n) return;
    await F.guardarCategoria({ nombre: n, icono: 'otros', tipo: 'gasto', orden: 50 });
    close(); abrirPresupuestos({ alGuardar }); alGuardar?.();
  };
  cerrarCon(el, close, async () => {
    for (const inp of el.querySelectorAll('[data-cat]')) {
      const v = numero(inp.value) || null;
      const c = cats.find(x => x.id === inp.dataset.cat);
      if ((Number(c.presupuesto_mensual) || null) !== v) await F.guardarCategoria({ id: c.id, presupuesto_mensual: v });
    }
    close(); toast('Presupuesto guardado'); alGuardar?.();
  });
}

export async function abrirTasas({ alGuardar } = {}) {
  const t = await F.tasas();
  const { el, close } = openOverlay(`
    ${encabezado('TASAS DE HOY')}
    <p class="small muted" style="margin:12px 2px 0;line-height:1.5">Se buscan solas cada día${t.fuente === 'auto' ? '' : ` (ahora: ${t.fuente})`}. Puedes corregirlas a mano.</p>
    <div class="group mt16">
      ${campo('finanzas', 'Pesos por 1 US$', `<input name="USD" inputmode="numeric" value="${t.USD}">`)}
      ${campo('finanzas', 'Pesos por 1 €', `<input name="EUR" inputmode="numeric" value="${t.EUR}">`)}
    </div>`, { center: false });
  cerrarCon(el, close, () => {
    F.fijarTasas(numero(el.querySelector('[name=USD]').value), numero(el.querySelector('[name=EUR]').value));
    close(); toast('Tasas guardadas'); alGuardar?.();
  });
}
export { fechaCorta, cuando };
