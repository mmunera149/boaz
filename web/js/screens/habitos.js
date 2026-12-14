// Hábitos: hoy (por momentos del día), el mes con su mapa de calor, y la hoja para crear o editar. Igual a los diseños.
import * as H from '../habitos.js';
import * as T from '../tareas.js';
import { esc, icon, hoy, toast, confirmar, openOverlay, parseISO, addDays, DIAS } from '../util.js';
import { LOCALE } from '../config.js';
import { ACC, ORO, UP, CARD, MONO, LINEA, h1, volver, nota } from './estilo.js';
import { numero, encabezado, cerrarCon } from './fin-hojas.js';

const ruta = (...p) => `#/habitos${p.length ? '/' + p.join('/') : ''}`;
const redondo = (attr, ic, label, acento = false) => `<${attr.startsWith('href') ? 'a' : 'button'} ${attr} aria-label="${label}" style="width: 44px; height: 44px; flex: none; border-radius: 50%; ${acento ? `background: ${ACC}; color: #0A0A08` : 'background: rgba(255,255,255,0.08); border: 1px solid rgba(255,255,255,0.14); color: #F2F2EE'}; display: grid; place-items: center">${icon(ic, 18, acento ? 2 : 1.7)}</${attr.startsWith('href') ? 'a' : 'button'}>`;
const anillo = (pct, s, r, w, color = ACC, relleno = 'none') => { const c = 2 * Math.PI * r; return `<svg width="${s}" height="${s}" viewBox="0 0 ${s} ${s}" aria-hidden="true"><circle cx="${s / 2}" cy="${s / 2}" r="${r}" fill="none" stroke="rgba(255,255,255,0.1)" stroke-width="${w}"/>${pct > 0 ? `<circle cx="${s / 2}" cy="${s / 2}" r="${r}" fill="${relleno}" stroke="${color}" stroke-width="${w}" stroke-linecap="round" stroke-dasharray="${(c * Math.min(pct, 1)).toFixed(1)} ${c.toFixed(1)}" transform="rotate(-90 ${s / 2} ${s / 2})"/>` : ''}</svg>`; };
const mesTitulo = m => parseISO(`${m}-01`).toLocaleDateString(LOCALE, { month: 'long' }).replace(/^./, c => c.toUpperCase());
const errorHab = e => /relation|does not exist|schema cache/i.test(e?.message || '') ? 'Falta un paso en Supabase para los hábitos' : 'No se pudo guardar';

export async function renderHabitos(el, resto, refrescar) {
  H.olvidar();
  let d;
  try { d = await H.todo(); } catch (e) { console.error(e); el.innerHTML = `<div class="screen">${h1('Hábitos')}${nota(errorHab(e) + '. Escríbeme y lo revisamos.')}</div>`; return; }
  if (resto[0] === 'mes') return renderMes(el, d, resto[1] || hoy().slice(0, 7), refrescar);
  const f = resto[0] === 'dia' && /^\d{4}-\d{2}-\d{2}$/.test(resto[1] || '') && resto[1] < hoy() ? resto[1] : hoy();
  return renderHoy(el, d, f, refrescar);
}

