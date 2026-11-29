// Reglas de disponibilidad para asignar trabajadores a turnos.

export type Intervalo = { inicio: Date; fin: Date };
export type TurnoOcupado = Intervalo & { id: string };

/** Dos intervalos se cruzan si uno empieza antes de que el otro termine (los bordes no cuentan). */
export function seCruzan(a: Intervalo, b: Intervalo): boolean {
  return a.inicio.getTime() < b.fin.getTime() && b.inicio.getTime() < a.fin.getTime();
}

/** Turnos del trabajador que se cruzan con el turno a asignar (excluyendo el mismo turno). */
export function conflictos(turno: TurnoOcupado, ocupados: readonly TurnoOcupado[]): TurnoOcupado[] {
  return ocupados.filter((o) => o.id !== turno.id && seCruzan(turno, o));
}

/** Separa a los trabajadores en disponibles y no disponibles para un turno. */
export function clasificarTrabajadores<T extends { id: string }>(
  turno: TurnoOcupado,
  trabajadores: readonly T[],
  ocupadosPorTrabajador: ReadonlyMap<string, readonly TurnoOcupado[]>,
): { disponibles: T[]; noDisponibles: Array<T & { conflictos: TurnoOcupado[] }> } {
  const disponibles: T[] = [];
  const noDisponibles: Array<T & { conflictos: TurnoOcupado[] }> = [];
  for (const t of trabajadores) {
    const choques = conflictos(turno, ocupadosPorTrabajador.get(t.id) ?? []);
    if (choques.length === 0) disponibles.push(t);
    else noDisponibles.push({ ...t, conflictos: choques });
  }
  return { disponibles, noDisponibles };
}

/** Horas hacia adelante en las que un turno sin asignar se considera urgente. */
export const HORAS_ALERTA_SIN_CUBRIR = 48;
