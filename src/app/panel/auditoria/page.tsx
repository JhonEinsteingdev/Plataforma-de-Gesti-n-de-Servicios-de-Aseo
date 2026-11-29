import type { Metadata } from "next";
import { formatearFechaHora } from "@/lib/fechas";
import { prisma } from "@/lib/prisma";
import { requerirPermiso } from "@/modulos/seguridad/sesion";

export const metadata: Metadata = { title: "Auditoría — Aseo" };

export default async function PaginaAuditoria() {
  await requerirPermiso("auditoria.ver");

  const eventos = await prisma.auditoria.findMany({
    orderBy: { creadoEn: "desc" },
    take: 200,
    include: { usuario: { select: { nombre: true, email: true } } },
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Auditoría</h1>
        <p className="text-sm text-slate-600">Últimos 200 eventos de seguridad.</p>
      </div>
      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50 text-slate-600">
            <tr>
              <th className="px-4 py-3 font-medium">Fecha</th>
              <th className="px-4 py-3 font-medium">Usuario</th>
              <th className="px-4 py-3 font-medium">Acción</th>
              <th className="px-4 py-3 font-medium">Sobre</th>
              <th className="px-4 py-3 font-medium">Detalle</th>
              <th className="px-4 py-3 font-medium">IP</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {eventos.map((e) => (
              <tr key={e.id}>
                <td className="whitespace-nowrap px-4 py-3 text-slate-600">{formatearFechaHora(e.creadoEn)}</td>
                <td className="px-4 py-3">{e.usuario ? e.usuario.email : "—"}</td>
                <td className="px-4 py-3 font-mono text-xs">{e.accion}</td>
                <td className="px-4 py-3 text-slate-600">
                  {e.entidad}
                  {e.entidadId && <span className="block font-mono text-xs text-slate-400">{e.entidadId}</span>}
                </td>
                <td className="px-4 py-3 font-mono text-xs text-slate-600">
                  {e.detalle ? JSON.stringify(e.detalle) : "—"}
                </td>
                <td className="px-4 py-3 text-slate-600">{e.ip ?? "—"}</td>
              </tr>
            ))}
            {eventos.length === 0 && (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-slate-500">
                  Aún no hay eventos.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
