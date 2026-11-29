import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Avatar } from "@/components/avatar";
import { Insignia } from "@/components/insignia";
import { formatearFechaHora, formatearFechaLarga, formatearHora } from "@/lib/fechas";
import { prisma } from "@/lib/prisma";
import { clasificarTrabajadores, type TurnoOcupado } from "@/modulos/agenda/disponibilidad";
import { requerirPermiso } from "@/modulos/seguridad/sesion";
import { ESTADOS_TURNO } from "@/modulos/servicios/estados";
import { FormularioAsignar } from "./formulario-asignar";

export const metadata: Metadata = { title: "Turno — Aseo" };

export default async function PaginaTurno({ params }: { params: Promise<{ id: string }> }) {
  await requerirPermiso("agenda.asignar");
  const { id } = await params;

  const turno = await prisma.turno.findUnique({
    where: { id },
    include: {
      sede: { include: { cliente: { select: { nombre: true } } } },
      tipoServicio: { select: { nombre: true } },
      trabajador: { select: { id: true, nombre: true } },
      solicitud: { select: { id: true, observaciones: true } },
    },
  });
  if (!turno) notFound();

  const trabajadores = await prisma.usuario.findMany({
    where: { rol: "TRABAJADOR", activo: true },
    orderBy: { nombre: "asc" },
    select: { id: true, nombre: true },
  });
  // Turnos de cualquier trabajador que se cruzan con este horario.
  const ocupados = await prisma.turno.findMany({
    where: {
      trabajadorId: { not: null },
      estado: { in: ["ASIGNADO", "EN_CURSO"] },
      inicio: { lt: turno.fin },
      fin: { gt: turno.inicio },
    },
    select: { id: true, inicio: true, fin: true, trabajadorId: true },
  });
  const porTrabajador = new Map<string, TurnoOcupado[]>();
  for (const o of ocupados) {
    porTrabajador.set(o.trabajadorId!, [...(porTrabajador.get(o.trabajadorId!) ?? []), o]);
  }
  const { disponibles, noDisponibles } = clasificarTrabajadores(turno, trabajadores, porTrabajador);
  const asignable = turno.estado === "SIN_ASIGNAR" || turno.estado === "ASIGNADO";

  return (
    <div className="max-w-3xl space-y-6">
      <Link href="/panel/turnos" className="text-sm text-teal-700 hover:underline">
        ← Volver a turnos
      </Link>

      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold">
            {turno.tipoServicio.nombre} · {turno.sede.nombre}
          </h1>
          <p className="text-slate-600 first-letter:uppercase">
            {formatearFechaLarga(turno.inicio)}, {formatearHora(turno.inicio)} a {formatearHora(turno.fin)}
          </p>
          <p className="text-sm text-slate-500">
            {turno.sede.cliente.nombre} · {turno.sede.direccion}
          </p>
        </div>
        <Insignia clase={ESTADOS_TURNO[turno.estado].clase}>{ESTADOS_TURNO[turno.estado].etiqueta}</Insignia>
      </div>

      {turno.trabajador && (
        <section className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white p-4">
          <Avatar nombre={turno.trabajador.nombre} />
          <div className="text-sm">
            <p className="font-medium">{turno.trabajador.nombre}</p>
            <p className="text-slate-500">Trabajador asignado</p>
          </div>
        </section>
      )}

      {asignable && (
        <section className="space-y-4 rounded-xl border border-slate-200 bg-white p-5">
          <h2 className="font-semibold">{turno.trabajador ? "Reasignar" : "Asignar trabajador"}</h2>

          <div className="text-sm">
            <p className="font-medium text-slate-700">Sugeridos (sin cruce de horario)</p>
            {disponibles.length ? (
              <ul className="mt-2 flex flex-wrap gap-3">
                {disponibles.map((t) => (
                  <li key={t.id} className="flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 py-1 pl-1 pr-3">
                    <Avatar nombre={t.nombre} />
                    {t.nombre}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-1 text-slate-500">No hay trabajadores libres en este horario.</p>
            )}
          </div>

          {noDisponibles.length > 0 && (
            <div className="text-sm">
              <p className="font-medium text-slate-700">No disponibles</p>
              <ul className="mt-1 list-inside list-disc text-slate-500">
                {noDisponibles.map((t) => (
                  <li key={t.id}>
                    {t.nombre}: turno el {t.conflictos.map((c) => formatearFechaHora(c.inicio)).join(", ")}
                  </li>
                ))}
              </ul>
            </div>
          )}

          <FormularioAsignar
            turnoId={turno.id}
            actualId={turno.trabajador?.id ?? null}
            opciones={[
              ...disponibles.map((t) => ({ ...t, disponible: true })),
              ...noDisponibles.map((t) => ({ id: t.id, nombre: t.nombre, disponible: false })),
            ]}
          />
          <p className="text-xs text-slate-400">Pendiente: excluir trabajadores con ausencias registradas ese día.</p>
        </section>
      )}

      {turno.solicitud && (
        <Link href={`/panel/solicitudes/${turno.solicitud.id}`} className="block text-sm text-teal-700 hover:underline">
          Ver la solicitud del cliente →
        </Link>
      )}
    </div>
  );
}
