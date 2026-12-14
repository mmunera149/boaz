// Configuración → Seguridad: bloqueo con código / Face ID en este dispositivo y cerrar sesión en todos lados.
import * as db from '../db.js';
import * as Cd from '../candado.js';
import { icon, toast, openOverlay, confirmar } from '../util.js';
import { ACC, MONO, LINEA } from './estilo.js';

export const TIEMPOS = [[0, 'Apenas sales de la app'], [1, 'Después de 1 minuto'], [5, 'Después de 5 minutos'], [15, 'Después de 15 minutos']];
export const resumenBloqueo = () => !Cd.activo() ? 'Desactivado' : `${Cd.conBiometria() ? 'Face ID y código' : 'Código'} · ${(TIEMPOS.find(t => t[0] === Cd.minutos()) || TIEMPOS[1])[1].toLowerCase()}`;

async function crearCodigo() {
  const a = await Cd.pedirCodigo('Crea un código', 'De 6 números. Boaz lo pedirá al abrirse en este dispositivo.');
  if (!a) return false;
  if (/^(\d)\1{5}$/.test(a) || '0123456789'.includes(a) || '9876543210'.includes(a)) { toast('Ese código es muy fácil de adivinar. Usa otro.', 3200); return crearCodigo(); }
  const b = await Cd.pedirCodigo('Repite el código', 'Para estar seguros de que quedó bien.');
  if (!b) return false;
  if (a !== b) { toast('Los códigos no coinciden. Intenta otra vez.'); return crearCodigo(); }
  await Cd.ponerCodigo(a);
  return true;
}
async function pedirActual(titulo) {
  const p = await Cd.pedirCodigo(titulo, 'Escribe tu código actual');
  if (!p) return false;
  if (await Cd.codigoCorrecto(p)) return true;
  toast('Código incorrecto'); return false;
}
async function ofrecerBiometria() {
  if (!(await Cd.biometriaDisponible())) return;
  if (!(await confirmar('¿Usar también Face ID o Touch ID para abrir Boaz?', 'Sí, usarlo'))) return;
  try { await Cd.activarBiometria(); toast('Listo: Face ID activado'); }
  catch { toast('No se pudo activar Face ID en este dispositivo. Seguirás usando el código.', 3400); }
}

export async function abrirSeguridad(refrescar) {
  if (!Cd.activo()) {
    if (await crearCodigo()) { await ofrecerBiometria(); toast('Bloqueo activado en este dispositivo'); }
    return refrescar();
  }
  const bio = await Cd.biometriaDisponible();
  const fila = (attr, t, sub, i, der = '') => `<button type="button" ${attr} style="width: 100%; text-align: left; display: flex; align-items: center; gap: 12px; padding: 13px 0; color: #F2F2EE; ${i ? LINEA : ''}"><span style="flex: 1; min-width: 0"><span style="display: block; font-size: 15px">${t}</span>${sub ? `<span style="display: block; margin-top: 2px; font-size: 12px; color: rgba(255,255,255,0.55)">${sub}</span>` : ''}</span>${der}</button>`;
  const interruptor = on => `<span aria-hidden="true" style="width: 46px; height: 28px; flex: none; border-radius: 14px; padding: 3px; box-sizing: border-box; background: ${on ? ACC : 'rgba(255,255,255,0.15)'}; display: flex; justify-content: ${on ? 'flex-end' : 'flex-start'}"><i style="width: 22px; height: 22px; border-radius: 50%; background: #F2F2EE"></i></span>`;
  const { el, close } = openOverlay(`
    <div class="between mt12"><span style="width: 60px"></span><span style="${MONO}; font-size: 11px">BLOQUEO</span><button style="width: 60px; text-align: right; font-size: 15px; color: #D3B36A" data-cerrar>Listo</button></div>
    <p style="margin: 16px 2px 0; font-size: 13px; line-height: 1.5; color: rgba(255,255,255,0.65)">Boaz te pide el código (o Face ID) al abrirse en este dispositivo. Tus otros dispositivos tienen su propio bloqueo.</p>
    ${bio ? `<div style="margin-top: 14px; padding: 0 16px; border-radius: 18px; background: rgba(255,255,255,0.05)">${fila(`data-bio role="switch" aria-checked="${Cd.conBiometria()}"`, 'Usar Face ID / Touch ID', 'Si falla, siempre puedes escribir el código', 0, interruptor(Cd.conBiometria()))}</div>` : ''}
    <div style="margin-top: 18px; ${MONO}">BLOQUEAR</div>
    <div style="margin-top: 8px; padding: 0 16px; border-radius: 18px; background: rgba(255,255,255,0.05)" role="radiogroup" aria-label="Cuándo se bloquea">
      ${TIEMPOS.map(([m, t], i) => fila(`data-min="${m}" role="radio" aria-checked="${Cd.minutos() === m}"`, t, '', i, Cd.minutos() === m ? `<span style="color: ${ACC}">${icon('check', 18, 2.2)}</span>` : '')).join('')}
    </div>
    <div style="margin-top: 18px; padding: 0 16px; border-radius: 18px; background: rgba(255,255,255,0.05)">
      ${fila('data-cambiar', 'Cambiar el código', '', 0)}
      ${fila('data-quitar', '<span style="color: #D2694F">Quitar el bloqueo</span>', '', 1)}
    </div>
    <div style="height: 10px"></div>`, { onClose: () => refrescar() });
  el.querySelector('[data-cerrar]').addEventListener('click', close);
  el.querySelectorAll('[data-min]').forEach(b => b.addEventListener('click', () => { Cd.setMinutos(+b.dataset.min); close(); abrirSeguridad(refrescar); }));
  el.querySelector('[data-bio]')?.addEventListener('click', async () => {
    close();
    if (Cd.conBiometria()) { Cd.quitarBiometria(); toast('Face ID desactivado'); }
    else { try { await Cd.activarBiometria(); toast('Listo: Face ID activado'); } catch { toast('No se pudo activar Face ID en este dispositivo', 3200); } }
    abrirSeguridad(refrescar);
  });
  el.querySelector('[data-cambiar]').addEventListener('click', async () => {
    close();
    if (await pedirActual('Cambiar el código') && await crearCodigo()) toast('Código cambiado');
    abrirSeguridad(refrescar);
  });
  el.querySelector('[data-quitar]').addEventListener('click', async () => {
    close();
    if (await pedirActual('Quitar el bloqueo')) { Cd.quitarBloqueo(); toast('Bloqueo quitado de este dispositivo'); }
    refrescar();
  });
}

export async function salirDeTodos() {
  if (!(await confirmar('Se cerrará la sesión de Boaz en todos tus dispositivos (iPhone, iPad, Mac…), también en este. Tendrás que entrar otra vez con tu contraseña.', 'Cerrar en todos'))) return;
  try { await db.signOutTodos(); location.reload(); }
  catch (e) { console.error(e); toast('No se pudo. Revisa tu conexión e intenta otra vez.'); }
}
