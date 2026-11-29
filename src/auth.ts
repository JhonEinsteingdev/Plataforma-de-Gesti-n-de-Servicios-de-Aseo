import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import { authConfig } from "@/auth.config";
import { prisma } from "@/lib/prisma";
import { ACCIONES, registrarAuditoria } from "@/modulos/seguridad/auditoria";
import {
  estadoTrasFallo,
  estaBloqueado,
  obtenerHashFicticio,
  verificarContrasena,
} from "@/modulos/seguridad/contrasenas";
import { esquemaLogin } from "@/modulos/seguridad/esquemas";

export const { handlers, auth, signIn, signOut } = NextAuth({
  ...authConfig,
  providers: [
    Credentials({
      credentials: {
        email: { label: "Correo", type: "email" },
        password: { label: "Contraseña", type: "password" },
      },
      async authorize(credenciales) {
        const datos = esquemaLogin.safeParse(credenciales);
        if (!datos.success) return null;
        const { email, password } = datos.data;

        const usuario = await prisma.usuario.findUnique({ where: { email } });

        if (!usuario || !usuario.activo) {
          // Mismo costo de tiempo que un login real: no revela si el correo existe.
          await verificarContrasena(password, await obtenerHashFicticio());
          return null;
        }

        if (estaBloqueado(usuario.bloqueadoHasta)) {
          await registrarAuditoria({
            usuarioId: usuario.id,
            accion: ACCIONES.LOGIN_RECHAZADO_BLOQUEO,
            entidad: "Usuario",
            entidadId: usuario.id,
          });
          return null;
        }

        const contrasenaValida = await verificarContrasena(password, usuario.passwordHash);

        if (!contrasenaValida) {
          const nuevoEstado = estadoTrasFallo(usuario.intentosFallidos);
          await prisma.usuario.update({ where: { id: usuario.id }, data: nuevoEstado });
          await registrarAuditoria({
            usuarioId: usuario.id,
            accion: nuevoEstado.bloqueadoHasta ? ACCIONES.CUENTA_BLOQUEADA : ACCIONES.LOGIN_FALLIDO,
            entidad: "Usuario",
            entidadId: usuario.id,
          });
          return null;
        }

        await prisma.usuario.update({
          where: { id: usuario.id },
          data: { intentosFallidos: 0, bloqueadoHasta: null, ultimoAcceso: new Date() },
        });
        await registrarAuditoria({
          usuarioId: usuario.id,
          accion: ACCIONES.LOGIN,
          entidad: "Usuario",
          entidadId: usuario.id,
        });

        return { id: usuario.id, name: usuario.nombre, email: usuario.email, rol: usuario.rol };
      },
    }),
  ],
});
