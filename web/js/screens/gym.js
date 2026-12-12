// Gym: inicio, rutina, entreno en vivo, resumen al terminar y progreso. Igual a los diseños del lienzo.
import * as G from '../gym.js';
import { esc, icon, hoy, toast, confirmar, openOverlay, fechaCorta, parseISO, addDays, diffDays, weekStart, DIAS } from '../util.js';
import { ACC, ORO, UP, CARD, MONO, LINEA, h1, volver, chip, barra, nota, linkOro, grafica } from './estilo.js';
import { numero, encabezado, campo, sel, cerrarCon } from './fin-hojas.js';

const TAG = t => `<span style="display: inline-flex; align-items: center; height: 24px; padding: 0 10px; border-radius: 12px; background: rgba(255,255,255,0.07); font-family: 'Geist Mono', monospace; font-size: 10px; letter-spacing: 0.06em; color: rgba(255,255,255,0.75)">${esc(t.toUpperCase())}</span>`;
const BTN = `height: 56px; border-radius: 28px; background: ${ACC}; color: #10110C; font-size: 16px; font-weight: 600; display: flex; align-items: center; justify-content: center; gap: 10px; width: 100%`;
const redondo = (attr, ic, label, fondo = 'rgba(255,255,255,0.08)', color = '#F2F2EE') => `<${attr.startsWith('href') ? 'a' : 'button'} ${attr} aria-label="${label}" style="width: 44px; height: 44px; flex: none; border-radius: 50%; background: ${fondo}; border: 1px solid rgba(255,255,255,0.12); color: ${color}; display: grid; place-items: center">${icon(ic, 18, 2)}</${attr.startsWith('href') ? 'a' : 'button'}>`;
const minis = xs => `<div style="display: grid; grid-template-columns: repeat(${xs.length}, minmax(0, 1fr)); gap: 8px">${xs.map(([l, v, u]) => `<div style="padding: 12px 14px; border-radius: 18px; background: rgba(255,255,255,0.05); min-width: 0"><div style="font-size: 12px; color: rgba(255,255,255,0.6)">${l}</div><div style="margin-top: 4px; font-size: 20px; letter-spacing: -0.02em; white-space: nowrap">${v}${u ? `<span style="font-size: 12px; color: rgba(255,255,255,0.55)"> ${u}</span>` : ''}</div></div>`).join('')}</div>`;
const ruta = (...p) => `#/gym${p.length ? '/' + p.join('/') : ''}`;

export async function renderGym(el, resto, refrescar) {
  G.olvidar();
  const d = await G.todo();
  if (resto[0] === 'rutina' && resto[1]) return renderRutina(el, d, resto[1], refrescar);
  if (resto[0] === 'entreno') return renderEntreno(el, d, refrescar);
  if (resto[0] === 'fin' && resto[1]) return renderFin(el, d, resto[1], refrescar);
  if (resto[0] === 'progreso') return renderProgreso(el, d, resto[1], refrescar);
  return renderInicio(el, d, refrescar);
}

