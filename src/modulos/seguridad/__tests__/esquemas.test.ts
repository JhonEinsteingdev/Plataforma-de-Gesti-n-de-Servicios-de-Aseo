import { describe, expect, it } from "vitest";
import {
  erroresPorCampo,
  esquemaContrasena,
  esquemaCrearUsuario,
  esquemaLogin,
  esquemaRegistro,
} from "../esquemas";

const registroValido = {
  nombre: "María Gómez",
  email: "  Maria@Correo.CO ",
  telefono: "3001234567",
  password: "Segura123",
  confirmacion: "Segura123",
  aceptaDatos: "on",
};

describe("esquemaContrasena", () => {
  it.each([
    ["corta", "Ab1"],
    ["sin números", "SoloLetras"],
    ["sin letras", "12345678"],
    ["demasiado larga", `a1${"x".repeat(80)}`],
  ])("rechaza contraseña %s", (_caso, valor) => {
    expect(esquemaContrasena.safeParse(valor).success).toBe(false);
  });

  it("acepta letras y números con 8+ caracteres", () => {
    expect(esquemaContrasena.safeParse("Segura123").success).toBe(true);
  });
});

describe("esquemaLogin", () => {
  it("normaliza el correo a minúsculas y sin espacios", () => {
    const r = esquemaLogin.parse({ email: "  Admin@Empresa.CO ", password: "x" });
    expect(r.email).toBe("admin@empresa.co");
  });
});

describe("esquemaRegistro", () => {
  it("acepta un registro válido", () => {
    const r = esquemaRegistro.safeParse(registroValido);
    expect(r.success).toBe(true);
    if (r.success) expect(r.data.email).toBe("maria@correo.co");
  });

  it("exige aceptar el tratamiento de datos (Ley 1581)", () => {
    const r = esquemaRegistro.safeParse({ ...registroValido, aceptaDatos: null });
    expect(r.success).toBe(false);
    if (!r.success) expect(erroresPorCampo(r.error).aceptaDatos).toMatch(/tratamiento de datos/);
  });

  it("detecta contraseñas que no coinciden", () => {
    const r = esquemaRegistro.safeParse({ ...registroValido, confirmacion: "Otra1234" });
    expect(r.success).toBe(false);
    if (!r.success) expect(erroresPorCampo(r.error).confirmacion).toBe("Las contraseñas no coinciden");
  });

  it("el teléfono vacío se trata como no informado", () => {
    const r = esquemaRegistro.safeParse({ ...registroValido, telefono: "" });
    expect(r.success).toBe(true);
    if (r.success) expect(r.data.telefono).toBeUndefined();
  });

  it("rechaza celulares que no son colombianos", () => {
    expect(esquemaRegistro.safeParse({ ...registroValido, telefono: "12345" }).success).toBe(false);
    expect(esquemaRegistro.safeParse({ ...registroValido, telefono: "6011234567" }).success).toBe(false);
  });
});

describe("esquemaCrearUsuario", () => {
  it("rechaza roles inexistentes", () => {
    const r = esquemaCrearUsuario.safeParse({
      nombre: "Pedro Pérez",
      email: "pedro@empresa.co",
      rol: "SUPERADMIN",
      password: "Segura123",
    });
    expect(r.success).toBe(false);
  });
});
