"use server";

import { AuthError } from "next-auth";
import { signIn } from "@/auth";
import type { EstadoFormulario } from "@/components/formulario";
import { erroresPorCampo, esquemaLogin } from "@/modulos/seguridad/esquemas";
import { rutaSegura } from "@/modulos/seguridad/rutas";

export async function iniciarSesion(
  _estadoPrevio: EstadoFormulario,
  formData: FormData,
): Promise<EstadoFormulario> {
  const datos = esquemaLogin.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  });
  if (!datos.success) return { errores: erroresPorCampo(datos.error) };

  try {
    await signIn("credentials", {
      email: datos.data.email,
      password: datos.data.password,
      redirectTo: rutaSegura(formData.get("callbackUrl")),
    });
  } catch (error) {
    if (error instanceof AuthError) {
      // Mensaje único a propósito: no revela si el correo existe o si la cuenta está bloqueada.
      return {
        error:
          "No pudimos iniciar sesión. Revisa tu correo y contraseña. Tras 5 intentos fallidos la cuenta se bloquea 15 minutos.",
      };
    }
    throw error; // la redirección de éxito de Next.js también llega como excepción
  }
}