// ===================== Hoy =====================
function renderHoy(el, d, f, refrescar) {
  const h = hoy(), esHoy = f === h;
  const re = async () => { const y = window.scrollY; await renderHabitos(el, esHoy ? [] : ['dia', f], refrescar); window.scrollTo(0, y); };
  const fechaTxt = parseISO(f).toLocaleDateString(LOCALE, { weekday: 'long', day: 'numeric', month: 'long' }).replace(/^./, c => c.toUpperCase());
  const av = H.avanceDia(d, f);
  const sem = H.semana(d, f);
  const mejor = H.mejorRacha(d, f);
  const nav = `<div style="margin-top: 8px; display: flex; align-items: center; gap: 6px; font-size: 14px; color: rgba(255,255,255,0.65)">
      <a href="${ruta('dia', addDays(f, -1))}" aria-label="Día anterior" style="width: 28px; height: 28px; margin-left: -6px; border-radius: 50%; display: grid; place-items: center; color: rgba(255,255,255,0.65)">${icon('back', 15)}</a>
      <span>${esHoy ? fechaTxt : `${fechaTxt}`}</span>
      ${esHoy ? '' : `<a href="${addDays(f, 1) >= h ? ruta() : ruta('dia', addDays(f, 1))}" aria-label="Día siguiente" style="width: 28px; height: 28px; border-radius: 50%; display: grid; place-items: center; color: rgba(255,255,255,0.65)">${icon('next', 15)}</a><a href="${ruta()}" style="margin-left: 4px; font-size: 13px; color: #D3B36A">Volver a hoy</a>`}
    </div>`;

  if (!d.habitos.length) {
    el.innerHTML = `<div class="screen hab">
      <div style="display: flex; align-items: center; gap: 8px">${h1('Hábitos')}${redondo('data-nuevo', 'plus', 'Nuevo hábito', true)}</div>
      <section style="margin-top: 16px; ${CARD}; padding: 22px; position: relative; overflow: hidden; isolation: isolate">
        <div aria-hidden="true" style="position: absolute; z-index: -1; left: -40px; top: -40px; width: 220px; height: 220px; border-radius: 50%; background: ${ACC}; opacity: 0.25; filter: blur(60px)"></div>
        <div style="${MONO}">EMPIEZA AQUÍ</div>
        <div style="margin-top: 10px; font-weight: 300; font-size: 30px; letter-spacing: -0.04em; line-height: 1.1">Elige tus hábitos</div>
        <p style="margin: 10px 0 0; font-size: 14px; line-height: 1.5; color: rgba(255,255,255,0.7)">Toca los que quieras para empezar. Después puedes cambiarles la meta, los días y la hora del recordatorio.</p>
        <div style="margin-top: 14px">${H.SUGERIDOS.map((s, i) => `<button data-sug="${i}" aria-pressed="false" style="width: 100%; display: flex; align-items: center; gap: 12px; padding: 11px 0; ${i ? LINEA : ''} text-align: left"><span style="width: 38px; height: 38px; flex: none; border-radius: 12px; background: rgba(255,255,255,0.07); display: grid; place-items: center">${icon(s.icono, 18)}</span><span style="flex: 1; min-width: 0"><span style="display: block; font-size: 15px">${esc(s.nombre)}</span><span style="font-size: 12px; color: rgba(255,255,255,0.55)">${[H.MOMENTOS.find(m => m[0] === s.momento)[1], H.metaTxt(s), s.automatico ? 'se marca solo con el Gym' : ''].filter(Boolean).join(' · ')}</span></span><span data-check style="width: 30px; height: 30px; flex: none; border-radius: 50%; border: 1.5px solid rgba(255,255,255,0.3); display: grid; place-items: center"></span></button>`).join('')}</div>
        <button data-crear-sug style="margin-top: 16px; width: 100%; height: 54px; border-radius: 27px; background: ${ACC}; color: #10110C; font-size: 16px; font-weight: 600" disabled>Elige al menos uno</button>
        <button data-nuevo style="margin-top: 10px; width: 100%; height: 46px; border-radius: 23px; background: rgba(255,255,255,0.07); font-size: 14px">Crear uno a mi manera</button>
      </section></div>`;
    const elegidos = new Set();
    const btn = el.querySelector('[data-crear-sug]');
    el.querySelectorAll('[data-sug]').forEach(b => b.addEventListener('click', () => {
      const i = +b.dataset.sug; elegidos.has(i) ? elegidos.delete(i) : elegidos.add(i);
      const on = elegidos.has(i); b.setAttribute('aria-pressed', on);
      b.querySelector('[data-check]').style.cssText += on ? `; background: ${ACC}; border-color: ${ACC}; color: #0A0A08` : '; background: none; border-color: rgba(255,255,255,0.3)';
      b.querySelector('[data-check]').innerHTML = on ? icon('check', 15, 2.4) : '';
      btn.disabled = !elegidos.size; btn.textContent = elegidos.size ? `Empezar con ${elegidos.size} ${elegidos.size === 1 ? 'hábito' : 'hábitos'}` : 'Elige al menos uno';
    }));
    btn.addEventListener('click', async () => {
      btn.disabled = true;
      try { let o = 0; for (const i of [...elegidos].sort()) await H.guardar({ dias: [1, 2, 3, 4, 5, 6, 7], ...H.SUGERIDOS[i], activo: true, orden: o++ }); toast('Listo, a construir hábitos'); re(); }
      catch (e) { console.error(e); toast(errorHab(e)); btn.disabled = false; }
    });
    el.querySelectorAll('[data-nuevo]').forEach(b => b.addEventListener('click', () => abrirHabito({ d, alGuardar: re })));
    return;
  }

  const faltan = av.total - av.hechos;
  const hero = `<section class="hab-hero" style="${CARD}; padding: 20px; display: flex; align-items: center; gap: 18px; position: relative; isolation: isolate; overflow: hidden">
      <div aria-hidden="true" style="position: absolute; z-index: -1; left: -40px; top: -40px; width: 200px; height: 200px; border-radius: 50%; background: ${ACC}; opacity: 0.25; filter: blur(50px)"></div>
      <div style="position: relative; width: 130px; height: 130px; flex: none">${anillo(av.total ? av.hechos / av.total : 0, 130, 54, 10)}<div style="position: absolute; inset: 0; display: flex; flex-direction: column; align-items: center; justify-content: center"><span style="font-weight: 300; font-size: 36px; letter-spacing: -0.04em; line-height: 1">${av.hechos}<span style="font-size: 18px; color: rgba(255,255,255,0.55)">/${av.total}</span></span><span style="margin-top: 2px; font-family: 'Geist Mono', monospace; font-size: 10px; color: rgba(255,255,255,0.6)">${esHoy ? 'HOY' : DIAS[(parseISO(f).getDay() + 6) % 7] + ' ' + parseISO(f).getDate()}</span></div></div>
      <div style="flex: 1; min-width: 0">
        <div style="font-size: 17px; line-height: 1.3">${!av.total ? (esHoy ? 'Hoy no te toca ningún hábito. Descansa.' : 'Ese día no tocaba ningún hábito.') : !faltan ? (esHoy ? 'Día completo. Bien hecho.' : 'Fue un día completo.') : esHoy ? `Te ${faltan === 1 ? 'falta 1' : `faltan ${faltan}`} para un día completo.` : `${faltan === 1 ? 'Faltó 1' : `Faltaron ${faltan}`} ese día.`}</div>
        ${mejor ? `<div style="margin-top: 8px; font-size: 13px; color: rgba(255,255,255,0.6)">Mejor racha actual: <span style="color: #D3B36A">${esc(corto(mejor.x.nombre))} · ${mejor.r.n} ${mejor.r.unidad}</span></div>` : ''}
      </div>
    </section>`;
  const semana = `<section class="hab-sem" style="${CARD}; padding: 16px 18px">
      <div style="display: flex; justify-content: space-between"><span style="${MONO}">ESTA SEMANA</span>${sem.pct !== null ? `<span style="font-size: 12px; color: rgba(255,255,255,0.6)">${sem.pct}% cumplido</span>` : ''}</div>
      <div style="margin-top: 12px; display: flex; justify-content: space-between">${sem.dias.map((x, i) => `<${x.futuro ? 'span' : `a href="${x.f === h ? ruta() : ruta('dia', x.f)}"`} aria-label="${x.f}" style="display: flex; flex-direction: column; align-items: center; gap: 6px; color: inherit"><span style="font-family: 'Geist Mono', monospace; font-size: 10px; color: ${x.f === f ? '#D3B36A' : 'rgba(255,255,255,0.55)'}">${DIAS[i]}</span>${x.futuro || !x.total ? `<span style="width: 30px; height: 30px; box-sizing: border-box; border-radius: 50%; border: 1.5px dashed rgba(255,255,255,0.2)"></span>` : anillo(x.parcial, 30, 12, 3, x.f === f && x.hechos < x.total ? ORO : ACC, x.hechos === x.total ? 'rgba(140,154,85,0.35)' : 'none')}</${x.futuro ? 'span' : 'a'}>`).join('')}</div>
    </section>`;

  const fila = (x, i) => {
    const v = H.valor(d, x, f), ok = H.hecho(d, x, f), r = H.racha(d, x, f);
    const det = [];
    if (r.n) det.push(`<span style="display: inline-flex; align-items: center; gap: 3px; color: ${r.n >= 7 || (!H.diario(x) && r.n >= 2) ? '#D3B36A' : 'rgba(255,255,255,0.6)'}">${icon('llama', 13)}${r.n} ${r.unidad}</span>`);
    if (x.automatico === 'gym') det.push(`<span style="font-family: 'Geist Mono', monospace; font-size: 10px; letter-spacing: .06em; color: ${UP}">SE MARCA SOLO</span>`);
    else if (x.tipo !== 'si_no') det.push(`<span>${esc(H.metaTxt(x, v))}</span>`);
    if (!ok && x.recordatorio) det.push(`<span>Recordatorio ${x.recordatorio.slice(0, 5)}</span>`);
    const boton = ok
      ? `<button data-toggle="${x.id}" aria-label="${x.tipo === 'si_no' ? 'Desmarcar' : 'Quitar el último de'} ${esc(x.nombre)}" style="width: 40px; height: 40px; flex: none; border-radius: 50%; background: ${ACC}; color: #0A0A08; display: grid; place-items: center">${icon('check', 18, 2.2)}</button>`
      : x.tipo === 'si_no'
        ? `<button data-toggle="${x.id}" aria-label="Marcar ${esc(x.nombre)}" style="width: 40px; height: 40px; flex: none; box-sizing: border-box; border-radius: 50%; border: 1.5px solid rgba(255,255,255,0.3)"></button>`
        : `<button data-sumar="${x.id}" aria-label="Sumar a ${esc(x.nombre)}" style="position: relative; width: 40px; height: 40px; flex: none">${anillo(H.parte(d, x, f), 40, 17, 3)}<span style="position: absolute; inset: 0; display: grid; place-items: center; font-size: 15px">+</span></button>`;
    return `<div style="display: flex; align-items: center; gap: 12px; padding: 13px 0; ${i ? LINEA : ''}">
      <button data-ver="${x.id}" style="flex: 1; min-width: 0; display: flex; align-items: center; gap: 12px; text-align: left">
        <span style="width: 42px; height: 42px; flex: none; border-radius: 14px; ${ok ? 'background: rgba(140,154,85,0.25); color: #C6D08F' : 'background: rgba(255,255,255,0.07)'}; display: grid; place-items: center">${icon(x.icono || 'habito', 19)}</span>
        <span style="flex: 1; min-width: 0"><span style="display: block; font-size: 16px; ${ok ? 'color: rgba(255,255,255,0.55)' : ''}; white-space: nowrap; overflow: hidden; text-overflow: ellipsis">${esc(x.nombre)}</span>${det.length ? `<span style="margin-top: 3px; display: flex; flex-wrap: wrap; gap: 4px 10px; align-items: center; font-size: 12px; color: rgba(255,255,255,0.55)">${det.join('')}</span>` : ''}</span>
      </button>${boton}</div>`;
  };
  const hoyXs = H.delDia(d, f);
  const bloques = H.MOMENTOS.map(([k, nombre, ic]) => {
    const xs = hoyXs.filter(x => (x.momento || 'dia') === k);
    if (!xs.length) return '';
    return `<div class="hab-bloque"><div style="margin-top: 26px; display: flex; justify-content: space-between; align-items: baseline"><h2 style="margin: 0; display: flex; align-items: center; gap: 8px; font-weight: 400; font-size: 20px; letter-spacing: -0.02em"><span style="color: rgba(255,255,255,0.6)">${icon(ic, 18)}</span>${nombre}</h2><span style="font-size: 13px; color: rgba(255,255,255,0.6)">${xs.filter(x => H.hecho(d, x, f)).length} de ${xs.length}</span></div>
      <section style="margin-top: 12px; padding: 2px 18px; ${CARD}">${xs.map(fila).join('')}</section></div>`;
  }).join('');
  const noTocan = d.activos.filter(x => !hoyXs.includes(x));
  const pausados = d.habitos.filter(x => !x.activo);
  const otros = noTocan.length || pausados.length ? `<div style="margin-top: 22px; display: flex; flex-wrap: wrap; gap: 8px; align-items: center"><span style="${MONO}">${esHoy ? 'HOY NO TOCAN' : 'NO TOCABAN'}</span>${[...noTocan, ...pausados].map(x => `<button data-ver="${x.id}" style="height: 32px; padding: 0 12px; border-radius: 16px; background: rgba(255,255,255,0.05); display: inline-flex; align-items: center; gap: 6px; font-size: 12px; color: rgba(255,255,255,0.7)">${icon(x.icono || 'habito', 14)}${esc(x.nombre)}${x.activo ? '' : ' · en pausa'}</button>`).join('')}</div>` : '';
  const hayGym = d.activos.some(x => x.automatico === 'gym');

  el.innerHTML = `<div class="screen hab">
    <div style="display: flex; align-items: center; gap: 8px">${h1('Hábitos')}${redondo(`href="${ruta('mes', f.slice(0, 7))}"`, 'cal', 'Ver el mes')}${redondo('data-nuevo', 'plus', 'Nuevo hábito', true)}</div>
    ${nav}
    <div class="hab-top">${hero}${semana}</div>
    <div class="hab-momentos">${bloques || ''}</div>
    ${otros}
    ${nota(`${hayGym ? 'El hábito del Gym se marca solo cuando terminas un entreno. ' : ''}Si un día fallas, la racha no se pierde: tienes 1 día de gracia por semana.${esHoy ? ' ¿Se te pasó marcar algo? Toca la flecha junto a la fecha para ir a ayer.' : ''}`)}
  </div>`;

  const porId = id => d.habitos.find(x => x.id === id);
  const ocupado = new Set();
  const poner = async (x, v, b) => {
    if (ocupado.has(x.id)) return; ocupado.add(x.id);
    if (b) b.style.opacity = '0.5';
    try { await H.poner(d, x, f, v); if (v >= H.meta(x) && navigator.vibrate) navigator.vibrate(12); await re(); }
    catch (e) { console.error(e); toast(errorHab(e)); if (b) b.style.opacity = ''; }
    finally { ocupado.delete(x.id); }
  };
  el.querySelectorAll('[data-toggle]').forEach(b => b.addEventListener('click', () => {
    const x = porId(b.dataset.toggle);
    const ok = H.hecho(d, x, f);
    // Sí/no: se desmarca del todo. De cantidad (vasos, minutos…): solo quita el último paso
    if (!ok) poner(x, H.meta(x), b);
    else poner(x, x.tipo === 'si_no' ? 0 : Math.max(0, Math.min(H.valor(d, x, f), H.meta(x)) - H.paso(x)), b);
  }));
  el.querySelectorAll('[data-sumar]').forEach(b => b.addEventListener('click', () => {
    const x = porId(b.dataset.sumar);
    poner(x, Math.min(H.meta(x), H.valor(d, x, f) + H.paso(x)), b);
  }));
  el.querySelectorAll('[data-ver]').forEach(b => b.addEventListener('click', () => abrirDetalle(d, porId(b.dataset.ver), f, re)));
  el.querySelector('[data-nuevo]').addEventListener('click', () => abrirHabito({ d, alGuardar: re }));
}
const corto = n => n.replace(/^(Leer|Tomar|Practicar|Caminar) (la |el )?/i, '').replace(/^./, c => c.toUpperCase());

