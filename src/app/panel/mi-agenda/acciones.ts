"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { diaBogota } from "@/lib/fechas";
import { prisma } from "@/lib/prisma";
import { evaluarUbicacion, minutosTrabajados } from "@/modulos/asistencia/geo";
import { ACCIONES, registrarAuditoria } from "@/modulos/seguridad/auditoria";
import { requerirPermiso } from "@/modulos/seguridad/sesion";

export type ResultadoMarcacion = { ok: boolean; mensaje: string; advertencia?: string };

const esquemaMarcacion = z.object({
  turnoId: z.string().min(1),
  latitud: z.number().min(-90).max(90).nullable(),
  longitud: z.number().min(-180).max(180).nullable(),
});

type DatosMarcacion = z.input<typeof esquemaMarcacion>;

export async function marcarLlegada(datos: DatosMarcacion): Promise<ResultadoMarcacion> {
  const trabajador = await requerirPermiso("asistencia.marcar");
  const entrada = esquemaMarcacion.safeParse(datos);
  if (!entrada.success) return { ok: false, mensaje: "Datos de marcación no válidos." };
  const { turnoId, latitud, longitud } = entrada.data;

  const turno = await prisma.turno.findFirst({
    where: { id: turnoId, trabajadorId: trabajador.id },
    include: { sede: { select: { latitud: true, longitud: true } } },
  });
  if (!turno) return { ok: false, mensaje: "Ese turno no es tuyo." };
  if (turno.estado !== "ASIGNADO") return { ok: false, mensaje: "La llegada de este turno ya fue marcada." };

  const ahora = new Date();
  if (diaBogota(turno.inicio) !== diaBogota(ahora)) {
    return { ok: false, mensaje: "Solo puedes marcar la llegada el día del turno." };
  }

  const punto = latitud !== null && longitud !== null ? { latitud, longitud } : null;
  const evaluacion = evaluarUbicacion(turno.sede, punto);

  await prisma.$transaction([
    prisma.turno.update({
      where: { id: turno.id },
      data: {
        estado: "EN_CURSO",
        llegadaEn: ahora,
        llegadaLatitud: latitud,
        llegadaLongitud: longitud,
        llegadaDistancia: evaluacion.distancia,
        requiereRevision: evaluacion.requiereRevision,
        motivoRevision: evaluacion.motivo,
      },
    }),
    ...(turno.solicitudId
      ? [prisma.solicitud.update({ where: { id: turno.solicitudId }, data: { estado: "EN_CURSO" } })]
      : []),
  ]);
  await registrarAuditoria({
    usuarioId: trabajador.id,
    accion: ACCIONES.LLEGADA_MARCADA,
    entidad: "Turno",
    entidadId: turno.id,
    detalle: { distancia: evaluacion.distancia, requiereRevision: evaluacion.requiereRevision },
  });
  // TODO(HU-05): notificar al cliente «Tu servicio inició».

  revalidatePath("/panel/mi-agenda");
  return {
    ok: true,
    mensaje: "Llegada registrada.",
    advertencia: evaluacion.requiereRevision
      ? `${evaluacion.motivo} La marcación quedó para revisión del coordinador.`
      : undefined,
  };
}

export async function marcarSalida(datos: DatosMarcacion): Promise<ResultadoMarcacion> {
  const trabajador = await requerirPermiso("asistencia.marcar");
  const entrada = esquemaMarcacion.safeParse(datos);
  if (!entrada.success) return { ok: false, mensaje: "Datos de marcación no válidos." };
  const { turnoId, latitud, longitud } = entrada.data;

  const turno = await prisma.turno.findFirst({ where: { id: turnoId, trabajadorId: trabajador.id } });
  if (!turno || turno.estado !== "EN_CURSO" || !turno.llegadaEn) {
    return { ok: false, mensaje: "Primero debes marcar la llegada." };
  }

  const ahora = new Date();
  await prisma.$transaction([
    prisma.turno.update({
      where: { id: turno.id },
      data: { estado: "COMPLETADO", salidaEn: ahora, salidaLatitud: latitud, salidaLongitud: longitud },
    }),
    ...(turno.solicitudId
      ? [prisma.solicitud.update({ where: { id: turno.solicitudId }, data: { estado: "COMPLETADA" } })]
      : []),
  ]);
  const minutos = minutosTrabajados(turno.llegadaEn, ahora);
  await registrarAuditoria({
    usuarioId: trabajador.id,
    accion: ACCIONES.SALIDA_MARCADA,
    entidad: "Turno",
    entidadId: turno.id,
    detalle: { minutosTrabajados: minutos },
  });

  revalidatePath("/panel/mi-agenda");
  const horas = Math.floor(minutos / 60);
  return { ok: true, mensaje: `Salida registrada. Trabajaste ${horas} h ${minutos % 60} min.` };
}
