// Versículo o frase del día. Cambia cada día y es la misma durante todo el día.
// Puedes agregar más a esta lista cuando quieras.
export const FRASES = [
  { texto: 'Cual ciervo jadeante en busca del agua, así te busca, oh Dios, todo mi ser.', cita: 'Salmo 42:1 · NVI' },
  { texto: 'Ya te lo he ordenado: ¡Sé fuerte y valiente! ¡No tengas miedo ni te desanimes! Porque el Señor tu Dios te acompañará dondequiera que vayas.', cita: 'Josué 1:9 · NVI' },
  { texto: 'Todo lo puedo en Cristo que me fortalece.', cita: 'Filipenses 4:13 · NVI' },
  { texto: 'Confía en el Señor de todo corazón, y no en tu propia inteligencia. Reconócelo en todos tus caminos, y él allanará tus sendas.', cita: 'Proverbios 3:5-6 · NVI' },
  { texto: 'Dios es nuestro amparo y nuestra fortaleza, nuestra ayuda segura en momentos de angustia.', cita: 'Salmo 46:1 · NVI' },
  { texto: 'By the blood of the Lamb.', cita: 'Frase' },
  { texto: 'Made in heaven.', cita: 'Frase' },
  { texto: 'Brave.', cita: 'Palabra' },
  { texto: 'Strength in him.', cita: 'Boaz' },
];

// extras: tus frases guardadas en el Journal, que se mezclan con estas.
export function fraseDelDia(fechaISO, extras = []) {
  let h = 0;
  for (const c of fechaISO) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  const todas = [...FRASES, ...extras];
  return todas[h % todas.length];
}