// ===================== Detalle de un hábito =====================
function abrirDetalle(d, x, f, alCambiar) {
  const h = hoy(), m = f.slice(0, 7);
  const r = H.racha(d, x, f), hm = H.habitoMes(d, x, m, h);
  const v = H.valor(d, x, f);
  const ini = `${m}-01`, fin = H.finDeMes(m);
  const celdas = []; for (let g = ini; g <= fin; g = addDays(g, 1)) celdas.push(g);
  const tira = `<div style="margin-top: 10px; display: grid; grid-template-columns: repeat(${celdas.length}, 1fr); gap: 2px">${celdas.map(g => `<span style="height: 10px; border-radius: 2px; background: ${colorCelda(d, x, g, h, hm.pct)}"></span>`).join('')}</div>`;
  const cuandoTxt = f === h ? 'HOY' : parseISO(f).toLocaleDateString(LOCALE, { weekday: 'short', day: 'numeric', month: 'short' }).toUpperCase();
  const control = !x.activo ? '' : x.tipo === 'si_no'
    ? `<button data-marcar style="margin-top: 18px; width: 100%; height: 52px; border-radius: 26px; ${H.hecho(d, x, f) ? 'background: rgba(255,255,255,0.07)' : `background: ${ACC}; color: #10110C; font-weight: 600`}; font-size: 15px">${H.hecho(d, x, f) ? 'Desmarcar' : 'Marcar como hecho'}</button>`
    : `<div style="margin-top: 18px; ${MONO}; text-align: center">${cuandoTxt}</div>
       <div style="margin-top: 8px; display: flex; align-items: center; justify-content: center; gap: 14px">
         <button data-paso="-1" aria-label="Menos" style="width: 48px; height: 48px; border-radius: 50%; background: rgba(255,255,255,0.08); font-size: 22px">−</button>
         <div style="min-width: 120px; text-align: center"><input name="v" inputmode="decimal" value="${v ? v.toLocaleString('es-CO') : ''}" placeholder="0" style="width: 100px; border: 0; background: transparent; text-align: center; font-size: 40px; font-weight: 300; letter-spacing: -0.04em; color: #F2F2EE; outline: none"><div style="font-size: 12px; color: rgba(255,255,255,0.55)">de ${esc(H.metaTxt(x))}</div></div>
         <button data-paso="1" aria-label="Más" style="width: 48px; height: 48px; border-radius: 50%; background: ${ACC}; color: #0A0A08; font-size: 22px">+</button>
       </div>
       <button data-listo style="margin-top: 16px; width: 100%; height: 52px; border-radius: 26px; background: ${ACC}; color: #10110C; font-size: 15px; font-weight: 600">Guardar</button>`;
  const { el, close } = openOverlay(`
    <div style="margin-top: 12px; display: flex; align-items: center; gap: 12px"><span style="width: 46px; height: 46px; flex: none; border-radius: 15px; background: rgba(140,154,85,0.25); color: #C6D08F; display: grid; place-items: center">${icon(x.icono || 'habito', 20)}</span><div style="flex: 1; min-width: 0"><div style="font-size: 19px">${esc(x.nombre)}</div><div style="margin-top: 2px; font-size: 12px; color: rgba(255,255,255,0.55)">${[H.metaTxt(x), diasTxt(x.dias), H.MOMENTOS.find(k => k[0] === (x.momento || 'dia'))[1], x.recordatorio ? x.recordatorio.slice(0, 5) : ''].filter(Boolean).join(' · ')}</div></div><button data-editar style="font-size: 14px; color: #D3B36A">Editar</button></div>
    <div style="margin-top: 16px; display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px">
      <div style="padding: 12px 14px; border-radius: 18px; background: rgba(255,255,255,0.05)"><div style="font-size: 11px; color: rgba(255,255,255,0.65)">Racha</div><div style="margin-top: 4px; font-size: 22px; color: ${r.n ? '#D3B36A' : '#F2F2EE'}">${r.n} <span style="font-size: 13px; color: rgba(255,255,255,0.55)">${r.unidad}</span></div></div>
      <div style="padding: 12px 14px; border-radius: 18px; background: rgba(255,255,255,0.05)"><div style="font-size: 11px; color: rgba(255,255,255,0.65)">${esc(mesTitulo(m))}</div><div style="margin-top: 4px; font-size: 22px; color: ${hm.pct !== null && hm.pct < 60 ? '#D3B36A' : '#F2F2EE'}">${esc(hm.txt)}</div></div>
    </div>
    ${tira}
    ${x.automatico === 'gym' ? `<div style="margin-top: 12px; font-size: 12px; color: ${UP}">Se marca solo cuando terminas un entreno en el Gym. También puedes marcarlo tú si entrenaste por fuera.</div>` : ''}
    ${x.activo ? control : `<div style="margin-top: 18px; font-size: 13px; color: rgba(255,255,255,0.6)">Este hábito está en pausa. No cuenta en tus días ni en tus rachas.</div>`}
    <div style="margin-top: 14px; display: flex; gap: 8px">
      <button data-pausa style="flex: 1; height: 44px; border-radius: 22px; background: rgba(255,255,255,0.05); font-size: 13px; display: flex; align-items: center; justify-content: center; gap: 6px">${icon(x.activo ? 'pausa' : 'play', 14)}${x.activo ? 'Pausar' : 'Reanudar'}</button>
      <button data-borrar style="flex: 1; height: 44px; border-radius: 22px; background: rgba(255,255,255,0.05); font-size: 13px; color: rgba(255,255,255,0.7); display: flex; align-items: center; justify-content: center; gap: 6px">${icon('trash', 14)}Borrar</button>
    </div>`);
  const sheet = el.querySelector('.sheet');
  const fin2 = async (fn, msg) => { try { await fn(); close(); if (msg) toast(msg); alCambiar(); } catch (e) { console.error(e); toast(errorHab(e)); } };
  sheet.querySelector('[data-editar]').addEventListener('click', () => { close(); abrirHabito({ d, x, alGuardar: alCambiar }); });
  sheet.querySelector('[data-marcar]')?.addEventListener('click', () => fin2(() => H.poner(d, x, f, H.hecho(d, x, f) ? 0 : 1)));
  const inp = sheet.querySelector('[name=v]');
  sheet.querySelectorAll('[data-paso]').forEach(b => b.addEventListener('click', () => { const n = Math.max(0, numero(inp.value) + Number(b.dataset.paso) * H.paso(x)); inp.value = n ? n.toLocaleString('es-CO') : ''; }));
  sheet.querySelector('[data-listo]')?.addEventListener('click', () => fin2(() => H.poner(d, x, f, numero(inp.value))));
  sheet.querySelector('[data-pausa]').addEventListener('click', () => fin2(() => H.guardar({ id: x.id, activo: !x.activo }), x.activo ? 'Hábito en pausa' : 'Hábito activo otra vez'));
  sheet.querySelector('[data-borrar]').addEventListener('click', async () => {
    if (!await confirmar(`¿Borrar "${x.nombre}" y todo su historial? Si solo quieres dejarlo un tiempo, mejor ponlo en pausa.`, 'Borrar')) return;
    fin2(() => H.borrar(x.id), 'Hábito borrado');
  });
}
const diasTxt = ds => { ds = ds || [1, 2, 3, 4, 5, 6, 7]; if (ds.length === 7) return 'todos los días'; if (ds.join() === '1,2,3,4,5') return 'entre semana'; return ds.map(n => DIAS[n - 1]).join(' '); };
function colorCelda(d, x, g, h, pctMes) {
  if (g > h || !H.toca(x, g)) return 'rgba(255,255,255,0.04)';
  const p = H.parte(d, x, g);
  const base = pctMes !== null && pctMes < 60 ? '201,162,74' : '140,154,85';
  if (p >= 1) return `rgb(${base})`;
  if (p > 0) return `rgba(${base},${(0.35 + p * 0.4).toFixed(2)})`;
  return 'rgba(255,255,255,0.1)';
}

