// Matriz de permisos por rol. Es la única fuente de verdad sobre quién puede
// hacer qué; tanto el middleware como las páginas y acciones del servidor la
// consultan. Sin dependencias de Prisma para poder usarse en el runtime edge.

import { ROLES, type Rol } from "./roles";

const TODOS: readonly Rol[] = ROLES;

export const PERMISOS = {
  // Seguridad (este módulo)
  "panel.ver": TODOS,
  "usuarios.ver": ["ADMIN"],
  "usuarios.gestionar": ["ADMIN"],
  "auditoria.ver": ["ADMIN"],

  // Módulos de fases siguientes (ya definidos para no rediseñar la matriz)
  "clientes.gestionar": ["ADMIN", "COORDINADOR"],
  "catalogo.gestionar": ["ADMIN"],
  "contratos.gestionar": ["ADMIN", "COORDINADOR"],
  "agenda.asignar": ["ADMIN", "COORDINADOR"],
  "agenda.propia": ["TRABAJADOR"],
  "asistencia.marcar": ["TRABAJADOR"],
  "novedades.gestionar": ["ADMIN", "COORDINADOR"],
  "calidad.inspeccionar": ["ADMIN", "SUPERVISOR"],
  "trabajadores.gestionar": ["ADMIN", "TALENTO_HUMANO"],
  "nomina.gestionar": ["ADMIN", "TALENTO_HUMANO"],
  "servicios.solicitar": ["CLIENTE_HOGAR", "CLIENTE_EMPRESA"],
  "solicitudes.ver": ["ADMIN", "COORDINADOR", "CLIENTE_HOGAR", "CLIENTE_EMPRESA"],
  /** Ver las solicitudes de todos los clientes (bandeja del coordinador). */
  "solicitudes.ver_todas": ["ADMIN", "COORDINADOR"],
} as const satisfies Record<string, readonly Rol[]>;

export type Permiso = keyof typeof PERMISOS;

export function tienePermiso(rol: Rol | null | undefined, permiso: Permiso): boolean {
  if (!rol) return false;
  return (PERMISOS[permiso] as readonly Rol[]).includes(rol);
}

/**
 * Rutas protegidas y el permiso que exige cada una.
 * Se evalúan en orden: la más específica debe ir primero.
 */
export const RUTAS_PROTEGIDAS: ReadonlyArray<{ prefijo: string; permiso: Permiso }> = [
  { prefijo: "/panel/usuarios", permiso: "usuarios.ver" },
  { prefijo: "/panel/auditoria", permiso: "auditoria.ver" },
  { prefijo: "/panel/turnos", permiso: "agenda.asignar" },
  { prefijo: "/panel/mi-agenda", permiso: "agenda.propia" },
  { prefijo: "/panel/direcciones", permiso: "servicios.solicitar" },
  { prefijo: "/panel/solicitudes/nueva", permiso: "servicios.solicitar" },
  { prefijo: "/panel/solicitudes", permiso: "solicitudes.ver" },
  { prefijo: "/panel", permiso: "panel.ver" },
];

/** Devuelve el permiso que exige una ruta, o null si la ruta es pública. */
export function permisoParaRuta(pathname: string): Permiso | null {
  const regla = RUTAS_PROTEGIDAS.find(
    ({ prefijo }) => pathname === prefijo || pathname.startsWith(`${prefijo}/`),
  );
  return regla?.permiso ?? null;
}

/** Elementos del menú del panel; cada uno se muestra solo si el rol tiene el permiso. */
export const NAVEGACION: ReadonlyArray<{ href: string; etiqueta: string; permiso: Permiso }> = [
  { href: "/panel", etiqueta: "Inicio", permiso: "panel.ver" },
  { href: "/panel/solicitudes", etiqueta: "Solicitudes", permiso: "solicitudes.ver" },
  { href: "/panel/turnos", etiqueta: "Turnos", permiso: "agenda.asignar" },
  { href: "/panel/mi-agenda", etiqueta: "Mi agenda", permiso: "agenda.propia" },
  { href: "/panel/direcciones", etiqueta: "Mis direcciones", permiso: "servicios.solicitar" },
  { href: "/panel/usuarios", etiqueta: "Usuarios", permiso: "usuarios.ver" },
  { href: "/panel/auditoria", etiqueta: "Auditoría", permiso: "auditoria.ver" },
];

export function navegacionPara(rol: Rol) {
  return NAVEGACION.filter((item) => tienePermiso(rol, item.permiso));
}
