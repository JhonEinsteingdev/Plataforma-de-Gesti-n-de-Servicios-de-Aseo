import { describe, expect, it } from "vitest";
import { rutaSegura } from "../rutas";

describe("rutaSegura", () => {
  it("conserva rutas internas", () => {
    expect(rutaSegura("/panel/usuarios")).toBe("/panel/usuarios");
    expect(rutaSegura("/panel/usuarios?rol=ADMIN")).toBe("/panel/usuarios?rol=ADMIN");
  });

  it("reduce una URL completa a su ruta (callbackUrl de Auth.js)", () => {
    expect(rutaSegura("http://localhost:3000/panel/auditoria")).toBe("/panel/auditoria");
  });

  it("nunca redirige a otro dominio", () => {
    expect(rutaSegura("https://sitio-malicioso.com/robar")).toBe("/robar");
    expect(rutaSegura("//sitio-malicioso.com")).toBe("/panel");
    expect(rutaSegura("/\\sitio-malicioso.com")).toBe("/panel");
  });

  it("usa el valor por defecto con entradas vacías o inválidas", () => {
    expect(rutaSegura(undefined)).toBe("/panel");
    expect(rutaSegura("")).toBe("/panel");
    expect(rutaSegura(42)).toBe("/panel");
  });

  it("no redirige de vuelta a login o registro", () => {
    expect(rutaSegura("/login")).toBe("/panel");
    expect(rutaSegura("/registro")).toBe("/panel");
  });
});
