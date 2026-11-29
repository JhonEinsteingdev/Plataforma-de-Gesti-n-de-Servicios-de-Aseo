"use server";

import { signOut } from "@/auth";
import { ACCIONES, registrarAuditoria } from "@/modulos/seguridad/auditoria";
import { obtenerUsuarioActual } from "@/modulos/seguridad/sesion";

export async function cerrarSesion(): Promise<void> {
  const usuario = await obtenerUsuarioActual();
  if (usuario) {
    await registrarAuditoria({
      usuarioId: usuario.id,
      accion: ACCIONES.LOGOUT,
      entidad: "Usuario",
      entidadId: usuario.id,
    });
  }
  await signOut({ redirectTo: "/login" });
}