// ===================== Inicio =====================
function renderInicio(el, d, refrescar) {
  const hoyF = hoy();
  const curso = G.enCurso(d);
  const toca = G.hoyToca(d, hoyF);
  const sem = G.semana(d, hoyF);
  const rch = G.racha(d, hoyF);
  const vols = G.volumenSemanas(d, hoyF);
  const volEsta = vols[vols.length - 1], volAntes = vols[vols.length - 2];
  const pesos = d.pesos, ultPeso = pesos[pesos.length - 1];
  const metaP = G.metaPeso();
  const pesoMes = pesos.filter(p => p.fecha >= addDays(hoyF, -30));
  const cambioMes = pesoMes.length > 1 ? Number(pesoMes[pesoMes.length - 1].kg) - Number(pesoMes[0].kg) : null;
  const records = G.recordsRecientes(d, 3);

  const banner = curso ? (() => {
    const r = d.rutinas.find(x => x.id === curso.rutina_id);
    return `<a href="${ruta('entreno')}" class="g-curso" style="${CARD}; padding: 16px 18px; display: flex; align-items: center; gap: 14px; color: #F2F2EE; border-color: rgba(201,162,74,0.5)">${chip('gym', 42, 14, `color: ${ORO}`)}<div style="flex: 1; min-width: 0"><div style="${MONO}; color: #D3B36A">ENTRENO EN CURSO</div><div style="margin-top: 2px; font-size: 16px">${esc(r?.nombre || 'Entreno libre')} · <span data-reloj="${curso.inicio}">${G.mmss((Date.now() - Date.parse(curso.inicio)) / 1000)}</span></div></div><span style="height: 36px; padding: 0 16px; border-radius: 18px; background: ${ACC}; color: #10110C; font-size: 13px; font-weight: 600; display: grid; place-items: center">Seguir</span></a>`;
  })() : '';

  let hero;
  if (!d.rutinas.length) {
    hero = `<section class="g-hero" style="${CARD}; padding: 24px; position: relative; overflow: hidden; isolation: isolate">
      <div aria-hidden="true" style="position: absolute; z-index: -1; right: -80px; top: -90px; width: 260px; height: 260px; border-radius: 50%; background: ${ACC}; opacity: 0.25; filter: blur(70px)"></div>
      <div style="${MONO}">EMPIEZA AQUÍ</div>
      <div style="margin-top: 10px; font-weight: 300; font-size: 34px; letter-spacing: -0.04em; line-height: 1.1">Arma tus rutinas</div>
      <p style="margin: 10px 0 0; font-size: 14px; line-height: 1.5; color: rgba(255,255,255,0.7)">Puedes empezar con una plantilla de 4 días (Torso A, Pierna A, Torso B, Pierna B) y cambiarla a tu gusto, o crear la tuya desde cero.</p>
      <button data-plantilla style="margin-top: 18px; ${BTN}">${icon('bolt', 18, 2)}Usar la plantilla de 4 días</button>
      <button data-nueva style="margin-top: 10px; width: 100%; height: 48px; border-radius: 24px; background: rgba(255,255,255,0.07); font-size: 14px">Crear mi rutina</button>
    </section>`;
  } else {
    const r = toca.r, items = G.deRutina(d, r.id), mus = G.musculosDe(d, r.id), ult = G.ultimaVez(d, r.id);
    hero = `<section class="g-hero" style="${CARD}; padding: 24px; position: relative; overflow: hidden; isolation: isolate">
      <div aria-hidden="true" style="position: absolute; z-index: -1; right: -80px; top: -90px; width: 280px; height: 280px; border-radius: 50%; background: #B8923A; opacity: 0.22; filter: blur(70px)"></div>
      <div style="${MONO}">${toca.descanso ? `HOY DESCANSAS · TOCA ${toca.cuando.toUpperCase()}` : `HOY TOCA · ${G.DIAS_SEMANA[(parseISO(hoyF).getDay() + 6) % 7].toUpperCase()}`}</div>
      <a href="${ruta('rutina', r.id)}" style="margin-top: 10px; display: flex; align-items: baseline; gap: 10px; flex-wrap: wrap; color: #F2F2EE"><span style="font-weight: 300; font-size: 44px; line-height: 1; letter-spacing: -0.045em">${esc(r.nombre)}</span>${r.etiqueta ? `<span style="font-size: 16px; color: #D3B36A">${esc(r.etiqueta)}</span>` : ''}</a>
      <div style="margin-top: 12px; font-size: 14px; color: rgba(255,255,255,0.7)">${items.length} ejercicios · unos ${G.duracionEstimada(items)} min${ult ? ` · la última vez ${G.hace(ult, hoyF)}` : ''}</div>
      ${mus.length ? `<div style="margin-top: 14px; display: flex; gap: 6px; flex-wrap: wrap">${mus.slice(0, 4).map(TAG).join('')}</div>` : ''}
      ${curso ? `<a href="${ruta('entreno')}" style="margin-top: 22px; ${BTN}">${icon('gym', 18, 2)}Seguir el entreno</a>` : `<button data-empezar="${r.id}" style="margin-top: 22px; ${BTN}">${icon('play', 16, 2)}Empezar entreno</button>`}
      ${toca.descanso ? `<div style="margin-top: 10px; text-align: center; font-size: 12px; color: rgba(255,255,255,0.55)">Hoy no tienes rutina asignada. Si quieres, entrena igual.</div>` : ''}
    </section>`;
  }

  const semana = `<section class="g-sem" style="${CARD}; padding: 18px 20px">
    <div style="display: flex; justify-content: space-between; align-items: baseline"><span style="${MONO}">ESTA SEMANA</span><span style="font-size: 14px; color: rgba(255,255,255,0.7)"><b style="font-weight: 600; color: #F2F2EE">${sem.n}</b> de ${sem.meta} entrenos</span></div>
    <div style="margin-top: 14px; display: grid; grid-template-columns: repeat(7, minmax(0, 1fr)); gap: 4px; text-align: center">${sem.dias.map((x, i) => `<div><div style="${MONO}; font-size: 10px">${DIAS[i]}</div>
      <div style="margin: 8px auto 0; width: 36px; height: 36px; border-radius: 50%; display: grid; place-items: center; font-size: 13px; ${x.entreno ? `background: ${ACC}; color: #10110C` : x.hoy ? `border: 1.5px solid ${ORO}; color: #D3B36A` : x.planeado && x.f > hoy() ? 'border: 1.5px dashed rgba(255,255,255,0.3)' : 'background: rgba(255,255,255,0.06); color: rgba(255,255,255,0.6)'}">${x.entreno ? icon('check', 16, 2.4) : parseISO(x.f).getDate()}</div></div>`).join('')}</div>
    ${d.rutinas.some(r => (r.dias || []).length) ? `<div class="g-sem-lista" style="margin-top: 16px">${sem.dias.map((x, k) => { const r = d.rutinas.find(y => (y.dias || []).includes(k + 1)); const hecho = G.entrenosEn(d, x.f, x.f)[0]; const rr = hecho ? d.rutinas.find(y => y.id === hecho.rutina_id) : r; if (!rr && !hecho) return ''; return `<div style="display: flex; align-items: center; gap: 12px; padding: 9px 0; ${LINEA} font-size: 13px"><span style="width: 74px; color: rgba(255,255,255,0.55)">${G.DIAS_SEMANA[k]}</span><span style="flex: 1; min-width: 0; ${x.f < hoy() && !hecho ? 'color: rgba(255,255,255,0.45); text-decoration: line-through' : ''}">${esc(rr?.nombre || 'Entreno libre')}</span><span style="font-size: 12px; color: ${hecho ? UP : x.hoy ? '#D3B36A' : 'rgba(255,255,255,0.45)'}">${hecho ? `Hecho · ${Math.round(G.volumenDe(d, hecho.id)).toLocaleString('es-CO')} kg` : x.hoy ? 'Hoy' : x.f < hoy() ? 'No fue' : ''}</span></div>`; }).join('')}</div>` : ''}
  </section>`;

  const rachaH = `<section class="g-racha" style="${CARD}; padding: 18px 20px">
    <div style="${MONO}; display: flex; align-items: center; gap: 6px">${icon('llama', 13, 2)}RACHA</div>
    <div style="margin-top: 14px; font-weight: 300; font-size: 44px; line-height: 1; letter-spacing: -0.04em">${rch.n}</div>
    <div style="margin-top: 8px; font-size: 13px; line-height: 1.4; color: rgba(255,255,255,0.7)">${rch.n === 1 ? 'semana' : 'semanas'} cumpliendo tu meta</div>
    <div style="margin-top: 14px; display: flex; gap: 4px">${rch.ult.map(ok => `<span style="flex: 1; height: 5px; border-radius: 3px; background: ${ok ? ORO : 'rgba(255,255,255,0.12)'}"></span>`).join('')}</div>
  </section>`;

  const mx = Math.max(...vols, 1);
  const cambioVol = volAntes ? Math.round((volEsta - volAntes) / volAntes * 100) : null;
  const volumen = `<section class="g-vol" style="${CARD}; padding: 18px 20px">
    <div style="${MONO}">VOLUMEN</div>
    <div style="margin-top: 14px; font-weight: 300; font-size: 32px; line-height: 1; letter-spacing: -0.04em">${Math.round(volEsta).toLocaleString('es-CO')}<span style="font-size: 13px; color: rgba(255,255,255,0.55)"> kg</span></div>
    <div style="margin-top: 6px; font-size: 12px; color: ${cambioVol === null ? 'rgba(255,255,255,0.55)' : cambioVol >= 0 ? UP : '#D3B36A'}">${cambioVol === null ? 'esta semana' : `${cambioVol >= 0 ? '▲' : '▼'} ${Math.abs(cambioVol)}% vs semana pasada`}</div>
    <div style="margin-top: 12px; height: 46px; display: flex; align-items: flex-end; gap: 5px">${vols.map((v, i) => `<span title="${Math.round(v).toLocaleString('es-CO')} kg" style="flex: 1; height: ${Math.max(8, v / mx * 100)}%; border-radius: 6px; background: ${i === vols.length - 1 ? UP : 'rgba(140,154,85,0.4)'}"></span>`).join('')}</div>
  </section>`;

  const peso = `<section class="g-peso" style="${CARD}; padding: 18px 20px">
    <div style="display: flex; justify-content: space-between; align-items: center"><span style="${MONO}; display: flex; align-items: center; gap: 6px">${icon('bascula', 13, 2)}PESO CORPORAL</span><button data-peso style="height: 32px; padding: 0 14px; border-radius: 16px; background: rgba(255,255,255,0.08); font-size: 13px">Anotar</button></div>
    ${ultPeso ? `<div style="margin-top: 10px; font-weight: 300; font-size: 36px; line-height: 1; letter-spacing: -0.04em">${G.kg(ultPeso.kg)}<span style="font-size: 13px; color: rgba(255,255,255,0.55)"> kg</span></div>
    <div style="margin-top: 6px; font-size: 12px; color: rgba(255,255,255,0.6)">${metaP ? `meta ${G.kg(metaP)} kg` : 'sin meta'}${cambioMes !== null ? ` · <span style="color: ${UP}">${cambioMes > 0 ? '+' : cambioMes < 0 ? '−' : ''}${G.kg(Math.abs(cambioMes))} kg este mes</span>` : ''} · ${G.hace(ultPeso.fecha, hoyF)}</div>
    ${pesos.length > 1 ? `<div style="margin-top: 12px">${grafica(pesos.slice(-12).map(p => Number(p.kg)), { h: 70 })}</div>` : ''}`
      : `<p style="margin: 12px 0 0; font-size: 13px; line-height: 1.5; color: rgba(255,255,255,0.6)">Anota tu peso de vez en cuando y aquí verás cómo cambia.</p>`}
  </section>`;

  const diasTxt = r => (r.dias || []).length ? (r.dias || []).slice().sort().map(n => DIAS[n - 1]).join(' · ') : '';
  const rutinas = d.rutinas.length ? `<section class="g-rut">
    <div style="display: flex; justify-content: space-between; align-items: baseline"><h2 style="margin: 0; font-weight: 400; font-size: 20px; letter-spacing: -0.02em">Mis rutinas</h2><span style="font-size: 13px; color: rgba(255,255,255,0.6)">${G.metaSemana(d)} días por semana</span></div>
    <div style="margin-top: 12px; ${CARD}; padding: 4px 18px">${d.rutinas.map((r, i) => {
      const n = G.deRutina(d, r.id).length, ult = G.ultimaVez(d, r.id), esHoy = toca && !toca.descanso && toca.r.id === r.id;
      const mus = G.musculosDe(d, r.id);
      return `<a href="${ruta('rutina', r.id)}" style="display: flex; align-items: center; gap: 14px; padding: 16px 0; color: #F2F2EE; ${i ? LINEA : ''}">${chip('gym', 42, 14, esHoy ? `color: ${ORO}; background: rgba(201,162,74,0.15)` : '')}
        <div style="flex: 1; min-width: 0"><div style="display: flex; align-items: center; gap: 8px; flex-wrap: wrap"><span style="font-size: 16px">${esc(r.nombre)}</span>${r.etiqueta ? TAG(r.etiqueta) : ''}${esHoy ? `<span style="${MONO}; color: #D3B36A">HOY</span>` : ''}</div>
          <div style="margin-top: 3px; font-size: 13px; color: rgba(255,255,255,0.65); white-space: nowrap; overflow: hidden; text-overflow: ellipsis">${mus.length ? esc(mus.join(' · ')) : 'Sin ejercicios'}</div>
          <div style="font-size: 12px; color: rgba(255,255,255,0.5)">${n} ejercicios${ult ? ` · ${G.hace(ult, hoyF)}` : ''}${diasTxt(r) ? ` · ${diasTxt(r)}` : ''}</div></div>${icon('next', 16)}</a>`;
    }).join('')}</div>
  </section>` : '';

  const recs = `<section class="g-rec">
    <div style="display: flex; justify-content: space-between; align-items: baseline"><h2 style="margin: 0; font-weight: 400; font-size: 20px; letter-spacing: -0.02em">Récords recientes</h2><a href="${ruta('progreso')}" style="font-size: 13px">Ver progreso</a></div>
    <div style="margin-top: 12px; ${CARD}; padding: 4px 18px">${records.length ? records.map((x, i) => `<a href="${ruta('progreso', x.ej.id)}" style="display: flex; align-items: center; gap: 14px; padding: 14px 0; color: #F2F2EE; ${i ? LINEA : ''}">${chip('trofeo', 42, 14, `color: ${ORO}; background: rgba(201,162,74,0.15)`)}<div style="flex: 1; min-width: 0"><div style="font-size: 15px">${esc(x.ej.nombre)}</div><div style="font-size: 12px; color: rgba(255,255,255,0.55)">antes ${G.serieTxt(x.antes).replace(' ×', ' kg ×')} · ${G.hace(x.fecha, hoyF)}</div></div><span style="font-size: 16px; color: #D3B36A; white-space: nowrap">${G.serieTxt(x.ahora).replace(' ×', ' kg ×')}</span></a>`).join('')
      : `<div style="padding: 16px 0; font-size: 13px; line-height: 1.5; color: rgba(255,255,255,0.6)">Cuando levantes más que antes en un ejercicio, aparece aquí.</div>`}</div>
  </section>`;

  el.innerHTML = `<div class="screen gym">
    <div style="display: flex; align-items: center; gap: 10px">${h1('Gym')}${redondo(`href="${ruta('progreso')}"`, 'invest', 'Progreso')}${redondo('data-nueva', 'plus', 'Nueva rutina', ACC, '#0A0A08')}</div>
    <div class="gym-grid">${banner}${hero}${semana}${d.rutinas.length ? rachaH + volumen : ''}${peso}${rutinas}${d.rutinas.length ? recs : ''}</div>
  </div>`;

  el.querySelectorAll('[data-nueva]').forEach(b => b.onclick = () => abrirRutina({ d, alGuardar: r => { location.hash = ruta('rutina', r.id); } }));
  el.querySelector('[data-plantilla]')?.addEventListener('click', async e => { e.currentTarget.disabled = true; try { await G.crearPlantilla(d); toast('Rutinas creadas'); refrescar(); } catch (x) { console.error(x); toast(errorGym(x)); } });
  el.querySelector('[data-empezar]')?.addEventListener('click', e => empezar(d, e.currentTarget.dataset.empezar, e.currentTarget));
  el.querySelector('[data-peso]').onclick = () => abrirPeso(d, refrescar);
  relojes(el);
}
const errorGym = e => /relation|schema cache|does not exist/i.test(e?.message || '') ? 'Falta un paso en Supabase para el gym' : 'No se pudo guardar';
async function empezar(d, rid, btn) {
  if (G.enCurso(d)) { location.hash = ruta('entreno'); return; }
  if (!G.deRutina(d, rid).length) return toast('Agrega ejercicios a la rutina primero');
  if (btn) { btn.disabled = true; btn.innerHTML = 'Preparando…'; }
  try { await G.empezar(d, rid); localStorage.removeItem('boaz-gym-ej'); localStorage.removeItem('boaz-gym-descanso'); location.hash = ruta('entreno'); }
  catch (e) { console.error(e); toast(errorGym(e)); if (btn) btn.disabled = false; }
}
// Relojes que corren (minutos del entreno)
let tick = null;
function relojes(root) {
  clearInterval(tick);
  const pintar = () => {
    if (!document.body.contains(root)) return clearInterval(tick);
    root.querySelectorAll('[data-reloj]').forEach(x => { x.textContent = G.mmss((Date.now() - Date.parse(x.dataset.reloj)) / 1000); });
    root._tick?.();
  };
  tick = setInterval(pintar, 1000);
}

