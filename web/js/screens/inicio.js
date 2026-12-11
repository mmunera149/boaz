// Inicio: tablero del día, según el diseño aprobado (iPhone en una columna, Mac en tres).
import * as T from '../tareas.js';
import { esc, icon, hoy, addDays, fechaLarga, saludo, hora, toast, duracion } from '../util.js';
import { fraseDelDia } from '../frases.js';
import { abrirRapido } from './rapido.js';
import { abrirTarea, abrirEstancada } from './tarea.js';

const PREGUNTAS = [
  '¿Por qué estás agradecido hoy?', '¿Qué te dio paz hoy?', '¿Dónde viste a Dios hoy?',
  '¿Qué aprendiste hoy?', '¿Qué harías distinto mañana?', '¿A quién quieres agradecerle algo?', '¿Qué te dio fuerza hoy?',
];

const head = (ic, titulo, derecha = '', href = '') => `<div class="dhead"><span class="ic">${icon(ic, 17)}</span>${href ? `<a class="tt" href="${href}">${titulo}</a>` : `<span class="tt">${titulo}</span>`}${derecha}</div>`;
const pronto = '<span class="tag">Pronto</span>';
const ahoraHHMM = () => { const d = new Date(); return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`; };

// Puntaje simple mientras no existan hábitos: porcentaje de tareas del día hechas.
const puntaje = ts => ts.length ? Math.round(ts.filter(t => t.hecha).length / ts.length * 100) : null;

export async function renderInicio(el, refrescar) {
  const h = hoy();
  const desde = addDays(h, -13);
  const [areas, delDia, ultimos, estancadas] = await Promise.all([T.areas(), T.delDia(h), T.entre(desde, h), T.estancadas()]);
  const frase = fraseDelDia(h);
  const esVerso = frase.cita.includes('NVI');
  const hechas = delDia.filter(t => t.hecha).length;
  const enfoque = delDia.filter(t => t.hecha).reduce((s, t) => s + (t.duracion_min || 0), 0);

  // Puntaje y barras de los últimos 14 días
  const dias = Array.from({ length: 14 }, (_, i) => addDays(desde, i));
  const pts = dias.map(d => puntaje(d === h ? delDia : ultimos.filter(t => t.fecha === d)));
  const hoyPts = pts[13];
  const previos = pts.slice(6, 13).filter(p => p !== null);
  const prom = previos.length ? Math.round(previos.reduce((a, b) => a + b, 0) / previos.length) : null;
  const dif = hoyPts !== null && prom !== null ? hoyPts - prom : null;
  const etiqueta = hoyPts === null ? 'Sin tareas para hoy' : hoyPts >= 80 ? 'Gran día' : hoyPts >= 50 ? 'Buen día · constante' : hoyPts > 0 ? 'En camino' : 'Apenas empieza';

  // Agenda de hoy en línea de tiempo: primero las que tienen hora, luego las demás.
  const conHora = delDia.filter(t => t.hora).sort((a, b) => a.hora.localeCompare(b.hora));
  const sinHora = T.ordenar(delDia.filter(t => !t.hora));
  const ahora = ahoraHHMM();
  const siguiente = [...conHora, ...sinHora].find(t => !t.hecha && (!t.hora || t.hora.slice(0, 5) >= ahora)) || [...conHora, ...sinHora].find(t => !t.hecha);
  let filas = '', lineaPuesta = false;
  const linea = () => `<div class="now" aria-hidden="true"><b>${ahora}</b><i></i></div>`;
  for (const t of conHora) {
    if (!lineaPuesta && t.hora.slice(0, 5) > ahora) { filas += linea(); lineaPuesta = true; }
    filas += fila(t, hora(t.hora));
  }
  if (!lineaPuesta && conHora.length) filas += linea();
  for (const t of sinHora) filas += fila(t, '—');
  function fila(t, hh) {
    const a = T.areaDe(areas, t.area_id);
    const cls = t.hecha ? 'done' : t === siguiente ? 'cur' : '';
    const arr = !t.hecha && t.dias_arrastrada > 0 ? ` <span class="gold" style="font-weight:400">↻${t.dias_arrastrada}d</span>` : '';
    return `<div class="r" data-tarea="${t.id}"><span class="h">${hh}</span>
      <div class="p ${cls}"><button class="n" data-abrir style="text-align:left">${t.prioridad === 3 && !t.hecha ? '<span class="gold">! </span>' : ''}${esc(t.titulo)}${arr}</button>
      <button class="dotbtn" data-marcar aria-label="${t.hecha ? 'Desmarcar' : 'Marcar como hecha'}: ${esc(t.titulo)}" style="background:${a.color};opacity:${t.hecha ? .5 : 1}">${t.hecha ? icon('check', 13, 2.4) : ''}</button></div></div>`;
  }

  const verse = `<section class="verse a-verse" style="height:auto;min-height:220px">
      <div class="a"></div><div class="b"></div><div class="c"></div>
      <div class="top between"><span class="mono" style="font-size:11px;color:rgba(255,255,255,.85)">${esc(esVerso ? frase.cita : 'Frase del día')}</span></div>
      <p style="position:relative;left:auto;right:auto;bottom:auto;padding:96px 22px 20px;font-size:23px">${esc(frase.texto)}</p>
    </section>`;

  const score = `<section class="dcard a-score">
      ${head('bolt', 'Puntaje del día', '<span class="tag">Hoy</span>')}
      <div class="between" style="margin-top:14px;align-items:flex-end">
        <div><div class="big" style="font-size:56px;line-height:.9">${hoyPts ?? '—'}</div><div class="small muted" style="margin-top:6px">${etiqueta}</div></div>
        ${dif !== null ? `<span class="small" style="font-weight:500;padding:6px 10px;border-radius:14px;background:var(--olive);color:#0A0A08">${dif >= 0 ? '↑' : '↓'} ${Math.abs(dif)} vs semana</span>` : ''}
      </div>
      <div class="scorebars" aria-hidden="true">${pts.map((p, i) => `<span style="height:${p === null ? 8 : Math.max(8, p)}%;background:${p === null ? 'rgba(255,255,255,0.1)' : i === 13 ? 'var(--gold)' : 'var(--olive)'}"></span>`).join('')}</div>
      <div style="margin-top:14px;display:grid;grid-template-columns:repeat(3,1fr);gap:8px">
        <div class="mini"><div class="k">Tareas</div><div class="v">${hechas}<span class="faint">/${delDia.length}</span></div></div>
        <div class="mini"><div class="k">Hábitos</div><div class="v faint">—</div></div>
        <div class="mini"><div class="k">Enfoque</div><div class="v">${enfoque ? duracion(enfoque) : '<span class="faint">—</span>'}</div></div>
      </div>
    </section>`;

  const agenda = `<section class="dcard a-agenda">
      ${head('cal', 'Agenda de hoy', '<a class="link" href="#/agenda" style="font-size:12px">Ver todo</a>')}
      ${estancadas.length ? `<button class="banner" data-estancada style="width:100%;text-align:left;margin-top:14px;padding:10px 14px"><span class="gold">${icon('repeat', 16)}</span><span class="grow small">${estancadas.length === 1 ? 'Una tarea lleva días esperando' : estancadas.length + ' tareas llevan días esperando'}</span>${icon('next', 14)}</button>` : ''}
      ${delDia.length ? `<div class="tl" data-lista>${filas}</div>
        <div class="legend">${areas.map(a => `<span><span style="color:${a.color}">●</span> ${esc(a.nombre)}</span>`).join('')}</div>`
        : `<div class="vacio">Nada para hoy. <button class="link" data-nueva style="font-size:13px">Agregar una tarea</button></div>`}
    </section>`;

  const budget = `<a class="dcard a-budget" href="#/finanzas">
      ${head('finanzas', 'Presupuesto ›', '')}
      <div style="display:flex;justify-content:center;margin-top:14px;position:relative">${gauge()}<span style="position:absolute;bottom:0;font-size:24px;font-weight:500" class="faint">—</span></div>
      <div class="vacio" style="border-top:1px solid var(--line);padding-top:12px">Aquí verás cuánto puedes gastar hoy.</div>
      <div class="mt8">${pronto}</div>
    </a>`;

  const habits = `<a class="dcard a-habits" href="#/habitos">
      <div class="between"><span style="font-size:15px;font-weight:500">Hábitos ›</span><span class="small faint">—</span></div>
      <div style="margin-top:14px;display:grid;grid-template-columns:repeat(4,1fr);gap:8px;justify-items:center">${'<span style="width:100%;max-width:34px;aspect-ratio:1;border-radius:50%;border:1px dashed rgba(255,255,255,0.25)"></span>'.repeat(8)}</div>
      <div class="mt12">${pronto}</div>
    </a>`;

  const gym = `<a class="dcard a-gym" href="#/gym" style="background:#0E0D0A">
      <div class="blob" style="right:-50px;bottom:-60px;width:200px;height:200px;background:var(--gold-glow);opacity:.45;filter:blur(40px)"></div>
      <div class="between"><span style="font-size:15px;font-weight:500">Gym ›</span><span class="mono">Hoy</span></div>
      <div style="font-size:20px;font-weight:500;letter-spacing:-0.03em;margin-top:10px">Tu rutina</div>
      <div style="margin-top:10px;display:grid;grid-template-columns:repeat(7,1fr);gap:3px" aria-hidden="true">${'<span style="height:16px;border-radius:4px;background:rgba(255,255,255,0.1)"></span>'.repeat(7)}</div>
      <div class="mt12">${pronto}</div>
    </a>`;

  const metas = `<a class="dcard a-metas" href="#/metas">
      ${head('meta', `Metas ${new Date().getFullYear()} ›`, '<span class="mono" style="color:var(--gold-light)">Brave</span>')}
      <div class="vacio">Tus metas del año, con su avance conectado a tareas, hábitos, gym y ahorro.</div>
      <div class="mt12">${pronto}</div>
    </a>`;

  const viaje = `<a class="dcard a-viaje" href="#/viajes">
      <div class="blob" style="right:-70px;top:-70px;width:260px;height:260px;background:var(--gold-glow);opacity:.3;filter:blur(60px)"></div>
      <div class="between"><span style="font-size:15px;font-weight:500">Meta de viaje · ${new Date().getFullYear() + 1}</span><span style="width:36px;height:36px;border-radius:50%;background:var(--olive);color:#0A0A08;display:grid;place-items:center">${icon('viaje', 15)}</span></div>
      <div class="row mono" style="margin-top:14px"><span>MDE</span><span class="grow" style="border-top:1px dashed rgba(255,255,255,0.3)"></span>${icon('viaje', 13)}<span class="grow" style="border-top:1px dashed rgba(255,255,255,0.3)"></span><span>?</span></div>
      <div class="big" style="font-size:38px;margin-top:14px">¿A dónde?</div>
      <div class="bar mt12"><i style="width:0"></i></div>
      <div class="between small muted mt8"><span>Tu próximo destino y su ahorro</span>${pronto}</div>
    </a>`;

  const pregunta = PREGUNTAS[Number(h.slice(-2)) % PREGUNTAS.length];
  const journal = `<section class="dcard a-journal" style="display:flex;flex-direction:column;gap:18px">
      ${head('journal', 'Journal ›', '<span class="small muted">pregunta de hoy</span>')}
      <div style="font-weight:300;font-size:28px;letter-spacing:-0.03em;line-height:1.15">${pregunta}</div>
      <div class="row"><button class="btn primary sm" data-pronto="Journal" style="height:44px;padding:0 22px">Escribir</button><button class="btn glass sm" data-pronto="Journal" style="height:44px">Ver entradas</button></div>
    </section>`;

  el.innerHTML = `<div class="screen wide">
    <div class="between inicio-top">
      <a class="icon-btn" href="#/mas" aria-label="Mi perfil y más" style="background:rgba(140,154,85,0.22);border-color:var(--olive);color:var(--olive-pale)">${icon('user', 18)}</a>
      <button class="icon-btn primary" data-rapido aria-label="Agregar rápido">${icon('plus', 20, 2)}</button>
    </div>
    <h1 class="title" style="font-size:46px;margin-top:18px">${saludo()}</h1>
    <div class="muted" style="margin-top:6px;font-size:15px">${fechaLarga(h)}</div>
    <div class="dash">
      <div class="col">${verse}${score}</div>
      <div class="col">${agenda}${metas}</div>
      <div class="col">${budget}${habits}${gym}</div>
      <div class="fila">${viaje}${journal}</div>
    </div>
  </div>`;

  // Acciones
  el.querySelector('[data-rapido]').onclick = () => abrirRapido(refrescar);
  el.querySelector('[data-nueva]')?.addEventListener('click', () => abrirTarea({ alGuardar: refrescar }));
  el.querySelector('[data-estancada]')?.addEventListener('click', () => abrirEstancada(estancadas[0], refrescar));
  el.querySelectorAll('[data-pronto]').forEach(b => b.onclick = () => toast(b.dataset.pronto + ' llega en un próximo paso'));
  const lista = el.querySelector('[data-lista]');
  if (lista) lista.addEventListener('click', async e => {
    const r = e.target.closest('[data-tarea]'); if (!r) return;
    const t = delDia.find(x => x.id === r.dataset.tarea);
    if (e.target.closest('[data-marcar]')) { await T.marcar(t, !t.hecha); if (!t.hecha) toast('Hecha'); refrescar(); }
    else if (e.target.closest('[data-abrir]')) {
      if (!t.hecha && t.dias_arrastrada >= T.DIAS_ESTANCADA) abrirEstancada(t, refrescar);
      else abrirTarea({ tarea: t, alGuardar: refrescar });
    }
  });
}

function gauge(pct = 0) {
  let s = '';
  for (let i = 0; i < 30; i++) {
    const a = Math.PI * (1 - i / 29);
    const x1 = 75 + 54 * Math.cos(a), y1 = 78 - 54 * Math.sin(a), x2 = 75 + 66 * Math.cos(a), y2 = 78 - 66 * Math.sin(a);
    s += `<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="${i < pct * 30 ? '#8C9A55' : 'rgba(255,255,255,0.18)'}" stroke-width="2" stroke-linecap="round"/>`;
  }
  return `<svg width="150" height="84" viewBox="0 0 150 84" aria-hidden="true">${s}</svg>`;
}
