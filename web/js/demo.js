// Datos de ejemplo para el modo de prueba. Se crean relativos a la fecha de hoy.
import { hoy, addDays } from './util.js';

export const AREAS_INICIALES = [
  { nombre: 'Trabajo', color: '#8FB08A', orden: 1 },
  { nombre: 'Estudios', color: '#E3C27E', orden: 2 },
  { nombre: 'Personal', color: '#CDD17E', orden: 3 },
];

export function seedDemo() {
  const h = hoy();
  const id = n => 'demo-' + n;
  const areas = AREAS_INICIALES.map((a, i) => ({ id: id('a' + i), user_id: 'demo', ...a }));
  const [T, E, P] = areas.map(a => a.id);
  const t = (n, area, titulo, extra = {}) => ({
    id: id('t' + n), user_id: 'demo', area_id: area, titulo, notas: null, fecha: h, fecha_limite: null, hora: null,
    duracion_min: null, prioridad: 2, repetir: null, hecha: false, hecha_en: null, dias_arrastrada: 0,
    eliminada_en: null, creado_en: new Date().toISOString(), ...extra,
  });
  const tareas = [
    t(1, T, 'Revisar correos', { hora: '08:30', duracion_min: 30, hecha: true, hecha_en: new Date().toISOString() }),
    t(2, T, 'Informe trimestral', { hora: '15:00', duracion_min: 90, prioridad: 3, fecha_limite: h }),
    t(3, T, 'Preparar presentación para cliente', { duracion_min: 60, fecha_limite: addDays(h, 1) }),
    t(4, E, 'Repasar cálculo, capítulo 4', { fecha: addDays(h, -5), duracion_min: 60 }),
    t(5, E, 'Clase de inglés', { hora: '19:00', duracion_min: 45, repetir: 'semanal' }),
    t(6, P, 'Pagar la tarjeta', { hecha: true, hecha_en: new Date().toISOString(), prioridad: 3 }),
    t(7, P, 'Llamar a mamá', { hora: '20:00', duracion_min: 15 }),
    t(8, P, 'Comprar regalo de Navidad', { fecha: addDays(h, 1) }),
    t(9, T, 'Planear el próximo trimestre', { fecha: addDays(h, 2), duracion_min: 120 }),
    t(10, E, 'Inscribirme al curso de inglés B2', { fecha: addDays(h, 3) }),
    t(11, P, 'Renovar el pasaporte', { fecha: null }),
    t(12, P, 'Aprender a hacer pan', { fecha: null, prioridad: 1 }),
    t(13, T, 'Ordenar carpetas del drive', { fecha: addDays(h, -1), hecha: true, hecha_en: new Date().toISOString() }),
  ];
  const subtareas = [
    { id: id('s1'), user_id: 'demo', tarea_id: id('t3'), titulo: 'Reunir cifras del trimestre', hecha: true, orden: 1 },
    { id: id('s2'), user_id: 'demo', tarea_id: id('t3'), titulo: 'Armar diapositivas', hecha: false, orden: 2 },
    { id: id('s3'), user_id: 'demo', tarea_id: id('t3'), titulo: 'Ensayar', hecha: false, orden: 3 },
  ];
  return { areas, tareas, subtareas };
}
