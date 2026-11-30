// Cálculo del valor de un servicio. Lo usan tanto el formulario (vista previa
// del precio) como el servidor (valor definitivo), así que no tiene dependencias
// de servidor.

import { diaSemanaBogota } from "../../lib/fechas";

/** Duraciones que se pueden contratar, en horas (media jornada o jornada completa). */
export const DURACIONES = [4, 8] as const;
export type Duracion = (typeof DURACIONES)[number];

/** Horas de inicio disponibles (hora de Bogotá). */
export const FRANJAS = ["07:00", "08:00", "09:00", "10:00", "11:00", "12:00", "13:00", "14:00"] as const;

/** Recargo por servicio en domingo. */
export const RECARGO_DOMINICAL = 0.25;

export type Cotizacion = {
  subtotal: number;
  recargo: number;
  total: number;
  esDominical: boolean;
};

export function cotizar(params: { tarifaHora: number; duracionHoras: number; inicio: Date }): Cotizacion {
  const subtotal = params.tarifaHora * params.duracionHoras;
  const esDominical = diaSemanaBogota(params.inicio) === 0;
  const recargo = esDominical ? Math.round(subtotal * RECARGO_DOMINICAL) : 0;
  return { subtotal, recargo, total: subtotal + recargo, esDominical };
}

const formatoPesos = new Intl.NumberFormat("es-CO", {
  style: "currency",
  currency: "COP",
  maximumFractionDigits: 0,
});

export function formatearPesos(valor: number): string {
  return formatoPesos.format(valor);
}
