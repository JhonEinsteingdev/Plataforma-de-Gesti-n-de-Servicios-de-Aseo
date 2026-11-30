import type { Metadata } from "next";
import { Insignia } from "@/components/insignia";
import { diaBogota, formatearFechaLarga, formatearHora, inicioDelDiaBogota, sumarDias } from "@/lib/fechas";
import { prisma } from "@/lib/prisma";
import { requerirPermiso } from "@/modulos/seguridad/sesion";
import { ESTADOS_TURNO } from "@/modulos/servicios/estados";
import { BotonMarcar } from "./boton-marcar";

export const metadata: Metadata = { title: "Mi agenda — Aseo" };

const DIAS_ADELANTE = 7;

export default async function PaginaMiAgenda() {
  const trabajador = await requerirPermiso("agenda.propia");
  const hoy = diaBogota(new Date());

  const turnos = await prisma.turno.findMany({
    where: {
      trabajadorId: trabajador.id,
      estado: { not: "CANCELADO" },
      inicio: { gte: inicioDelDiaBogota(hoy), lt: inicioDelDiaBogota(sumarDias(hoy, DIAS_ADELANTE + 1)) },
    },
    orderBy: { inicio: "asc" },
    include: {
      sede: { select: { nombre: true, direccion: true, barrio: true, ciudad: true, indicaciones: true } },
      tipoServicio: { select: { nombre: true } },
      solicitud: { select: { observaciones: true } },
    },
  });
  const deHoy = turnos.filter((t) => diaBogota(t.inicio) === hoy);
  const proximos = turnos.filter((t) => diaBogota(t.inicio) !== hoy);

  return (
    <div className="mx-auto max-w-xl space-y-8">
      <section className="space-y-4">
        <h1 className="text-2xl font-semibold">Hoy</h1>
        {deHoy.length === 0 && <p className="text-slate-500">No tienes turnos hoy.</p>}
        {deHoy.map((t) => (
          <article key={t.id} className="space-y-3 rounded-xl border border-slate-200 bg-white p-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xl font-semibold">
                  {formatearHora(t.inicio)} – {formatearHora(t.fin)}
                </p>
                <p className="text-slate-600">{t.tipoServicio.nombre}</p>
              </div>
              <Insignia clase={ESTADOS_TURNO[t.estado].clase}>{ESTADOS_TURNO[t.estado].etiqueta}</Insignia>
            </div>
            <div className="text-sm">
              <p className="font-medium">{t.sede.nombre}</p>
              <p>{t.sede.direccion}</p>
              <p className="text-slate-500">{[t.sede.barrio, t.sede.ciudad].filter(Boolean).join(", ")}</p>
              {t.sede.indicaciones && <p className="text-slate-500">{t.sede.indicaciones}</p>}
              {t.solicitud?.observaciones && <p className="mt-1 text-slate-600">Nota del cliente: {t.solicitud.observaciones}</p>}
            </div>
            {t.estado === "ASIGNADO" && <BotonMarcar turnoId={t.id} tipo="llegada" />}
            {t.estado === "EN_CURSO" && (
              <>
                <p className="text-sm text-slate-600">Llegada: {t.llegadaEn ? formatearHora(t.llegadaEn) : "—"}</p>
                <BotonMarcar turnoId={t.id} tipo="salida" />
              </>
            )}
            {t.estado === "COMPLETADO" && t.llegadaEn && t.salidaEn && (
              <p className="text-sm text-slate-600">
                Llegada {formatearHora(t.llegadaEn)} · Salida {formatearHora(t.salidaEn)}
              </p>
            )}
          </article>
        ))}
      </section>

      {proximos.length > 0 && (
        <section className="space-y-3">
          <h2 className="font-semibold">Próximos {DIAS_ADELANTE} días</h2>
          <ul className="divide-y divide-slate-100 rounded-xl border border-slate-200 bg-white text-sm">
            {proximos.map((t) => (
              <li key={t.id} className="p-4">
                <p className="font-medium first-letter:uppercase">
                  {formatearFechaLarga(t.inicio)} · {formatearHora(t.inicio)}
                </p>
                <p className="text-slate-600">
                  {t.tipoServicio.nombre} · {t.sede.nombre} — {t.sede.direccion}
                </p>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
