import { describe, expect, it } from "vitest";
import { diaBogota, diaSemanaBogota, fechaHoraBogota, sumarDias } from "../../../lib/fechas";
import { cotizar, RECARGO_DOMINICAL } from "../cotizacion";
import { esquemaSede, esquemaSolicitud } from "../esquemas";
import { cargoPorCancelacion, esCancelable, motivoFechaNoPermitida } from "../politicas";

const HORA = 60 * 60 * 1000;

describe("fechas en hora de Bogotá", () => {
  it("convierte fecha y hora local a UTC (UTC−5)", () => {
    expect(fechaHoraBogota("2026-12-01", "08:00").toISOString()).toBe("2026-12-01T13:00:00.000Z");
  });

  it("calcula el día local aunque en UTC ya sea el día siguiente", () => {
    // 21:00 en Bogotá = 02:00 UTC del día siguiente
    expect(diaBogota(new Date("2026-12-02T02:00:00Z"))).toBe("2026-12-01");
  });

  it("calcula el día de la semana local", () => {
    expect(diaSemanaBogota(fechaHoraBogota("2026-12-06", "08:00"))).toBe(0); // domingo
  });

  it("suma días cruzando meses", () => {
    expect(sumarDias("2026-11-30", 1)).toBe("2026-12-01");
  });
});

describe("cotizar", () => {
  it("multiplica tarifa por horas entre semana", () => {
    const c = cotizar({ tarifaHora: 13000, duracionHoras: 8, inicio: fechaHoraBogota("2026-12-01", "08:00") });
    expect(c).toEqual({ subtotal: 104000, recargo: 0, total: 104000, esDominical: false });
  });

  it("aplica el recargo dominical", () => {
    const c = cotizar({ tarifaHora: 13000, duracionHoras: 4, inicio: fechaHoraBogota("2026-12-06", "08:00") });
    expect(c.esDominical).toBe(true);
    expect(c.recargo).toBe(52000 * RECARGO_DOMINICAL);
    expect(c.total).toBe(52000 + 52000 * RECARGO_DOMINICAL);
  });
});

describe("anticipación mínima", () => {
  const ahora = new Date("2026-12-01T13:00:00Z");

  it("rechaza fechas pasadas", () => {
    expect(motivoFechaNoPermitida(new Date(ahora.getTime() - HORA), ahora)).toMatch(/ya pasaron/);
  });

  it("rechaza menos de 24 horas", () => {
    expect(motivoFechaNoPermitida(new Date(ahora.getTime() + 23 * HORA), ahora)).toMatch(/24 horas/);
  });

  it("acepta 24 horas o más", () => {
    expect(motivoFechaNoPermitida(new Date(ahora.getTime() + 24 * HORA), ahora)).toBeNull();
  });
});

describe("cancelación", () => {
  const ahora = new Date("2026-12-01T13:00:00Z");
  const valor = 104000;

  it("no cobra con más de 24 horas de anticipación", () => {
    expect(cargoPorCancelacion({ inicio: new Date(ahora.getTime() + 25 * HORA), valor }, ahora)).toBe(0);
  });

  it("cobra el 50% con menos de 24 horas", () => {
    expect(cargoPorCancelacion({ inicio: new Date(ahora.getTime() + 2 * HORA), valor }, ahora)).toBe(52000);
  });

  it("solo se cancela lo pendiente o asignado", () => {
    expect(esCancelable("PENDIENTE")).toBe(true);
    expect(esCancelable("ASIGNADA")).toBe(true);
    expect(esCancelable("EN_CURSO")).toBe(false);
    expect(esCancelable("CANCELADA")).toBe(false);
  });
});

describe("validaciones", () => {
  const solicitud = {
    sedeId: "s1",
    tipoServicioId: "t1",
    fecha: "2026-12-03",
    hora: "08:00",
    duracionHoras: "8",
    observaciones: "",
  };

  it("acepta una solicitud válida y convierte la duración a número", () => {
    const r = esquemaSolicitud.safeParse(solicitud);
    expect(r.success).toBe(true);
    if (r.success) {
      expect(r.data.duracionHoras).toBe(8);
      expect(r.data.observaciones).toBeUndefined();
    }
  });

  it("solo permite 4 u 8 horas y las franjas definidas", () => {
    expect(esquemaSolicitud.safeParse({ ...solicitud, duracionHoras: "6" }).success).toBe(false);
    expect(esquemaSolicitud.safeParse({ ...solicitud, hora: "03:00" }).success).toBe(false);
  });

  it("la ubicación de una dirección es opcional pero debe venir completa", () => {
    const base = { nombre: "Casa", direccion: "Calle 1 # 2-3", ciudad: "Bogotá", latitud: "", longitud: "" };
    expect(esquemaSede.safeParse(base).success).toBe(true);
    expect(esquemaSede.safeParse({ ...base, latitud: "4.6", longitud: "-74.1" }).success).toBe(true);
    expect(esquemaSede.safeParse({ ...base, latitud: "4.6" }).success).toBe(false);
  });
});
