"use client";

import { useState, useTransition } from "react";
import { Alerta } from "@/components/formulario";
import { marcarLlegada, marcarSalida, type ResultadoMarcacion } from "./acciones";

type Ubicacion = { latitud: number | null; longitud: number | null };

/** Pide la ubicación del celular; si falla, marca igual sin ubicación (quedará para revisión). */
function obtenerUbicacion(): Promise<Ubicacion> {
  return new Promise((resolver) => {
    if (!("geolocation" in navigator)) return resolver({ latitud: null, longitud: null });
    navigator.geolocation.getCurrentPosition(
      (pos) => resolver({ latitud: pos.coords.latitude, longitud: pos.coords.longitude }),
      () => resolver({ latitud: null, longitud: null }),
      { enableHighAccuracy: true, timeout: 15000 },
    );
  });
}

export function BotonMarcar({ turnoId, tipo }: { turnoId: string; tipo: "llegada" | "salida" }) {
  const [pendiente, iniciar] = useTransition();
  const [resultado, setResultado] = useState<ResultadoMarcacion | null>(null);

  function marcar() {
    iniciar(async () => {
      const ubicacion = await obtenerUbicacion();
      const accion = tipo === "llegada" ? marcarLlegada : marcarSalida;
      setResultado(await accion({ turnoId, ...ubicacion }));
    });
  }

  return (
    <div className="space-y-2">
      <button
        type="button"
        onClick={marcar}
        disabled={pendiente}
        className={`w-full rounded-md px-4 py-3 text-base font-semibold text-white disabled:opacity-60 sm:w-auto ${
          tipo === "llegada" ? "bg-teal-700 hover:bg-teal-800" : "bg-slate-700 hover:bg-slate-800"
        }`}
      >
        {pendiente ? "Registrando…" : tipo === "llegada" ? "Marcar llegada" : "Marcar salida"}
      </button>
      {resultado && <Alerta tipo={resultado.ok ? "exito" : "error"}>{resultado.mensaje}</Alerta>}
      {resultado?.advertencia && <Alerta tipo="error">{resultado.advertencia}</Alerta>}
    </div>
  );
}
