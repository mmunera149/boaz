import * as db from '../db.js';
import { LOGO, toast } from '../util.js';

export function renderLogin(el, listo) {
  el.innerHTML = `
  <div class="screen" style="min-height:100dvh;display:flex;flex-direction:column;padding-bottom:calc(var(--safe-bottom) + 32px)">
    <div>${LOGO(40)}</div>
    <div style="margin-top:16vh" class="stack">
      <div class="row" style="align-items:flex-end;gap:12px">
        <h1 style="margin:0;font-weight:500;font-size:92px;line-height:.8;letter-spacing:-0.06em;color:var(--gold-light)">Boaz</h1>${LOGO(68)}
      </div>
      <p style="margin:16px 0 0;font-size:20px;color:rgba(255,255,255,.85)">Strength in him.</p>
    </div>
    <form class="stack" style="margin-top:auto;gap:10px" novalidate>
      <label class="stack" style="gap:6px"><span class="mono">Correo</span>
        <input class="input" type="email" name="email" autocomplete="username" required></label>
      <label class="stack" style="gap:6px"><span class="mono">Contraseña</span>
        <input class="input" type="password" name="password" autocomplete="current-password" required></label>
      <button class="btn primary block mt8" type="submit">Entrar</button>
      <button class="link" type="button" data-olvido style="align-self:center;margin-top:6px">Olvidé mi contraseña</button>
    </form>
  </div>`;
  const f = el.querySelector('form');
  f.onsubmit = async e => {
    e.preventDefault();
    const b = f.querySelector('[type=submit]'); b.disabled = true; b.textContent = 'Entrando…';
    try { await db.signIn(f.email.value.trim(), f.password.value); listo(); }
    catch { toast('Correo o contraseña incorrectos'); b.disabled = false; b.textContent = 'Entrar'; }
  };
  el.querySelector('[data-olvido]').onclick = async () => {
    const email = f.email.value.trim();
    if (!email) return toast('Escribe tu correo primero');
    try { await db.resetPassword(email); toast('Te envié un correo para cambiarla'); } catch { toast('No se pudo enviar el correo'); }
  };
}

export function renderNuevaClave(el, listo) {
  el.innerHTML = `
  <div class="screen" style="min-height:100dvh;display:flex;flex-direction:column">
    <div>${LOGO(40)}</div>
    <h1 class="title mt24">Nueva contraseña</h1>
    <p class="muted small">Escribe la contraseña que usarás de ahora en adelante.</p>
    <form class="stack mt16" style="gap:10px">
      <label class="stack" style="gap:6px"><span class="mono">Contraseña nueva</span>
        <input class="input" type="password" name="p1" autocomplete="new-password" minlength="8" required></label>
      <label class="stack" style="gap:6px"><span class="mono">Repítela</span>
        <input class="input" type="password" name="p2" autocomplete="new-password" minlength="8" required></label>
      <button class="btn primary block mt8" type="submit">Guardar contraseña</button>
    </form>
  </div>`;
  const f = el.querySelector('form');
  f.onsubmit = async e => {
    e.preventDefault();
    if (f.p1.value.length < 8) return toast('Usa al menos 8 caracteres');
    if (f.p1.value !== f.p2.value) return toast('Las contraseñas no coinciden');
    try { await db.cambiarClave(f.p1.value); toast('Contraseña cambiada'); listo(); }
    catch { toast('No se pudo cambiar. Pide otro correo.'); }
  };
}