// ===================== Nuevo / editar =====================
async function abrirHabito({ d, x = null, alGuardar }) {
  let areas = [];
  try { areas = await T.areas(); } catch { }
  const st = {
    nombre: x?.nombre || '', icono: x?.icono || 'habito', tipo: x?.tipo || 'si_no', meta: Number(x?.meta) || 1, unidad: x?.unidad || '',
    dias: [...(x?.dias || [1, 2, 3, 4, 5, 6, 7])], momento: x?.momento || 'manana', recordatorio: x?.recordatorio ? x.recordatorio.slice(0, 5) : '',
    area_id: x?.area_id || '', automatico: x?.automatico || null,
  };
  let masIconos = !H.ICONOS.slice(0, 7).includes(st.icono) && st.icono !== 'habito';
  const metaLabel = () => st.tipo === 'tiempo' ? `${st.meta.toLocaleString('es-CO')} min` : `${st.meta.toLocaleString('es-CO')}${st.unidad ? ' ' + esc(st.unidad) : ''}`;
  const html = () => `${encabezado(x ? 'EDITAR HÁBITO' : 'NUEVO HÁBITO', x ? 'Guardar' : 'Crear')}
    <input name="nombre" value="${esc(st.nombre)}" placeholder="Nombre del hábito" ${x ? '' : 'autofocus'} autocomplete="off" style="margin-top: 18px; width: 100%; box-sizing: border-box; border: 0; background: transparent; font-weight: 300; font-size: 30px; letter-spacing: -0.03em; color: #F2F2EE; outline: none">
    <div style="margin-top: 14px; display: grid; grid-template-columns: repeat(8, minmax(0, 42px)); justify-content: space-between; gap: 8px 4px">${(masIconos ? H.ICONOS : H.ICONOS.slice(0, 7)).map(k => `<button type="button" data-icono="${k}" aria-label="${k}" aria-pressed="${st.icono === k}" style="aspect-ratio: 1; border-radius: 14px; display: grid; place-items: center; ${st.icono === k ? `background: rgba(140,154,85,0.3); border: 1px solid ${ACC}; color: #C6D08F` : 'background: rgba(255,255,255,0.06); border: 1px solid transparent'}">${icon(k, 19)}</button>`).join('')}${masIconos ? '' : `<button type="button" data-mas-iconos aria-label="Más íconos" style="aspect-ratio: 1; border-radius: 14px; background: rgba(255,255,255,0.06); display: grid; place-items: center">${icon('otros', 19)}</button>`}</div>
    <div style="margin-top: 20px; ${MONO}">CÓMO SE CUENTA</div>
    <div class="seg" style="margin-top: 8px">${H.TIPOS.map(([k, n]) => `<button type="button" data-tipo="${k}" class="${st.tipo === k ? 'on' : ''}">${n}</button>`).join('')}</div>
    ${st.tipo === 'si_no' ? '' : `<div style="margin-top: 12px; display: flex; align-items: center; gap: 10px; padding: 10px 14px; border-radius: 18px; background: rgba(255,255,255,0.05)"><span style="flex: 1; font-size: 14px">Meta por día</span><button type="button" data-meta="-1" aria-label="Menos" style="width: 34px; height: 34px; border-radius: 50%; background: rgba(255,255,255,0.08)">−</button><span style="min-width: 86px; text-align: center; font-size: 15px">${metaLabel()}</span><button type="button" data-meta="1" aria-label="Más" style="width: 34px; height: 34px; border-radius: 50%; background: rgba(255,255,255,0.08)">+</button></div>
      ${st.tipo === 'cantidad' ? `<div class="group mt8"><div class="field">${icon('pencil')}<label class="lbl">Se cuenta en</label><input name="unidad" value="${esc(st.unidad)}" placeholder="vasos, páginas, capítulos…" style="text-align:right"></div><div class="field">${icon('note')}<label class="lbl">Meta exacta</label><input name="meta" inputmode="decimal" value="${st.meta.toLocaleString('es-CO')}" style="text-align:right"></div></div>` : ''}`}
    <div style="margin-top: 20px; ${MONO}">QUÉ DÍAS</div>
    <div style="margin-top: 8px; display: flex; justify-content: space-between; gap: 6px">${DIAS.map((l, i) => `<button type="button" data-dia="${i + 1}" aria-pressed="${st.dias.includes(i + 1)}" style="flex: 1; max-width: 44px; height: 44px; border-radius: 50%; font-size: 14px; ${st.dias.includes(i + 1) ? `background: ${ACC}; color: #0A0A08; font-weight: 600` : 'background: rgba(255,255,255,0.06); color: rgba(255,255,255,0.7)'}">${l}</button>`).join('')}</div>
    <div class="group mt16">
      <div class="field">${icon('sun')}<label class="lbl">Momento</label><select name="momento">${H.MOMENTOS.map(([k, n]) => `<option value="${k}" ${st.momento === k ? 'selected' : ''}>${n}</option>`).join('')}</select></div>
      <div class="field">${icon('clock')}<label class="lbl">Recordatorio</label><input name="recordatorio" type="time" value="${st.recordatorio}"></div>
      <div class="field">${icon('flag')}<label class="lbl">Área</label><select name="area_id"><option value="">Ninguna</option>${areas.map(a => `<option value="${a.id}" ${st.area_id === a.id ? 'selected' : ''}>${esc(a.nombre)}</option>`).join('')}</select></div>
      <label class="field" style="cursor: pointer">${icon('gym')}<span class="lbl">Se marca solo con el Gym</span><input name="auto" type="checkbox" ${st.automatico === 'gym' ? 'checked' : ''} style="width: 22px; height: 22px; accent-color: ${ACC}"></label>
    </div>
    ${st.recordatorio ? `<div style="margin: 8px 4px 0; font-size: 12px; color: rgba(255,255,255,0.5)">Por ahora el recordatorio se ve en la app; los avisos al celular llegan más adelante.</div>` : ''}
    <button data-ok style="margin-top: 20px; width: 100%; height: 56px; border-radius: 28px; background: ${ACC}; color: #10110C; font-size: 16px; font-weight: 600">${x ? 'Guardar cambios' : 'Crear hábito'}</button>`;
  const { el, close } = openOverlay(html());
  const sheet = el.querySelector('.sheet');
  const leer = () => {
    const q = n => sheet.querySelector(`[name=${n}]`);
    st.nombre = q('nombre').value.trim(); st.momento = q('momento').value; st.recordatorio = q('recordatorio').value; st.area_id = q('area_id').value;
    st.automatico = q('auto').checked ? 'gym' : null;
    if (q('unidad')) st.unidad = q('unidad').value.trim();
    if (q('meta')) st.meta = numero(q('meta').value) || st.meta;
  };
  const pintar = () => { leer(); const y = sheet.scrollTop; sheet.innerHTML = '<span class="handle" aria-hidden="true"></span>' + html(); sheet.scrollTop = y; enlazar(); };
  const enlazar = () => {
    sheet.querySelectorAll('[data-icono]').forEach(b => b.addEventListener('click', () => { st.icono = b.dataset.icono; if (st.icono === 'gym') sheet.querySelector('[name=auto]').checked = true; pintar(); }));
    sheet.querySelector('[data-mas-iconos]')?.addEventListener('click', () => { masIconos = true; pintar(); });
    sheet.querySelectorAll('[data-tipo]').forEach(b => b.addEventListener('click', () => {
      leer(); st.tipo = b.dataset.tipo;
      if (st.tipo === 'tiempo' && st.meta < 5) st.meta = 10;
      if (st.tipo === 'cantidad' && st.meta > 100 && !st.unidad) st.meta = 1;
      pintar();
    }));
    sheet.querySelectorAll('[data-meta]').forEach(b => b.addEventListener('click', () => { leer(); const p = st.tipo === 'tiempo' ? 5 : st.meta >= 1000 ? 500 : 1; st.meta = Math.max(p, st.meta + Number(b.dataset.meta) * p); pintar(); }));
    sheet.querySelectorAll('[data-dia]').forEach(b => b.addEventListener('click', () => { const n = +b.dataset.dia; st.dias = st.dias.includes(n) ? st.dias.filter(y => y !== n) : [...st.dias, n].sort(); pintar(); }));
    sheet.querySelector('[data-cancel]').addEventListener('click', () => close());
    sheet.querySelectorAll('[data-ok]').forEach(b => b.addEventListener('click', guardar));
  };
  const guardar = async () => {
    leer();
    if (!st.nombre) { toast('Ponle un nombre'); sheet.querySelector('[name=nombre]').focus(); return; }
    if (!st.dias.length) return toast('Elige al menos un día');
    const fila = { nombre: st.nombre, icono: st.icono, tipo: st.tipo, meta: st.tipo === 'si_no' ? 1 : st.meta, unidad: st.tipo === 'tiempo' ? 'min' : st.tipo === 'cantidad' ? st.unidad || null : null, dias: st.dias, momento: st.momento, recordatorio: st.recordatorio || null, area_id: st.area_id || null, automatico: st.automatico };
    try {
      if (x) await H.guardar({ id: x.id, ...fila });
      else await H.guardar({ ...fila, activo: true, orden: d.habitos.length });
      close(); toast(x ? 'Hábito actualizado' : 'Hábito creado'); alGuardar?.();
    } catch (e) { console.error(e); toast(errorHab(e)); }
  };
  enlazar();
}

