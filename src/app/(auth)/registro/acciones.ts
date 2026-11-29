"use server";

import { Prisma } from "@prisma/client";
import { signIn } from "@/auth";
import type { EstadoFormulario } from "@/components/formulario";
import { prisma } from "@/lib/prisma";
import { ACCIONES, registrarAuditoria } from "@/modulos/seguridad/auditoria";
import { hashContrasena } from "@/modulos/seguridad/contrasenas";
import { erroresPorCampo, esquemaRegistro } from "@/modulos/seguridad/esquemas";

const CORREO_EN_USO: EstadoFormulario = {
  errores: { email: "Ya existe una cuenta con ese correo" },
};

/**
 * Registro público. Solo crea clientes hogar; los demás roles (personal y
 * clientes empresa) los crea un administrador desde el panel.
 */
export async function registrarse(
  _estadoPrevio: EstadoFormulario,
  formData: FormData,
): Promise<EstadoFormulario> {
  const datos = esquemaRegistro.safeParse({
    nombre: formData.get("nombre"),
    email: formData.get("email"),
    telefono: formData.get("telefono"),
    password: formData.get("password"),
    confirmacion: formData.get("confirmacion"),
    aceptaDatos: formData.get("aceptaDatos"),
  });
  if (!datos.success) return { errores: erroresPorCampo(datos.error) };

  const { nombre, email, telefono, password } = datos.data;

  if (await prisma.usuario.findUnique({ where: { email }, select: { id: true } })) {
    return CORREO_EN_USO;
  }

  try {
    const usuario = await prisma.usuario.create({
      data: {
        nombre,
        email,
        telefono,
        rol: "CLIENTE_HOGAR",
        passwordHash: await hashContrasena(password),
        aceptoTratamientoDatosEn: new Date(),
      },
    });
    await registrarAuditoria({
      usuarioId: usuario.id,
      accion: ACCIONES.REGISTRO,
      entidad: "Usuario",
      entidadId: usuario.id,
    });
  } catch (error) {
    // Dos registros simultáneos con el mismo correo.
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      return CORREO_EN_USO;
    }
    throw error;
  }

  await signIn("credentials", { email, password, redirectTo: "/panel" });
}
