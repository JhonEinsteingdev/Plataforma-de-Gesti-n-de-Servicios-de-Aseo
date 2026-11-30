"use server";

import { Prisma } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import type { EstadoFormulario } from "@/components/formulario";
import { prisma } from "@/lib/prisma";
import { erroresPorCampo } from "@/modulos/seguridad/esquemas";
import { requerirPermiso } from "@/modulos/seguridad/sesion";
import { esquemaSede } from "@/modulos/servicios/esquemas";

export async function crearSede(_estadoPrevio: EstadoFormulario, formData: FormData): Promise<EstadoFormulario> {
  const usuario = await requerirPermiso("servicios.solicitar");

  const datos = esquemaSede.safeParse({
    nombre: formData.get("nombre"),
    direccion: formData.get("direccion"),
    barrio: formData.get("barrio"),
    ciudad: formData.get("ciudad"),
    indicaciones: formData.get("indicaciones"),
    latitud: formData.get("latitud"),
    longitud: formData.get("longitud"),
  });
  if (!datos.success) return { errores: erroresPorCampo(datos.error) };

  try {
    await prisma.sede.create({ data: { ...datos.data, clienteId: usuario.id } });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      return { errores: { nombre: "Ya tienes una dirección con ese nombre" } };
    }
    throw error;
  }

  revalidatePath("/panel/direcciones");
  // Si llegó desde el formulario de solicitud, lo devolvemos allí.
  if (formData.get("volver") === "solicitud") redirect("/panel/solicitudes/nueva");
  return { exito: "Dirección guardada." };
}
