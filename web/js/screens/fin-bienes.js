// Pantalla y hoja de Bienes: lo que tienes, cuánto vale y cuánto es tuyo si tiene crédito.
import * as F from '../finanzas.js';
import * as C from '../creditos.js';
import * as B from '../bienes.js';
import { openOverlay, esc, icon, hoy, toast, confirmar, fechaCorta } from '../util.js';
import { ACC, ORO, UP, CARD, MONO, LINEA, h1, h2, volver, mas, chip, barra, stat, nota } from './estilo.js';
import { numero, fmtInput, encabezado, campo, sel, cerrarCon } from './fin-hojas.js';

const pct = v => `${Math.round(v * 100)}%`;

export async function renderBienes(el, refrescar) {
  const [lista, creditos, pagos, t] = await Promise.all([B.bienes(), C.creditos(), C.todosPagos(), F.tasas()]);
  const enCop = (v, m) => v * F.tasaDe(t, m);
  const filas = lista.map(b => ({ b, p: B.participacion(b, creditos, pagos) }));
  const total = filas.reduce((s, { b, p }) => s + enCop(p.valor, b.moneda), 0);
  const tuyo = filas.reduce((s, { b, p }) => s + enCop(p.tuyo, b.moneda), 0);
  const deuda = total - tuyo;

  const fila = ({ b, p }, k) => {
    const compra = Number(b.valor_compra) || 0;
    const cambio = compra ? (p.valor - compra) / compra : null;
    return `<button data-bien="${b.id}" style="width: 100%; text-align: left; display: block; padding: 16px 0; color: #F2F2EE; ${k ? LINEA : ''}">
      <div style="display: flex; align-items: center; gap: 12px">
        ${chip(B.iconoTipo(b), 40, 13)}
        <div style="flex: 1; min-width: 0"><div style="font-size: 15px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap">${esc(b.nombre)}</div><div style="font-size: 12px; color: rgba(255,255,255,0.55)">${esc(B.nombreTipo(b))}</div></div>
        <div style="text-align: right"><div style="font-size: 15px">${F.dinero(p.valor, b.moneda)}</div>${cambio !== null ? `<div style="font-size: 11px; color: ${cambio >= 0 ? UP : '#D3B36A'}">${cambio >= 0 ? '+' : ''}${(cambio * 100).toFixed(0)}% vs. compra</div>` : ''}</div>
      </div>
      ${p.credito ? `<div style="margin-top: 12px; display: flex; justify-content: space-between; font-size: 12px; color: rgba(255,255,255,0.6)"><span><span style="color: ${UP}">${pct(p.pct)} es tuyo</span> · ${F.dinero(p.tuyo, b.moneda)}</span><span>El banco: ${F.dinero(p.deuda, b.moneda)}</span></div>
      <div style="margin-top: 6px; display: flex; gap: 3px; height: 8px"><span style="flex: ${p.tuyo || 0.0001}; border-radius: 4px; background: ${UP}"></span><span style="flex: ${p.deuda || 0.0001}; border-radius: 4px; background: rgba(255,255,255,0.14)"></span></div>` : ''}
    </button>`;
  };

  el.innerHTML = `<div class="screen fin">
    <div style="display: flex; align-items: center; gap: 12px">${volver('#/finanzas')}${h1('Bienes')}${mas('data-nuevo', 'Agregar bien')}</div>
    ${lista.length ? `
    <section style="margin-top: 18px; padding: 22px; ${CARD}; position: relative; isolation: isolate; overflow: hidden">
      <div aria-hidden="true" style="position: absolute; z-index: -1; right: -60px; top: -60px; width: 220px; height: 220px; border-radius: 50%; background: ${ACC}; opacity: 0.25; filter: blur(60px)"></div>
      <div style="${MONO}">LO QUE VALEN TUS BIENES</div>
      <div style="margin-top: 10px; font-weight: 300; font-size: 46px; letter-spacing: -0.045em">${F.cop(total)}</div>
      <div style="margin-top: 18px; display: grid; grid-template-columns: 1fr 1fr; gap: 10px">
        ${stat('Es tuyo', F.cop(tuyo), total ? `${pct(tuyo / total)} del valor` : '', UP)}
        ${stat('Falta pagar', F.cop(deuda), deuda ? 'en créditos' : 'nada, todo es tuyo')}
      </div>
    </section>
    ${h2('Tus bienes', `<span style="font-size: 13px; color: rgba(255,255,255,0.6)">${lista.length}</span>`)}
    <section style="margin-top: 12px; padding: 0 18px; ${CARD}">${filas.map(fila).join('')}</section>
    ${nota('El valor lo pones tú: puede ser el avalúo, el valor comercial o el valor asegurado que sale en el extracto del crédito. Actualízalo una vez al año para que tu patrimonio sea real.')}`
    : `<section style="margin-top: 18px; padding: 24px 22px; ${CARD}">
      ${chip('hogar', 44, 14)}
      <div style="margin-top: 14px; font-size: 18px; letter-spacing: -0.02em">Lo que tienes también cuenta</div>
      <div style="margin-top: 6px; font-size: 14px; line-height: 1.5; color: rgba(255,255,255,0.65)">Agrega tu apartamento, carro, lote u otras cosas de valor. Suman a tu patrimonio y, si los estás pagando con un crédito, verás cuánto ya es tuyo.</div>
      <button data-nuevo2 class="btn primary block mt16">Agregar un bien</button>
    </section>`}
  </div>`;
  const nuevo = () => abrirBien({ alGuardar: refrescar });
  el.querySelector('[data-nuevo]').onclick = nuevo;
  el.querySelector('[data-nuevo2]')?.addEventListener('click', nuevo);
  el.querySelectorAll('[data-bien]').forEach(x => x.onclick = () => abrirBien({ bien: lista.find(b => b.id === x.dataset.bien), alGuardar: refrescar }));
}

