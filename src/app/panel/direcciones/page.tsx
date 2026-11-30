import type { Metadata } from "next";
import { prisma } from "@/lib/prisma";
import { requerirPermiso } from "@/modulos/seguridad/sesion";
import { FormularioDireccion } from "./formulario-direccion";

export const metadata: Metadata = { title: "Mis direcciones — Aseo" };

export default async function PaginaDirecciones({
  searchParams,
}: {
  searchParams: Promise<{ volver?: string }>;
}) {
  const usuario = await requerirPermiso("servicios.solicitar");
  const { volver } = await searchParams;
  const sedes = await prisma.sede.findMany({
    where: { clienteId: usuario.id },
    orderBy: { creadoEn: "asc" },
  });

  return (
    <div className="space-y-8">
      <h1 className="text-2xl font-semibold">Mis direcciones</h1>

      {sedes.length > 0 && (
        <ul className="grid gap-3 sm:grid-cols-2">
          {sedes.map((s) => (
            <li key={s.id} className="rounded-lg border border-slate-200 bg-white p-4 text-sm">
              <p className="font-semibold">{s.nombre}</p>
              <p>{s.direccion}</p>
              <p className="text-slate-500">{[s.barrio, s.ciudad].filter(Boolean).join(", ")}</p>
              {s.indicaciones && <p className="mt-1 text-slate-500">{s.indicaciones}</p>}
              <p className="mt-2 text-xs text-slate-400">
                {s.latitud !== null ? "Con ubicación en el mapa" : "Sin ubicación en el mapa"}
              </p>
            </li>
          ))}
        </ul>
      )}

      <section className="rounded-xl border border-slate-200 bg-white p-6">
        <h2 className="mb-4 font-semibold">{sedes.length ? "Agregar otra dirección" : "Agrega tu primera dirección"}</h2>
        <FormularioDireccion volver={volver === "solicitud" ? "solicitud" : undefined} />
      </section>
    </div>
  );
}
