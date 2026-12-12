// Journal: inicio con la pregunta del día, el ánimo de la semana, etiquetas y entradas; y la pantalla para escribir.
import * as J from '../journal.js';
import { esc, icon, hoy, toast, confirmar, parseISO, addDays, diffDays, DIAS } from '../util.js';
import { LOCALE } from '../config.js';
import { fraseDelDia } from '../frases.js';
import { ACC, CARD, MONO, h1, volver, nota } from './estilo.js';

const ruta = (...p) => `#/journal${p.length ? '/' + p.join('/') : ''}`;
const TAGM = t => `<span style="height: 24px; padding: 0 9px; border-radius: 12px; display: inline-flex; align-items: center; font-family: 'Geist Mono', monospace; font-size: 10px; letter-spacing: 0.06em; background: rgba(255,255,255,0.06); color: rgba(255,255,255,0.7)">${esc(t.toUpperCase())}</span>`;
const redondo = (attr, ic, label) => `<button ${attr} aria-label="${label}" style="width: 44px; height: 44px; flex: none; border-radius: 50%; background: rgba(255,255,255,0.08); border: 1px solid rgba(255,255,255,0.14); color: #F2F2EE; display: grid; place-items: center">${icon(ic, 18)}</button>`;
const errorJ = e => /relation|does not exist|schema cache/i.test(e?.message || '') ? 'Falta un paso en Supabase para el journal' : 'No se pudo guardar';
const hhmm = ts => new Date(ts).toLocaleTimeString(LOCALE, { hour: 'numeric', minute: '2-digit', hour12: false });
function cuandoTxt(e, h = hoy()) {
  const f = J.fechaDe(e), d = diffDays(h, f);
  if (d === 0) return `Hoy · ${hhmm(e.creado_en)}`;
  if (d === 1) return `Ayer · ${hhmm(e.creado_en)}`;
  const t = parseISO(f).toLocaleDateString(LOCALE, { weekday: 'short', day: 'numeric', month: 'short', ...(f.slice(0, 4) !== h.slice(0, 4) ? { year: 'numeric' } : {}) }).replace(/\./g, '');
  return t.replace(/^./, c => c.toUpperCase());
}

export async function renderJournal(el, resto, refrescar) {
  J.olvidar();
  let xs;
  try { xs = await J.todas(); } catch (e) { console.error(e); el.innerHTML = `<div class="screen">${h1('Journal')}${nota(errorJ(e) + '. Escríbeme y lo revisamos.')}</div>`; return; }
  if (resto[0]) { busca = ''; }
  if (resto[0] === 'nueva') return renderEditor(el, xs, null, resto[1] === 'dictar', J.TIPOS[resto[1]] ? resto[1] : 'diario');
  if (resto[0]) { const e = xs.find(x => x.id === resto[0]); if (e) return renderEditor(el, xs, e); }
  return renderInicioJ(el, xs);
}