// ===================== Rutina =====================
function renderRutina(el, d, rid, refrescar) {
  const r = d.rutinas.find(x => x.id === rid);
  if (!r) { location.hash = ruta(); return; }
  const items = G.deRutina(d, rid), mus = G.musculosDe(d, rid);
  const series = items.reduce((s, x) => s + x.series, 0);
  const curso = G.enCurso(d);
  el.innerHTML = `<div class="screen gym-rut">
    <div style="display: flex; justify-content: space-between; align-items: center">${volver(ruta())}${linkOro('data-editar', 'Editar')}</div>
    <div style="margin-top: 22px; ${MONO}">RUTINA${r.etiqueta ? ` · ${esc(r.etiqueta.toUpperCase())}` : ''}${(r.dias || []).length ? ` · ${(r.dias || []).slice().sort().map(n => G.DIAS_SEMANA[n - 1].slice(0, 3).toUpperCase()).join(' ')}` : ''}</div>
    <h1 style="margin: 8px 0 0; font-weight: 300; font-size: 44px; letter-spacing: -0.045em">${esc(r.nombre)}</h1>
    ${mus.length ? `<div style="margin-top: 14px; display: flex; gap: 6px; flex-wrap: wrap">${mus.map(TAG).join('')}</div>` : ''}
    <div style="margin-top: 18px">${minis([['Ejercicios', items.length], ['Series', series], ['Duración', `~${G.duracionEstimada(items)}′`]])}</div>
    <div style="margin-top: 26px; display: flex; justify-content: space-between; align-items: baseline"><h2 style="margin: 0; font-weight: 400; font-size: 20px; letter-spacing: -0.02em">Ejercicios</h2>${linkOro('data-anadir', '+ Añadir')}</div>
    <div style="margin-top: 12px; ${CARD}; padding: 4px 18px">${items.length ? items.map((x, i) => {
      const prev = G.anteriores(d, x.ejercicio_id), top = prev.slice().sort((a, b) => G.unoRM(b.kg, b.reps) - G.unoRM(a.kg, a.reps))[0];
      return `<div style="display: flex; gap: 14px; padding: 16px 0; ${i ? LINEA : ''}"><span style="${MONO}; font-size: 12px; padding-top: 3px">${String(i + 1).padStart(2, '0')}</span>
        <div style="flex: 1; min-width: 0"><div style="font-size: 16px">${esc(x.ej.nombre)}</div><div style="margin-top: 3px; font-size: 13px; color: rgba(255,255,255,0.65)">${x.series} × ${G.repsTxt(x)} reps${top ? ` · la última vez ${G.kg(top.kg)} kg × ${top.reps}` : ''}</div><div style="margin-top: 4px; ${MONO}">DESCANSO ${G.mmss(x.descanso_seg || 90)}${x.ej.musculo ? ` · ${esc(x.ej.musculo.toUpperCase())}` : ''}</div>${x.nota ? `<div style="margin-top: 4px; font-size: 12px; color: rgba(255,255,255,0.55)">${esc(x.nota)}</div>` : ''}</div>
        <button data-item="${x.id}" aria-label="Opciones de ${esc(x.ej.nombre)}" style="align-self: flex-start; width: 32px; height: 32px; border-radius: 16px; display: grid; place-items: center; color: rgba(255,255,255,0.6)">${icon('otros', 18, 2)}</button></div>`;
    }).join('') : `<div style="padding: 18px 0; font-size: 14px; line-height: 1.5; color: rgba(255,255,255,0.6)">Todavía no tiene ejercicios. Toca “+ Añadir”.</div>`}</div>
    ${nota('Boaz te sugiere subir peso cuando haces todas las series en el máximo de repeticiones.')}
    ${curso ? `<a href="${ruta('entreno')}" style="margin-top: 20px; ${BTN}">${icon('gym', 18, 2)}Seguir el entreno en curso</a>` : `<button data-empezar style="margin-top: 20px; ${BTN}">${icon('play', 16, 2)}Empezar entreno</button>`}
  </div>`;
  el.querySelector('[data-editar]').onclick = () => abrirRutina({ d, rutina: r, alGuardar: refrescar, alBorrar: () => { location.hash = ruta(); } });
  el.querySelector('[data-anadir]').onclick = () => abrirItem({ d, rutina: r, alGuardar: refrescar });
  el.querySelectorAll('[data-item]').forEach(b => b.onclick = () => abrirItem({ d, rutina: r, item: items.find(x => x.id === b.dataset.item), items, alGuardar: refrescar }));
  el.querySelector('[data-empezar]')?.addEventListener('click', e => empezar(d, rid, e.currentTarget));
}

