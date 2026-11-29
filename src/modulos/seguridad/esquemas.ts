// Validaciones de entrada (formularios y acciones del servidor).

import { z } from "zod";
import { ROLES } from "./roles";

const vacioAIndefinido = (v: unknown) => (typeof v === "string" && v.trim() === "" ? undefined : v);

export const esquemaEmail = z
  .string({ required_error: "El correo es obligatorio" })
  .trim()
  .toLowerCase()
  .email("Correo no válido")
  .max(254);

/** Política de contraseñas: 8–72 caracteres (límite de bcrypt), con letras y números. */
export const esquemaContrasena = z
  .string({ required_error: "La contraseña es obligatoria" })
  .min(8, "La contraseña debe tener al menos 8 caracteres")
  .max(72, "La contraseña no puede superar 72 caracteres")
  .regex(/[A-Za-z]/, "La contraseña debe incluir al menos una letra")
  .regex(/\d/, "La contraseña debe incluir al menos un número");

/** Celular colombiano: 10 dígitos empezando por 3. Opcional. */
export const esquemaTelefono = z.preprocess(
  vacioAIndefinido,
  z
    .string()
    .trim()
    .regex(/^3\d{9}$/, "El celular debe tener 10 dígitos y empezar por 3")
    .optional(),
);

export const esquemaNombre = z
  .string({ required_error: "El nombre es obligatorio" })
  .trim()
  .min(3, "El nombre debe tener al menos 3 caracteres")
  .max(100);

export const esquemaLogin = z.object({
  email: esquemaEmail,
  password: z.string().min(1, "La contraseña es obligatoria").max(72),
});

export const esquemaRegistro = z
  .object({
    nombre: esquemaNombre,
    email: esquemaEmail,
    telefono: esquemaTelefono,
    password: esquemaContrasena,
    confirmacion: z.string(),
    aceptaDatos: z.literal("on", {
      errorMap: () => ({ message: "Debes aceptar la política de tratamiento de datos" }),
    }),
  })
  .refine((d) => d.password === d.confirmacion, {
    message: "Las contraseñas no coinciden",
    path: ["confirmacion"],
  });

export const esquemaCrearUsuario = z.object({
  nombre: esquemaNombre,
  email: esquemaEmail,
  telefono: esquemaTelefono,
  rol: z.enum(ROLES, { errorMap: () => ({ message: "Rol no válido" }) }),
  password: esquemaContrasena,
});

export const esquemaCambiarRol = z.object({
  usuarioId: z.string().min(1),
  rol: z.enum(ROLES),
});

export const esquemaIdUsuario = z.object({
  usuarioId: z.string().min(1),
});

/** Convierte los errores de zod en { campo: primer mensaje } para mostrarlos en el formulario. */
export function erroresPorCampo(error: z.ZodError): Record<string, string> {
  const errores: Record<string, string> = {};
  for (const issue of error.issues) {
    const campo = String(issue.path[0] ?? "_");
    errores[campo] ??= issue.message;
  }
  return errores;
}
