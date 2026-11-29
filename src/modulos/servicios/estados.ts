import type { EstadoSolicitud, EstadoTurno } from "@prisma/client";

type Presentacion = { etiqueta: string; clase: string };

export const ESTADOS_SOLICITUD: Record<EstadoSolicitud, Presentacion> = {
  PENDIENTE: { etiqueta: "Pendiente", clase: "bg-amber-100 text-amber-800" },
  ASIGNADA: { etiqueta: "Asignada", clase: "bg-sky-100 text-sky-800" },
  EN_CURSO: { etiqueta: "En curso", clase: "bg-indigo-100 text-indigo-800" },
  COMPLETADA: { etiqueta: "Completada", clase: "bg-emerald-100 text-emerald-800" },
  CANCELADA: { etiqueta: "Cancelada", clase: "bg-slate-200 text-slate-700" },
};

export const ESTADOS_TURNO: Record<EstadoTurno, Presentacion> = {
  SIN_ASIGNAR: { etiqueta: "Sin asignar", clase: "bg-amber-100 text-amber-800" },
  ASIGNADO: { etiqueta: "Asignado", clase: "bg-sky-100 text-sky-800" },
  EN_CURSO: { etiqueta: "En curso", clase: "bg-indigo-100 text-indigo-800" },
  COMPLETADO: { etiqueta: "Completado", clase: "bg-emerald-100 text-emerald-800" },
  CANCELADO: { etiqueta: "Cancelado", clase: "bg-slate-200 text-slate-700" },
};
