import type { Metadata } from "next";
import Link from "next/link";
import { diaBogota, UNA_HORA_MS } from "@/lib/fechas";
import { prisma } from "@/lib/prisma";
import { requerirPermiso } from "@/modulos/seguridad/sesion";
import { ANTICIPACION_MINIMA_HORAS } from "@/modulos/servicios/politicas";
import { FormularioSolicitud } from "./formulario-solicitud";

export const metadata: Metadata = { title: "Solicitar servicio — Aseo" };

export default async function PaginaNuevaSolicitud() {
  const cliente = await requerirPermiso("servicios.solicitar");
  const [sedes, tipos] = await Promise.all([
    prisma.sede.findMany({
      where: { clienteId: cliente.id },
      orderBy: { creadoEn: "asc" },
      select: { id: true, nombre: true, direccion: true },
    }),
    prisma.tipoServicio.findMany({
      where: { activo: true },
      orderBy: { tarifaHora: "asc" },
      select: { id: true, nombre: true, descripcion: true, tarifaHora: true },
    }),
  ]);

  // Primer día que se puede elegir: dentro de 24 horas o después.
  const fechaMinima = diaBogota(new Date(Date.now() + ANTICIPACION_MINIMA_HORAS * UNA_HORA_MS));

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold">Solicitar servicio de aseo</h1>
      {sedes.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white p-6">
          <p>Para solicitar un servicio, primero registra la dirección donde lo prestaremos.</p>
          <Link
            href="/panel/direcciones?volver=solicitud"
            className="mt-4 inline-block rounded-md bg-teal-700 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-800"
          >
            Agregar dirección
          </Link>
        </div>
      ) : tipos.length === 0 ? (
        <p className="text-slate-600">Por ahora no hay servicios disponibles.</p>
      ) : (
        <FormularioSolicitud sedes={sedes} tipos={tipos} fechaMinima={fechaMinima} />
      )}
    </div>
  );
}
