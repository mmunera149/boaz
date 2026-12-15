// Bloqueo de la app en ESTE dispositivo: un código de 6 números y, si el equipo lo permite,
// Face ID / Touch ID. Aunque alguien tenga tu iPhone o tu Mac desbloqueado, no puede abrir Boaz.
// El código nunca se guarda tal cual: solo una huella (PBKDF2) que no se puede revertir.
import { icon, LOGO } from './util.js';

const K = 'boaz-candado';
const ITER = 310000;
const MAX_FALLOS = 10;          // al décimo error se cierra la sesión
const LARGO = 6;

export const cfg = () => { try { return JSON.parse(localStorage.getItem(K)) || null; } catch { return null; } };
const guardar = c => c ? localStorage.setItem(K, JSON.stringify(c)) : localStorage.removeItem(K);
export const activo = () => !!cfg()?.hash;
export const conBiometria = () => !!cfg()?.bio;
export const minutos = () => cfg()?.minutos ?? 1;
export function setMinutos(m) { const c = cfg(); if (c) { c.minutos = m; guardar(c); } }

// ---------- código ----------
const b64 = buf => btoa(String.fromCharCode(...new Uint8Array(buf)));
const deb64 = s => Uint8Array.from(atob(s), ch => ch.charCodeAt(0));
async function huella(pin, sal, iter) {
  const k = await crypto.subtle.importKey('raw', new TextEncoder().encode(pin), 'PBKDF2', false, ['deriveBits']);
  return b64(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: deb64(sal), iterations: iter }, k, 256));
}
export async function ponerCodigo(pin) {
  const sal = b64(crypto.getRandomValues(new Uint8Array(16)));
  const c = cfg() || { minutos: 1 };
  guardar({ ...c, sal, iter: ITER, hash: await huella(pin, sal, ITER), fallos: 0, esperaHasta: 0 });
}
export async function codigoCorrecto(pin) {
  const c = cfg();
  if (!c?.hash) return false;
  const h = await huella(pin, c.sal, c.iter || ITER);
  let dif = h.length ^ c.hash.length;
  for (let i = 0; i < Math.min(h.length, c.hash.length); i++) dif |= h.charCodeAt(i) ^ c.hash.charCodeAt(i);
  return dif === 0;
}
export function quitarBloqueo() { guardar(null); }

// ---------- Face ID / Touch ID (WebAuthn con el sensor del equipo) ----------
export async function biometriaDisponible() {
  try { return !!window.PublicKeyCredential && await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable(); }
  catch { return false; }
}
export async function activarBiometria() {
  const cred = await navigator.credentials.create({ publicKey: {
    challenge: crypto.getRandomValues(new Uint8Array(32)),
    rp: { name: 'Boaz', id: location.hostname },
    user: { id: crypto.getRandomValues(new Uint8Array(16)), name: 'Boaz', displayName: 'Boaz' },
    pubKeyCredParams: [{ type: 'public-key', alg: -7 }, { type: 'public-key', alg: -257 }],
    authenticatorSelection: { authenticatorAttachment: 'platform', userVerification: 'required', residentKey: 'discouraged' },
    timeout: 60000, attestation: 'none',
  } });
  const c = cfg(); c.bio = b64(cred.rawId); guardar(c);
}
export function quitarBiometria() { const c = cfg(); if (c) { delete c.bio; guardar(c); } }
async function biometriaOk() {
  const c = cfg();
  const r = await navigator.credentials.get({ publicKey: {
    challenge: crypto.getRandomValues(new Uint8Array(32)), rpId: location.hostname,
    allowCredentials: [{ type: 'public-key', id: deb64(c.bio), transports: ['internal'] }],
    userVerification: 'required', timeout: 60000,
  } });
  // Debe ser la misma llave y el sensor debe haber verificado a la persona (bit UV)
  const flags = new Uint8Array(r?.response?.authenticatorData || new ArrayBuffer(0))[32] || 0;
  return !!r && b64(r.rawId) === c.bio && (flags & 0x04) !== 0;
}

