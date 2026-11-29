// Utilidades de fecha. Toda la operación ocurre en hora de Colombia
// (America/Bogota, UTC−5 todo el año, sin horario de verano), mientras que el
// servidor y la base de datos trabajan en UTC.

const ZONA = "America/Bogota";
const DESFASE_BOGOTA_MS = -5 * 60 * 60 * 1000;
export const UNA_HORA_MS = 60 * 60 * 1000;

const formatoFechaHora = new Intl.DateTimeFormat("es-CO", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: ZONA,
});
const formatoFechaLarga = new Intl.DateTimeFormat("es-CO", {
  weekday: "long",
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: ZONA,
});
const formatoHora = new Intl.DateTimeFormat("es-CO", {
  hour: "numeric",
  minute: "2-digit",
  timeZone: ZONA,
});

export function formatearFechaHora(fecha: Date | null | undefined): string {
  return fecha ? formatoFechaHora.format(fecha) : "—";
}

export function formatearFechaLarga(fecha: Date): string {
  return formatoFechaLarga.format(fecha);
}

export function formatearHora(fecha: Date): string {
  return formatoHora.format(fecha);
}

/** Convierte una fecha ("2026-12-01") y hora ("08:00") de Bogotá a un instante UTC. */
export function fechaHoraBogota(fecha: string, hora: string): Date {
  return new Date(`${fecha}T${hora}:00-05:00`);
}

/** Día calendario en Bogotá ("YYYY-MM-DD") de un instante. */
export function diaBogota(instante: Date): string {
  return new Date(instante.getTime() + DESFASE_BOGOTA_MS).toISOString().slice(0, 10);
}

/** Día de la semana en Bogotá (0 = domingo … 6 = sábado). */
export function diaSemanaBogota(instante: Date): number {
  return new Date(instante.getTime() + DESFASE_BOGOTA_MS).getUTCDay();
}

/** Instante UTC en que empieza (00:00 en Bogotá) el día dado ("YYYY-MM-DD"). */
export function inicioDelDiaBogota(dia: string): Date {
  return fechaHoraBogota(dia, "00:00");
}

/** Suma días a un día calendario "YYYY-MM-DD". */
export function sumarDias(dia: string, dias: number): string {
  const fecha = new Date(`${dia}T00:00:00Z`);
  fecha.setUTCDate(fecha.getUTCDate() + dias);
  return fecha.toISOString().slice(0, 10);
}
