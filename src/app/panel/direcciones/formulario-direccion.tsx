"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { Alerta, BotonEnviar, Campo } from "@/components/formulario";
import { crearSede } from "./acciones";

type Ubicacion = { latitud: number; longitud: number };

export function FormularioDireccion({ volver }: { volver?: string }) {
  const [estado, accion] = useActionState(crearSede, undefined);
  const [ubicacion, setUbicacion] = useState<Ubicacion | null>(null);
  const [estadoUbicacion, setEstadoUbicacion] = useState<string | null>(null);
  const formulario = useRef<HTMLFormElement>(null);
  const errores = estado?.errores ?? {};

  useEffect(() => {
    if (estado?.exito) {
      formulario.current?.reset();
      setUbicacion(null);
      setEstadoUbicacion(null);
    }
  }, [estado]);

  function usarUbicacionActual() {
    if (!("geolocation" in navigator)) {
      setEstadoUbicacion("Tu navegador no permite obtener la ubicación.");
      return;
    }
    setEstadoUbicacion("Obteniendo ubicación…");
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setUbicacion({ latitud: pos.coords.latitude, longitud: pos.coords.longitude });
        setEstadoUbicacion(null);
      },
      () => setEstadoUbicacion("No pudimos obtener tu ubicación. Puedes guardar la dirección sin ella."),
      { enableHighAccuracy: true, timeout: 15000 },
    );
  }

  return (
    <form ref={formulario} action={accion} className="space-y-4" noValidate>
      {estado?.exito && <Alerta tipo="exito">{estado.exito}</Alerta>}
      {volver && <input type="hidden" name="volver" value={volver} />}
      <div className="grid gap-4 sm:grid-cols-2">
        <Campo etiqueta="Nombre" nombre="nombre" placeholder="Casa, Apartamento, Oficina…" required error={errores.nombre} />
        <Campo etiqueta="Ciudad" nombre="ciudad" defaultValue="Bogotá" required error={errores.ciudad} />
        <Campo
          etiqueta="Dirección"
          nombre="direccion"
          placeholder="Calle 63 # 11-20, apto 502"
          required
          error={errores.direccion}
        />
        <Campo etiqueta="Barrio (opcional)" nombre="barrio" error={errores.barrio} />
      </div>
      <Campo
        etiqueta="Indicaciones de acceso (opcional)"
        nombre="indicaciones"
        placeholder="Torre 2, anunciarse en portería"
        error={errores.indicaciones}
      />

      <div className="space-y-1 rounded-md border border-slate-200 p-3 text-sm">
        <p className="font-medium text-slate-700">Ubicación en el mapa (opcional)</p>
        <p className="text-slate-500">
          Si estás en esa dirección, guarda la ubicación. Así verificamos que el trabajador llegó al lugar correcto.
        </p>
        {ubicacion ? (
          <p className="text-emerald-700">
            ✓ Ubicación guardada ({ubicacion.latitud.toFixed(5)}, {ubicacion.longitud.toFixed(5)}){" "}
            <button type="button" onClick={() => setUbicacion(null)} className="text-slate-500 underline">
              quitar
            </button>
          </p>
        ) : (
          <button type="button" onClick={usarUbicacionActual} className="text-teal-700 underline">
            Usar mi ubicación actual
          </button>
        )}
        {estadoUbicacion && <p className="text-slate-600">{estadoUbicacion}</p>}
        {errores.latitud && <p className="text-red-600">{errores.latitud}</p>}
        <input type="hidden" name="latitud" value={ubicacion?.latitud ?? ""} />
        <input type="hidden" name="longitud" value={ubicacion?.longitud ?? ""} />
      </div>

      <BotonEnviar textoEnviando="Guardando…">Guardar dirección</BotonEnviar>
    </form>
  );
}