// ===================== Inicio =====================
let filtro = 'Todo', busca = '', cuantas = 15, tipoF = 'todo';
function renderInicioJ(el, xs) {
  const h = hoy();
  const preg = J.preguntaDe(h);
  const hoyXs = J.delDia(xs, h).filter(e => J.tipoDe(e) === 'diario');
  const sem = J.semana(xs, h);
  const rch = J.racha(xs, h);
  const rec = J.recuerdo(xs, h);
  const xsT = tipoF === 'todo' ? xs : xs.filter(e => J.tipoDe(e) === tipoF);
  const tags = J.etiquetasUsadas(xsT);
  const cuenta = t => xs.filter(e => J.tipoDe(e) === t).length;
  if (filtro !== 'Todo' && !tags.includes(filtro)) filtro = 'Todo';

  const pregunta = `<section style="${CARD}; padding: 22px; position: relative; isolation: isolate; overflow: hidden">
      <div aria-hidden="true" style="position: absolute; z-index: -1; right: -60px; bottom: -80px; width: 240px; height: 240px; border-radius: 50%; background: #C9A24A; opacity: 0.25; filter: blur(60px)"></div>
      <div style="display: flex; justify-content: space-between; gap: 10px"><span style="${MONO}">PREGUNTA DE HOY</span>${hoyXs.length ? `<span style="font-size: 12px; color: #A9B677">${icon('check', 12, 2.2)} Ya escribiste hoy</span>` : rch ? `<span style="display: inline-flex; align-items: center; gap: 3px; font-size: 12px; color: #D3B36A">${icon('llama', 13)}${rch} ${rch === 1 ? 'día' : 'días'}</span>` : ''}</div>
      <div style="margin-top: 12px; font-weight: 300; font-size: 28px; line-height: 1.15; letter-spacing: -0.03em">${esc(preg)}</div>
      <div style="margin-top: 18px; display: flex; gap: 8px">
        <a href="${ruta('nueva')}" style="flex: 1; height: 50px; border-radius: 25px; background: ${ACC}; color: #0A0A08; display: grid; place-items: center; font-size: 15px; font-weight: 600">${hoyXs.length ? 'Escribir otra' : 'Escribir'}</a>
        <a href="${ruta('nueva', 'dictar')}" aria-label="Dictar" style="width: 50px; height: 50px; border-radius: 50%; background: rgba(255,255,255,0.08); color: #F2F2EE; display: grid; place-items: center">${icon('mic', 19)}</a>
      </div>
    </section>`;
  const animo = `<section style="${CARD}; padding: 16px 18px">
      <div style="display: flex; justify-content: space-between"><span style="${MONO}">CÓMO TE HAS SENTIDO</span><span style="font-size: 12px; color: rgba(255,255,255,0.6)">esta semana</span></div>
      <div style="margin-top: 12px; display: flex; justify-content: space-between">${sem.map((x, i) => { const a = J.animo(x.animo); return `<div title="${a ? a[1] : ''}" style="display: flex; flex-direction: column; align-items: center; gap: 6px"><span style="font-family: 'Geist Mono', monospace; font-size: 10px; color: ${x.hoy ? '#D3B36A' : 'rgba(255,255,255,0.5)'}">${DIAS[i]}</span>${a ? `<span role="img" aria-label="${DIAS[i]}: ${a[1]}" style="width: 26px; height: 26px; border-radius: 50%; background: ${a[2]}"></span>` : `<span style="width: 26px; height: 26px; box-sizing: border-box; border-radius: 50%; ${x.n ? 'background: rgba(255,255,255,0.15)' : 'border: 1.5px dashed rgba(255,255,255,0.2)'}"></span>`}</div>`; }).join('')}</div>
      <div style="margin-top: 12px; display: flex; flex-wrap: wrap; gap: 4px 12px; font-size: 11px; color: rgba(255,255,255,0.55)">${J.ANIMOS.map(([, n, c]) => `<span style="display: inline-flex; align-items: center; gap: 5px"><span style="width: 8px; height: 8px; border-radius: 50%; background: ${c}"></span>${n}</span>`).join('')}</div>
    </section>`;
  const recuerdo = rec ? `<a href="${ruta(rec.e.id)}" style="display: block; padding: 16px 18px; border-radius: 24px; background: rgba(201,162,74,0.08); border: 1px solid rgba(201,162,74,0.25); color: #F2F2EE">
      <div style="${MONO}; color: #D3B36A">${rec.txt}</div>
      <p style="margin: 8px 0 0; font-size: 14px; line-height: 1.5; color: rgba(255,255,255,0.8)">“${esc(recorte(rec.e.texto, 160))}”</p></a>` : '';

  const q = busca.trim().toLowerCase();
  const vis = xsT.filter(e => (filtro === 'Todo' || (e.etiquetas || []).includes(filtro)) && (!q || (e.texto + ' ' + (e.pregunta || '') + ' ' + (e.etiquetas || []).join(' ')).toLowerCase().includes(q)));
  const tarjeta = (e, i) => { const a = J.animo(e.animo), tp = J.tipoDe(e); if (tp === 'frase') return tarjetaFrase(e, i); return `<a href="${ruta(e.id)}" style="display: block; color: #F2F2EE; padding: 18px; margin-top: ${i ? 10 : 0}px; ${CARD}; border-radius: 24px">
      <div style="display: flex; justify-content: space-between; align-items: center; gap: 10px"><span style="display: inline-flex; align-items: center; gap: 6px; font-size: 13px; color: rgba(255,255,255,0.6)">${tp === 'sueno' ? `<span style="color: #C6D08F">${icon('luna', 14)}</span>Sueño · ` : ''}${esc(cuandoTxt(e))}</span>${a ? `<span style="display: flex; align-items: center; gap: 6px; font-size: 12px; color: rgba(255,255,255,0.7)"><span style="width: 10px; height: 10px; border-radius: 50%; background: ${a[2]}"></span>${a[1]}</span>` : ''}</div>
      ${e.pregunta ? `<div style="margin-top: 8px; font-size: 13px; color: #D3B36A">${esc(e.pregunta)}</div>` : ''}
      <p style="margin: ${e.pregunta ? 6 : 10}px 0 0; font-size: 15px; line-height: 1.5; white-space: pre-line">${esc(recorte(e.texto, 220))}</p>
      ${J.etiquetasDe(e).length || e.versiculo ? `<div style="margin-top: 12px; display: flex; flex-wrap: wrap; gap: 6px">${J.etiquetasDe(e).map(TAGM).join('')}${e.versiculo ? `<span style="height: 24px; padding: 0 9px; border-radius: 12px; display: inline-flex; align-items: center; gap: 4px; font-size: 11px; color: rgba(255,255,255,0.6); background: rgba(255,255,255,0.04)">${icon('journal', 12)}${esc((e.versiculo.split('—')[1] || 'Versículo').trim())}</span>` : ''}</div>` : ''}
    </a>`; };
  const lista = !xs.length
    ? `<div style="${CARD}; border-radius: 24px; padding: 22px; font-size: 14px; line-height: 1.5; color: rgba(255,255,255,0.7)">Aquí van a quedar tus entradas. No tiene que ser largo: dos o tres líneas de cómo estuvo tu día ya cuentan.</div>`
    : vis.length ? vis.slice(0, cuantas).map(tarjeta).join('') + (vis.length > cuantas ? `<button data-mas style="margin-top: 12px; width: 100%; height: 46px; border-radius: 23px; background: rgba(255,255,255,0.06); font-size: 14px">Ver más (${vis.length - cuantas})</button>` : '')
    : nota(q ? `Nada con “${esc(busca)}”.` : filtro !== 'Todo' ? 'No hay entradas con esa etiqueta.' : tipoF === 'sueno' ? 'Aún no has anotado sueños. Cuando te despiertes con uno, escríbelo rápido.' : tipoF === 'frase' ? 'Aún no has guardado frases.' : 'Aún no hay entradas aquí.');
  const chips = tags.length ? `<div class="jr-chips" style="display: flex; gap: 6px; overflow-x: auto; scrollbar-width: none; margin: 0 -16px; padding: 0 16px">${['Todo', ...tags].map(t => `<button data-filtro="${esc(t)}" style="height: 32px; padding: 0 14px; flex: none; white-space: nowrap; border-radius: 16px; display: inline-flex; align-items: center; font-size: 13px; ${t === filtro ? `background: rgba(140,154,85,0.3); border: 1px solid ${ACC}` : 'background: rgba(255,255,255,0.06); color: rgba(255,255,255,0.75); border: 1px solid transparent'}">${t === 'Todo' ? 'Todas las etiquetas' : esc(t)}</button>`).join('')}</div>` : '';

  el.innerHTML = `<div class="screen jr">
    <div style="display: flex; align-items: center; gap: 12px">${volver('#/')}${h1('Journal')}${xs.length ? redondo('data-buscar', 'search', 'Buscar') : ''}</div>
    <div class="jr-grid">
      <div class="jr-izq">${pregunta}
        <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 10px">${[['sueno', 'Anotar un sueño', 'Antes de que se olvide'], ['frase', 'Guardar una frase', 'Algo que viste o leíste']].map(([t, n, s]) => `<a href="${ruta('nueva', t)}" style="${CARD}; border-radius: 24px; padding: 14px 16px; display: flex; flex-direction: column; gap: 10px; color: #F2F2EE"><span style="width: 36px; height: 36px; border-radius: 12px; background: ${t === 'sueno' ? 'rgba(140,154,85,0.22); color: #C6D08F' : 'rgba(201,162,74,0.18); color: #D3B36A'}; display: grid; place-items: center">${icon(J.TIPOS[t].ic, 18)}</span><span><span style="display: block; font-size: 14px; font-weight: 500">${n}</span><span style="font-size: 11px; color: rgba(255,255,255,0.55)">${s}</span></span></a>`).join('')}</div>
        ${animo}${recuerdo}</div>
      <div class="jr-der">
        <div data-caja-buscar style="display: ${busca ? 'block' : 'none'}"><input data-q value="${esc(busca)}" placeholder="Buscar en lo que has escrito" style="width: 100%; box-sizing: border-box; height: 46px; padding: 0 18px; border-radius: 23px; background: rgba(255,255,255,0.06); border: 1px solid rgba(255,255,255,0.12); color: #F2F2EE; font-size: 15px; outline: none"></div>
        ${xs.length ? `<div class="seg" style="margin: 0; font-size: 13px">${[['todo', 'Todo'], ['diario', 'Diario'], ['sueno', 'Sueños'], ['frase', 'Frases']].map(([k, n]) => `<button data-tipo="${k}" class="${tipoF === k ? 'on' : ''}" style="font-size: 13px; white-space: nowrap; display: flex; align-items: center; justify-content: center; gap: 4px">${n}${k !== 'todo' && cuenta(k) ? ` <span style="opacity: .55">${cuenta(k)}</span>` : ''}</button>`).join('')}</div>` : ''}
        ${chips}
        <div data-lista>${lista}</div>
        ${xs.length ? nota(`${xs.length} ${xs.length === 1 ? 'entrada' : 'entradas'}. Todo lo que escribes es privado: solo tú lo ves con tu cuenta.`) : ''}
      </div>
    </div>
  </div>`;
  const re = () => { const y = window.scrollY; renderInicioJ(el, xs); window.scrollTo(0, y); };
  el.querySelectorAll('[data-tipo]').forEach(b => b.addEventListener('click', () => { tipoF = b.dataset.tipo; filtro = 'Todo'; cuantas = 15; re(); }));
  el.querySelectorAll('[data-filtro]').forEach(b => b.addEventListener('click', () => { filtro = b.dataset.filtro; cuantas = 15; re(); }));
  el.querySelector('[data-mas]')?.addEventListener('click', () => { cuantas += 30; re(); });
  el.querySelector('[data-buscar]')?.addEventListener('click', () => { const c = el.querySelector('[data-caja-buscar]'); const ab = c.style.display === 'none'; c.style.display = ab ? 'block' : 'none'; if (ab) c.querySelector('input').focus(); else if (busca) { busca = ''; re(); } });
  const inp = el.querySelector('[data-q]');
  let t; inp?.addEventListener('input', () => { clearTimeout(t); t = setTimeout(() => { busca = inp.value; const pos = inp.selectionStart; re(); const n = el.querySelector('[data-q]'); n.focus(); n.setSelectionRange(pos, pos); }, 250); });
}
const tarjetaFrase = (e, i) => `<a href="${ruta(e.id)}" style="display: block; color: #F2F2EE; padding: 20px 20px 18px; margin-top: ${i ? 10 : 0}px; border-radius: 24px; background: linear-gradient(160deg, rgba(201,162,74,0.12), rgba(255,255,255,0.02)); border: 1px solid rgba(201,162,74,0.25)">
    <div style="color: #D3B36A">${icon('comillas', 20)}</div>
    <p style="margin: 8px 0 0; font-weight: 300; font-size: 20px; line-height: 1.35; letter-spacing: -0.015em; white-space: pre-line">${esc(recorte(e.texto, 280))}</p>
    <div style="margin-top: 12px; display: flex; justify-content: space-between; align-items: center; gap: 10px; flex-wrap: wrap"><span style="font-size: 13px; color: #D3B36A">${e.pregunta ? '— ' + esc(e.pregunta) : ''}</span><span style="font-size: 12px; color: rgba(255,255,255,0.45)">${esc(cuandoTxt(e).split(' · ')[0])}</span></div>
    ${J.etiquetasDe(e).length ? `<div style="margin-top: 10px; display: flex; flex-wrap: wrap; gap: 6px">${J.etiquetasDe(e).map(TAGM).join('')}</div>` : ''}
  </a>`;