// ---------- teclado de 6 números (sirve para desbloquear y para crear/cambiar el código) ----------
export function teclado(raiz, { titulo, sub = '', bio = false, onCodigo, onBio, abajo = '' }) {
  let pin = '';
  raiz.innerHTML = `<div class="cd-caja">
    <div class="cd-logo">${LOGO(54)}</div>
    <h1 class="cd-titulo">${titulo}</h1>
    <p class="cd-sub" data-sub aria-live="polite">${sub}</p>
    <div class="cd-puntos" data-puntos aria-hidden="true">${'<i></i>'.repeat(LARGO)}</div>
    <div class="cd-teclas">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map(n => `<button type="button" data-n="${n}">${n}</button>`).join('')}
      ${bio ? `<button type="button" data-bio aria-label="Usar Face ID o Touch ID" class="cd-sec">${icon('caraid', 28, 1.6)}</button>` : '<span></span>'}
      <button type="button" data-n="0">0</button>
      <button type="button" data-borrar aria-label="Borrar" class="cd-sec">${icon('borrar', 26, 1.6)}</button>
    </div>
    ${abajo}
  </div>`;
  const puntos = [...raiz.querySelectorAll('[data-puntos] i')];
  const pintar = () => puntos.forEach((p, i) => p.classList.toggle('on', i < pin.length));
  let ocupado = false;
  const poner = async d => {
    if (ocupado || pin.length >= LARGO) return;
    pin += d; pintar();
    if (pin.length === LARGO) {
      ocupado = true;
      const listo = pin;
      const ok = await onCodigo(listo);
      if (!ok) { raiz.querySelector('[data-puntos]').classList.add('cd-mal'); setTimeout(() => raiz.querySelector('[data-puntos]')?.classList.remove('cd-mal'), 450); }
      pin = ''; pintar(); ocupado = false;
    }
  };
  raiz.querySelectorAll('[data-n]').forEach(b => b.addEventListener('click', () => poner(b.dataset.n)));
  raiz.querySelector('[data-borrar]').addEventListener('click', () => { pin = pin.slice(0, -1); pintar(); });
  raiz.querySelector('[data-bio]')?.addEventListener('click', () => onBio?.());
  const tecla = e => {
    if (!raiz.isConnected) return document.removeEventListener('keydown', tecla, true);
    if (/^[0-9]$/.test(e.key)) { e.preventDefault(); e.stopPropagation(); poner(e.key); }
    else if (e.key === 'Backspace') { e.preventDefault(); e.stopPropagation(); pin = pin.slice(0, -1); pintar(); }
  };
  document.addEventListener('keydown', tecla, true);
  return { sub: t => { const s = raiz.querySelector('[data-sub]'); if (s) s.textContent = t; } };
}

// Pantalla completa para pedir un código (crear, confirmar, cambiar). Devuelve el código o null.
export function pedirCodigo(titulo, sub = '') {
  return new Promise(res => {
    const capa = document.createElement('div');
    capa.className = 'candado';
    capa.setAttribute('role', 'dialog'); capa.setAttribute('aria-modal', 'true'); capa.setAttribute('aria-label', titulo);
    document.body.append(capa);
    const fin = v => { capa.remove(); res(v); };
    teclado(capa, { titulo, sub, onCodigo: async p => { fin(p); return true; }, abajo: '<button type="button" class="cd-link" data-cancelar>Cancelar</button>' });
    capa.querySelector('[data-cancelar]').addEventListener('click', () => fin(null));
  });
}

// ---------- la pantalla de bloqueo ----------
let bloqueado = false, ocultoEn = 0, ultimoToque = Date.now(), conSesion = false, alSalir = null, alDesbloquear = null;
// Lo que pasa al desbloquear (por ejemplo, que la app entre con su animación)
export function cuandoDesbloquee(fn) { alDesbloquear = fn; }
export const estaBloqueado = () => bloqueado;

