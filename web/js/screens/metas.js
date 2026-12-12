// Metas: por año (y largo plazo), con la palabra del año, agrupadas, y las conectadas avanzando solas.
import * as M from '../metas.js';
import { esc, icon, hoy, toast, confirmar, openOverlay } from '../util.js';
import { ACC, ORO, UP, CARD, MONO, LINEA, h1, volver, nota } from './estilo.js';
import { numero, encabezado, cerrarCon } from './fin-hojas.js';

const errorM = e => /relation|does not exist|schema cache/i.test(e?.message || '') ? 'Falta un paso en Supabase para las metas' : 'No se pudo guardar';
const TAGM = (t, c = 'rgba(255,255,255,0.7)') => `<span style="height: 24px; padding: 0 9px; border-radius: 12px; display: inline-flex; align-items: center; font-family: 'Geist Mono', monospace; font-size: 10px; letter-spacing: 0.06em; background: rgba(255,255,255,0.06); color: ${c}">${esc(t)}</span>`;
const anillo = (pct, s, r, w, color) => { const c = 2 * Math.PI * r; return `<svg width="${s}" height="${s}" viewBox="0 0 ${s} ${s}" aria-hidden="true"><circle cx="${s / 2}" cy="${s / 2}" r="${r}" fill="none" stroke="rgba(255,255,255,0.1)" stroke-width="${w}"/>${pct > 0 ? `<circle cx="${s / 2}" cy="${s / 2}" r="${r}" fill="none" stroke="${color}" stroke-width="${w}" stroke-linecap="round" stroke-dasharray="${(c * Math.min(pct, 1)).toFixed(1)} ${c.toFixed(1)}" transform="rotate(-90 ${s / 2} ${s / 2})"/>` : ''}</svg>`; };
let anioSel = null;