const recorte = (s, n) => { s = String(s || '').trim(); return s.length > n ? s.slice(0, n).replace(/\s+\S*$/, '') + '…' : s; };

// ===================== Escribir / editar =====================
function renderEditor(el, xs, e, dictarYa = false, tipo = 'diario') {
  if (e) tipo = J.tipoDe(e);
  const esFrase = tipo === 'frase', esSueno = tipo === 'sueno';
  const h = hoy();
  const b = !e ? J.borrador(tipo) : null;
  const st = e ? { animo: e.animo, pregunta: e.pregunta, texto: e.texto, etiquetas: J.etiquetasDe(e), versiculo: e.versiculo }
    : b && (b.fecha === h || tipo === 'frase') ? b : { animo: null, pregunta: tipo === 'diario' ? J.preguntaDe(h) : null, texto: '', etiquetas: [], versiculo: null, fecha: h };
  const fr = fraseDelDia(h);
  const versoHoy = `${fr.texto} — ${fr.cita.replace(' · NVI', '')}`;
  const cuando = e ? new Date(e.creado_en) : new Date();
  const cab = cuando.toLocaleDateString(LOCALE, { weekday: 'short', day: 'numeric', month: 'short' }).replace(/\./g, '').toUpperCase() + ' · ' + hhmm(cuando);
  const sugeridas = [...new Set([...J.etiquetasUsadas(xs.filter(x => J.tipoDe(x) === tipo)), ...(J.BASE_TIPO[tipo] || J.ETIQUETAS_BASE)])];
  let rec = null;
  const PuedeDictar = !!(window.SpeechRecognition || window.webkitSpeechRecognition);

  const pintar = () => {
    el.innerHTML = `<div class="screen jr-ed">
      <div style="display: flex; justify-content: space-between; align-items: center; gap: 10px"><a href="${ruta()}" data-cancelar style="font-size: 15px; color: rgba(255,255,255,0.75)">Cancelar</a><span style="${MONO}; font-size: 11px; text-align: center">${tipo !== 'diario' ? J.TIPOS[tipo].n.toUpperCase() + ' · ' : ''}${esc(esFrase ? cab.split(' · ')[0] : cab)}</span><button data-guardar style="height: 36px; padding: 0 16px; border-radius: 18px; background: ${ACC}; color: #0A0A08; font-size: 14px; font-weight: 600">Guardar</button></div>
      ${esFrase ? '' : `<div style="margin-top: 22px; ${MONO}">${esSueno ? '¿CÓMO TE DESPERTASTE?' : '¿CÓMO TE SIENTES?'}</div>
      <div style="margin-top: 10px; display: flex; gap: 6px">${J.ANIMOS.map(([n, nom, c]) => `<button data-animo="${n}" aria-pressed="${st.animo === n}" style="flex: 1; min-width: 0; display: flex; flex-direction: column; align-items: center; gap: 6px; padding: 10px 0; border-radius: 16px; ${st.animo === n ? `background: rgba(140,154,85,0.25); border: 1px solid ${ACC}` : 'background: rgba(255,255,255,0.04); border: 1px solid transparent'}"><span style="width: 18px; height: 18px; border-radius: 50%; background: ${c}"></span><span style="font-size: 11px; color: rgba(255,255,255,0.8)">${nom}</span></button>`).join('')}</div>`}
      ${tipo !== 'diario' ? '' : st.pregunta ? `<div style="margin-top: 22px; display: flex; align-items: flex-start; gap: 10px"><div style="flex: 1; font-size: 15px; color: #D3B36A">${esc(st.pregunta)}</div><button data-otra-preg aria-label="Otra pregunta" title="Otra pregunta" style="color: rgba(255,255,255,0.5)">${icon('repeat', 15)}</button><button data-sin-preg aria-label="Escribir sin pregunta" title="Sin pregunta" style="color: rgba(255,255,255,0.5)">${icon('close', 15)}</button></div>` : `<button data-otra-preg style="margin-top: 22px; font-size: 13px; color: rgba(255,255,255,0.5)">+ Usar una pregunta</button>`}
      ${esFrase ? `<div style="margin-top: 24px; color: #D3B36A">${icon('comillas', 26)}</div>` : ''}<textarea data-texto placeholder="${esFrase ? 'Escribe la frase…' : esSueno ? '¿Qué soñaste? Escríbelo apenas te despiertes, antes de que se olvide…' : 'Escribe lo que quieras…'}" style="margin-top: ${esSueno ? 22 : 10}px;${esFrase ? ' font-weight: 300 !important; font-size: 24px !important; line-height: 1.35 !important; min-height: 120px !important;' : ''} width: 100%; box-sizing: border-box; min-height: 180px; resize: none; overflow: hidden; border: 0; background: transparent; color: #F2F2EE; font: inherit; font-size: 18px; line-height: 1.55; letter-spacing: -0.005em; outline: none; caret-color: #A9B677">${esc(st.texto)}</textarea>
      ${esFrase ? `<input data-fuente value="${esc(st.pregunta || '')}" placeholder="¿De quién es o dónde la viste?" style="margin-top: 6px; width: 100%; box-sizing: border-box; height: 46px; padding: 0 16px; border-radius: 23px; background: rgba(255,255,255,0.05); border: 1px solid rgba(255,255,255,0.1); color: #D3B36A; font-size: 15px; outline: none">` : ''}
      ${st.versiculo ? `<section style="margin-top: 12px; padding: 14px 16px; border-radius: 20px; background: rgba(255,255,255,0.04); border: 1px solid rgba(255,255,255,0.08)">
        <div style="display: flex; align-items: center; gap: 8px; ${MONO}">${icon('journal', 13)}<span style="flex: 1">VERSÍCULO ${st.versiculo === versoHoy ? 'DE HOY · ' : ''}ADJUNTO</span><button data-verso aria-label="Quitar versículo" style="color: rgba(255,255,255,0.5)">${icon('close', 14)}</button></div>
        <div style="margin-top: 8px; font-size: 14px; line-height: 1.5; color: rgba(255,255,255,0.8)">“${esc(st.versiculo.split(' — ')[0])}” <span style="color: rgba(255,255,255,0.5)">${esc(st.versiculo.split(' — ')[1] || '')}</span></div></section>` : ''}
      <div style="margin-top: 14px; display: flex; gap: 6px; flex-wrap: wrap; align-items: center">${st.etiquetas.map(t => `<button data-quitar-tag="${esc(t)}" aria-label="Quitar ${esc(t)}" style="height: 28px; padding: 0 10px; border-radius: 14px; display: inline-flex; align-items: center; gap: 5px; font-family: 'Geist Mono', monospace; font-size: 10px; letter-spacing: 0.06em; background: rgba(140,154,85,0.25); color: #E3E8C8">${esc(t.toUpperCase())}${icon('close', 10, 2)}</button>`).join('')}<button data-nueva-tag style="height: 28px; padding: 0 10px; border-radius: 14px; display: inline-flex; align-items: center; font-size: 12px; border: 1px dashed rgba(255,255,255,0.25); color: rgba(255,255,255,0.6)">+ etiqueta</button></div>
      <div data-sug-tags style="display: none; margin-top: 10px"><div style="display: flex; gap: 6px; flex-wrap: wrap">${sugeridas.filter(t => !st.etiquetas.includes(t)).map(t => `<button data-poner-tag="${esc(t)}" style="height: 28px; padding: 0 10px; border-radius: 14px; font-size: 12px; background: rgba(255,255,255,0.06); color: rgba(255,255,255,0.75)">${esc(t)}</button>`).join('')}</div>
        <input data-tag-libre placeholder="Otra etiqueta y Enter" style="margin-top: 8px; width: 100%; box-sizing: border-box; height: 40px; padding: 0 14px; border-radius: 20px; background: rgba(255,255,255,0.05); border: 1px solid rgba(255,255,255,0.1); color: #F2F2EE; font-size: 14px; outline: none"></div>
      <div class="jr-barra" style="margin-top: 22px; height: 56px; border-radius: 28px; background: rgba(28,28,26,0.8); border: 1px solid rgba(255,255,255,0.12); display: flex; align-items: center; justify-content: space-around; color: rgba(255,255,255,0.8)">
        <button data-dictar aria-label="Dictar" style="width: 44px; height: 44px; border-radius: 50%; display: grid; place-items: center; ${rec ? `background: ${ACC}; color: #0A0A08` : ''}">${icon('mic', 19)}</button>
        <button data-verso aria-label="${st.versiculo ? 'Quitar' : 'Adjuntar'} versículo de hoy" style="width: 44px; height: 44px; border-radius: 50%; display: grid; place-items: center; ${st.versiculo ? 'color: #D3B36A' : ''}">${icon('journal', 19)}</button>
        ${e ? `<button data-borrar aria-label="Borrar entrada" style="width: 44px; height: 44px; border-radius: 50%; display: grid; place-items: center">${icon('trash', 19)}</button>` : ''}
        <span style="display: flex; align-items: center; gap: 6px; font-size: 12px; color: rgba(255,255,255,0.6)">${icon('candado', 14)}Privado</span>
      </div>
      ${rec ? `<div style="margin-top: 10px; text-align: center; font-size: 12px; color: #A9B677">Escuchando… toca el micrófono para parar</div>` : ''}
    </div>`;
    enlazar();
  };
  const ta = () => el.querySelector('[data-texto]');
  const crecer = () => { const t = ta(); t.style.height = 'auto'; t.style.height = Math.max(esFrase ? 90 : 180, t.scrollHeight) + 'px'; };
  const leer = () => { st.texto = ta().value; const f = el.querySelector('[data-fuente]'); if (f) st.pregunta = f.value.trim() || null; if (!e) J.guardarBorrador({ ...st, fecha: h }, tipo); };
  const repintar = (foco = false) => { leer(); const y = window.scrollY; pintar(); window.scrollTo(0, y); crecer(); if (foco) ta().focus(); };
  function enlazar() {
    const t = ta();
    t.addEventListener('input', () => { crecer(); leer(); });
    el.querySelector('[data-fuente]')?.addEventListener('input', leer);
    el.querySelectorAll('[data-animo]').forEach(b => b.addEventListener('click', () => { const n = +b.dataset.animo; st.animo = st.animo === n ? null : n; repintar(); }));
    el.querySelector('[data-otra-preg]')?.addEventListener('click', () => { const i = J.PREGUNTAS.indexOf(st.pregunta); st.pregunta = J.PREGUNTAS[(i + 1) % J.PREGUNTAS.length]; repintar(); });
    el.querySelector('[data-sin-preg]')?.addEventListener('click', () => { st.pregunta = null; repintar(true); });
    el.querySelectorAll('[data-verso]').forEach(b => b.addEventListener('click', () => { st.versiculo = st.versiculo ? null : versoHoy; repintar(); }));
    el.querySelectorAll('[data-quitar-tag]').forEach(b => b.addEventListener('click', () => { st.etiquetas = st.etiquetas.filter(x => x !== b.dataset.quitarTag); repintar(); }));
    el.querySelector('[data-nueva-tag]').addEventListener('click', () => { const s = el.querySelector('[data-sug-tags]'); s.style.display = s.style.display === 'none' ? 'block' : 'none'; });
    el.querySelectorAll('[data-poner-tag]').forEach(b => b.addEventListener('click', () => { st.etiquetas.push(b.dataset.ponerTag); repintar(); el.querySelector('[data-sug-tags]').style.display = 'block'; }));
    el.querySelector('[data-tag-libre]').addEventListener('keydown', ev => {
      if (ev.key !== 'Enter') return; ev.preventDefault();
      const v = ev.target.value.trim().replace(/^./, c => c.toUpperCase());
      if (v && !st.etiquetas.some(x => x.toLowerCase() === v.toLowerCase())) st.etiquetas.push(v.slice(0, 24));
      repintar(); el.querySelector('[data-sug-tags]').style.display = 'block'; el.querySelector('[data-tag-libre]').focus();
    });
    el.querySelector('[data-dictar]').addEventListener('click', dictar);
    el.querySelector('[data-guardar]').addEventListener('click', guardar);
    el.querySelector('[data-cancelar]').addEventListener('click', ev => { parar(); if (!e && !st.texto.trim()) J.guardarBorrador(null, tipo); });
    el.querySelector('[data-borrar]')?.addEventListener('click', async () => {
      if (!await confirmar('¿Borrar esta entrada? No se puede recuperar.', 'Borrar')) return;
      try { await J.borrar(e.id); toast('Entrada borrada'); location.hash = ruta(); } catch (er) { console.error(er); toast(errorJ(er)); }
    });
  }
  function parar() { if (rec) { const r = rec; rec = null; try { r.stop(); } catch { } } }
  function dictar() {
    if (rec) { parar(); repintar(true); return; }
    if (!PuedeDictar) { ta().focus(); toast('Toca el micrófono del teclado para dictar', 3500); return; }
    const R = window.SpeechRecognition || window.webkitSpeechRecognition;
    const r = new R(); r.lang = 'es-CO'; r.continuous = true; r.interimResults = false;
    r.onresult = ev => {
      let txt = ''; for (let i = ev.resultIndex; i < ev.results.length; i++) if (ev.results[i].isFinal) txt += ev.results[i][0].transcript;
      if (!txt) return;
      const t = ta(); const base = t.value.replace(/\s+$/, '');
      t.value = (base ? base + ' ' : '') + txt.trim().replace(/^./, c => base && !/[.!?]$/.test(base) ? c : c.toUpperCase());
      crecer(); leer();
    };
    r.onerror = ev => { if (ev.error === 'not-allowed') toast('Dale permiso al micrófono para dictar'); else if (ev.error !== 'no-speech' && ev.error !== 'aborted') toast('No se pudo dictar; usa el micrófono del teclado', 3500); };
    r.onend = () => { if (rec === r) { rec = null; repintar(); } };
    try { r.start(); rec = r; repintar(); } catch { toast('Toca el micrófono del teclado para dictar', 3500); }
  }
  async function guardar() {
    leer(); parar();
    const texto = st.texto.trim();
    if (!texto) { toast('Escribe algo primero'); ta().focus(); return; }
    const fila = { animo: esFrase ? null : st.animo || null, pregunta: st.pregunta || null, texto, etiquetas: [...(J.TIPOS[tipo].tag ? [J.TIPOS[tipo].tag] : []), ...st.etiquetas.filter(t => !['Sueño', 'Frase'].includes(t))], versiculo: st.versiculo || null };
    const btn = el.querySelector('[data-guardar]'); btn.disabled = true;
    try {
      await J.guardar(e ? { id: e.id, ...fila } : fila);
      if (!e) J.guardarBorrador(null, tipo);
      toast(e ? 'Entrada actualizada' : esFrase ? 'Frase guardada' : esSueno ? 'Sueño anotado' : 'Guardado en tu journal');
      location.hash = ruta();
    } catch (er) { console.error(er); toast(errorJ(er)); btn.disabled = false; }
  }
  pintar(); crecer();
  if (!e) ta().focus({ preventScroll: true });
  if (dictarYa) { history.replaceState(null, '', ruta('nueva')); dictar(); }
}
