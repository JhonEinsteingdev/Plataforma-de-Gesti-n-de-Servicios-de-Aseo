import type { EstadoSolicitud, Prisma } from "@prisma/client";
import type { Metadata } from "next";
import Link from "next/link";
import { Insignia } from "@/components/insignia";
import { formatearFechaHora } from "@/lib/fechas";
import { prisma } from "@/lib/prisma";
import { tienePermiso } from "@/modulos/seguridad/permisos";
import { requerirPermiso } from "@/modulos/seguridad/sesion";
import { formatearPesos } from "@/modulos/servicios/cotizacion";
import { ESTADOS_SOLICITUD } from "@/modulos/servicios/estados";

export const metadata: Metadata = { title: "Solicitudes — Aseo" };

function esEstado(valor: string | undefined): valor is EstadoSolicitud {
  return !!valor && valor in ESTADOS_SOLICITUD;
}

export default async function PaginaSolicitudes({
  searchParams,
}: {
  searchParams: Promise<{ estado?: string }>;
}) {
  const usuario = await requerirPermiso("solicitudes.ver");
  const verTodas = tienePermiso(usuario.rol, "solicitudes.ver_todas");
  const puedeSolicitar = tienePermiso(usuario.rol, "servicios.solicitar");
  const { estado } = await searchParams;
  // La bandeja del coordinador muestra por defecto lo que está pendiente de asignar.
  const filtroEstado = esEstado(estado) ? estado : verTodas && estado === undefined ? "PENDIENTE" : undefined;

  const where: Prisma.SolicitudWhereInput = {
    ...(verTodas ? {} : { clienteId: usuario.id }),
    ...(filtroEstado ? { estado: filtroEstado } : {}),
  };
  const solicitudes = await prisma.solicitud.findMany({
    where,
    orderBy: verTodas ? { inicio: "asc" } : { inicio: "desc" },
    take: 200,
    include: {
      sede: { select: { nombre: true, direccion: true } },
      tipoServicio: { select: { nombre: true } },
      cliente: { select: { nombre: true } },
    },
  });

  const filtros: Array<{ valor: string; etiqueta: string }> = [
    { valor: "todas", etiqueta: "Todas" },
    ...Object.entries(ESTADOS_SOLICITUD).map(([valor, p]) => ({ valor, etiqueta: p.etiqueta })),
  ];
  const filtroActivo = filtroEstado ?? "todas";

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-semibold">{verTodas ? "Bandeja de solicitudes" : "Mis solicitudes"}</h1>
        {puedeSolicitar && (
          <Link
            href="/panel/solicitudes/nueva"
            className="rounded-md bg-teal-700 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-800"
          >
            Solicitar servicio
          </Link>
        )}
      </div>

      <nav aria-label="Filtrar por estado" className="flex flex-wrap gap-2 text-sm">
        {filtros.map((f) => (
          <Link
            key={f.valor}
            href={`/panel/solicitudes?estado=${f.valor}`}
            aria-current={filtroActivo === f.valor ? "page" : undefined}
            className="rounded-full border border-slate-300 px-3 py-1 hover:bg-slate-100 aria-[current]:border-teal-700 aria-[current]:bg-teal-700 aria-[current]:text-white"
          >
            {f.etiqueta}
          </Link>
        ))}
      </nav>

      {solicitudes.length === 0 ? (
        <p className="rounded-xl border border-dashed border-slate-300 p-8 text-center text-slate-500">
          No hay solicitudes {filtroEstado ? `en estado «${ESTADOS_SOLICITUD[filtroEstado].etiqueta}»` : ""}.
        </p>
      ) : (
        <ul className="divide-y divide-slate-100 rounded-xl border border-slate-200 bg-white">
          {solicitudes.map((s) => (
            <li key={s.id}>
              <Link href={`/panel/solicitudes/${s.id}`} className="flex flex-wrap items-center justify-between gap-3 p-4 hover:bg-slate-50">
                <div className="text-sm">
                  <p className="font-medium">
                    {s.tipoServicio.nombre} · {s.duracionHoras} h
                  </p>
                  <p className="text-slate-600">{formatearFechaHora(s.inicio)}</p>
                  <p className="text-slate-500">
                    {verTodas && `${s.cliente.nombre} · `}
                    {s.sede.nombre} — {s.sede.direccion}
                  </p>
                </div>
                <div className="text-right text-sm">
                  <Insignia clase={ESTADOS_SOLICITUD[s.estado].clase}>{ESTADOS_SOLICITUD[s.estado].etiqueta}</Insignia>
                  <p className="mt-1 font-medium">{formatearPesos(s.valor)}</p>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