// ===================== Mes =====================
function renderMes(el, d, m, refrescar) {
  const h = hoy();
  if (!/^\d{4}-\d{2}$/.test(m) || m > h.slice(0, 7)) m = h.slice(0, 7);
  const r = H.mes(d, m, h);
  const mejor = H.mejorRacha(d, m === h.slice(0, 7) ? h : H.finDeMes(m));
  const dif = r.cumplido !== null && r.cumplidoAnt !== null ? r.cumplido - r.cumplidoAnt : null;
  const antTxt = parseISO(`${r.ant}-01`).toLocaleDateString(LOCALE, { month: 'short' }).replace('.', '');
  const sig = iso1(m, 1), antM = iso1(m, -1);
  const vacios = (parseISO(`${m}-01`).getDay() + 6) % 7;
  const celda = x => {
    if (x.futuro || !x.total) return `<span style="height: 38px; border-radius: 11px; display: grid; place-items: center; font-size: 13px; background: rgba(255,255,255,0.04); color: rgba(255,255,255,0.4)">${+x.f.slice(8)}</span>`;
    const p = x.parcial, a = p ? 0.25 + p * 0.75 : 0.08;
    return `<a href="${x.f === h ? ruta() : ruta('dia', x.f)}" aria-label="${x.f}: ${x.hechos} de ${x.total}" style="height: 38px; border-radius: 11px; display: grid; place-items: center; font-size: 13px; background: ${p ? `rgba(140,154,85,${a.toFixed(2)})` : 'rgba(255,255,255,0.08)'}; color: ${a >= 0.85 ? '#0A0A08' : '#F2F2EE'}; ${x.f === h ? 'box-shadow: 0 0 0 2px #070707, 0 0 0 3.5px #C9A24A' : ''}">${+x.f.slice(8)}</a>`;
  };
  const cal = `<section class="hab-cal" style="${CARD}; padding: 18px">
      <div style="display: grid; grid-template-columns: repeat(7, 1fr); gap: 6px">${DIAS.map(l => `<span style="text-align: center; font-family: 'Geist Mono', monospace; font-size: 10px; color: rgba(255,255,255,0.5)">${l}</span>`).join('')}${'<span></span>'.repeat(vacios)}${r.dias.map(celda).join('')}</div>
      <div style="margin-top: 14px; display: flex; align-items: center; justify-content: flex-end; gap: 6px; font-size: 11px; color: rgba(255,255,255,0.55)">Menos<span style="display: flex; gap: 3px">${[0.3, 0.55, 0.8, 1].map(a => `<span style="width: 12px; height: 12px; border-radius: 3px; background: rgba(140,154,85,${a})"></span>`).join('')}</span>Más</div>
    </section>`;
  const ini = `${m}-01`, fin = H.finDeMes(m);
  const fechas = []; for (let g = ini; g <= fin; g = addDays(g, 1)) fechas.push(g);
  const lista = d.habitos.filter(x => x.activo || d.registros.some(y => y.habito_id === x.id && y.fecha >= ini && y.fecha <= fin));
  const cada = lista.length ? `<section style="margin-top: 12px; padding: 2px 18px; ${CARD}">${lista.map((x, i) => {
    const hm = H.habitoMes(d, x, m, h), bajo = hm.pct !== null && hm.pct < 60;
    return `<div style="padding: 13px 0; ${i ? LINEA : ''}"><div style="display: flex; align-items: center; gap: 10px"><span style="color: rgba(255,255,255,0.7)">${icon(x.icono || 'habito', 17)}</span><span style="flex: 1; min-width: 0; font-size: 15px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis">${esc(x.nombre)}${x.activo ? '' : ' <span style="font-size: 12px; color: rgba(255,255,255,0.5)">· en pausa</span>'}</span><span style="font-size: 13px; color: ${bajo ? '#D3B36A' : 'rgba(255,255,255,0.75)'}">${esc(hm.txt)}</span></div>
      <div style="margin-top: 10px; display: grid; grid-template-columns: repeat(${fechas.length}, 1fr); gap: 2px">${fechas.map(g => `<span style="height: 8px; border-radius: 2px; background: ${colorCelda(d, x, g, h, hm.pct)}"></span>`).join('')}</div></div>`;
  }).join('')}</section>` : nota('Aún no tienes hábitos.');

  el.innerHTML = `<div class="screen hab-mes">
    <div style="display: flex; align-items: center; gap: 12px">${volver(ruta())}${h1(esc(mesTitulo(m)) + (m.slice(0, 4) !== h.slice(0, 4) ? ` <span style="font-size: 22px; color: rgba(255,255,255,0.5)">${m.slice(0, 4)}</span>` : ''))}
      <a href="${ruta('mes', antM)}" aria-label="Mes anterior" style="width: 40px; height: 40px; border-radius: 50%; background: rgba(255,255,255,0.06); display: grid; place-items: center; color: #F2F2EE">${icon('back', 16)}</a>
      ${sig <= h.slice(0, 7) ? `<a href="${ruta('mes', sig)}" aria-label="Mes siguiente" style="width: 40px; height: 40px; border-radius: 50%; background: rgba(255,255,255,0.06); display: grid; place-items: center; color: #F2F2EE">${icon('next', 16)}</a>` : ''}</div>
    <div class="hab-mes-grid">
      <div>
        <div style="margin-top: 16px; display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 8px">
          <div style="padding: 12px 14px; border-radius: 18px; background: rgba(255,255,255,0.05)"><div style="font-size: 11px; color: rgba(255,255,255,0.65)">Cumplido</div><div style="margin-top: 4px; font-size: 22px">${r.cumplido === null ? '—' : r.cumplido + '%'}</div>${dif !== null ? `<div style="font-size: 10px; color: ${dif >= 0 ? UP : '#D3B36A'}">${dif >= 0 ? '▲' : '▼'} ${Math.abs(dif)}% vs ${antTxt}</div>` : ''}</div>
          <div style="padding: 12px 14px; border-radius: 18px; background: rgba(255,255,255,0.05)"><div style="font-size: 11px; color: rgba(255,255,255,0.65)">Días completos</div><div style="margin-top: 4px; font-size: 22px">${r.completos}</div><div style="font-size: 10px; color: rgba(255,255,255,0.5)">de ${r.contados}</div></div>
          <div style="padding: 12px 14px; border-radius: 18px; background: rgba(255,255,255,0.05); min-width: 0"><div style="font-size: 11px; color: rgba(255,255,255,0.65)">Mejor racha</div><div style="margin-top: 4px; font-size: 22px; color: #D3B36A">${mejor ? mejor.r.n : 0}</div><div style="font-size: 10px; color: rgba(255,255,255,0.5); white-space: nowrap; overflow: hidden; text-overflow: ellipsis">${mejor ? esc(corto(mejor.x.nombre)) : '—'}</div></div>
        </div>
        <div style="margin-top: 12px">${cal}</div>
      </div>
      <div>
        <div style="margin-top: 26px; font-weight: 400; font-size: 20px; letter-spacing: -0.02em" class="hab-cada-t">Cada hábito</div>
        ${cada}
        ${nota('Los hábitos que van por debajo del 60% salen en dorado, para que decidas si ajustarlos. Toca un día del calendario para ver o corregir lo que marcaste.')}
      </div>
    </div>
  </div>`;
}
const iso1 = (m, n) => { const dt = new Date(+m.slice(0, 4), +m.slice(5, 7) - 1 + n, 1); return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}`; };