export async function renderMetas(el, resto, refrescar) {
  const h = hoy(), esteAnio = +h.slice(0, 4);
  if (!anioSel) anioSel = esteAnio; // por defecto el año en curso
  let ms, pal, src;
  try { ms = await M.todas(); } catch (e) { console.error(e); el.innerHTML = `<div class="screen">${h1('Metas')}${nota(errorM(e) + '. Escríbeme y lo revisamos.')}</div>`; return; }
  const anios = [...new Set([esteAnio, esteAnio + 1, ...ms.map(m => m.anio).filter(a => a !== M.LARGO)])].sort();
  const delAnio = ms.filter(m => m.anio === anioSel);
  [pal, src] = await Promise.all([anioSel === M.LARGO ? null : M.palabra(anioSel), M.fuentes(delAnio)]);
  const ps = Object.fromEntries(delAnio.map(m => [m.id, M.progreso(m, src, h)]));
  const r = M.resumen(delAnio, ps, anioSel, h);
  const re = async () => { const y = window.scrollY; await renderMetas(el, resto, refrescar); window.scrollTo(0, y); };

  const tabs = `<div style="margin-top: 16px; display: flex; gap: 6px; overflow-x: auto; scrollbar-width: none">${[...anios, M.LARGO].map(a => `<button data-anio="${a}" style="height: 32px; padding: 0 14px; flex: none; white-space: nowrap; border-radius: 16px; display: inline-flex; align-items: center; font-size: 13px; ${a === anioSel ? `background: rgba(140,154,85,0.3); border: 1px solid ${ACC}` : 'background: rgba(255,255,255,0.06); color: rgba(255,255,255,0.75); border: 1px solid transparent'}">${a === M.LARGO ? 'Largo plazo' : a}</button>`).join('')}</div>`;
  const futuro = anioSel !== M.LARGO && anioSel > esteAnio;
  const hero = delAnio.length ? `<section class="mt-hero" style="${CARD}; padding: 20px; display: flex; align-items: center; gap: 18px">
      <div style="position: relative; width: 120px; height: 120px; flex: none">${anillo(r.pct, 120, 50, 10, ORO)}<div style="position: absolute; inset: 0; display: grid; place-items: center; font-weight: 300; font-size: 32px; letter-spacing: -0.04em">${Math.round(r.pct * 100)}%</div></div>
      <div style="min-width: 0"><div style="font-size: 17px; line-height: 1.3">${anioSel === M.LARGO ? `Vas en ${Math.round(r.pct * 100)}% de tus metas de largo plazo.` : futuro ? `${r.total} ${r.total === 1 ? 'meta' : 'metas'} para ${anioSel}.` : `Vas en ${Math.round(r.pct * 100)}% de tus metas del año.`}</div>
        <div style="margin-top: 6px; font-size: 13px; color: rgba(255,255,255,0.6)">${[r.quedan !== null && !futuro && r.quedan >= 0 ? `Quedan ${r.quedan} ${r.quedan === 1 ? 'día' : 'días'} de ${anioSel}` : '', futuro ? 'Las que se conectan ya empiezan a contar desde el 1 de enero' : '', `${r.cumplidas} ${r.cumplidas === 1 ? 'meta cumplida' : 'metas cumplidas'}`].filter(Boolean).join(' · ')}</div></div>
    </section>` : `<section class="mt-hero" style="${CARD}; padding: 22px; position: relative; overflow: hidden; isolation: isolate">
      <div aria-hidden="true" style="position: absolute; z-index: -1; right: -70px; top: -70px; width: 240px; height: 240px; border-radius: 50%; background: #B8923A; opacity: 0.25; filter: blur(60px)"></div>
      <div style="${MONO}">${anioSel === M.LARGO ? 'LARGO PLAZO' : `METAS ${anioSel}`}</div>
      <div style="margin-top: 10px; font-weight: 300; font-size: 28px; letter-spacing: -0.03em; line-height: 1.15">${anioSel === M.LARGO ? '¿A dónde quieres llegar en unos años?' : `¿Qué quieres lograr en ${anioSel}?`}</div>
      <p style="margin: 10px 0 0; font-size: 14px; line-height: 1.5; color: rgba(255,255,255,0.7)">Puedes conectarlas con Gym, Hábitos, Finanzas o el Journal para que avancen solas, o actualizarlas tú.</p>
      <button data-nueva style="margin-top: 16px; width: 100%; height: 52px; border-radius: 26px; background: ${ACC}; color: #10110C; font-size: 15px; font-weight: 600">Crear mi primera meta</button></section>`;
  const palabraHtml = anioSel === M.LARGO ? '' : `<button data-palabra class="mt-pal" style="width: 100%; text-align: left; padding: 20px; border-radius: 30px; background: linear-gradient(160deg, rgba(201,162,74,0.18), rgba(201,162,74,0.04)); border: 1px solid rgba(201,162,74,0.3)">
      <div style="${MONO}; color: #D3B36A">PALABRA DEL AÑO</div>
      ${pal ? `<div style="margin-top: 8px; display: flex; align-items: baseline; justify-content: space-between; gap: 10px"><span style="font-weight: 300; font-size: 44px; letter-spacing: -0.05em; color: #D3B36A; overflow-wrap: anywhere">${esc(pal.palabra)}</span>${pal.cita ? `<span style="font-size: 13px; color: rgba(255,255,255,0.6); text-align: right">${esc(pal.cita)}</span>` : ''}</div>`
        : `<div style="margin-top: 8px; font-size: 15px; color: rgba(255,255,255,0.7)">Una palabra que guíe tu ${anioSel}. Toca para elegirla.</div>`}
    </button>`;

  const fila = (m, i) => {
    const p = ps[m.id];
    const color = p.cumplida ? UP : p.lento ? ORO : ACC;
    const tag = p.cumplida ? TAGM('CUMPLIDA', UP) : '';
    return `<button data-meta="${m.id}" style="width: 100%; text-align: left; display: block; padding: 14px 0; ${i ? LINEA : ''}">
      <div style="display: flex; align-items: center; gap: 12px"><span style="width: 40px; height: 40px; flex: none; border-radius: 13px; ${p.cumplida ? 'background: rgba(140,154,85,0.25); color: #C6D08F' : 'background: rgba(255,255,255,0.07)'}; display: grid; place-items: center">${icon(p.cumplida ? 'check' : M.icoGrupo(m.grupo), 18)}</span>
        <div style="flex: 1; min-width: 0"><div style="display: flex; align-items: center; gap: 8px; flex-wrap: wrap"><span style="font-size: 15px">${esc(m.titulo)}</span>${tag}</div><div style="font-size: 12px; color: rgba(255,255,255,0.55)">${esc(p.txt)}</div></div>
        <span style="font-size: 18px; letter-spacing: -0.02em">${Math.round(p.pct * 100)}%</span></div>
      <div style="margin-top: 10px; height: 6px; border-radius: 3px; background: rgba(255,255,255,0.08)"><div style="width: ${Math.round(p.pct * 100)}%; height: 100%; border-radius: 3px; background: ${color}"></div></div>
      ${m.fuente || p.lento ? `<div style="margin-top: 6px; font-size: 11px; color: rgba(255,255,255,0.45)">${[p.lento ? `<span style="color: #D3B36A">Para ir al día: ${Math.round(p.esperado * 100)}%</span>` : '', m.fuente ? `Se actualiza sola desde ${M.DESDE[m.fuente]}` : ''].filter(Boolean).join(' · ')}</div>` : ''}
    </button>`;
  };
  const grupos = [...M.GRUPOS.map(g => g[0]), ...new Set(delAnio.map(m => m.grupo).filter(g => g && !M.GRUPOS.some(x => x[0] === g)))];
  const bloques = grupos.map(g => { const xs = delAnio.filter(m => (m.grupo || 'Otro') === g); return xs.length ? `<div class="mt-bloque"><div style="margin-top: 22px; ${MONO}">${esc(g.toUpperCase())}</div><section style="margin-top: 10px; padding: 2px 18px; ${CARD}">${xs.map(fila).join('')}</section></div>` : ''; }).join('');

  el.innerHTML = `<div class="screen mt">
    <div style="display: flex; align-items: center; gap: 12px">${volver('#/')}${h1('Metas')}<button data-nueva aria-label="Nueva meta" style="width: 44px; height: 44px; flex: none; border-radius: 50%; background: ${ACC}; color: #0A0A08; display: grid; place-items: center">${icon('plus', 18, 2)}</button></div>
    ${tabs}
    <div class="mt-top">${hero}${palabraHtml}</div>
    <div class="mt-lista">${bloques}</div>
    ${delAnio.length ? nota('Las metas conectadas avanzan solas con lo que registras en Gym, Hábitos, Finanzas y el Journal. Las demás las actualizas tú tocándolas.') : ''}
  </div>`;
  el.querySelectorAll('[data-anio]').forEach(b => b.addEventListener('click', () => { anioSel = +b.dataset.anio; re(); }));
  el.querySelectorAll('[data-nueva]').forEach(b => b.addEventListener('click', () => abrirMeta({ anio: anioSel, alGuardar: re })));
  el.querySelector('[data-palabra]')?.addEventListener('click', () => abrirPalabra(anioSel, pal, re));
  el.querySelectorAll('[data-meta]').forEach(b => b.addEventListener('click', () => { const m = delAnio.find(x => x.id === b.dataset.meta); abrirDetalle(m, ps[m.id], re); }));
}