// Hoja: crear o editar una rutina
function abrirRutina({ d, rutina = null, alGuardar, alBorrar }) {
  const r = rutina ? { ...rutina, dias: [...(rutina.dias || [])] } : { nombre: '', etiqueta: '', dias: [] };
  const html = () => `${encabezado(rutina ? 'EDITAR RUTINA' : 'NUEVA RUTINA')}
    <input name="nombre" value="${esc(r.nombre)}" placeholder="Ej: Torso A, Pierna, Full body" ${rutina ? '' : 'autofocus'} style="width:100%;margin-top:16px;border:0;background:transparent;font-size:26px;letter-spacing:-0.03em;outline:none;padding:0;color:#F2F2EE">
    <div class="group mt16">${campo('flag', 'Etiqueta', `<input name="etiqueta" value="${esc(r.etiqueta || '')}" placeholder="Ej: Empuje, Tirón">`)}</div>
    <div class="mono mt16" style="padding: 0 4px">QUÉ DÍAS LA HACES</div>
    <div style="margin-top: 8px; display: grid; grid-template-columns: repeat(7, minmax(0, 1fr)); gap: 6px">${DIAS.map((x, i) => `<button type="button" data-dia="${i + 1}" style="height: 42px; border-radius: 14px; font-size: 13px; ${r.dias.includes(i + 1) ? `background: ${ACC}; color: #10110C; font-weight: 600` : 'background: rgba(255,255,255,0.06)'}">${x}</button>`).join('')}</div>
    <p class="tiny faint" style="margin: 10px 4px 0; line-height: 1.5">Con los días, Boaz sabe qué te toca hoy y cuántos entrenos son tu meta de la semana.</p>
    ${rutina ? `<button class="btn glass block mt16" data-borrar style="color:var(--text-2)">${icon('trash', 16)} Eliminar rutina</button>` : ''}`;
  const { el, close } = openOverlay(html());
  const sheet = el.querySelector('.sheet');
  const leer = () => { r.nombre = sheet.querySelector('[name=nombre]').value; r.etiqueta = sheet.querySelector('[name=etiqueta]').value; };
  const guardar = async () => {
    leer();
    if (!r.nombre.trim()) return toast('Ponle un nombre');
    try {
      const fila = await G.guardarRutina({ ...(rutina ? { id: rutina.id } : { orden: d.rutinas.length + 1 }), nombre: r.nombre.trim(), etiqueta: r.etiqueta.trim() || null, dias: r.dias.sort() });
      close(); toast(rutina ? 'Guardada' : 'Rutina creada'); alGuardar?.(fila);
    } catch (e) { console.error(e); toast(errorGym(e)); }
  };
  const enlazar = () => {
    cerrarCon(sheet, close, guardar);
    sheet.querySelectorAll('[data-dia]').forEach(b => b.onclick = () => { leer(); const n = Number(b.dataset.dia); r.dias = r.dias.includes(n) ? r.dias.filter(x => x !== n) : [...r.dias, n]; sheet.innerHTML = '<span class="handle" aria-hidden="true"></span>' + html(); enlazar(); });
    sheet.querySelector('[data-borrar]')?.addEventListener('click', async () => {
      if (!(await confirmar(`¿Eliminar “${rutina.nombre}”? Tus entrenos pasados se conservan.`, 'Eliminar'))) return;
      for (const x of d.rutEj.filter(x => x.rutina_id === rutina.id)) await G.borrar('rutina_ejercicios', x.id);
      await G.borrar('rutinas', rutina.id); close(); toast('Rutina eliminada'); alBorrar?.();
    });
  };
  enlazar();
}

// Hoja: añadir o editar un ejercicio de la rutina
function abrirItem({ d, rutina, item = null, items = [], alGuardar }) {
  const x = item ? { ...item, nombre: item.ej.nombre, musculo: item.ej.musculo || '' } : { ejercicio_id: '', nombre: '', musculo: '', series: 3, reps_min: 8, reps_max: 12, descanso_seg: 90, nota: '' };
  const usados = new Set(G.deRutina(d, rutina.id).map(y => y.ejercicio_id));
  const html = () => `${encabezado(item ? 'EDITAR EJERCICIO' : 'AÑADIR EJERCICIO')}
    ${item ? '' : `<div class="group mt16">${campo('gym', 'De tu lista', sel('ejercicio_id', [['', 'Uno nuevo…'], ...d.ejercicios.filter(e => !usados.has(e.id)).map(e => [e.id, `${e.nombre}${e.musculo ? ` · ${e.musculo}` : ''}`])], x.ejercicio_id))}</div>`}
    ${!x.ejercicio_id || item ? `<input name="nombre" value="${esc(x.nombre)}" placeholder="Nombre del ejercicio" ${item ? '' : 'autofocus'} style="width:100%;margin-top:16px;border:0;background:transparent;font-size:24px;letter-spacing:-0.03em;outline:none;padding:0;color:#F2F2EE">
    <div class="group mt12">${campo('meta', 'Músculo', sel('musculo', [['', 'Elegir'], ...G.MUSCULOS.map(m => [m, m])], x.musculo))}</div>` : ''}
    <div class="group mt16">
      ${campo('list', 'Series', `<input name="series" inputmode="numeric" value="${x.series}" style="text-align:right">`)}
      ${campo('repeat', 'Repeticiones', `<span style="display:flex;gap:8px;align-items:center;justify-content:flex-end"><input name="reps_min" inputmode="numeric" value="${x.reps_min ?? ''}" style="width:48px;text-align:right"><span class="faint">a</span><input name="reps_max" inputmode="numeric" value="${x.reps_max ?? ''}" style="width:48px;text-align:right"></span>`)}
      ${campo('clock', 'Descanso', sel('descanso_seg', [30, 45, 60, 75, 90, 120, 150, 180, 240].map(s => [s, G.mmss(s)]), x.descanso_seg || 90))}
    </div>
    <div class="group mt16">${campo('note', 'Nota', `<input name="nota" value="${esc(x.nota || '')}" placeholder="Ej: codos a 45°">`)}</div>
    ${item ? `<div style="margin-top: 16px; display: grid; grid-template-columns: 1fr 1fr; gap: 8px"><button class="btn glass" data-mover="-1">${icon('ingreso', 16)} Subir</button><button class="btn glass" data-mover="1">${icon('gasto', 16)} Bajar</button></div>
    <a class="btn glass block mt8" href="${ruta('progreso', item.ejercicio_id)}" style="color:var(--text-2)">${icon('invest', 16)} Ver su progreso</a>
    <button class="btn glass block mt8" data-quitar style="color:var(--text-2)">${icon('trash', 16)} Quitar de la rutina</button>` : ''}`;
  const { el, close } = openOverlay(html());
  const sheet = el.querySelector('.sheet');
  const leer = () => sheet.querySelectorAll('[name]').forEach(i => { x[i.name] = i.value; });
  const guardar = async () => {
    leer();
    try {
      let ejId = item ? item.ejercicio_id : x.ejercicio_id;
      if (!ejId) {
        const nombre = String(x.nombre || '').trim();
        if (!nombre) return toast('Escribe el nombre');
        const existe = d.ejercicios.find(e => e.nombre.toLowerCase() === nombre.toLowerCase());
        ejId = existe ? existe.id : (await G.guardarEjercicio({ nombre, musculo: x.musculo || null })).id;
      } else if (item && (x.nombre.trim() !== item.ej.nombre || (x.musculo || null) !== (item.ej.musculo || null))) {
        await G.guardarEjercicio({ id: ejId, nombre: x.nombre.trim() || item.ej.nombre, musculo: x.musculo || null });
      }
      const fila = { series: Math.max(1, Math.min(12, parseInt(x.series) || 3)), reps_min: parseInt(x.reps_min) || null, reps_max: parseInt(x.reps_max) || parseInt(x.reps_min) || null, descanso_seg: Number(x.descanso_seg) || 90, nota: String(x.nota || '').trim() || null };
      if (item) await G.guardarRutEj({ id: item.id, ...fila });
      else await G.guardarRutEj({ rutina_id: rutina.id, ejercicio_id: ejId, orden: G.deRutina(d, rutina.id).length + 1, ...fila });
      close(); toast(item ? 'Guardado' : 'Ejercicio añadido'); alGuardar?.();
    } catch (e) { console.error(e); toast(errorGym(e)); }
  };
  const enlazar = () => {
    cerrarCon(sheet, close, guardar);
    sheet.querySelector('[name=ejercicio_id]')?.addEventListener('change', () => { leer(); sheet.innerHTML = '<span class="handle" aria-hidden="true"></span>' + html(); enlazar(); });
    sheet.querySelectorAll('[data-mover]').forEach(b => b.onclick = async () => {
      const i = items.findIndex(y => y.id === item.id), j = i + Number(b.dataset.mover);
      if (j < 0 || j >= items.length) return;
      const orden = items.map(y => y.id); [orden[i], orden[j]] = [orden[j], orden[i]];
      for (let k = 0; k < orden.length; k++) await G.guardarRutEj({ id: orden[k], orden: k + 1 });
      close(); alGuardar?.();
    });
    sheet.querySelector('[data-quitar]')?.addEventListener('click', async () => { await G.borrar('rutina_ejercicios', item.id); close(); toast('Quitado'); alGuardar?.(); });
  };
  enlazar();
}

