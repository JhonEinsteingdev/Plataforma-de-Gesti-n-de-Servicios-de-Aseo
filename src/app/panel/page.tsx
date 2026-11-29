import Link from "next/link";
import { Alerta } from "@/components/formulario";
import { UNA_HORA_MS } from "@/lib/fechas";
import { prisma } from "@/lib/prisma";
import { HORAS_ALERTA_SIN_CUBRIR } from "@/modulos/agenda/disponibilidad";
import { navegacionPara, tienePermiso, type Permiso } from "@/modulos/seguridad/permisos";
import { ETIQUETAS_ROL } from "@/modulos/seguridad/roles";
import { requerirUsuario } from "@/modulos/seguridad/sesion";

// Módulos que llegarán en las siguientes fases, para que cada rol vea qué tendrá disponible.
const PROXIMOS: Array<{ permiso: Permiso; titulo: string }> = [
  { permiso: "agenda.propia", titulo: "Mi agenda de turnos" },
  { permiso: "asistencia.marcar", titulo: "Marcar llegada y salida" },
  { permiso: "clientes.gestionar", titulo: "Clientes y sedes" },
  { permiso: "contratos.gestionar", titulo: "Contratos y planes" },
  { permiso: "trabajadores.gestionar", titulo: "Trabajadores" },
  { permiso: "calidad.inspeccionar", titulo: "Inspecciones de calidad" },
];

export default async function PaginaPanel({
  searchParams,
}: {
  searchParams: Promise<{ denegado?: string }>;
}) {
  const usuario = await requerirUsuario();
  const { denegado } = await searchParams;
  const disponibles = navegacionPara(usuario.rol).filter((i) => i.href !== "/panel");
  const proximos = PROXIMOS.filter((m) => tienePermiso(usuario.rol, m.permiso));

  // Alerta para quien asigna: turnos sin cubrir en las próximas 48 horas.
  const sinCubrir = tienePermiso(usuario.rol, "agenda.asignar")
    ? await prisma.turno.count({
        where: {
          estado: "SIN_ASIGNAR",
          inicio: { gte: new Date(), lte: new Date(Date.now() + HORAS_ALERTA_SIN_CUBRIR * UNA_HORA_MS) },
        },
      })
    : 0;

  return (
    <div className="space-y-8">
      {denegado && <Alerta tipo="error">No tienes permiso para acceder a esa sección.</Alerta>}
      {sinCubrir > 0 && (
        <Alerta tipo="error">
          Hay {sinCubrir} {sinCubrir === 1 ? "turno sin cubrir" : "turnos sin cubrir"} en las próximas{" "}
          {HORAS_ALERTA_SIN_CUBRIR} horas.{" "}
          <Link href="/panel/turnos" className="font-semibold underline">
            Asignar ahora
          </Link>
        </Alerta>
      )}

      <section>
        <h1 className="text-2xl font-semibold">Hola, {usuario.nombre}</h1>
        <p className="text-slate-600">Ingresaste como {ETIQUETAS_ROL[usuario.rol]}.</p>
        {tienePermiso(usuario.rol, "servicios.solicitar") && (
          <Link
            href="/panel/solicitudes/nueva"
            className="mt-4 inline-block rounded-md bg-teal-700 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-800"
          >
            Solicitar servicio de aseo
          </Link>
        )}
      </section>

      {disponibles.length > 0 && (
        <section className="space-y-3">
          <h2 className="font-semibold">Disponible</h2>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {disponibles.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="rounded-lg border border-slate-200 bg-white p-4 hover:border-teal-600"
              >
                {item.etiqueta}
              </Link>
            ))}
          </div>
        </section>
      )}

      {proximos.length > 0 && (
        <section className="space-y-3">
          <h2 className="font-semibold">Próximamente</h2>
          <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {proximos.map((m) => (
              <li key={m.permiso} className="rounded-lg border border-dashed border-slate-300 p-4 text-slate-500">
                {m.titulo}
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