// ===================== Palabra del año =====================
function abrirPalabra(anio, pal, alGuardar) {
  const { el, close } = openOverlay(`${encabezado(`PALABRA ${anio}`)}
    <input name="palabra" value="${esc(pal?.palabra || '')}" placeholder="Brave, Fe, Disciplina…" autofocus autocomplete="off" style="margin-top: 22px; width: 100%; box-sizing: border-box; border: 0; background: transparent; text-align: center; font-weight: 300; font-size: 42px; letter-spacing: -0.04em; color: #D3B36A; outline: none">
    <div class="group mt16"><div class="field">${icon('journal')}<label class="lbl">Versículo o frase</label><input name="cita" value="${esc(pal?.cita || '')}" placeholder="Opcional, ej. Josué 1:9" style="text-align:right"></div></div>`);
  const sh = el.querySelector('.sheet');
  cerrarCon(sh, close, async () => {
    const p = sh.querySelector('[name=palabra]').value.trim();
    if (!p) return toast('Escribe tu palabra');
    try { await M.guardarPalabra(anio, p, sh.querySelector('[name=cita]').value.trim()); close(); toast('Palabra guardada'); alGuardar(); }
    catch (e) { console.error(e); toast(errorM(e)); }
  });
}

// ===================== Detalle =====================
function abrirDetalle(m, p, alCambiar) {
  const manual = !m.fuente;
  const fmt = n => Number(n).toLocaleString('es-CO', { maximumFractionDigits: 1 });
  const paso = Number(m.objetivo) >= 1000 ? Math.round(Number(m.objetivo) / 20 / 1000) * 1000 || 1000 : Number(m.objetivo) >= 50 ? 5 : 1;
  const { el, close } = openOverlay(`
    <div style="margin-top: 12px; display: flex; align-items: center; gap: 12px"><span style="width: 46px; height: 46px; flex: none; border-radius: 15px; background: rgba(140,154,85,0.25); color: #C6D08F; display: grid; place-items: center">${icon(M.icoGrupo(m.grupo), 20)}</span><div style="flex: 1; min-width: 0"><div style="font-size: 19px">${esc(m.titulo)}</div><div style="margin-top: 2px; font-size: 12px; color: rgba(255,255,255,0.55)">${esc([m.grupo, m.anio === M.LARGO ? 'Largo plazo' : m.anio, m.fuente ? 'desde ' + M.DESDE[m.fuente] : 'la actualizas tú'].filter(Boolean).join(' · '))}</div></div><button data-editar style="font-size: 14px; color: #D3B36A">Editar</button></div>
    <div style="margin-top: 18px; display: flex; align-items: center; gap: 16px"><div style="position: relative; width: 84px; height: 84px; flex: none">${anillo(p.pct, 84, 35, 8, p.cumplida ? UP : p.lento ? ORO : ACC)}<div style="position: absolute; inset: 0; display: grid; place-items: center; font-size: 20px">${Math.round(p.pct * 100)}%</div></div><div style="font-size: 14px; line-height: 1.5; color: rgba(255,255,255,0.75)">${esc(p.txt)}${p.cumplida ? '<br><span style="color: #A9B677">¡Cumplida! Bien hecho.</span>' : p.lento ? `<br><span style="color: #D3B36A">Va atrás: para ir al día llevarías ${Math.round(p.esperado * 100)}%. Todavía hay tiempo.</span>` : ''}</div></div>
    ${manual ? `<div style="margin-top: 20px; ${MONO}; text-align: center">CUÁNTO LLEVAS</div>
      <div style="margin-top: 8px; display: flex; align-items: center; justify-content: center; gap: 14px">
        <button data-paso="-1" aria-label="Menos" style="width: 48px; height: 48px; border-radius: 50%; background: rgba(255,255,255,0.08); font-size: 22px">−</button>
        <div style="min-width: 130px; text-align: center"><input name="v" inputmode="decimal" value="${fmt(m.actual || 0)}" style="width: 130px; border: 0; background: transparent; text-align: center; font-size: 38px; font-weight: 300; letter-spacing: -0.04em; color: #F2F2EE; outline: none"><div style="font-size: 12px; color: rgba(255,255,255,0.55)">de ${fmt(m.objetivo)}${m.unidad ? ' ' + esc(m.unidad) : ''}</div></div>
        <button data-paso="1" aria-label="Más" style="width: 48px; height: 48px; border-radius: 50%; background: ${ACC}; color: #0A0A08; font-size: 22px">+</button></div>
      <button data-listo style="margin-top: 16px; width: 100%; height: 52px; border-radius: 26px; background: ${ACC}; color: #10110C; font-size: 15px; font-weight: 600">Guardar avance</button>` : `<div style="margin-top: 16px; font-size: 12px; line-height: 1.5; color: rgba(255,255,255,0.5)">Esta meta avanza sola con lo que registras en ${M.DESDE[m.fuente]}. No tienes que hacer nada.</div>`}
    <button data-borrar style="margin-top: 12px; width: 100%; height: 44px; border-radius: 22px; background: rgba(255,255,255,0.05); font-size: 13px; color: rgba(255,255,255,0.7); display: flex; align-items: center; justify-content: center; gap: 6px">${icon('trash', 14)}Borrar meta</button>`);
  const sh = el.querySelector('.sheet');
  const inp = sh.querySelector('[name=v]');
  sh.querySelector('[data-editar]').addEventListener('click', () => { close(); abrirMeta({ m, anio: m.anio, alGuardar: alCambiar }); });
  sh.querySelectorAll('[data-paso]').forEach(b => b.addEventListener('click', () => { inp.value = fmt(Math.max(0, numero(inp.value) + Number(b.dataset.paso) * paso)); }));
  sh.querySelector('[data-listo]')?.addEventListener('click', async () => {
    try { await M.guardar({ id: m.id, actual: numero(inp.value) }); close(); toast(numero(inp.value) >= Number(m.objetivo) ? '¡Meta cumplida!' : 'Avance guardado'); alCambiar(); }
    catch (e) { console.error(e); toast(errorM(e)); }
  });
  sh.querySelector('[data-borrar]').addEventListener('click', async () => {
    if (!await confirmar(`¿Borrar la meta "${m.titulo}"?`, 'Borrar')) return;
    try { await M.borrar(m.id); close(); toast('Meta borrada'); alCambiar(); } catch (e) { console.error(e); toast(errorM(e)); }
  });
}

