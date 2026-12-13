// Pantalla de entrada: fondo negro, el corazón con espigas y su aureola, y casillas de contorno.
// En iPhone va todo en una columna; en iPad también, más grande; en Mac se parte en dos.
import * as db from '../db.js';
import { LOGO, toast } from '../util.js';

// Al entrar: el formulario se va, el corazón sube y se disuelve en la luz,
// y la app aparece debajo (la luz de arriba se queda, como la del Inicio).
function salir(el, listo) {
  const lg = el.querySelector('.lg');
  if (!lg || matchMedia('(prefers-reduced-motion: reduce)').matches) return listo();
  document.body.appendChild(lg);
  lg.classList.add('lg-sale');
  document.body.classList.add('entrando');
  listo();
  setTimeout(() => lg.remove(), 1500);
  setTimeout(() => document.body.classList.remove('entrando'), 3200);
}

const oculto = t => `<span class="lg-oculto">${t}</span>`;

function marco(el, formulario) {
  el.innerHTML = `
  <div class="lg">
    <div class="lg-grano" aria-hidden="true"></div>
    <header class="lg-cab">
      <div><h1 class="lg-boaz">Boaz</h1><p class="lg-lema">STRENGTH IN HIM</p></div>
      <span class="lg-logo" role="img" aria-label="Logo de Boaz">${LOGO(56)}</span>
    </header>
    <div class="lg-heroe" aria-hidden="true">
      <div class="lg-aureola"></div>
      <img class="lg-corazon" src="img/corazon.jpg" alt="" decoding="async">
    </div>
    <div class="lg-lado">
      <p class="lg-hola">Bienvenido.</p>
      <div class="lg-palabras"><span>Fe</span><i></i><span>Fuerza</span><i></i><span>Enfoque</span></div>
      ${formulario}
    </div>
  </div>`;
  return el.querySelector('form');
}

const casilla = (nombre, tipo, etiqueta, auto, extra = '') =>
  `<label class="lg-cap">${oculto(etiqueta)}<input name="${nombre}" type="${tipo}" placeholder="${etiqueta.toUpperCase()}" autocomplete="${auto}" ${extra} required></label>`;

export function renderLogin(el, listo) {
  const f = marco(el, `
      <form class="lg-form" novalidate>
        ${casilla('email', 'email', 'Correo', 'username', 'inputmode="email" autocapitalize="off" spellcheck="false"')}
        ${casilla('password', 'password', 'Contraseña', 'current-password')}
        <div class="lg-botones">
          <button class="lg-entrar" type="submit">ENTRAR →</button>
          <button class="lg-olvido" type="button" data-olvido>OLVIDÉ</button>
        </div>
      </form>`);
  f.onsubmit = async e => {
    e.preventDefault();
    const email = f.email.value.trim();
    if (!email || !f.password.value) return toast('Escribe tu correo y tu contraseña');
    const b = f.querySelector('[type=submit]'); b.disabled = true; b.textContent = 'ENTRANDO…';
    try { await db.signIn(email, f.password.value); salir(el, listo); }
    catch { toast('Correo o contraseña incorrectos'); b.disabled = false; b.textContent = 'ENTRAR →'; }
  };
  el.querySelector('[data-olvido]').onclick = async () => {
    const email = f.email.value.trim();
    if (!email) { f.email.focus(); return toast('Escribe tu correo primero'); }
    try { await db.resetPassword(email); toast('Te envié un correo para cambiarla'); } catch { toast('No se pudo enviar el correo'); }
  };
}

export function renderNuevaClave(el, listo) {
  const f = marco(el, `
      <form class="lg-form" novalidate>
        <p class="lg-nota">Escribe la contraseña que usarás de ahora en adelante.</p>
        ${casilla('p1', 'password', 'Contraseña nueva', 'new-password', 'minlength="8"')}
        ${casilla('p2', 'password', 'Repítela', 'new-password', 'minlength="8"')}
        <div class="lg-botones"><button class="lg-entrar" type="submit">GUARDAR</button></div>
      </form>`);
  el.querySelector('.lg-hola').textContent = 'Nueva contraseña.';
  f.onsubmit = async e => {
    e.preventDefault();
    if (f.p1.value.length < 8) return toast('Usa al menos 8 caracteres');
    if (f.p1.value !== f.p2.value) return toast('Las contraseñas no coinciden');
    try { await db.cambiarClave(f.p1.value); toast('Contraseña cambiada'); listo(); }
    catch { toast('No se pudo cambiar. Pide otro correo.'); }
  };
}
