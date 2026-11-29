// Datos iniciales. Ejecutar con: npm run db:seed (en Docker corre al arrancar).
//
// - Siempre crea el administrador definido en ADMIN_EMAIL / ADMIN_PASSWORD.
// - Si SEED_DEMO=true, crea además un usuario de demo por cada rol.
// Es idempotente: si un usuario ya existe, no lo modifica.

import { PrismaClient, type Rol } from "@prisma/client";
import { diaBogota, fechaHoraBogota, sumarDias, UNA_HORA_MS } from "../src/lib/fechas";
import { hashContrasena } from "../src/modulos/seguridad/contrasenas";
import { cotizar } from "../src/modulos/servicios/cotizacion";
import { esquemaContrasena, esquemaEmail } from "../src/modulos/seguridad/esquemas";

const prisma = new PrismaClient();

const CONTRASENA_DEMO = "Demo1234";

const USUARIOS_DEMO: Array<{ nombre: string; email: string; rol: Rol }> = [
  { nombre: "Carolina Coordinadora", email: "coordinador@demo.co", rol: "COORDINADOR" },
  { nombre: "Sergio Supervisor", email: "supervisor@demo.co", rol: "SUPERVISOR" },
  { nombre: "Tatiana Talento Humano", email: "talento@demo.co", rol: "TALENTO_HUMANO" },
  { nombre: "Luz Trabajadora", email: "trabajador@demo.co", rol: "TRABAJADOR" },
  { nombre: "Marta Rodríguez", email: "trabajador2@demo.co", rol: "TRABAJADOR" },
  { nombre: "Rosa Pérez", email: "trabajador3@demo.co", rol: "TRABAJADOR" },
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

  await sembrarCatalogo();

  if (process.env.SEED_DEMO === "true") {
    for (const usuario of USUARIOS_DEMO) {
      await crearSiNoExiste({ ...usuario, password: CONTRASENA_DEMO });
    }
    await sembrarServiciosDemo();
  }
}

/** Catálogo base de servicios (tarifas de referencia por hora, en COP). */
async function sembrarCatalogo() {
  const tipos = [
    { nombre: "Aseo general", descripcion: "Barrer, trapear, baños, cocina, polvo y organización.", tarifaHora: 13000 },
    { nombre: "Aseo profundo", descripcion: "Aseo general más vidrios, nevera, horno, gabinetes y paredes.", tarifaHora: 16000 },
    { nombre: "Aseo post-obra", descripcion: "Retiro de polvo de obra, pintura y residuos tras remodelaciones.", tarifaHora: 20000 },
  ];
  for (const tipo of tipos) {
    await prisma.tipoServicio.upsert({ where: { nombre: tipo.nombre }, update: {}, create: tipo });
  }
}

/** Direcciones y una solicitud de ejemplo para las cuentas de demo. */
async function sembrarServiciosDemo() {
  const hogar = await prisma.usuario.findUnique({ where: { email: "hogar@demo.co" } });
  const empresa = await prisma.usuario.findUnique({ where: { email: "empresa@demo.co" } });
  if (!hogar || !empresa) return;

  const casa = await prisma.sede.upsert({
    where: { clienteId_nombre: { clienteId: hogar.id, nombre: "Casa" } },
    update: {},
    create: {
      clienteId: hogar.id,
      nombre: "Casa",
      direccion: "Calle 63 # 11-20, apto 502",
      barrio: "Chapinero",
      ciudad: "Bogotá",
      indicaciones: "Anunciarse en portería",
      latitud: 4.6486,
      longitud: -74.0628,
    },
  });
  await prisma.sede.upsert({
    where: { clienteId_nombre: { clienteId: empresa.id, nombre: "Edificio Los Pinos" } },
    update: {},
    create: {
      clienteId: empresa.id,
      nombre: "Edificio Los Pinos",
      direccion: "Carrera 7 # 120-45",
      barrio: "Usaquén",
      ciudad: "Bogotá",
      indicaciones: "Ingreso por la portería de la Carrera 7",
      latitud: 4.695,
      longitud: -74.031,
    },
  });

  // Una solicitud pendiente dentro de 3 días a las 8:00, solo si el cliente aún no tiene ninguna.
  if ((await prisma.solicitud.count({ where: { clienteId: hogar.id } })) === 0) {
    const tipo = await prisma.tipoServicio.findUniqueOrThrow({ where: { nombre: "Aseo general" } });
    const inicio = fechaHoraBogota(sumarDias(diaBogota(new Date()), 3), "08:00");
    const duracionHoras = 8;
    await prisma.solicitud.create({
      data: {
        clienteId: hogar.id,
        sedeId: casa.id,
        tipoServicioId: tipo.id,
        inicio,
        duracionHoras,
        valor: cotizar({ tarifaHora: tipo.tarifaHora, duracionHoras, inicio }).total,
        observaciones: "Hay un perro amigable en casa.",
        turno: {
          create: {
            sedeId: casa.id,
            tipoServicioId: tipo.id,
            inicio,
            fin: new Date(inicio.getTime() + duracionHoras * UNA_HORA_MS),
          },
        },
      },
    });
    console.log("  ✓ solicitud de demo para hogar@demo.co");
  }

  // Turno de hoy (8:00–16:00) en el edificio para el trabajador de demo, para probar la marcación.
  const trabajador = await prisma.usuario.findUnique({ where: { email: "trabajador@demo.co" } });
  const edificio = await prisma.sede.findUnique({
    where: { clienteId_nombre: { clienteId: empresa.id, nombre: "Edificio Los Pinos" } },
  });
  if (trabajador && edificio) {
    const hoy = diaBogota(new Date());
    const inicio = fechaHoraBogota(hoy, "08:00");
    const yaTiene = await prisma.turno.count({ where: { trabajadorId: trabajador.id, inicio } });
    if (!yaTiene) {
      const tipo = await prisma.tipoServicio.findUniqueOrThrow({ where: { nombre: "Aseo general" } });
      await prisma.turno.create({
        data: {
          sedeId: edificio.id,
          tipoServicioId: tipo.id,
          trabajadorId: trabajador.id,
          inicio,
          fin: fechaHoraBogota(hoy, "16:00"),
          estado: "ASIGNADO",
        },
      });
      console.log("  ✓ turno de hoy para trabajador@demo.co");
    }
  }
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
