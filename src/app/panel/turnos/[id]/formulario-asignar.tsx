"use client";

import { useActionState } from "react";
import { Alerta, BotonEnviar } from "@/components/formulario";
import { asignarTrabajador } from "../acciones";

type Opcion = { id: string; nombre: string; disponible: boolean };

export function FormularioAsignar({ turnoId, opciones, actualId }: { turnoId: string; opciones: Opcion[]; actualId: string | null }) {
  const [estado, accion] = useActionState(asignarTrabajador, undefined);

  return (
    <form action={accion} className="space-y-3">
      {estado?.error && <Alerta tipo="error">{estado.error}</Alerta>}
      {estado?.exito && <Alerta tipo="exito">{estado.exito}</Alerta>}
      <input type="hidden" name="turnoId" value={turnoId} />
      <div className="flex flex-wrap gap-2">
        <select
          name="trabajadorId"
          aria-label="Trabajador"
          defaultValue={actualId ?? ""}
          className="min-w-64 flex-1 rounded-md border border-slate-300 bg-white px-3 py-2 text-sm"
        >
          <option value="" disabled>
            Elige un trabajador…
          </option>
          {opciones.map((o) => (
            <option key={o.id} value={o.id}>
              {o.nombre} {o.disponible ? "· disponible" : "· tiene un cruce"}
            </option>
          ))}
        </select>
        <BotonEnviar textoEnviando="Asignando…">Asignar</BotonEnviar>
      </div>
    </form>
  );
}