// ===================== Nueva / editar =====================
async function abrirMeta({ m = null, anio, alGuardar }) {
  const op = await M.opciones();
  const esteAnio = +hoy().slice(0, 4);
  const st = { titulo: m?.titulo || '', grupo: m?.grupo || 'Crecer', fuente: m?.fuente || '', fuente_ref: m?.fuente_ref || '', objetivo: m ? Number(m.objetivo) : '', actual: m ? Number(m.actual) : '', unidad: m?.unidad || '', anio: m?.anio || anio };
  const fmt = n => n === '' || n === null ? '' : Number(n).toLocaleString('es-CO', { maximumFractionDigits: 2 });
  const refSel = () => {
    const lista = st.fuente === 'gym_1rm' ? op.ejercicios.map(e => [e.id, e.nombre]) : st.fuente === 'habito' ? op.habitos.map(x => [x.id, x.nombre]) : st.fuente === 'cuenta' ? op.cuentas.map(c => [c.id, `${c.nombre} (${c.moneda})`]) : st.fuente === 'ahorro' ? op.ahorros.map(a => [a.id, a.nombre]) : st.fuente === 'viaje' ? op.viajes.map(v => [v.id, v.destino + (v.anio_meta ? ' ' + v.anio_meta : '')]) : null;
    if (!lista) return '';
    const lbl = { gym_1rm: 'Ejercicio', habito: 'Hábito', cuenta: 'Cuenta', ahorro: 'Meta de ahorro', viaje: 'Viaje' }[st.fuente];
    if (!lista.length) return `<div class="field">${icon('alerta')}<span class="lbl" style="font-size: 13px; color: rgba(255,255,255,0.6)">${{ gym_1rm: 'Aún no tienes ejercicios en Gym', habito: 'Aún no tienes hábitos', cuenta: 'Aún no tienes cuentas', ahorro: 'Aún no tienes metas de ahorro en Finanzas', viaje: 'Aún no tienes viajes' }[st.fuente]}</span></div>`;
    if (!st.fuente_ref || !lista.some(x => x[0] === st.fuente_ref)) st.fuente_ref = lista[0][0];
    return `<div class="field">${icon('flag')}<label class="lbl">${lbl}</label><select name="ref">${lista.map(([v, n]) => `<option value="${v}" ${v === st.fuente_ref ? 'selected' : ''}>${esc(n)}</option>`).join('')}</select></div>`;
  };
  const objLbl = () => ({ gym_1rm: 'Meta (kg, 1RM)', peso: 'Peso meta (kg)', entrenos: 'Entrenos en el año', habito: 'Meta (días o cantidad)', cuenta: 'Saldo meta', journal: 'Entradas en el año', lecturas: 'Libros en el año' }[st.fuente] || 'Meta');
  const html = () => `${encabezado(m ? 'EDITAR META' : 'NUEVA META', m ? 'Guardar' : 'Crear')}
    <input name="titulo" value="${esc(st.titulo)}" placeholder="Ej. Leer 12 libros" ${m ? '' : 'autofocus'} autocomplete="off" style="margin-top: 18px; width: 100%; box-sizing: border-box; border: 0; background: transparent; font-weight: 300; font-size: 28px; letter-spacing: -0.03em; color: #F2F2EE; outline: none">
    <div style="margin-top: 14px; display: flex; flex-wrap: wrap; gap: 6px">${M.GRUPOS.map(([g, ic]) => `<button type="button" data-grupo="${g}" style="height: 34px; padding: 0 12px; border-radius: 17px; display: inline-flex; align-items: center; gap: 6px; font-size: 13px; ${st.grupo === g ? `background: rgba(140,154,85,0.3); border: 1px solid ${ACC}` : 'background: rgba(255,255,255,0.06); border: 1px solid transparent; color: rgba(255,255,255,0.75)'}">${icon(ic, 14)}${g}</button>`).join('')}</div>
    <div class="group mt16">
      <div class="field">${icon('cal')}<label class="lbl">Para</label><select name="anio">${[esteAnio, esteAnio + 1, esteAnio + 2].map(a => `<option value="${a}" ${st.anio === a ? 'selected' : ''}>${a}</option>`).join('')}<option value="${M.LARGO}" ${st.anio === M.LARGO ? 'selected' : ''}>Largo plazo</option></select></div>
      <div class="field">${icon('repeat')}<label class="lbl">Cómo avanza</label><select name="fuente">${M.FUENTES.map(([v, n]) => `<option value="${v}" ${st.fuente === v ? 'selected' : ''}>${n}</option>`).join('')}</select></div>
      ${refSel()}
      ${['ahorro', 'viaje'].includes(st.fuente) ? '' : `<div class="field">${icon('meta')}<label class="lbl">${objLbl()}</label><input name="objetivo" inputmode="decimal" value="${fmt(st.objetivo)}" placeholder="0" style="text-align:right"></div>`}
      ${st.fuente === '' ? `<div class="field">${icon('pencil')}<label class="lbl">Se cuenta en</label><input name="unidad" value="${esc(st.unidad)}" placeholder="libros, módulos, km…" style="text-align:right"></div><div class="field">${icon('check')}<label class="lbl">Llevas</label><input name="actual" inputmode="decimal" value="${fmt(st.actual)}" placeholder="0" style="text-align:right"></div>` : ''}
      ${st.fuente === 'peso' ? `<div class="field">${icon('bascula')}<label class="lbl">Empezaste en (kg)</label><input name="actual" inputmode="decimal" value="${fmt(st.actual)}" placeholder="Tu primer peso anotado" style="text-align:right"></div>` : ''}
      ${st.fuente === 'habito' ? `<div class="field">${icon('pencil')}<label class="lbl">Se cuenta en</label><input name="unidad" value="${esc(st.unidad)}" placeholder="días, capítulos…" style="text-align:right"></div>` : ''}
    </div>
    ${st.fuente ? `<div style="margin: 8px 4px 0; font-size: 12px; line-height: 1.5; color: rgba(255,255,255,0.5)">${{ gym_1rm: 'Usa tu mejor serie (fuerza estimada a 1 repetición).', peso: 'Avanza con el peso que anotas en Gym.', entrenos: 'Cuenta los entrenos que terminas en el año.', habito: 'Cuenta los días cumplidos en el año; si el hábito es de cantidad, suma lo que registras (por ejemplo capítulos).', cuenta: 'Usa el saldo actual de la cuenta.', ahorro: 'Usa lo ahorrado y la meta que ya tienes en Finanzas.', journal: 'Cuenta lo que escribes en el año.', lecturas: 'Cuenta los libros que marcas como leídos en Lecturas.', viaje: 'Avanza con lo que ahorras o pagas del viaje y los pendientes que vas tachando. Se cumple cuando el viaje queda hecho.' }[st.fuente]}</div>` : ''}
    <button data-ok style="margin-top: 20px; width: 100%; height: 56px; border-radius: 28px; background: ${ACC}; color: #10110C; font-size: 16px; font-weight: 600">${m ? 'Guardar cambios' : 'Crear meta'}</button>`;
  const { el, close } = openOverlay(html());
  const sh = el.querySelector('.sheet');
  const q = n => sh.querySelector(`[name=${n}]`);
  const leer = () => {
    st.titulo = q('titulo').value.trim(); st.anio = +q('anio').value; st.fuente = q('fuente').value;
    if (q('ref')) st.fuente_ref = q('ref').value;
    if (q('objetivo')) st.objetivo = numero(q('objetivo').value) || '';
    if (q('actual')) st.actual = numero(q('actual').value) || '';
    if (q('unidad')) st.unidad = q('unidad').value.trim();
  };
  const pintar = () => { const y = sh.scrollTop; sh.innerHTML = '<span class="handle" aria-hidden="true"></span>' + html(); sh.scrollTop = y; enlazar(); };
  const enlazar = () => {
    sh.querySelectorAll('[data-grupo]').forEach(b => b.addEventListener('click', () => { leer(); st.grupo = b.dataset.grupo; pintar(); }));
    q('fuente').addEventListener('change', () => {
      leer(); st.fuente_ref = '';
      if (st.fuente === 'peso' && !st.actual) st.actual = '';
      if (st.fuente === 'habito' && !st.unidad) st.unidad = 'días';
      pintar();
    });
    q('ref')?.addEventListener('change', () => { leer(); });
    sh.querySelector('[data-cancel]').addEventListener('click', () => close());
    sh.querySelectorAll('[data-ok]').forEach(b => b.addEventListener('click', guardar));
  };
  const guardar = async () => {
    leer();
    if (!st.titulo) { toast('Ponle un nombre a la meta'); q('titulo').focus(); return; }
    const conRef = ['gym_1rm', 'habito', 'cuenta', 'ahorro', 'viaje'].includes(st.fuente);
    if (conRef && !st.fuente_ref) return toast('Elige de dónde avanza');
    if (!['ahorro', 'viaje'].includes(st.fuente) && !(st.objetivo > 0)) return toast('Escribe la meta (un número)');
    const ah = st.fuente === 'ahorro' ? op.ahorros.find(a => a.id === st.fuente_ref) : null;
    const fila = { titulo: st.titulo, grupo: st.grupo, anio: st.anio, fuente: st.fuente || null, fuente_ref: conRef ? st.fuente_ref : null, objetivo: ah ? Number(ah.objetivo) : st.fuente === 'viaje' ? 1 : st.objetivo, actual: st.fuente === '' || st.fuente === 'peso' ? (st.actual || 0) : 0, unidad: st.fuente === '' || st.fuente === 'habito' ? st.unidad || null : null };
    try { await M.guardar(m ? { id: m.id, ...fila } : fila); close(); toast(m ? 'Meta actualizada' : 'Meta creada'); alGuardar?.(); }
    catch (e) { console.error(e); toast(errorM(e)); }
  };
  enlazar();
}