// Hoja: anotar peso
function abrirPeso(d, alGuardar) {
  const ult = d.pesos[d.pesos.length - 1];
  const { el, close } = openOverlay(`${encabezado('PESO CORPORAL')}
    <div style="margin-top: 22px; display: flex; align-items: baseline; justify-content: center; gap: 6px"><input name="kg" inputmode="decimal" value="${ult ? G.kg(ult.kg) : ''}" placeholder="0" autofocus style="width: 160px; border: 0; background: transparent; font-size: 48px; font-weight: 300; letter-spacing: -0.04em; text-align: center; outline: none; color: #F2F2EE"><span style="font-size: 18px; color: rgba(255,255,255,0.5)">kg</span></div>
    <div class="group mt16">${campo('cal', 'Fecha', `<input name="fecha" type="date" value="${hoy()}">`)}${campo('meta', 'Mi meta', `<input name="meta" inputmode="decimal" value="${G.metaPeso() ? G.kg(G.metaPeso()) : ''}" placeholder="Opcional" style="text-align:right">`)}</div>`);
  const sheet = el.querySelector('.sheet');
  sheet.querySelector('[name=kg]').select?.();
  cerrarCon(sheet, close, async () => {
    const v = numero(sheet.querySelector('[name=kg]').value);
    if (!(v > 20 && v < 400)) return toast('Escribe tu peso en kg');
    const fecha = sheet.querySelector('[name=fecha]').value || hoy();
    G.guardarMetaPeso(numero(sheet.querySelector('[name=meta]').value) || null);
    try {
      const mismo = d.pesos.find(p => p.fecha === fecha);
      await G.guardarPeso({ ...(mismo ? { id: mismo.id } : {}), fecha, kg: v });
      close(); toast('Peso anotado'); alGuardar?.();
    } catch (e) { console.error(e); toast(errorGym(e)); }
  });
}

