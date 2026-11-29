// Verificación de sesión del lado del servidor. Siempre consulta la base de
// datos, así un usuario desactivado o con rol cambiado pierde acceso de
// inmediato aunque su token siga vigente.

import { redirect } from "next/navigation";
import { cache } from "react";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { tienePermiso, type Permiso } from "./permisos";

export const obtenerUsuarioActual = cache(async () => {
  const sesion = await auth();
  const id = sesion?.user?.id;
  if (!id) return null;

  const usuario = await prisma.usuario.findUnique({
    where: { id },
    select: { id: true, nombre: true, email: true, rol: true, activo: true },
  });
  if (!usuario || !usuario.activo) return null;
  return usuario;
});

export type UsuarioActual = NonNullable<Awaited<ReturnType<typeof obtenerUsuarioActual>>>;

export async function requerirUsuario(): Promise<UsuarioActual> {
  const usuario = await obtenerUsuarioActual();
  if (!usuario) redirect("/login");
  return usuario;
}

export async function requerirPermiso(permiso: Permiso): Promise<UsuarioActual> {
  const usuario = await requerirUsuario();
  if (!tienePermiso(usuario.rol, permiso)) redirect("/panel?denegado=1");
  return usuario;
}
