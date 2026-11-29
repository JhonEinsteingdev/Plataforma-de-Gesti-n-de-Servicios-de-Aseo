import { describe, expect, it } from "vitest";
import {
  estadoTrasFallo,
  estaBloqueado,
  hashContrasena,
  MAX_INTENTOS,
  MINUTOS_BLOQUEO,
  verificarContrasena,
} from "../contrasenas";

describe("hash de contraseñas", () => {
  it("verifica la contraseña correcta y rechaza la incorrecta", async () => {
    const hash = await hashContrasena("Segura123");
    expect(hash).not.toContain("Segura123");
    expect(await verificarContrasena("Segura123", hash)).toBe(true);
    expect(await verificarContrasena("segura123", hash)).toBe(false);
  });
});

describe("bloqueo por intentos fallidos", () => {
  const ahora = new Date("2026-11-29T10:00:00Z");

  it("suma intentos sin bloquear antes del máximo", () => {
    expect(estadoTrasFallo(0, ahora)).toEqual({ intentosFallidos: 1, bloqueadoHasta: null });
    expect(estadoTrasFallo(MAX_INTENTOS - 2, ahora)).toEqual({
      intentosFallidos: MAX_INTENTOS - 1,
      bloqueadoHasta: null,
    });
  });

  it("bloquea al llegar al máximo y reinicia el contador", () => {
    const r = estadoTrasFallo(MAX_INTENTOS - 1, ahora);
    expect(r.intentosFallidos).toBe(0);
    expect(r.bloqueadoHasta?.getTime()).toBe(ahora.getTime() + MINUTOS_BLOQUEO * 60_000);
  });

  it("estaBloqueado respeta la fecha de fin", () => {
    expect(estaBloqueado(null, ahora)).toBe(false);
    expect(estaBloqueado(new Date(ahora.getTime() + 1000), ahora)).toBe(true);
    expect(estaBloqueado(new Date(ahora.getTime() - 1000), ahora)).toBe(false);
  });
});
