// Validación de la ubicación al marcar asistencia.

export type Punto = { latitud: number; longitud: number };

/** Radio permitido alrededor de la sede para marcar sin revisión. */
export const RADIO_PERMITIDO_M = 300;

const RADIO_TIERRA_M = 6_371_000;
const rad = (grados: number) => (grados * Math.PI) / 180;

/** Distancia en metros entre dos puntos (fórmula del haversine). */
export function distanciaMetros(a: Punto, b: Punto): number {
  const dLat = rad(b.latitud - a.latitud);
  const dLon = rad(b.longitud - a.longitud);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.latitud)) * Math.cos(rad(b.latitud)) * Math.sin(dLon / 2) ** 2;
  return 2 * RADIO_TIERRA_M * Math.asin(Math.sqrt(h));
}

export type EvaluacionUbicacion = {
  distancia: number | null;
  requiereRevision: boolean;
  motivo: string | null;
};

/**
 * Decide si una marcación queda para revisión del coordinador: cuando no hay
 * ubicación del celular, la sede no tiene coordenadas o está a más de RADIO_PERMITIDO_M.
 */
export function evaluarUbicacion(
  sede: { latitud?: number | null; longitud?: number | null } | null,
  marcacion: Punto | null,
): EvaluacionUbicacion {
  if (!marcacion) {
    return { distancia: null, requiereRevision: true, motivo: "No se pudo obtener la ubicación del celular." };
  }
  if (sede?.latitud == null || sede?.longitud == null) {
    return { distancia: null, requiereRevision: true, motivo: "La sede no tiene ubicación registrada." };
  }
  const distancia = Math.round(distanciaMetros({ latitud: sede.latitud, longitud: sede.longitud }, marcacion));
  if (distancia > RADIO_PERMITIDO_M) {
    return {
      distancia,
      requiereRevision: true,
      motivo: `Marcó a ${distancia} m de la sede (máximo ${RADIO_PERMITIDO_M} m).`,
    };
  }
  return { distancia, requiereRevision: false, motivo: null };
}

/** Minutos trabajados entre la llegada y la salida (para pre-nómina y facturación). */
export function minutosTrabajados(llegada: Date, salida: Date): number {
  return Math.max(0, Math.round((salida.getTime() - llegada.getTime()) / 60_000));
}
