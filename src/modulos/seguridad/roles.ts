// Fuente única de los roles en el código. Debe coincidir con el enum Rol de
// prisma/schema.prisma. Este archivo no importa Prisma para poder usarse en el
// middleware (runtime edge).

export const ROLES = [
  "ADMIN",
  "COORDINADOR",
  "SUPERVISOR",
  "TALENTO_HUMANO",
  "TRABAJADOR",
  "CLIENTE_HOGAR",
  "CLIENTE_EMPRESA",
] as const;

export type Rol = (typeof ROLES)[number];

export const ETIQUETAS_ROL: Record<Rol, string> = {
  ADMIN: "Administrador",
  COORDINADOR: "Coordinador de operaciones",
  SUPERVISOR: "Supervisor",
  TALENTO_HUMANO: "Talento humano",
  TRABAJADOR: "Trabajador de aseo",
  CLIENTE_HOGAR: "Cliente hogar",
  CLIENTE_EMPRESA: "Cliente empresa",
};

export const ROLES_PERSONAL: readonly Rol[] = [
  "ADMIN",
  "COORDINADOR",
  "SUPERVISOR",
  "TALENTO_HUMANO",
  "TRABAJADOR",
];

export const ROLES_CLIENTE: readonly Rol[] = ["CLIENTE_HOGAR", "CLIENTE_EMPRESA"];

export function esRol(valor: unknown): valor is Rol {
  return typeof valor === "string" && (ROLES as readonly string[]).includes(valor);
}