// ===================== Entreno en vivo =====================
function renderEntreno(el, d, refrescar) {
  const re = async (arriba = false) => { const y = window.scrollY; await renderGym(el, ['entreno'], refrescar); window.scrollTo(0, arriba ? 0 : y); };
  const e = G.enCurso(d);
  if (!e) { location.hash = ruta(); return; }
  const r = d.rutinas.find(x => x.id === e.rutina_id);
  const plan = r ? G.deRutina(d, r.id) : [];
  const ss = G.seriesDe(d, e.id);
  // Ejercicios del entreno, en el orden de la rutina (y los añadidos al final)
  const ids = [...new Set([...plan.map(x => x.ejercicio_id).filter(id => ss.some(s => s.ejercicio_id === id)), ...ss.map(s => s.ejercicio_id)])];
  const ejs = ids.map(id => ({ id, ej: d.ejercicios.find(x => x.id === id), plan: plan.find(x => x.ejercicio_id === id), series: ss.filter(s => s.ejercicio_id === id).sort((a, b) => a.n - b.n) })).filter(x => x.ej);
  const completo = x => x.series.length && x.series.every(s => s.hecha);
  let i = Number(localStorage.getItem('boaz-gym-ej'));
  if (!(i >= 0 && i < ejs.length)) i = Math.max(0, ejs.findIndex(x => !completo(x)));
  const x = ejs[i];
  const vol = G.volumenDe(d, e.id);
  const prev = x ? G.anteriores(d, x.id, e.id) : [];
  const rec = x ? G.mejor(d, x.id, { excluir: e.id }) : null;
  const sig = ejs[i + 1];

  const filas = x ? x.series.map((s, k) => {
    const p = prev.find(y => y.n === s.n);
    const actual = !s.hecha && x.series.findIndex(y => !y.hecha) === k;
    return `<div data-fila="${s.id}" style="display: grid; grid-template-columns: 26px minmax(0, 1fr) 76px 64px 44px; gap: 8px; align-items: center; padding: 6px 8px; border-radius: 16px; ${s.hecha ? 'background: rgba(140,154,85,0.16)' : actual ? `border: 1px solid ${ORO}; background: rgba(201,162,74,0.06)` : 'border: 1px solid transparent'}">
      <span style="font-size: 13px; color: rgba(255,255,255,0.6); text-align: center">${s.n}</span>
      <span style="font-size: 13px; color: rgba(255,255,255,0.6); white-space: nowrap; overflow: hidden; text-overflow: ellipsis">${p ? G.serieTxt(p) : '—'}</span>
      <input data-kg="${s.id}" inputmode="decimal" value="${s.kg != null ? G.kg(s.kg) : ''}" placeholder="${p ? G.kg(p.kg) : 'kg'}" aria-label="Kilos serie ${s.n}" style="height: 44px; border-radius: 12px; border: 0; background: rgba(255,255,255,0.08); text-align: center; font-size: 17px; color: #F2F2EE; outline: none; width: 100%">
      <input data-reps="${s.id}" inputmode="numeric" value="${s.reps ?? ''}" placeholder="${p ? p.reps : x.plan?.reps_max || '—'}" aria-label="Repeticiones serie ${s.n}" style="height: 44px; border-radius: 12px; border: 0; background: rgba(255,255,255,0.08); text-align: center; font-size: 17px; color: #F2F2EE; outline: none; width: 100%">
      <button data-hecha="${s.id}" aria-label="${s.hecha ? 'Desmarcar' : 'Marcar'} serie ${s.n}" style="width: 44px; height: 44px; border-radius: 12px; display: grid; place-items: center; ${s.hecha ? `background: ${ACC}; color: #10110C` : actual ? `border: 1.5px solid ${ORO}; color: ${ORO}` : 'border: 1.5px solid rgba(255,255,255,0.2); color: transparent'}">${icon('check', 18, 2.4)}</button>
    </div>`;
  }).join('') : '';

  el.innerHTML = `<div class="screen gym-entreno">
    <div style="display: flex; align-items: center; justify-content: space-between; gap: 10px">
      <a href="${ruta()}" style="font-size: 15px; color: rgba(255,255,255,0.8)">Minimizar</a>
      <span style="display: flex; align-items: center; gap: 6px; font-size: 18px; font-variant-numeric: tabular-nums">${icon('clock', 16, 2)}<span data-reloj="${e.inicio}">${G.mmss((Date.now() - Date.parse(e.inicio)) / 1000)}</span></span>
      <button data-terminar style="height: 40px; padding: 0 18px; border-radius: 20px; background: ${ACC}; color: #10110C; font-size: 14px; font-weight: 600">Terminar</button>
    </div>
    <div style="margin-top: 22px; display: flex; justify-content: space-between; ${MONO}"><span>${esc((r?.nombre || 'Entreno').toUpperCase())} · EJERCICIO ${i + 1} DE ${ejs.length}</span><span>${Math.round(vol).toLocaleString('es-CO')} KG</span></div>
    <div style="margin-top: 10px; display: flex; gap: 5px">${ejs.map((y, k) => `<button data-ir="${k}" aria-label="${esc(y.ej.nombre)}" style="flex: 1; height: 5px; border-radius: 3px; background: ${k === i ? ORO : completo(y) ? ACC : 'rgba(255,255,255,0.12)'}"></button>`).join('')}</div>
    ${x ? `<section style="margin-top: 18px; ${CARD}; padding: 20px 14px 16px">
      <div style="padding: 0 6px; display: flex; justify-content: space-between; align-items: flex-start; gap: 10px"><div style="min-width: 0"><h2 style="margin: 0; font-weight: 300; font-size: 30px; letter-spacing: -0.035em">${esc(x.ej.nombre)}</h2>
        <div style="margin-top: 4px; font-size: 13px; color: rgba(255,255,255,0.65)">${x.plan ? `Objetivo ${x.plan.series} × ${G.repsTxt(x.plan)}` : 'Ejercicio añadido'}${rec ? ` · récord ${G.kg(rec.kg)} kg × ${rec.reps}` : ''}</div></div>
        <button data-mas aria-label="Más opciones" style="width: 32px; height: 32px; flex: none; border-radius: 16px; display: grid; place-items: center; color: rgba(255,255,255,0.6)">${icon('otros', 18, 2)}</button></div>
      <div style="margin-top: 16px; display: grid; grid-template-columns: 26px minmax(0, 1fr) 76px 64px 44px; gap: 8px; padding: 0 8px; ${MONO}"><span>SERIE</span><span style="padding-left: 22px">ANTERIOR</span><span style="text-align: center">KG</span><span style="text-align: center">REPS</span><span></span></div>
      <div style="margin-top: 6px; display: grid; gap: 6px">${filas}</div>
      <button data-serie style="margin-top: 12px; width: 100%; height: 46px; border-radius: 16px; border: 1px dashed rgba(255,255,255,0.22); font-size: 14px; color: rgba(255,255,255,0.8)">+ Añadir serie</button>
      ${x.plan?.nota ? `<div style="margin-top: 12px; padding: 0 6px; display: flex; gap: 8px; font-size: 13px; color: rgba(255,255,255,0.65)">${icon('note', 15)}${esc(x.plan.nota)}</div>` : ''}
    </section>` : `<div style="margin-top: 18px; ${CARD}; padding: 20px; font-size: 14px; color: rgba(255,255,255,0.7)">Este entreno no tiene ejercicios. Añade uno abajo.</div>`}
    <div data-descanso></div>
    ${sig ? `<div style="margin-top: 20px; ${MONO}; padding: 0 4px">SIGUE</div>
    <button data-ir="${i + 1}" style="margin-top: 8px; width: 100%; ${CARD}; padding: 16px 18px; display: flex; align-items: center; gap: 14px; text-align: left">${chip('gym', 42, 14)}<div style="flex: 1; min-width: 0"><div style="font-size: 16px">${esc(sig.ej.nombre)}</div><div style="font-size: 12px; color: rgba(255,255,255,0.55)">${sig.plan ? `${sig.plan.series} × ${G.repsTxt(sig.plan)}` : `${sig.series.length} series`}${(() => { const p = G.anteriores(d, sig.id, e.id); const t = p.sort((a, b) => G.unoRM(b.kg, b.reps) - G.unoRM(a.kg, a.reps))[0]; return t ? ` · la última vez ${G.kg(t.kg)} kg × ${t.reps}` : ''; })()}</div></div>${icon('next', 16)}</button>` : i > 0 || ejs.length ? `<div style="margin-top: 20px; text-align: center; font-size: 13px; color: rgba(255,255,255,0.55)">${ejs.every(completo) ? '¡Hiciste todo! Toca “Terminar”.' : 'Es el último ejercicio.'}</div>` : ''}
    <div style="margin-top: 16px; display: flex; gap: 8px">${i > 0 ? `<button data-ir="${i - 1}" class="btn glass" style="flex: 1">${icon('back', 16)} Anterior</button>` : ''}<button data-nuevo-ej class="btn glass" style="flex: 1">${icon('plus', 16)} Añadir ejercicio</button></div>
  </div>`;

  const ir = k => { localStorage.setItem('boaz-gym-ej', String(k)); re(true); };
  el.querySelectorAll('[data-ir]').forEach(b => b.onclick = () => ir(Number(b.dataset.ir)));
  const serie = id => ss.find(s => s.id === id);
  const leerFila = id => ({ kg: numero(el.querySelector(`[data-kg="${id}"]`).value) || null, reps: parseInt(el.querySelector(`[data-reps="${id}"]`).value) || null });
  el.querySelectorAll('[data-kg],[data-reps]').forEach(inp => {
    inp.onfocus = () => inp.select();
    inp.onchange = async () => { const id = inp.dataset.kg || inp.dataset.reps; try { await G.guardarSerie({ id, ...leerFila(id) }); } catch (err) { console.error(err); } };
  });
  el.querySelectorAll('[data-hecha]').forEach(b => b.onclick = async () => {
    const s = serie(b.dataset.hecha), v = leerFila(s.id);
    if (!s.hecha) {
      // Si no escribiste, usa lo de la vez anterior (o lo sugerido)
      const p = prev.find(y => y.n === s.n);
      if (v.kg == null) v.kg = p ? Number(p.kg) : null;
      if (v.reps == null) v.reps = p ? Number(p.reps) : x.plan?.reps_max || null;
      if (!v.reps) { toast('Escribe cuántas repeticiones hiciste'); el.querySelector(`[data-reps="${s.id}"]`).focus(); return; }
    }
    b.disabled = true;
    try {
      await G.guardarSerie({ id: s.id, ...v, hecha: !s.hecha });
      if (!s.hecha) {
        const quedan = x.series.filter(y => !y.hecha && y.id !== s.id);
        const t = Number(x.plan?.descanso_seg) || 90;
        localStorage.setItem('boaz-gym-descanso', JSON.stringify({ fin: Date.now() + t * 1000, total: t, txt: quedan.length ? `la serie ${quedan[0].n}` : sig ? sig.ej.nombre : 'terminar' }));
        // Al completar todas las series, pasa solo al siguiente ejercicio
        if (!quedan.length && sig) localStorage.setItem('boaz-gym-ej', String(i + 1));
      }
      re();
    } catch (err) { console.error(err); toast('No se pudo guardar'); b.disabled = false; }
  });
  el.querySelector('[data-serie]')?.addEventListener('click', async () => {
    const ult = x.series[x.series.length - 1];
    await G.guardarSerie({ entreno_id: e.id, ejercicio_id: x.id, n: (ult?.n || 0) + 1, kg: ult?.kg ?? null, reps: null, hecha: false }); re();
  });
  el.querySelector('[data-mas]')?.addEventListener('click', () => {
    const { el: ov, close } = openOverlay(`<div class="mono" style="text-align:center;margin-top:10px">${esc(x.ej.nombre.toUpperCase())}</div>
      <a class="btn glass block mt16" href="${ruta('progreso', x.id)}">${icon('invest', 16)} Ver su progreso</a>
      ${x.series.some(s => !s.hecha) ? `<button class="btn glass block mt8" data-quitar-serie>${icon('trash', 16)} Quitar la última serie sin hacer</button>` : ''}
      <button class="btn glass block mt8" data-quitar-ej style="color:var(--text-2)">${icon('trash', 16)} Quitar este ejercicio del entreno</button>
      <button class="btn glass block mt8" data-descartar style="color:var(--text-2)">${icon('close', 16)} Descartar todo el entreno</button>
      <button class="btn glass block mt16" data-cancel>Cancelar</button>`);
    ov.querySelector('[data-cancel]').onclick = () => close();
    ov.querySelector('[data-quitar-serie]')?.addEventListener('click', async () => { const s = [...x.series].reverse().find(y => !y.hecha); await G.borrar('series', s.id); close(); re(); });
    ov.querySelector('[data-quitar-ej]').onclick = async () => { for (const s of x.series) await G.borrar('series', s.id); localStorage.removeItem('boaz-gym-ej'); close(); re(); };
    ov.querySelector('[data-descartar]').onclick = async () => { if (!(await confirmar('¿Descartar este entreno? No se guarda nada.', 'Descartar'))) return; await G.descartar(d, e.id); localStorage.removeItem('boaz-gym-descanso'); location.hash = ruta(); };
  });
  el.querySelector('[data-nuevo-ej]').onclick = () => {
    const ya = new Set(ejs.map(y => y.id));
    const { el: ov, close } = openOverlay(`${encabezado('AÑADIR AL ENTRENO', 'Añadir')}
      <div class="group mt16">${campo('gym', 'Ejercicio', sel('ej', [['', 'Uno nuevo…'], ...d.ejercicios.filter(y => !ya.has(y.id)).map(y => [y.id, y.nombre])], ''))}</div>
      <div class="group mt8">${campo('pencil', 'Nombre', '<input name="nombre" placeholder="Si es nuevo">')}${campo('meta', 'Músculo', sel('musculo', [['', 'Elegir'], ...G.MUSCULOS.map(m => [m, m])], ''))}${campo('list', 'Series', '<input name="series" inputmode="numeric" value="3" style="text-align:right">')}</div>`);
    const sh = ov.querySelector('.sheet');
    cerrarCon(sh, close, async () => {
      let id = sh.querySelector('[name=ej]').value;
      const nombre = sh.querySelector('[name=nombre]').value.trim();
      try {
        if (!id) { if (!nombre) return toast('Elige o escribe un ejercicio'); id = (await G.guardarEjercicio({ nombre, musculo: sh.querySelector('[name=musculo]').value || null })).id; }
        const n = Math.max(1, Math.min(10, parseInt(sh.querySelector('[name=series]').value) || 3));
        const p = G.anteriores(d, id);
        for (let k = 1; k <= n; k++) await G.guardarSerie({ entreno_id: e.id, ejercicio_id: id, n: k, kg: (p.find(s => s.n === k) || p[p.length - 1])?.kg ?? null, reps: null, hecha: false });
        localStorage.setItem('boaz-gym-ej', String(ejs.length)); close(); re();
      } catch (err) { console.error(err); toast(errorGym(err)); }
    });
  };
  el.querySelector('[data-terminar]').onclick = async () => {
    const hechas = ss.filter(s => s.hecha).length, faltan = ss.length - hechas;
    if (!hechas) { if (await confirmar('No marcaste ninguna serie. ¿Descartar el entreno?', 'Descartar')) { await G.descartar(d, e.id); location.hash = ruta(); } return; }
    if (faltan && !(await confirmar(`Te faltan ${faltan} ${faltan === 1 ? 'serie' : 'series'} sin marcar. Esas no se guardan. ¿Terminar?`, 'Terminar'))) return;
    await G.terminar(d, e.id);
    localStorage.removeItem('boaz-gym-descanso'); localStorage.removeItem('boaz-gym-ej');
    location.hash = ruta('fin', e.id);
  };

  // Descanso: cuenta regresiva que sobrevive a recargar la página
  const caja = el.querySelector('[data-descanso]');
  let avisado = false;
  const pintarDescanso = () => {
    let st = null; try { st = JSON.parse(localStorage.getItem('boaz-gym-descanso')); } catch {}
    if (!st) { caja.innerHTML = ''; return; }
    const quedan = Math.ceil((st.fin - Date.now()) / 1000);
    if (quedan <= 0) {
      if (!avisado) { avisado = true; avisar(); }
      localStorage.removeItem('boaz-gym-descanso'); caja.innerHTML = ''; return;
    }
    const pc = Math.min(1, quedan / st.total), C = 2 * Math.PI * 26;
    if (!caja.firstChild) caja.innerHTML = `<section style="margin-top: 16px; ${CARD}; padding: 16px 18px; display: flex; flex-wrap: wrap; align-items: center; gap: 12px 16px; border-color: rgba(201,162,74,0.45)">
      <span style="position: relative; width: 64px; height: 64px; flex: none"><svg width="64" height="64" viewBox="0 0 64 64" aria-hidden="true" style="transform: rotate(-90deg)"><circle cx="32" cy="32" r="26" fill="none" stroke="rgba(255,255,255,0.1)" stroke-width="5"/><circle data-arco cx="32" cy="32" r="26" fill="none" stroke="${ORO}" stroke-width="5" stroke-linecap="round" stroke-dasharray="${C}"/></svg><span data-seg style="position: absolute; inset: 0; display: grid; place-items: center; font-size: 15px; font-variant-numeric: tabular-nums"></span></span>
      <div style="flex: 1; min-width: 150px"><div style="font-size: 16px">Descansa</div><div data-txt style="font-size: 12px; color: rgba(255,255,255,0.55)"></div></div>
      <div style="display: flex; gap: 6px; margin-left: auto"><button data-ajuste="-15" style="height: 34px; padding: 0 12px; border-radius: 17px; background: rgba(255,255,255,0.08); font-size: 12px">−15</button><button data-ajuste="15" style="height: 34px; padding: 0 12px; border-radius: 17px; background: rgba(255,255,255,0.08); font-size: 12px">+15</button><button data-saltar style="height: 34px; padding: 0 12px; border-radius: 17px; background: rgba(255,255,255,0.08); font-size: 12px">Saltar</button></div>
    </section>`;
    caja.querySelector('[data-seg]').textContent = G.mmss(quedan);
    caja.querySelector('[data-arco]').setAttribute('stroke-dashoffset', String(C * (1 - pc)));
    caja.querySelector('[data-txt]').textContent = st.txt === 'terminar' ? 'Último descanso' : `Te aviso cuando toque ${st.txt}`;
    caja.querySelectorAll('[data-ajuste]').forEach(b => b.onclick = () => { st.fin += Number(b.dataset.ajuste) * 1000; st.total = Math.max(st.total, Math.ceil((st.fin - Date.now()) / 1000)); localStorage.setItem('boaz-gym-descanso', JSON.stringify(st)); pintarDescanso(); });
    caja.querySelector('[data-saltar]').onclick = () => { localStorage.removeItem('boaz-gym-descanso'); caja.innerHTML = ''; };
  };
  el._tick = pintarDescanso;
  pintarDescanso();
  relojes(el);
}
function avisar() {
  try { navigator.vibrate?.([200, 100, 200]); } catch {}
  try {
    const ac = new (window.AudioContext || window.webkitAudioContext)();
    [0, 0.25].forEach(t => { const o = ac.createOscillator(), g = ac.createGain(); o.frequency.value = 880; g.gain.value = 0.15; o.connect(g); g.connect(ac.destination); o.start(ac.currentTime + t); o.stop(ac.currentTime + t + 0.15); });
  } catch {}
  toast('¡Listo! A la siguiente serie');
}

// ===================== Fin =====================
function renderFin(el, d, eid, refrescar) {
  const e = d.entrenos.find(x => x.id === eid);
  if (!e) { location.hash = ruta(); return; }
  const r = d.rutinas.find(x => x.id === e.rutina_id);
  const dur = e.fin ? Math.round((Date.parse(e.fin) - Date.parse(e.inicio)) / 60000) : 0;
  const vol = G.volumenDe(d, e.id);
  const nSeries = G.seriesDe(d, e.id).filter(s => s.hecha).length;
  const recs = G.recordsDe(d, e.id);
  const antes = d.entrenos.filter(x => x.fin && x.id !== e.id && x.rutina_id === e.rutina_id && x.inicio < e.inicio).pop();
  const volAntes = antes ? G.volumenDe(d, antes.id) : 0;
  const cambio = volAntes ? Math.round((vol - volAntes) / volAntes * 100) : null;
  const sem = G.semana(d, G.fechaDe(e.inicio));
  const fecha = fechaCorta(G.fechaDe(e.inicio)).toUpperCase();
  el.innerHTML = `<div class="screen gym-fin">
    <div style="display: flex; justify-content: flex-end"><a href="${ruta()}" aria-label="Cerrar" style="width: 44px; height: 44px; border-radius: 50%; background: rgba(255,255,255,0.08); display: grid; place-items: center; color: #F2F2EE">${icon('close', 16, 2)}</a></div>
    <div style="margin-top: 24px; ${MONO}; color: #D3B36A">ENTRENO TERMINADO · ${fecha}</div>
    <h1 style="margin: 12px 0 0; font-weight: 300; font-size: 44px; line-height: 1.05; letter-spacing: -0.045em">${recs.length ? 'Brave.' : 'Bien hecho.'}<br>${esc(r?.nombre || 'Entreno')}, hecho.</h1>
    <div style="margin-top: 26px">${minis([['Duración', `${dur}′`], ['Volumen', Math.round(vol).toLocaleString('es-CO'), 'kg'], ['Series', nSeries]])}</div>
    ${recs.length ? `<section style="margin-top: 14px; ${CARD}; padding: 4px 18px; border-color: rgba(201,162,74,0.45)">${recs.map((x, i) => `<div style="display: flex; align-items: center; gap: 14px; padding: 14px 0; ${i ? LINEA : ''}">${chip('trofeo', 42, 14, `color: ${ORO}; background: rgba(201,162,74,0.15)`)}<div style="flex: 1; min-width: 0"><div style="font-size: 15px">Nuevo récord · ${esc(x.ej.nombre)}</div><div style="font-size: 12px; color: rgba(255,255,255,0.55)">antes ${G.kg(x.antes.kg)} kg × ${x.antes.reps}</div></div><span style="font-size: 16px; color: #D3B36A; white-space: nowrap">${G.serieTxt(x.ahora)}</span></div>`).join('')}</section>` : ''}
    <div style="margin-top: 14px; padding: 16px 18px; border-radius: 22px; background: rgba(255,255,255,0.05); font-size: 14px; line-height: 1.55; color: rgba(255,255,255,0.75)">${cambio !== null ? `Levantaste <b style="font-weight: 600; color: #F2F2EE">${Math.abs(cambio)}% ${cambio >= 0 ? 'más' : 'menos'}</b> que la última vez que hiciste ${esc(r?.nombre || 'esta rutina')}. ` : 'Primer registro de esta rutina: desde aquí se mide tu progreso. '}Llevas ${sem.n} de ${sem.meta} entrenos esta semana.</div>
    ${e.nota ? `<div style="margin-top: 10px; padding: 0 6px; display: flex; gap: 8px; font-size: 13px; color: rgba(255,255,255,0.65)">${icon('note', 15)}${esc(e.nota)}</div>` : ''}
    <div style="margin-top: 28px; display: grid; grid-template-columns: 1fr 1.3fr; gap: 10px"><button data-nota style="height: 56px; border-radius: 28px; background: rgba(255,255,255,0.07); border: 1px solid rgba(255,255,255,0.12); font-size: 15px">${e.nota ? 'Editar nota' : 'Añadir nota'}</button><a href="${ruta()}" style="${BTN}">Listo</a></div>
  </div>`;
  el.querySelector('[data-nota]').onclick = () => {
    const { el: ov, close } = openOverlay(`${encabezado('NOTA DEL ENTRENO')}<textarea name="nota" rows="4" placeholder="¿Cómo te sentiste? ¿Algo para la próxima?" style="margin-top: 16px; width: 100%; border-radius: 18px; border: 0; padding: 14px; background: rgba(255,255,255,0.06); color: #F2F2EE; font: inherit; font-size: 15px; outline: none; resize: vertical">${esc(e.nota || '')}</textarea>`);
    const sh = ov.querySelector('.sheet'); sh.querySelector('textarea').focus();
    cerrarCon(sh, close, async () => { await G.guardarEntreno({ id: e.id, nota: sh.querySelector('textarea').value.trim() || null }); close(); refrescar(); });
  };
}

// ===================== Progreso =====================
function renderProgreso(el, d, ejId, refrescar) {
  const hoyF = hoy();
  const top = G.principales(d, 6);
  const ej = d.ejercicios.find(x => x.id === ejId) || top[0];
  const lista = ej && !top.some(x => x.id === ej.id) ? [ej, ...top] : top;
  const h = ej ? G.historia(d, ej.id) : [];
  const desde = addDays(hoyF, -183), h6 = h.filter(x => x.fecha >= desde);
  const ult = h[h.length - 1], primero = h6[0];
  const cambio = ult && primero && primero.rm ? Math.round((ult.rm - primero.rm) / primero.rm * 100) : null;
  const mejorSerie = h.slice().sort((a, b) => b.top.rm - a.top.rm)[0];
  const masVol = h.slice().sort((a, b) => b.volumen - a.volumen)[0];
  const meses = [...new Set((h6.length ? h6 : h).map(x => parseISO(x.fecha).toLocaleDateString('es-CO', { month: 'short' }).replace('.', '').toUpperCase()))];

  // Calendario del mes
  const hd = parseISO(hoyF), y = hd.getFullYear(), m = hd.getMonth();
  const nDias = new Date(y, m + 1, 0).getDate(), primerDia = (new Date(y, m, 1).getDay() + 6) % 7;
  const entrenados = new Set(d.entrenos.filter(e => e.fin).map(e => G.fechaDe(e.inicio)));
  const planDias = new Set(d.rutinas.flatMap(r => r.dias || []));
  const fechaDia = k => `${y}-${String(m + 1).padStart(2, '0')}-${String(k).padStart(2, '0')}`;
  let nHechos = 0, nVienen = 0;
  const celdas = [...Array(primerDia).fill('<span></span>'), ...Array.from({ length: nDias }, (_, k) => {
    const f = fechaDia(k + 1), hecho = entrenados.has(f), plan = f > hoyF && planDias.has(G.diaISO(f)), esHoy = f === hoyF;
    if (hecho) nHechos++; if (plan) nVienen++;
    return `<span style="height: 40px; border-radius: 12px; display: grid; place-items: center; font-size: 13px; ${hecho ? `background: ${ACC}; color: #10110C` : plan ? 'border: 1px dashed rgba(255,255,255,0.3)' : 'color: rgba(255,255,255,0.6)'}; ${esHoy ? `outline: 1.5px solid ${ORO}; outline-offset: 1px` : ''}">${k + 1}</span>`;
  })];
  const grupos = G.seriesPorGrupo(d, hoyF);
  const bajos = grupos.filter(x => x.meta && x.hechas < x.meta);

  el.innerHTML = `<div class="screen gym-prog">
    <div style="display: flex; align-items: center; gap: 14px">${volver(ruta())}${h1('Progreso')}</div>
    ${lista.length ? `<div style="margin-top: 18px; display: flex; gap: 6px; overflow-x: auto; padding-bottom: 4px">${lista.map(x => `<a href="${ruta('progreso', x.id)}" style="flex: none; padding: 8px 14px; border-radius: 16px; font-size: 13px; color: #F2F2EE; ${x.id === ej?.id ? `background: rgba(140,154,85,0.3); border: 1px solid ${ACC}` : 'background: rgba(255,255,255,0.06); border: 1px solid transparent'}">${esc(x.nombre)}</a>`).join('')}</div>` : ''}
    <div class="gym-prog-grid">
    ${ej && h.length ? `<section class="gp-rm" style="${CARD}; padding: 22px">
      <div style="${MONO}">FUERZA ESTIMADA · 1RM · ${esc(ej.nombre.toUpperCase())}</div>
      <div style="margin-top: 10px; display: flex; align-items: baseline; gap: 10px"><span style="font-weight: 300; font-size: 48px; line-height: 1; letter-spacing: -0.045em">${G.kg(ult.rm)}</span><span style="font-size: 14px; color: rgba(255,255,255,0.55)">kg</span>${cambio !== null && h6.length > 1 ? `<span style="font-size: 14px; color: ${cambio >= 0 ? UP : '#D3B36A'}">${cambio >= 0 ? '▲' : '▼'} ${Math.abs(cambio)}%</span>` : ''}</div>
      <div style="margin-top: 18px">${grafica((h6.length ? h6 : h).map(x => x.rm), { h: 130, color: ORO })}</div>
      <div style="margin-top: 8px; display: flex; justify-content: space-between; ${MONO}">${meses.map(x => `<span>${x}</span>`).join('')}</div>
    </section>
    <div class="gp-stats">${minis([['1RM estimado', `${G.kg(ult.rm)} kg`, ''], ['Mejor serie', G.serieTxt(mejorSerie.top), ''], ['Más volumen', `${Math.round(masVol.volumen).toLocaleString('es-CO')} kg`, '']])}
      <div style="margin-top: 6px; display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 8px; font-size: 11px; color: rgba(255,255,255,0.5); padding: 0 4px"><span>${primero && h6.length > 1 ? `${ult.rm >= primero.rm ? '+' : '−'}${G.kg(Math.abs(ult.rm - primero.rm))} kg en 6 meses` : 'calculado con tu mejor serie'}</span><span>${G.hace(mejorSerie.fecha, hoyF)}</span><span>en una sesión</span></div></div>`
      : `<section class="gp-rm" style="${CARD}; padding: 22px; font-size: 14px; line-height: 1.5; color: rgba(255,255,255,0.7)">${d.rutinas.length ? 'Cuando termines tu primer entreno, aquí verás cómo sube tu fuerza en cada ejercicio.' : 'Primero arma tus rutinas en Gym.'}</section>`}
    <section class="gp-cal">
      <div style="display: flex; justify-content: space-between; align-items: baseline"><h2 style="margin: 0; font-weight: 400; font-size: 20px; letter-spacing: -0.02em">${hd.toLocaleDateString('es-CO', { month: 'long' }).replace(/^./, c => c.toUpperCase())}</h2><span style="font-size: 13px; color: rgba(255,255,255,0.6)">${nHechos} ${nHechos === 1 ? 'entreno' : 'entrenos'}${nVienen ? ` · ${nVienen} por venir` : ''}</span></div>
      <div style="margin-top: 12px; ${CARD}; padding: 18px">
        <div style="display: grid; grid-template-columns: repeat(7, minmax(0, 1fr)); gap: 6px; text-align: center">${DIAS.map(x => `<span style="${MONO}; padding-bottom: 4px">${x}</span>`).join('')}${celdas.join('')}</div>
        <div style="margin-top: 14px; display: flex; gap: 16px; font-size: 12px; color: rgba(255,255,255,0.6)"><span style="display: flex; align-items: center; gap: 6px"><i style="width: 10px; height: 10px; border-radius: 3px; background: ${ACC}"></i>Entrenaste</span><span style="display: flex; align-items: center; gap: 6px"><i style="width: 10px; height: 10px; border-radius: 3px; border: 1px dashed rgba(255,255,255,0.4)"></i>Planeado</span></div>
      </div>
    </section>
    ${grupos.length ? `<section class="gp-mus">
      <div style="display: flex; justify-content: space-between; align-items: baseline"><h2 style="margin: 0; font-weight: 400; font-size: 20px; letter-spacing: -0.02em">Series por músculo</h2><span style="font-size: 13px; color: rgba(255,255,255,0.6)">esta semana</span></div>
      <div style="margin-top: 12px; ${CARD}; padding: 18px 20px; display: grid; gap: 14px">${grupos.map(x => `<div style="display: grid; grid-template-columns: 80px 1fr 60px; gap: 12px; align-items: center; font-size: 14px"><span>${x.g}</span>${barra(x.meta ? x.hechas / x.meta * 100 : 100, x.meta && x.hechas < x.meta * 0.85 ? ORO : ACC)}<span style="text-align: right; color: rgba(255,255,255,0.65)">${x.hechas} / ${x.meta}</span></div>`).join('')}
        <div style="font-size: 12px; line-height: 1.5; color: rgba(255,255,255,0.55)">${bajos.length ? `${bajos.map(x => x.g).join(' y ').replace(/ y (?=.* y )/g, ', ')} ${bajos.length === 1 ? 'va' : 'van'} por debajo de lo que planeaste para la semana.` : 'Vas al día con lo que planeaste para la semana.'}</div>
      </div>
    </section>` : ''}
    </div>
  </div>`;
}
