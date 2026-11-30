import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Avatar } from "@/components/avatar";
import { Alerta } from "@/components/formulario";
import { Insignia } from "@/components/insignia";
import { formatearFechaHora, formatearFechaLarga, formatearHora } from "@/lib/fechas";
import { prisma } from "@/lib/prisma";
import { tienePermiso } from "@/modulos/seguridad/permisos";
import { requerirPermiso } from "@/modulos/seguridad/sesion";
import { formatearPesos } from "@/modulos/servicios/cotizacion";
import { ESTADOS_SOLICITUD } from "@/modulos/servicios/estados";
import { cargoPorCancelacion, esCancelable } from "@/modulos/servicios/politicas";
import { cancelarSolicitud } from "../acciones";

export const metadata: Metadata = { title: "Solicitud — Aseo" };

export default async function PaginaSolicitud({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ creada?: string }>;
}) {
  const usuario = await requerirPermiso("solicitudes.ver");
  const [{ id }, { creada }] = await Promise.all([params, searchParams]);

  const solicitud = await prisma.solicitud.findUnique({
    where: { id },
    include: {
      sede: true,
      tipoServicio: true,
      cliente: { select: { nombre: true, email: true, telefono: true } },
      turno: { include: { trabajador: { select: { nombre: true } } } },
    },
  });
  const verTodas = tienePermiso(usuario.rol, "solicitudes.ver_todas");
  // Un cliente solo puede ver las suyas; responder 404 no revela que la solicitud existe.
  if (!solicitud || (!verTodas && solicitud.clienteId !== usuario.id)) notFound();

  const presentacion = ESTADOS_SOLICITUD[solicitud.estado];
  const fin = new Date(solicitud.inicio.getTime() + solicitud.duracionHoras * 60 * 60 * 1000);
  const trabajador = solicitud.turno?.trabajador;
  const cancelable = esCancelable(solicitud.estado);
  const cargo = cancelable ? cargoPorCancelacion(solicitud) : 0;

  return (
    <div className="max-w-3xl space-y-6">
      <Link href="/panel/solicitudes" className="text-sm text-teal-700 hover:underline">
        ← Volver a solicitudes
      </Link>

      {creada && (
        <Alerta tipo="exito">
          ¡Solicitud enviada! Quedó en estado «Pendiente» mientras asignamos a un trabajador.
        </Alerta>
      )}

      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold">{solicitud.tipoServicio.nombre}</h1>
          <p className="text-slate-600 first-letter:uppercase">
            {formatearFechaLarga(solicitud.inicio)}, {formatearHora(solicitud.inicio)} a {formatearHora(fin)} (
            {solicitud.duracionHoras} h)
          </p>
        </div>
        <Insignia clase={presentacion.clase}>{presentacion.etiqueta}</Insignia>
      </div>

      <section className="rounded-xl border border-slate-200 bg-white p-5">
        <h2 className="mb-3 font-semibold">Trabajador asignado</h2>
        {trabajador ? (
          <div className="flex items-center gap-4">
            <Avatar nombre={trabajador.nombre} tamano="lg" />
            <div>
              <p className="font-medium">{trabajador.nombre}</p>
              <p className="text-sm text-slate-500">Personal de la empresa, con seguridad social al día.</p>
            </div>
          </div>
        ) : solicitud.estado === "CANCELADA" ? (
          <p className="text-sm text-slate-500">—</p>
        ) : (
          <p className="text-sm text-slate-600">
            Aún no hay un trabajador asignado. Te avisaremos cuando lo asignemos.
          </p>
        )}
      </section>

      <section className="grid gap-4 rounded-xl border border-slate-200 bg-white p-5 text-sm sm:grid-cols-2">
        <div>
          <h2 className="font-semibold">Dirección</h2>
          <p>{solicitud.sede.nombre}</p>
          <p>{solicitud.sede.direccion}</p>
          <p className="text-slate-500">{[solicitud.sede.barrio, solicitud.sede.ciudad].filter(Boolean).join(", ")}</p>
          {solicitud.sede.indicaciones && <p className="text-slate-500">{solicitud.sede.indicaciones}</p>}
        </div>
        <div>
          <h2 className="font-semibold">Valor</h2>
          <p className="text-lg font-semibold">{formatearPesos(solicitud.valor)}</p>
          {solicitud.cargoCancelacion !== null && (
            <p className="text-slate-600">
              Cargo por cancelación: {formatearPesos(solicitud.cargoCancelacion)}
              {solicitud.cargoCancelacion === 0 && " (sin costo)"}
            </p>
          )}
        </div>
        {verTodas && (
          <div>
            <h2 className="font-semibold">Cliente</h2>
            <p>{solicitud.cliente.nombre}</p>
            <p className="text-slate-500">{solicitud.cliente.email}</p>
            {solicitud.cliente.telefono && <p className="text-slate-500">{solicitud.cliente.telefono}</p>}
          </div>
        )}
        {solicitud.observaciones && (
          <div className="sm:col-span-2">
            <h2 className="font-semibold">Observaciones</h2>
            <p className="whitespace-pre-line text-slate-700">{solicitud.observaciones}</p>
          </div>
        )}
        <p className="text-xs text-slate-400 sm:col-span-2">
          Creada el {formatearFechaHora(solicitud.creadoEn)}
          {solicitud.canceladaEn && ` · Cancelada el ${formatearFechaHora(solicitud.canceladaEn)}`}
        </p>
      </section>

      {cancelable && (
        <section className="rounded-xl border border-slate-200 bg-white p-5 text-sm">
          <h2 className="font-semibold">Cancelar servicio</h2>
          <p className="mt-1 text-slate-600">
            {cargo === 0
              ? "Faltan más de 24 horas: puedes cancelar sin costo."
              : `Faltan menos de 24 horas: se cobrará ${formatearPesos(cargo)} (50% del valor).`}
          </p>
          <form action={cancelarSolicitud} className="mt-3">
            <input type="hidden" name="solicitudId" value={solicitud.id} />
            <button type="submit" className="rounded-md border border-red-300 px-4 py-2 font-medium text-red-700 hover:bg-red-50">
              Cancelar solicitud
            </button>
          </form>
        </section>
      )}
    </div>
  );
}
