import type { Prisma } from "@prisma/client";
import { headers } from "next/headers";
import { prisma } from "@/lib/prisma";

export const ACCIONES = {
  LOGIN: "LOGIN",
  LOGIN_FALLIDO: "LOGIN_FALLIDO",
  LOGIN_RECHAZADO_BLOQUEO: "LOGIN_RECHAZADO_BLOQUEO",
  CUENTA_BLOQUEADA: "CUENTA_BLOQUEADA",
  LOGOUT: "LOGOUT",
  REGISTRO: "REGISTRO",
  USUARIO_CREADO: "USUARIO_CREADO",
  ROL_CAMBIADO: "ROL_CAMBIADO",
  USUARIO_ACTIVADO: "USUARIO_ACTIVADO",
  USUARIO_DESACTIVADO: "USUARIO_DESACTIVADO",
  SOLICITUD_CREADA: "SOLICITUD_CREADA",
  SOLICITUD_CANCELADA: "SOLICITUD_CANCELADA",
  TURNO_ASIGNADO: "TURNO_ASIGNADO",
  LLEGADA_MARCADA: "LLEGADA_MARCADA",
  SALIDA_MARCADA: "SALIDA_MARCADA",
} as const;

export type Accion = (typeof ACCIONES)[keyof typeof ACCIONES];

async function ipDeLaPeticion(): Promise<string | null> {
  try {
    const h = await headers();
    return h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip") || null;
  } catch {
    // Fuera de una petición (p. ej. el seed) no hay cabeceras.
    return null;
  }
}

/**
 * Registra una acción sensible. Si falla, lo deja en el log del servidor pero
 * no interrumpe la operación del usuario.
 */
export async function registrarAuditoria(evento: {
  usuarioId?: string | null;
  accion: Accion;
  entidad: string;
  entidadId?: string | null;
  detalle?: Prisma.InputJsonValue;
}): Promise<void> {
  try {
    await prisma.auditoria.create({
      data: {
        usuarioId: evento.usuarioId ?? null,
        accion: evento.accion,
        entidad: evento.entidad,
        entidadId: evento.entidadId ?? null,
        detalle: evento.detalle,
        ip: await ipDeLaPeticion(),
      },
    });
  } catch (error) {
    console.error("[auditoria] No se pudo registrar el evento", evento.accion, error);
  }
}
