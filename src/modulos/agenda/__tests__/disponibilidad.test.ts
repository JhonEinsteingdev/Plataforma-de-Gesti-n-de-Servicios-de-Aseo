import { describe, expect, it } from "vitest";
import { clasificarTrabajadores, conflictos, seCruzan } from "../disponibilidad";

const t = (id: string, desde: string, hasta: string) => ({
  id,
  inicio: new Date(`2026-12-01T${desde}:00-05:00`),
  fin: new Date(`2026-12-01T${hasta}:00-05:00`),
});

describe("seCruzan", () => {
  it("detecta horarios que se solapan", () => {
    expect(seCruzan(t("a", "08:00", "16:00"), t("b", "14:00", "18:00"))).toBe(true);
    expect(seCruzan(t("a", "08:00", "16:00"), t("b", "09:00", "10:00"))).toBe(true);
  });

  it("turnos seguidos no se cruzan", () => {
    expect(seCruzan(t("a", "08:00", "12:00"), t("b", "12:00", "16:00"))).toBe(false);
  });
});

describe("conflictos", () => {
  it("ignora el mismo turno (reasignación)", () => {
    const turno = t("x", "08:00", "12:00");
    expect(conflictos(turno, [turno])).toEqual([]);
  });
});

describe("clasificarTrabajadores", () => {
  it("separa disponibles y ocupados con su conflicto", () => {
    const turno = t("nuevo", "08:00", "16:00");
    const luz = { id: "luz" };
    const marta = { id: "marta" };
    const ocupados = new Map([["marta", [t("otro", "10:00", "14:00")]]]);

    const r = clasificarTrabajadores(turno, [luz, marta], ocupados);
    expect(r.disponibles).toEqual([luz]);
    expect(r.noDisponibles).toHaveLength(1);
    expect(r.noDisponibles[0]!.conflictos[0]!.id).toBe("otro");
  });
});