export function bloquear() {
  if (!conSesion || !activo() || bloqueado) return;
  bloqueado = true;
  document.querySelectorAll('.overlay').forEach(o => o.remove());
  document.activeElement?.blur?.();
  document.body.classList.add('bloqueado');
  const capa = document.createElement('div');
  capa.className = 'candado'; capa.id = 'candado';
  capa.setAttribute('role', 'dialog'); capa.setAttribute('aria-modal', 'true'); capa.setAttribute('aria-label', 'Boaz está bloqueado');
  document.body.append(capa);
  const espera = () => Math.max(0, (cfg()?.esperaHasta || 0) - Date.now());
  const textoEspera = () => `Demasiados intentos. Espera ${Math.ceil(espera() / 1000)} segundos.`;
  const abrir = () => {
    const c = cfg(); if (c) { c.fallos = 0; c.esperaHasta = 0; guardar(c); }
    bloqueado = false; ultimoToque = Date.now();
    document.body.classList.remove('bloqueado');
    capa.classList.add('cd-fuera'); setTimeout(() => capa.remove(), 260);
    alDesbloquear?.();
  };
  const t = teclado(capa, {
    titulo: 'Boaz está bloqueado', sub: espera() ? textoEspera() : conBiometria() ? 'Usa Face ID o escribe tu código' : 'Escribe tu código',
    bio: conBiometria(),
    onCodigo: async p => {
      if (espera()) { t.sub(textoEspera()); return false; }
      if (await codigoCorrecto(p)) { abrir(); return true; }
      const c = cfg(); c.fallos = (c.fallos || 0) + 1;
      if (c.fallos >= MAX_FALLOS) { guardar(null); await alSalir?.(); location.reload(); return false; }
      if (c.fallos >= 5) c.esperaHasta = Date.now() + 30000 * 2 ** (c.fallos - 5);
      guardar(c);
      t.sub(c.fallos >= 5 ? textoEspera() : `Código incorrecto · te quedan ${MAX_FALLOS - c.fallos} intentos`);
      return false;
    },
    onBio: async () => { try { if (await biometriaOk()) abrir(); } catch { t.sub('No se pudo con Face ID. Escribe tu código.'); } },
    abajo: '<button type="button" class="cd-link" data-olvide>¿Olvidaste tu código?</button>',
  });
  capa.querySelector('[data-olvide]').addEventListener('click', async ev => {
    const b = ev.currentTarget;
    if (!b.dataset.seguro) { b.dataset.seguro = '1'; b.textContent = 'Toca otra vez para cerrar sesión y entrar con tu contraseña'; return; }
    guardar(null); await alSalir?.(); location.reload();
  });
  // Face ID apenas aparece (si el equipo lo permite sin tocar nada)
  if (conBiometria() && document.visibilityState === 'visible') capa.querySelector('[data-bio]')?.click();
}

// Llamar una vez al arrancar, con sesión. Bloquea al abrir y cuando vuelves después de un rato.
export function vigilar({ sesion, salir, bloquearYa = true }) {
  conSesion = !!sesion; alSalir = salir;
  if (vigilar.listo) return; vigilar.listo = true;
  if (bloquearYa) bloquear();
  const ocultar = () => { if (!activo() || !conSesion) return; ocultoEn = Date.now(); document.body.classList.add('privado'); if (minutos() === 0) bloquear(); };
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') return ocultar();
    document.body.classList.remove('privado');
    if (ocultoEn && activo() && Date.now() - ocultoEn >= minutos() * 60000) bloquear();
    ocultoEn = 0;
  });
  window.addEventListener('pagehide', ocultar);
  // Sin tocar nada un rato (por ejemplo, el Mac abierto en el escritorio): también se bloquea
  for (const ev of ['pointerdown', 'keydown', 'wheel', 'touchstart']) addEventListener(ev, () => { ultimoToque = Date.now(); }, { passive: true, capture: true });
  setInterval(() => { if (activo() && conSesion && !bloqueado && Date.now() - ultimoToque >= Math.max(5, minutos()) * 60000) bloquear(); }, 15000);
}
export function sinSesion() { conSesion = false; }
