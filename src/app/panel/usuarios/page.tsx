import type { Prisma } from "@prisma/client";
import type { Metadata } from "next";
import { formatearFechaHora } from "@/lib/fechas";
import { prisma } from "@/lib/prisma";
import { estaBloqueado } from "@/modulos/seguridad/contrasenas";
import { tienePermiso } from "@/modulos/seguridad/permisos";
import { esRol, ETIQUETAS_ROL, ROLES } from "@/modulos/seguridad/roles";
import { requerirPermiso } from "@/modulos/seguridad/sesion";
import { alternarActivo, cambiarRol } from "./acciones";
import { FormularioCrearUsuario } from "./formulario-crear-usuario";

export const metadata: Metadata = { title: "Usuarios — Aseo" };

export default async function PaginaUsuarios({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; rol?: string }>;
}) {
  const actual = await requerirPermiso("usuarios.ver");
  const puedeGestionar = tienePermiso(actual.rol, "usuarios.gestionar");
  const { q, rol } = await searchParams;
  const busqueda = q?.trim() ?? "";

  const filtro: Prisma.UsuarioWhereInput = {
    ...(esRol(rol) ? { rol } : {}),
    ...(busqueda
      ? {
          OR: [
            { nombre: { contains: busqueda, mode: "insensitive" } },
            { email: { contains: busqueda, mode: "insensitive" } },
          ],
        }
      : {}),
  };

  const usuarios = await prisma.usuario.findMany({
    where: filtro,
    orderBy: { creadoEn: "desc" },
    take: 200,
    select: {
      id: true,
      nombre: true,
      email: true,
      telefono: true,
      rol: true,
      activo: true,
      bloqueadoHasta: true,
      ultimoAcceso: true,
    },
  });

  return (
    <div className="space-y-8">
      <h1 className="text-2xl font-semibold">Usuarios</h1>

      {puedeGestionar && (
        <section className="rounded-xl border border-slate-200 bg-white p-6">
          <h2 className="mb-4 font-semibold">Nuevo usuario</h2>
          <FormularioCrearUsuario />
        </section>
      )}

      <section className="space-y-4">
        <form className="flex flex-wrap gap-2" role="search">
          <input
            name="q"
            defaultValue={busqueda}
            placeholder="Buscar por nombre o correo"
            aria-label="Buscar"
            className="min-w-64 flex-1 rounded-md border border-slate-300 bg-white px-3 py-2 text-sm"
          />
          <select
            name="rol"
            defaultValue={esRol(rol) ? rol : ""}
            aria-label="Filtrar por rol"
            className="rounded-md border border-slate-300 bg-white px-3 py-2 text-sm"
          >
            <option value="">Todos los roles</option>
            {ROLES.map((r) => (
              <option key={r} value={r}>
                {ETIQUETAS_ROL[r]}
              </option>
            ))}
          </select>
          <button type="submit" className="rounded-md border border-slate-300 bg-white px-4 py-2 text-sm hover:bg-slate-100">
            Filtrar
          </button>
        </form>

        <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-slate-600">
              <tr>
                <th className="px-4 py-3 font-medium">Nombre</th>
                <th className="px-4 py-3 font-medium">Rol</th>
                <th className="px-4 py-3 font-medium">Estado</th>
                <th className="px-4 py-3 font-medium">Último acceso</th>
                {puedeGestionar && <th className="px-4 py-3 font-medium">Acciones</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {usuarios.map((u) => {
                const esUnoMismo = u.id === actual.id;
                const bloqueado = estaBloqueado(u.bloqueadoHasta);
                return (
                  <tr key={u.id}>
                    <td className="px-4 py-3">
                      <p className="font-medium">
                        {u.nombre} {esUnoMismo && <span className="text-xs text-slate-500">(tú)</span>}
                      </p>
                      <p className="text-slate-500">{u.email}</p>
                      {u.telefono && <p className="text-slate-500">{u.telefono}</p>}
                    </td>
                    <td className="px-4 py-3">
                      {puedeGestionar && !esUnoMismo ? (
                        <form action={cambiarRol} className="flex gap-2">
                          <input type="hidden" name="usuarioId" value={u.id} />
                          <select
                            name="rol"
                            defaultValue={u.rol}
                            aria-label={`Rol de ${u.nombre}`}
                            className="rounded-md border border-slate-300 px-2 py-1"
                          >
                            {ROLES.map((r) => (
                              <option key={r} value={r}>
                                {ETIQUETAS_ROL[r]}
                              </option>
                            ))}
                          </select>
                          <button type="submit" className="rounded-md border border-slate-300 px-2 py-1 hover:bg-slate-100">
                            Guardar
                          </button>
                        </form>
                      ) : (
                        ETIQUETAS_ROL[u.rol]
                      )}
                    </td>
                    <td className="px-4 py-3">
                      {!u.activo ? (
                        <span className="rounded-full bg-slate-200 px-2 py-0.5 text-xs">Inactivo</span>
                      ) : bloqueado ? (
                        <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs text-amber-800">
                          Bloqueado hasta {formatearFechaHora(u.bloqueadoHasta)}
                        </span>
                      ) : (
                        <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-xs text-emerald-800">Activo</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-slate-600">{formatearFechaHora(u.ultimoAcceso)}</td>
                    {puedeGestionar && (
                      <td className="px-4 py-3">
                        {!esUnoMismo && (
                          <form action={alternarActivo}>
                            <input type="hidden" name="usuarioId" value={u.id} />
                            <button
                              type="submit"
                              className={
                                u.activo
                                  ? "text-red-700 hover:underline"
                                  : "text-teal-700 hover:underline"
                              }
                            >
                              {u.activo ? "Desactivar" : "Activar"}
                            </button>
                          </form>
                        )}
                      </td>
                    )}
                  </tr>
                );
              })}
              {usuarios.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-slate-500">
                    No hay usuarios que coincidan.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
