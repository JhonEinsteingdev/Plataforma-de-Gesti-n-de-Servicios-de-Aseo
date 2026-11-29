"use server";

import { Prisma } from "@prisma/client";
import { revalidatePath } from "next/cache";
import type { EstadoFormulario } from "@/components/formulario";
import { prisma } from "@/lib/prisma";
import { ACCIONES, registrarAuditoria } from "@/modulos/seguridad/auditoria";
import { hashContrasena } from "@/modulos/seguridad/contrasenas";
import {
  erroresPorCampo,
  esquemaCambiarRol,
  esquemaCrearUsuario,
  esquemaIdUsuario,
} from "@/modulos/seguridad/esquemas";
import { requerirPermiso } from "@/modulos/seguridad/sesion";

const RUTA = "/panel/usuarios";

export async function crearUsuario(
  _estadoPrevio: EstadoFormulario,
  formData: FormData,
): Promise<EstadoFormulario> {
  const admin = await requerirPermiso("usuarios.gestionar");

  const datos = esquemaCrearUsuario.safeParse({
    nombre: formData.get("nombre"),
    email: formData.get("email"),
    telefono: formData.get("telefono"),
    rol: formData.get("rol"),
    password: formData.get("password"),
  });
  if (!datos.success) return { errores: erroresPorCampo(datos.error) };

  const { password, ...resto } = datos.data;

  try {
    const usuario = await prisma.usuario.create({
      data: { ...resto, passwordHash: await hashContrasena(password) },
    });
    await registrarAuditoria({
      usuarioId: admin.id,
      accion: ACCIONES.USUARIO_CREADO,
      entidad: "Usuario",
      entidadId: usuario.id,
      detalle: { email: usuario.email, rol: usuario.rol },
    });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      return { errores: { email: "Ya existe un usuario con ese correo" } };
    }
    throw error;
  }

  revalidatePath(RUTA);
  return { exito: `Usuario ${resto.email} creado. Comparte la contraseña temporal por un canal seguro.` };
}

export async function cambiarRol(formData: FormData): Promise<void> {
  const admin = await requerirPermiso("usuarios.gestionar");
  const datos = esquemaCambiarRol.safeParse({
    usuarioId: formData.get("usuarioId"),
    rol: formData.get("rol"),
  });
  // Un administrador no puede cambiar su propio rol: evita quedarse sin administradores.
  if (!datos.success || datos.data.usuarioId === admin.id) return;

  const anterior = await prisma.usuario.findUnique({
    where: { id: datos.data.usuarioId },
    select: { rol: true },
  });
  if (!anterior || anterior.rol === datos.data.rol) return;

  await prisma.usuario.update({ where: { id: datos.data.usuarioId }, data: { rol: datos.data.rol } });
  await registrarAuditoria({
    usuarioId: admin.id,
    accion: ACCIONES.ROL_CAMBIADO,
    entidad: "Usuario",
    entidadId: datos.data.usuarioId,
    detalle: { de: anterior.rol, a: datos.data.rol },
  });
  revalidatePath(RUTA);
}

export async function alternarActivo(formData: FormData): Promise<void> {
  const admin = await requerirPermiso("usuarios.gestionar");
  const datos = esquemaIdUsuario.safeParse({ usuarioId: formData.get("usuarioId") });
  // Un administrador no puede desactivarse a sí mismo.
  if (!datos.success || datos.data.usuarioId === admin.id) return;

  const usuario = await prisma.usuario.findUnique({
    where: { id: datos.data.usuarioId },
    select: { activo: true },
  });
  if (!usuario) return;

  const activo = !usuario.activo;
  await prisma.usuario.update({
    where: { id: datos.data.usuarioId },
    // Al reactivar se limpia cualquier bloqueo por intentos fallidos.
    data: activo ? { activo, intentosFallidos: 0, bloqueadoHasta: null } : { activo },
  });
  await registrarAuditoria({
    usuarioId: admin.id,
    accion: activo ? ACCIONES.USUARIO_ACTIVADO : ACCIONES.USUARIO_DESACTIVADO,
    entidad: "Usuario",
    entidadId: datos.data.usuarioId,
  });
  revalidatePath(RUTA);
}
