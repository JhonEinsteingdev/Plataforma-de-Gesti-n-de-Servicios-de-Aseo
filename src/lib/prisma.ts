import { PrismaClient } from "@prisma/client";

// En desarrollo Next.js recarga módulos en caliente; reutilizamos una sola
// instancia para no agotar las conexiones a la base de datos.
const globalParaPrisma = globalThis as unknown as { prisma?: PrismaClient };

export const prisma = globalParaPrisma.prisma ?? new PrismaClient();

if (process.env.NODE_ENV !== "production") {
  globalParaPrisma.prisma = prisma;
}
