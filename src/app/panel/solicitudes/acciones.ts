"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import type { EstadoFormulario } from "@/components/formulario";
import { fechaHoraBogota, UNA_HORA_MS } from "@/lib/fechas";
import { prisma } from "@/lib/prisma";
import { ACCIONES, registrarAuditoria } from "@/modulos/seguridad/auditoria";
import { erroresPorCampo } from "@/modulos/seguridad/esquemas";
import { tienePermiso } from "@/modulos/seguridad/permisos";
import { requerirPermiso } from "@/modulos/seguridad/sesion";
import { cotizar } from "@/modulos/servicios/cotizacion";
import { esquemaSolicitud } from "@/modulos/servicios/esquemas";
import { cargoPorCancelacion, esCancelable, motivoFechaNoPermitida } from "@/modulos/servicios/politicas";

export async function crearSolicitud(
  _estadoPrevio: EstadoFormulario,
  formData: FormData,
): Promise<EstadoFormulario> {
  const cliente = await requerirPermiso("servicios.solicitar");

  const datos = esquemaSolicitud.safeParse({
    sedeId: formData.get("sedeId"),
    tipoServicioId: formData.get("tipoServicioId"),
    fecha: formData.get("fecha"),
    hora: formData.get("hora"),
    duracionHoras: formData.get("duracionHoras"),
    observaciones: formData.get("observaciones"),
  });
  if (!datos.success) return { errores: erroresPorCampo(datos.error) };
  const { sedeId, tipoServicioId, fecha, hora, duracionHoras, observaciones } = datos.data;

  const inicio = fechaHoraBogota(fecha, hora);
  if (Number.isNaN(inicio.getTime())) return { errores: { fecha: "Fecha no válida" } };

  const motivo = motivoFechaNoPermitida(inicio);
  if (motivo) return { errores: { fecha: motivo } };

  // La dirección debe ser del cliente y el servicio debe estar activo.
  const [sede, tipo] = await Promise.all([
    prisma.sede.findFirst({ where: { id: sedeId, clienteId: cliente.id }, select: { id: true } }),
    prisma.tipoServicio.findFirst({ where: { id: tipoServicioId, activo: true } }),
  ]);
  if (!sede) return { errores: { sedeId: "Elige una de tus direcciones" } };
  if (!tipo) return { errores: { tipoServicioId: "Ese servicio no está disponible" } };

  // El precio se recalcula en el servidor: nunca se confía en el que muestra el navegador.
  const { total } = cotizar({ tarifaHora: tipo.tarifaHora, duracionHoras, inicio });
  const fin = new Date(inicio.getTime() + duracionHoras * UNA_HORA_MS);

  const solicitud = await prisma.solicitud.create({
    data: {
      clienteId: cliente.id,
      sedeId,
      tipoServicioId,
      inicio,
      duracionHoras,
      valor: total,
      observaciones,
      turno: { create: { sedeId, tipoServicioId, inicio, fin } },
    },
  });
  await registrarAuditoria({
    usuarioId: cliente.id,
    accion: ACCIONES.SOLICITUD_CREADA,
    entidad: "Solicitud",
    entidadId: solicitud.id,
    detalle: { inicio: inicio.toISOString(), duracionHoras, valor: total },
  });

  revalidatePath("/panel/solicitudes");
  redirect(`/panel/solicitudes/${solicitud.id}?creada=1`);
}

export async function cancelarSolicitud(formData: FormData): Promise<void> {
  const usuario = await requerirPermiso("solicitudes.ver");
  const id = String(formData.get("solicitudId") ?? "");

  const solicitud = await prisma.solicitud.findUnique({ where: { id } });
  if (!solicitud) return;
  const esDueno = solicitud.clienteId === usuario.id;
  if (!esDueno && !tienePermiso(usuario.rol, "solicitudes.ver_todas")) return;
  if (!esCancelable(solicitud.estado)) return;

  const cargo = cargoPorCancelacion(solicitud);
  await prisma.$transaction([
    prisma.solicitud.update({
      where: { id },
      data: { estado: "CANCELADA", canceladaEn: new Date(), cargoCancelacion: cargo },
    }),
    prisma.turno.updateMany({ where: { solicitudId: id }, data: { estado: "CANCELADO" } }),
  ]);
  await registrarAuditoria({
    usuarioId: usuario.id,
    accion: ACCIONES.SOLICITUD_CANCELADA,
    entidad: "Solicitud",
    entidadId: id,
    detalle: { cargoCancelacion: cargo },
  });

  revalidatePath("/panel/solicitudes");
  revalidatePath(`/panel/solicitudes/${id}`);
}
