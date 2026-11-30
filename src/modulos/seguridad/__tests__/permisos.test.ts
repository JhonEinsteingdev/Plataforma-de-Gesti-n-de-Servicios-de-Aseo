import { describe, expect, it } from "vitest";
import { navegacionPara, PERMISOS, permisoParaRuta, tienePermiso } from "../permisos";
import { ROLES } from "../roles";

describe("tienePermiso", () => {
  it("solo el administrador gestiona usuarios y ve la auditoría", () => {
    for (const rol of ROLES) {
      const esperado = rol === "ADMIN";
      expect(tienePermiso(rol, "usuarios.gestionar")).toBe(esperado);
      expect(tienePermiso(rol, "auditoria.ver")).toBe(esperado);
    }
  });

  it("todos los roles pueden ver el panel", () => {
    for (const rol of ROLES) expect(tienePermiso(rol, "panel.ver")).toBe(true);
  });

  it("sin rol no hay permisos", () => {
    expect(tienePermiso(undefined, "panel.ver")).toBe(false);
    expect(tienePermiso(null, "panel.ver")).toBe(false);
  });

  it("los clientes no tienen permisos del personal interno", () => {
    for (const rol of ["CLIENTE_HOGAR", "CLIENTE_EMPRESA"] as const) {
      expect(tienePermiso(rol, "agenda.asignar")).toBe(false);
      expect(tienePermiso(rol, "trabajadores.gestionar")).toBe(false);
      expect(tienePermiso(rol, "servicios.solicitar")).toBe(true);
    }
  });

  it("cada permiso usa solo roles válidos y tiene al menos uno", () => {
    for (const [permiso, roles] of Object.entries(PERMISOS)) {
      expect(roles.length, permiso).toBeGreaterThan(0);
      for (const rol of roles) expect(ROLES).toContain(rol);
    }
  });
});

describe("permisoParaRuta", () => {
  it("las rutas públicas no exigen permiso", () => {
    expect(permisoParaRuta("/login")).toBeNull();
    expect(permisoParaRuta("/registro")).toBeNull();
    expect(permisoParaRuta("/")).toBeNull();
  });

  it("aplica la regla más específica", () => {
    expect(permisoParaRuta("/panel")).toBe("panel.ver");
    expect(permisoParaRuta("/panel/usuarios")).toBe("usuarios.ver");
    expect(permisoParaRuta("/panel/usuarios/123")).toBe("usuarios.ver");
    expect(permisoParaRuta("/panel/auditoria")).toBe("auditoria.ver");
    expect(permisoParaRuta("/panel/solicitudes")).toBe("solicitudes.ver");
    expect(permisoParaRuta("/panel/solicitudes/abc")).toBe("solicitudes.ver");
    expect(permisoParaRuta("/panel/solicitudes/nueva")).toBe("servicios.solicitar");
  });

  it("solo los clientes pueden crear solicitudes; el coordinador las ve todas", () => {
    expect(tienePermiso("COORDINADOR", "servicios.solicitar")).toBe(false);
    expect(tienePermiso("COORDINADOR", "solicitudes.ver_todas")).toBe(true);
    expect(tienePermiso("CLIENTE_HOGAR", "solicitudes.ver_todas")).toBe(false);
  });

  it("no confunde prefijos parecidos", () => {
    expect(permisoParaRuta("/panelx")).toBeNull();
    expect(permisoParaRuta("/panel/usuariosx")).toBe("panel.ver");
  });
});

describe("navegacionPara", () => {
  it("el administrador ve la administración y la bandeja de solicitudes", () => {
    expect(navegacionPara("ADMIN").map((i) => i.href)).toEqual([
      "/panel",
      "/panel/solicitudes",
      "/panel/turnos",
      "/panel/usuarios",
      "/panel/auditoria",
    ]);
  });

  it("un cliente hogar ve sus solicitudes y direcciones", () => {
    expect(navegacionPara("CLIENTE_HOGAR").map((i) => i.href)).toEqual([
      "/panel",
      "/panel/solicitudes",
      "/panel/direcciones",
    ]);
  });

  it("un trabajador ve Inicio y su agenda", () => {
    expect(navegacionPara("TRABAJADOR").map((i) => i.href)).toEqual(["/panel", "/panel/mi-agenda"]);
  });
});
