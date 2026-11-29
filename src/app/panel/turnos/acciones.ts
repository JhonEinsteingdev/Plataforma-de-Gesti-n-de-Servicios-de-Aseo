"use server";

import { revalidatePath } from "next/cache";
import type { EstadoFormulario } from "@/components/formulario";
import { formatearFechaHora } from "@/lib/fechas";
import { prisma } from "@/lib/prisma";
import { conflictos } from "@/modulos/agenda/disponibilidad";
import { ACCIONES, registrarAuditoria } from "@/modulos/seguridad/auditoria";
import { requerirPermiso } from "@/modulos/seguridad/sesion";

const ESTADOS_ASIGNABLES = ["SIN_ASIGNAR", "ASIGNADO"] as const;

export async function asignarTrabajador(
  _estadoPrevio: EstadoFormulario,
  formData: FormData,
): Promise<EstadoFormulario> {
  const coordinador = await requerirPermiso("agenda.asignar");
  const turnoId = String(formData.get("turnoId") ?? "");
  const trabajadorId = String(formData.get("trabajadorId") ?? "");
  if (!trabajadorId) return { error: "Elige un trabajador." };

  const [turno, trabajador] = await Promise.all([
    prisma.turno.findUnique({ where: { id: turnoId } }),
    prisma.usuario.findFirst({ where: { id: trabajadorId, rol: "TRABAJADOR", activo: true } }),
  ]);
  if (!turno || !(ESTADOS_ASIGNABLES as readonly string[]).includes(turno.estado)) {
    return { error: "Este turno ya no se puede asignar." };
  }
  if (!trabajador) return { error: "El trabajador no existe o está inactivo." };

  // Regla principal: un trabajador no puede tener dos turnos que se crucen.
  const ocupados = await prisma.turno.findMany({
    where: { trabajadorId, estado: { in: ["ASIGNADO", "EN_CURSO"] }, inicio: { lt: turno.fin }, fin: { gt: turno.inicio } },
    include: { sede: { select: { nombre: true } } },
  });
  const choques = conflictos(turno, ocupados);
  if (choques.length > 0) {
    const detalle = choques
      .map((c) => `${formatearFechaHora(c.inicio)} en ${ocupados.find((o) => o.id === c.id)?.sede.nombre}`)
      .join("; ");
    return { error: `${trabajador.nombre} ya tiene un turno que se cruza: ${detalle}.` };
  }

  await prisma.$transaction([
    prisma.turno.update({ where: { id: turno.id }, data: { trabajadorId, estado: "ASIGNADO" } }),
    ...(turno.solicitudId
      ? [prisma.solicitud.update({ where: { id: turno.solicitudId }, data: { estado: "ASIGNADA" } })]
      : []),
  ]);
  await registrarAuditoria({
    usuarioId: coordinador.id,
    accion: ACCIONES.TURNO_ASIGNADO,
    entidad: "Turno",
    entidadId: turno.id,
    detalle: { trabajadorId, anterior: turno.trabajadorId },
  });
  // TODO(HU-04): notificar al trabajador y al cliente (módulo de notificaciones).

  revalidatePath("/panel/turnos");
  revalidatePath(`/panel/turnos/${turno.id}`);
  return { exito: `Turno asignado a ${trabajador.nombre}.` };
}
