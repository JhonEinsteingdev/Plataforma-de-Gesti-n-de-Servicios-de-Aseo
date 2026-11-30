"use client";

import { useActionState, useMemo, useState } from "react";
import { Alerta, BotonEnviar } from "@/components/formulario";
import { fechaHoraBogota } from "@/lib/fechas";
import { cotizar, DURACIONES, formatearPesos, FRANJAS, RECARGO_DOMINICAL } from "@/modulos/servicios/cotizacion";
import { motivoFechaNoPermitida } from "@/modulos/servicios/politicas";
import { crearSolicitud } from "../acciones";

type Sede = { id: string; nombre: string; direccion: string };
type Tipo = { id: string; nombre: string; descripcion: string; tarifaHora: number };

const claseControl = "w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm";

function MensajeError({ mensaje }: { mensaje?: string }) {
  return mensaje ? <p className="text-sm text-red-600">{mensaje}</p> : null;
}

export function FormularioSolicitud({ sedes, tipos, fechaMinima }: { sedes: Sede[]; tipos: Tipo[]; fechaMinima: string }) {
  const [estado, accion] = useActionState(crearSolicitud, undefined);
  const errores = estado?.errores ?? {};

  const [tipoId, setTipoId] = useState(tipos[0]?.id ?? "");
  const [fecha, setFecha] = useState(fechaMinima);
  const [hora, setHora] = useState<string>("08:00");
  const [duracion, setDuracion] = useState<number>(8);

  const tipo = tipos.find((t) => t.id === tipoId);
  const inicio = useMemo(() => (fecha ? fechaHoraBogota(fecha, hora) : null), [fecha, hora]);
  const fechaValida = inicio && !Number.isNaN(inicio.getTime());
  const cotizacion = tipo && fechaValida ? cotizar({ tarifaHora: tipo.tarifaHora, duracionHoras: duracion, inicio }) : null;
  // Aviso inmediato; el servidor vuelve a validar al confirmar.
  const avisoFecha = fechaValida ? motivoFechaNoPermitida(inicio) : null;

  return (
    <form action={accion} className="grid gap-8 lg:grid-cols-[1fr_18rem]" noValidate>
      <div className="space-y-5">
        {estado?.error && <Alerta tipo="error">{estado.error}</Alerta>}

        <div className="space-y-1">
          <label htmlFor="sedeId" className="block text-sm font-medium text-slate-700">
            Dirección
          </label>
          <select id="sedeId" name="sedeId" className={claseControl} defaultValue={sedes[0]?.id}>
            {sedes.map((s) => (
              <option key={s.id} value={s.id}>
                {s.nombre} — {s.direccion}
              </option>
            ))}
          </select>
          <MensajeError mensaje={errores.sedeId} />
        </div>

        <fieldset className="space-y-2">
          <legend className="text-sm font-medium text-slate-700">Tipo de servicio</legend>
          {tipos.map((t) => (
            <label
              key={t.id}
              className="flex cursor-pointer gap-3 rounded-md border border-slate-200 bg-white p-3 text-sm has-[:checked]:border-teal-600 has-[:checked]:bg-teal-50"
            >
              <input
                type="radio"
                name="tipoServicioId"
                value={t.id}
                checked={tipoId === t.id}
                onChange={() => setTipoId(t.id)}
                className="mt-1"
              />
              <span>
                <span className="font-medium">{t.nombre}</span> · {formatearPesos(t.tarifaHora)}/hora
                <span className="block text-slate-500">{t.descripcion}</span>
              </span>
            </label>
          ))}
          <MensajeError mensaje={errores.tipoServicioId} />
        </fieldset>

        <div className="grid gap-4 sm:grid-cols-3">
          <div className="space-y-1">
            <label htmlFor="fecha" className="block text-sm font-medium text-slate-700">
              Fecha
            </label>
            <input
              id="fecha"
              name="fecha"
              type="date"
              min={fechaMinima}
              value={fecha}
              onChange={(e) => setFecha(e.target.value)}
              className={claseControl}
            />
          </div>
          <div className="space-y-1">
            <label htmlFor="hora" className="block text-sm font-medium text-slate-700">
              Hora de inicio
            </label>
            <select id="hora" name="hora" value={hora} onChange={(e) => setHora(e.target.value)} className={claseControl}>
              {FRANJAS.map((f) => (
                <option key={f} value={f}>
                  {f}
                </option>
              ))}
            </select>
            <MensajeError mensaje={errores.hora} />
          </div>
          <div className="space-y-1">
            <label htmlFor="duracionHoras" className="block text-sm font-medium text-slate-700">
              Duración
            </label>
            <select
              id="duracionHoras"
              name="duracionHoras"
              value={duracion}
              onChange={(e) => setDuracion(Number(e.target.value))}
              className={claseControl}
            >
              {DURACIONES.map((d) => (
                <option key={d} value={d}>
                  {d} horas {d === 8 ? "(jornada completa)" : "(media jornada)"}
                </option>
              ))}
            </select>
            <MensajeError mensaje={errores.duracionHoras} />
          </div>
        </div>
        {(errores.fecha || avisoFecha) && (
          <Alerta tipo="error">{errores.fecha ?? avisoFecha}</Alerta>
        )}

        <div className="space-y-1">
          <label htmlFor="observaciones" className="block text-sm font-medium text-slate-700">
            Observaciones (opcional)
          </label>
          <textarea
            id="observaciones"
            name="observaciones"
            rows={3}
            maxLength={500}
            placeholder="Tengo mascotas, enfocarse en cocina y baños…"
            className={claseControl}
          />
          <MensajeError mensaje={errores.observaciones} />
        </div>
      </div>

      <aside className="h-fit space-y-3 rounded-xl border border-slate-200 bg-white p-5 lg:sticky lg:top-6">
        <h2 className="font-semibold">Resumen</h2>
        {cotizacion ? (
          <dl className="space-y-1 text-sm">
            <div className="flex justify-between">
              <dt className="text-slate-600">
                {duracion} h × {formatearPesos(tipo!.tarifaHora)}
              </dt>
              <dd>{formatearPesos(cotizacion.subtotal)}</dd>
            </div>
            {cotizacion.esDominical && (
              <div className="flex justify-between">
                <dt className="text-slate-600">Recargo dominical ({RECARGO_DOMINICAL * 100}%)</dt>
                <dd>{formatearPesos(cotizacion.recargo)}</dd>
              </div>
            )}
            <div className="flex justify-between border-t border-slate-200 pt-2 text-base font-semibold">
              <dt>Total</dt>
              <dd>{formatearPesos(cotizacion.total)}</dd>
            </div>
          </dl>
        ) : (
          <p className="text-sm text-slate-500">Elige el servicio y la fecha para ver el precio.</p>
        )}
        <p className="text-xs text-slate-500">Puedes cancelar sin costo hasta 24 horas antes del servicio.</p>
        <BotonEnviar className="w-full" textoEnviando="Enviando…">
          Confirmar solicitud
        </BotonEnviar>
      </aside>
    </form>
  );
}
