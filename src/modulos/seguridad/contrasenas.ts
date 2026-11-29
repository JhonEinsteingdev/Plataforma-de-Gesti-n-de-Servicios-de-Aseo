import { compare, hash } from "bcryptjs";

const COSTO_BCRYPT = 12;

/** Intentos fallidos consecutivos antes de bloquear la cuenta. */
export const MAX_INTENTOS = 5;
/** Minutos que dura el bloqueo temporal. */
export const MINUTOS_BLOQUEO = 15;

export function hashContrasena(contrasena: string): Promise<string> {
  return hash(contrasena, COSTO_BCRYPT);
}

export function verificarContrasena(contrasena: string, hashGuardado: string): Promise<boolean> {
  return compare(contrasena, hashGuardado);
}

let hashFicticio: Promise<string> | undefined;

/**
 * Hash de relleno para comparar cuando el correo no existe, de modo que la
 * respuesta tarde lo mismo y no revele qué correos están registrados.
 */
export function obtenerHashFicticio(): Promise<string> {
  hashFicticio ??= hash("contrasena-ficticia-para-tiempo-constante", COSTO_BCRYPT);
  return hashFicticio;
}

export function estaBloqueado(bloqueadoHasta: Date | null, ahora: Date = new Date()): boolean {
  return bloqueadoHasta !== null && bloqueadoHasta.getTime() > ahora.getTime();
}

/**
 * Calcula el nuevo estado tras un intento fallido. Al llegar a MAX_INTENTOS
 * bloquea la cuenta MINUTOS_BLOQUEO minutos y reinicia el contador.
 */
export function estadoTrasFallo(
  intentosPrevios: number,
  ahora: Date = new Date(),
): { intentosFallidos: number; bloqueadoHasta: Date | null } {
  const intentos = intentosPrevios + 1;
  if (intentos >= MAX_INTENTOS) {
    return {
      intentosFallidos: 0,
      bloqueadoHasta: new Date(ahora.getTime() + MINUTOS_BLOQUEO * 60_000),
    };
  }
  return { intentosFallidos: intentos, bloqueadoHasta: null };
}
