import { hoyLocalISO } from './validaciones.js';

/** Horario de atención (V4.0): lunes a sábado, 10:00–18:00, citas de 60 minutos; último inicio 17:00. */
export const HORAS_ATENCION = Object.freeze(['10:00', '11:00', '12:00', '13:00', '14:00', '15:00', '16:00', '17:00']);
export const MENSAJE_HORARIO = 'Atendemos de lunes a sábado, de 10:00 a 18:00 (citas de 60 minutos; la última inicia a las 17:00).';

/** 0 = domingo … 6 = sábado, calculado en hora local para una fecha AAAA-MM-DD. */
export function diaSemana(fecha) {
  const [a, m, d] = fecha.split('-').map(Number);
  return new Date(a, m - 1, d).getDay();
}

export function inicioCita(fecha, hora) {
  const [a, m, d] = fecha.split('-').map(Number);
  const [h, min] = hora.split(':').map(Number);
  return new Date(a, m - 1, d, h, min);
}

/** Devuelve un mensaje de error o '' si la fecha es válida para agendar. */
export function validarFecha(fecha, ahora = new Date()) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(fecha ?? '')) return 'Elige una fecha.';
  const [a, m, d] = fecha.split('-').map(Number);
  const f = new Date(a, m - 1, d);
  if (f.getFullYear() !== a || f.getMonth() !== m - 1 || f.getDate() !== d) return 'La fecha no es real.';
  if (fecha < hoyLocalISO(ahora)) return 'La fecha no puede ser pasada.';
  if (diaSemana(fecha) === 0) return 'No hay atención los domingos.';
  return '';
}

/** Devuelve un mensaje de error o '' si el horario está dentro de la atención y no es pasado. */
export function validarHorario(fecha, hora, ahora = new Date()) {
  if (!HORAS_ATENCION.includes(hora)) return MENSAJE_HORARIO;
  if (inicioCita(fecha, hora) <= ahora) return 'Ese horario ya pasó.';
  return '';
}

/** Horas ofrecidas para una fecha: las de atención, sin las pasadas ni las ocupadas. */
export function horasDisponibles(fecha, ocupadas, ahora = new Date()) {
  if (validarFecha(fecha, ahora)) return [];
  const usadas = new Set(ocupadas);
  return HORAS_ATENCION.filter((h) => !usadas.has(h) && !validarHorario(fecha, h, ahora));
}
