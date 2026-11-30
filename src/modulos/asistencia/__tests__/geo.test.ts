import { describe, expect, it } from "vitest";
import { distanciaMetros, evaluarUbicacion, minutosTrabajados, RADIO_PERMITIDO_M } from "../geo";

const SEDE = { latitud: 4.695, longitud: -74.031 }; // Usaquén, Bogotá

describe("distanciaMetros", () => {
  it("es cero en el mismo punto", () => {
    expect(distanciaMetros(SEDE, SEDE)).toBe(0);
  });

  it("aproxima bien distancias cortas (0.001° de latitud ≈ 111 m)", () => {
    const d = distanciaMetros(SEDE, { latitud: SEDE.latitud + 0.001, longitud: SEDE.longitud });
    expect(d).toBeGreaterThan(105);
    expect(d).toBeLessThan(117);
  });
});

describe("evaluarUbicacion", () => {
  it("acepta marcaciones dentro del radio", () => {
    const r = evaluarUbicacion(SEDE, { latitud: SEDE.latitud + 0.001, longitud: SEDE.longitud });
    expect(r.requiereRevision).toBe(false);
    expect(r.distancia).toBeLessThanOrEqual(RADIO_PERMITIDO_M);
  });

  it("señala para revisión si está lejos de la sede", () => {
    const r = evaluarUbicacion(SEDE, { latitud: SEDE.latitud + 0.01, longitud: SEDE.longitud }); // ~1.1 km
    expect(r.requiereRevision).toBe(true);
    expect(r.motivo).toMatch(/m de la sede/);
  });

  it("señala para revisión si no hay ubicación del celular o de la sede", () => {
    expect(evaluarUbicacion(SEDE, null).requiereRevision).toBe(true);
    expect(evaluarUbicacion({}, SEDE).requiereRevision).toBe(true);
  });
});

describe("minutosTrabajados", () => {
  it("calcula los minutos entre llegada y salida", () => {
    expect(minutosTrabajados(new Date("2026-12-01T13:00:00Z"), new Date("2026-12-01T21:30:00Z"))).toBe(510);
  });

  it("nunca es negativo", () => {
    expect(minutosTrabajados(new Date("2026-12-01T13:00:00Z"), new Date("2026-12-01T12:00:00Z"))).toBe(0);
  });
});
