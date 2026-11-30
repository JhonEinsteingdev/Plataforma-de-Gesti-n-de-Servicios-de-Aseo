import type { Metadata } from "next";
import Link from "next/link";
import { Insignia } from "@/components/insignia";
import { formatearFechaHora } from "@/lib/fechas";
import { prisma } from "@/lib/prisma";
import { requerirPermiso } from "@/modulos/seguridad/sesion";
import { ESTADOS_TURNO } from "@/modulos/servicios/estados";

export const metadata: Metadata = { title: "Turnos — Aseo" };

export default async function PaginaTurnos({ searchParams }: { searchParams: Promise<{ ver?: string }> }) {
  await requerirPermiso("agenda.asignar");
  const { ver } = await searchParams;
  const soloSinAsignar = ver !== "todos";

  const turnos = await prisma.turno.findMany({
    where: {
      fin: { gte: new Date() },
      estado: soloSinAsignar ? "SIN_ASIGNAR" : { not: "CANCELADO" },
    },
    orderBy: { inicio: "asc" },
    take: 200,
    include: {
      sede: { select: { nombre: true, cliente: { select: { nombre: true } } } },
      tipoServicio: { select: { nombre: true } },
      trabajador: { select: { nombre: true } },
    },
  });

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold">Turnos próximos</h1>
      <nav className="flex gap-2 text-sm" aria-label="Filtro">
        {[
          { valor: "sin-asignar", etiqueta: "Sin asignar", activo: soloSinAsignar },
          { valor: "todos", etiqueta: "Todos", activo: !soloSinAsignar },
        ].map((f) => (
          <Link
            key={f.valor}
            href={`/panel/turnos?ver=${f.valor}`}
            aria-current={f.activo ? "page" : undefined}
            className="rounded-full border border-slate-300 px-3 py-1 hover:bg-slate-100 aria-[current]:border-teal-700 aria-[current]:bg-teal-700 aria-[current]:text-white"
          >
            {f.etiqueta}
          </Link>
        ))}
      </nav>

      {turnos.length === 0 ? (
        <p className="rounded-xl border border-dashed border-slate-300 p-8 text-center text-slate-500">
          {soloSinAsignar ? "Todos los turnos próximos están cubiertos. 🎉" : "No hay turnos próximos."}
        </p>
      ) : (
        <ul className="divide-y divide-slate-100 rounded-xl border border-slate-200 bg-white">
          {turnos.map((t) => (
            <li key={t.id}>
              <Link href={`/panel/turnos/${t.id}`} className="flex flex-wrap items-center justify-between gap-3 p-4 hover:bg-slate-50">
                <div className="text-sm">
                  <p className="font-medium">
                    {formatearFechaHora(t.inicio)} · {t.tipoServicio.nombre}
                  </p>
                  <p className="text-slate-500">
                    {t.sede.cliente.nombre} · {t.sede.nombre}
                  </p>
                </div>
                <div className="text-right text-sm">
                  <Insignia clase={ESTADOS_TURNO[t.estado].clase}>{ESTADOS_TURNO[t.estado].etiqueta}</Insignia>
                  <p className="mt-1 text-slate-600">{t.trabajador?.nombre ?? "—"}</p>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
