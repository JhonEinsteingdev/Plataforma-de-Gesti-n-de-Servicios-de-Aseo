// Reglas de negocio de las solicitudes de servicio.

import { UNA_HORA_MS } from "../../lib/fechas";

/** Anticipación mínima para pedir un servicio y para cancelarlo sin costo. */
export const ANTICIPACION_MINIMA_HORAS = 24;

/** Porcentaje del valor que se cobra si se cancela con menos anticipación. */
export const PORCENTAJE_CARGO_CANCELACION = 0.5;

/** Devuelve el motivo por el que no se puede pedir un servicio en esa fecha, o null si se puede. */
export function motivoFechaNoPermitida(inicio: Date, ahora: Date = new Date()): string | null {
  if (inicio.getTime() <= ahora.getTime()) {
    return "La fecha y hora elegidas ya pasaron.";
  }
  if (inicio.getTime() - ahora.getTime() < ANTICIPACION_MINIMA_HORAS * UNA_HORA_MS) {
    return `Los servicios se deben pedir con al menos ${ANTICIPACION_MINIMA_HORAS} horas de anticipación para poder asignar a un trabajador.`;
  }
  return null;
}

/** Estados en los que el cliente aún puede cancelar. */
export const ESTADOS_CANCELABLES = ["PENDIENTE", "ASIGNADA"] as const;

export function esCancelable(estado: string): boolean {
  return (ESTADOS_CANCELABLES as readonly string[]).includes(estado);
}

/** Valor a cobrar si se cancela ahora: 0 con 24 h o más de anticipación; si no, un porcentaje. */
export function cargoPorCancelacion(
  solicitud: { inicio: Date; valor: number },
  ahora: Date = new Date(),
): number {
  const anticipacion = solicitud.inicio.getTime() - ahora.getTime();
  if (anticipacion >= ANTICIPACION_MINIMA_HORAS * UNA_HORA_MS) return 0;
  return Math.round(solicitud.valor * PORCENTAJE_CARGO_CANCELACION);
}
