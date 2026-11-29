# Plataforma de servicios de aseo · Demo version 1

Demo de un sistema de gestión para una **empresa de aseo en Colombia**. La empresa emplea a su personal
(paga nómina y prestaciones) y lo asigna a **hogares** y **edificios u oficinas** que contratan el servicio.

> ⚠️ **Proyecto de demostración.** Las credenciales y secretos de este repositorio sirven solo para
> ejecutarlo en local. No los uses en un despliegue real.

El diseño completo del sistema (módulos, modelo de datos, flujos y fases) está en
[docs/diseno-modulos.md](docs/diseno-modulos.md).

**Estado actual:** Fase 1, módulo de **seguridad y roles**.

## Ejecutar la demo

Solo necesitas [Docker](https://www.docker.com/products/docker-desktop/).

```bash
docker compose up --build
```

Abre **http://localhost:3000**. La primera vez se crean las tablas y las cuentas de demostración.

### Cuentas de demostración

Todas usan la contraseña **`Demo1234`**:

| Rol | Correo |
|---|---|
| Administrador | `admin@demo.co` |
| Coordinador de operaciones | `coordinador@demo.co` |
| Supervisor | `supervisor@demo.co` |
| Talento humano | `talento@demo.co` |
| Trabajador de aseo | `trabajador@demo.co` |
| Cliente hogar | `hogar@demo.co` |
| Cliente empresa | `empresa@demo.co` |

Entra con varias cuentas para ver cómo cambian el menú y los permisos según el rol.

### Comandos útiles

```bash
docker compose run --rm app npm test
```
```bash
docker compose run --rm app npm run typecheck
```
```bash
docker compose down -v
```

Los dos primeros corren las pruebas unitarias y la verificación de tipos. El último detiene la demo y **borra la base de datos**.

## Qué incluye el módulo de seguridad

- **Login** con correo y contraseña (bcrypt) y sesión de 8 horas.
- **Bloqueo temporal**: 5 intentos fallidos bloquean la cuenta 15 minutos. El mensaje de error es siempre
  el mismo y el tiempo de respuesta no revela si un correo está registrado.
- **Registro público** solo para *clientes hogar*, con autorización de tratamiento de datos (Ley 1581 de 2012).
  Las cuentas del personal y de clientes empresa las crea un administrador.
- **7 roles** y una **matriz de permisos** centralizada en
  [`src/modulos/seguridad/permisos.ts`](src/modulos/seguridad/permisos.ts). Ya incluye los permisos de los
  módulos de las próximas fases.
- **Doble verificación de acceso**: el middleware revisa la sesión y el permiso de cada ruta, y cada página o
  acción del servidor vuelve a consultar la base de datos. Así, un usuario desactivado o con un rol nuevo
  pierde el acceso de inmediato.
- **Gestión de usuarios** (administrador): crear usuarios de cualquier rol, cambiar rol, activar o desactivar.
  Un administrador no puede cambiar su propio rol ni desactivarse.
- **Auditoría** de ingresos, fallos, bloqueos, salidas, registros y cambios de rol o estado, con IP.
- **Protección contra redirecciones abiertas** en el parámetro `callbackUrl` del login.

## Stack

Next.js 15 (App Router, Server Actions) · TypeScript · PostgreSQL 17 · Prisma 6 · Auth.js v5 · Tailwind CSS 4 ·
Zod · Vitest · Docker Compose

## Estructura

```
docker-compose.yml       # PostgreSQL + app
Dockerfile
docker/iniciar.sh        # migraciones + datos de demo + arranque
prisma/
  schema.prisma          # Usuario, Auditoria, enum Rol
  migrations/
  seed.ts                # administrador y cuentas de demo
src/
  auth.config.ts         # configuración de Auth.js apta para el middleware (edge)
  auth.ts                # proveedor de credenciales, bloqueo y auditoría
  middleware.ts          # protección de rutas por permiso
  modulos/seguridad/
    roles.ts             # roles y etiquetas
    permisos.ts          # matriz rol → permiso, rutas protegidas y menú
    esquemas.ts          # validaciones con Zod
    contrasenas.ts       # hash y lógica de bloqueo
    auditoria.ts         # registro de eventos
    sesion.ts            # requerirUsuario / requerirPermiso
    rutas.ts             # redirecciones seguras
    __tests__/           # pruebas unitarias
  app/
    (auth)/login, (auth)/registro
    panel/               # inicio, usuarios, auditoría
docs/
  diseno-modulos.md      # diseño de toda la plataforma
```

## Configuración opcional

La demo funciona sin configurar nada. Para cambiar el secreto de sesión, el administrador inicial o
desactivar las cuentas de demo, copia `.env.example` como `.env` y edítalo antes de `docker compose up`.

## Cómo agregar un permiso

1. Agrégalo en `PERMISOS` (`src/modulos/seguridad/permisos.ts`) con los roles que lo tienen.
2. Si protege una ruta, agrégala en `RUTAS_PROTEGIDAS` (la más específica primero) y, si va en el menú,
   en `NAVEGACION`.
3. En la página o acción del servidor, llama a `requerirPermiso("tu.permiso")`.

## Hoja de ruta

- [x] Fase 1 · Seguridad y roles
- [ ] Fase 1 · Clientes y sedes, catálogo, trabajadores, contratos y solicitudes
- [ ] Fase 1 · Agenda y asignación, asistencia con GPS, novedades y reemplazos
- [ ] Fase 2 · Facturación y pagos, calidad, notificaciones por WhatsApp
- [ ] Fase 3 · Documentos, pre-nómina y reportes