export async function abrirBien({ bien = null, inicial = {}, alGuardar } = {}) {
  const creditos = (await C.creditos()).filter(c => c.sentido !== 'me_deben' && (!c.cerrado || c.id === bien?.credito_id));
  const b = bien ? { ...bien } : { tipo: 'inmueble', moneda: 'COP', fecha_compra: '', ...inicial };
  const leer = root => root.querySelectorAll('[name]').forEach(i => { b[i.name] = i.value; });
  const html = () => `
    ${encabezado(bien ? 'EDITAR BIEN' : 'NUEVO BIEN')}
    <input name="nombre" value="${esc(b.nombre || '')}" placeholder="${b.tipo === 'vehiculo' || b.tipo === 'moto' ? 'Ej: Mazda 3' : 'Ej: Apartamento'}" ${bien ? '' : 'autofocus'} style="width:100%;margin-top:16px;border:0;background:transparent;font-size:24px;letter-spacing:-0.03em;outline:none;padding:0;color:#F2F2EE">
    <div class="group mt16">
      ${campo('hogar', 'Tipo', sel('tipo', B.TIPOS.map(t => [t[0], t[1]]), b.tipo))}
      ${campo('finanzas', 'Moneda', sel('moneda', F.MONEDAS.map(m => [m, m]), b.moneda))}
      ${campo('efectivo', 'Valor hoy', `<input name="valor_actual" inputmode="decimal" value="${fmtInput(b.valor_actual)}" placeholder="0">`)}
      ${campo('ingreso', 'Lo que pagaste', `<input name="valor_compra" inputmode="decimal" value="${fmtInput(b.valor_compra)}" placeholder="Opcional">`)}
      ${campo('cal', 'Fecha de compra', `<input type="date" name="fecha_compra" value="${esc(b.fecha_compra || '')}">`)}
      ${campo('banco', 'Crédito con que lo pagas', sel('credito_id', [['', 'Ninguno'], ...creditos.map(c => [c.id, c.nombre])], b.credito_id || ''))}
    </div>
    <p class="tiny faint" style="margin:10px 4px 0;line-height:1.5">Si lo estás pagando con un crédito, elígelo: así ves cuánto del bien ya es tuyo. Para el valor de hoy puedes usar el avalúo, el valor comercial o el valor asegurado del extracto.</p>
    <div class="group mt16">${campo('note', 'Notas', `<input name="notas" value="${esc(b.notas || '')}" placeholder="Opcional">`)}</div>
    ${bien ? `<button class="btn glass block mt16" data-borrar style="color:var(--text-2)">${icon('trash', 16)} Eliminar</button>` : ''}`;
  const { el, close } = openOverlay(html());
  const sheet = el.querySelector('.sheet');
  const guardar = async () => {
    leer(sheet);
    if (!String(b.nombre || '').trim()) return toast('Ponle un nombre');
    const valor = numero(b.valor_actual);
    if (!(valor > 0)) return toast('Escribe cuánto vale hoy');
    const datos = { ...(bien ? { id: bien.id } : {}), nombre: b.nombre.trim(), tipo: b.tipo, moneda: b.moneda, valor_actual: valor, valor_compra: numero(b.valor_compra) || null, fecha_compra: b.fecha_compra || null, credito_id: b.credito_id || null, notas: (b.notas || '').trim() || null };
    try { await B.guardarBien(datos); close(); toast('Bien guardado'); alGuardar?.(); }
    catch (e) { console.error(e); toast(/bienes|relation|schema cache/i.test(e.message || '') ? 'Falta un paso en Supabase para los bienes' : 'No se pudo guardar'); }
  };
  function enlazar() {
    cerrarCon(sheet, close, guardar);
    sheet.querySelector('[name=tipo]').onchange = () => { leer(sheet); sheet.innerHTML = '<span class="handle" aria-hidden="true"></span>' + html(); enlazar(); };
    sheet.querySelector('[data-borrar]')?.addEventListener('click', async () => {
      if (await confirmar('¿Eliminar este bien? Su crédito no se borra.', 'Eliminar')) { await B.borrarBien(bien.id); close(); toast('Eliminado'); alGuardar?.(); }
    });
  }
  enlazar();
}
