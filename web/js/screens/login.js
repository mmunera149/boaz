// Pantalla de entrada con la misma línea gráfica de la app: luces verde y dorada de fondo,
// saludo grande, el versículo del día y una tarjeta de vidrio con el formulario.
// En iPhone y iPad va en una columna; en Mac, saludo y versículo a la izquierda y la tarjeta a la derecha.
import * as db from '../db.js';
import { LOGO, toast, icon, esc, hoy, fechaLarga, saludo } from '../util.js';
import { fraseDelDia } from '../frases.js';

// Al entrar: la tarjeta y el saludo se van hacia arriba y la app aparece debajo.
function salir(el, listo) {
  const lg = el.querySelector('.lg');
  if (!lg || matchMedia('(prefers-reduced-motion: reduce)').matches) return listo();
  document.body.appendChild(lg);
  lg.classList.add('lg-sale');
  document.body.classList.add('entrando');
  listo();
  setTimeout(() => lg.remove(), 1200);
  setTimeout(() => document.body.classList.remove('entrando'), 3200);
}

const oculto = t => `<span class="lg-oculto">${t}</span>`;

function marco(el, titulo, formulario) {
  const h = hoy(), f = fraseDelDia(h);
  el.innerHTML = `
  <div class="lg">
    <div class="lg-luces" aria-hidden="true"><i class="d1"></i><i class="d2"></i><i class="d3"></i><i class="d4"></i></div>
    <header class="lg-cab">
      <span class="lg-logo" role="img" aria-label="Logo de Boaz">${LOGO(30)}</span>
      <div><div class="lg-boaz">Boaz</div><div class="lg-lema">STRENGTH IN HIM</div></div>
    </header>
    <div class="lg-cuerpo">
      <div class="lg-izq">
        <h1 class="lg-hola">${saludo()}</h1>
        <div class="lg-fecha">${fechaLarga(h)}</div>
        <figure class="lg-verso" aria-label="Versículo del día">
          <span class="lv-l1" aria-hidden="true"></span><span class="lv-l2" aria-hidden="true"></span><span class="lv-l3" aria-hidden="true"></span><span class="lv-velo" aria-hidden="true"></span>
          <figcaption class="lv-cita">${esc(f.cita.toUpperCase())}</figcaption>
          <blockquote class="lv-texto${f.texto.length > 110 ? ' largo' : ''}">${esc(f.texto)}</blockquote>
        </figure>
      </div>
      <section class="lg-tarjeta">
        <div class="lg-tit"><span class="lg-chip">${icon('candado', 18)}</span><span>${titulo}</span></div>
        ${formulario}
      </section>
    </div>
  </div>`;
  return el.querySelector('form');
}

const casilla = (nombre, tipo, etiqueta, auto, extra = '') =>
  `<label class="lg-cap"><span class="lg-etq">${etiqueta}</span><input class="input" name="${nombre}" type="${tipo}" autocomplete="${auto}" ${extra} required></label>`;

export function renderLogin(el, listo) {
  const f = marco(el, 'Entrar', `
      <form class="lg-form" novalidate>
        ${casilla('email', 'email', 'Correo', 'username', 'inputmode="email" autocapitalize="off" spellcheck="false"')}
        ${casilla('password', 'password', 'Contraseña', 'current-password')}
        <button class="lg-entrar" type="submit">Entrar</button>
        <button class="lg-olvido" type="button" data-olvido>Olvidé mi contraseña</button>
      </form>`);
  f.onsubmit = async e => {
    e.preventDefault();
    const email = f.email.value.trim();
    if (!email || !f.password.value) return toast('Escribe tu correo y tu contraseña');
    const b = f.querySelector('[type=submit]'); b.disabled = true; b.textContent = 'Entrando…';
    try { await db.signIn(email, f.password.value); salir(el, listo); }
    catch { toast('Correo o contraseña incorrectos'); b.disabled = false; b.textContent = 'Entrar'; }
  };
  el.querySelector('[data-olvido]').onclick = async () => {
    const email = f.email.value.trim();
    if (!email) { f.email.focus(); return toast('Escribe tu correo primero'); }
    try { await db.resetPassword(email); toast('Te envié un correo para cambiarla'); } catch { toast('No se pudo enviar el correo'); }
  };
}

export function renderNuevaClave(el, listo) {
  const f = marco(el, 'Nueva contraseña', `
      <form class="lg-form" novalidate>
        <p class="lg-nota">Escribe la contraseña que usarás de ahora en adelante.</p>
        ${casilla('p1', 'password', 'Contraseña nueva', 'new-password', 'minlength="8"')}
        ${casilla('p2', 'password', 'Repítela', 'new-password', 'minlength="8"')}
        <button class="lg-entrar" type="submit">Guardar</button>
      </form>`);
  f.onsubmit = async e => {
    e.preventDefault();
    if (f.p1.value.length < 8) return toast('Usa al menos 8 caracteres');
    if (f.p1.value !== f.p2.value) return toast('Las contraseñas no coinciden');
    try { await db.cambiarClave(f.p1.value); toast('Contraseña cambiada'); listo(); }
    catch { toast('No se pudo cambiar. Pide otro correo.'); }
  };
}
