// Datos iniciales. Ejecutar con: npm run db:seed (en Docker corre al arrancar).
//
// - Siempre crea el administrador definido en ADMIN_EMAIL / ADMIN_PASSWORD.
// - Si SEED_DEMO=true, crea además un usuario de demo por cada rol.
// Es idempotente: si un usuario ya existe, no lo modifica.

import { PrismaClient, type Rol } from "@prisma/client";
import { hashContrasena } from "../src/modulos/seguridad/contrasenas";
import { esquemaContrasena, esquemaEmail } from "../src/modulos/seguridad/esquemas";

const prisma = new PrismaClient();

const CONTRASENA_DEMO = "Demo1234";

const USUARIOS_DEMO: Array<{ nombre: string; email: string; rol: Rol }> = [
  { nombre: "Carolina Coordinadora", email: "coordinador@demo.co", rol: "COORDINADOR" },
  { nombre: "Sergio Supervisor", email: "supervisor@demo.co", rol: "SUPERVISOR" },
  { nombre: "Tatiana Talento Humano", email: "talento@demo.co", rol: "TALENTO_HUMANO" },
  { nombre: "Luz Trabajadora", email: "trabajador@demo.co", rol: "TRABAJADOR" },
  { nombre: "Hugo Hogar", email: "hogar@demo.co", rol: "CLIENTE_HOGAR" },
  { nombre: "Edificio Los Pinos", email: "empresa@demo.co", rol: "CLIENTE_EMPRESA" },
];

async function crearSiNoExiste(datos: { nombre: string; email: string; rol: Rol; password: string }) {
  const existente = await prisma.usuario.findUnique({ where: { email: datos.email } });
  if (existente) {
    console.log(`  · ${datos.email} ya existe`);
    return;
  }
  await prisma.usuario.create({
    data: {
      nombre: datos.nombre,
      email: datos.email,
      rol: datos.rol,
      passwordHash: await hashContrasena(datos.password),
      aceptoTratamientoDatosEn: new Date(),
    },
  });
  console.log(`  ✓ ${datos.email} (${datos.rol})`);
}

async function main() {
  await crearSiNoExiste({
    nombre: process.env.ADMIN_NOMBRE?.trim() || "Administrador",
    email: esquemaEmail.parse(process.env.ADMIN_EMAIL),
    password: esquemaContrasena.parse(process.env.ADMIN_PASSWORD),
    rol: "ADMIN",
  });

  if (process.env.SEED_DEMO === "true") {
    for (const usuario of USUARIOS_DEMO) {
      await crearSiNoExiste({ ...usuario, password: CONTRASENA_DEMO });
    }
  }
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
