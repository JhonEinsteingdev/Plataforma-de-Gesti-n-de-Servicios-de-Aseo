// Configuración de Auth.js compatible con el runtime edge (la usa el
// middleware). No importa Prisma ni bcrypt; eso vive en src/auth.ts.

import type { NextAuthConfig } from "next-auth";
import { permisoParaRuta, tienePermiso } from "@/modulos/seguridad/permisos";

const OCHO_HORAS = 8 * 60 * 60;

export const authConfig = {
  pages: { signIn: "/login" },
  session: { strategy: "jwt", maxAge: OCHO_HORAS },
  providers: [],
  callbacks: {
    // Se ejecuta en el middleware en cada petición a una ruta que coincide.
    authorized({ auth, request: { nextUrl } }) {
      const permiso = permisoParaRuta(nextUrl.pathname);
      if (!permiso) return true; // ruta pública
      if (!auth?.user) return false; // Auth.js redirige a /login con callbackUrl
      if (!tienePermiso(auth.user.rol, permiso)) {
        return Response.redirect(new URL("/panel?denegado=1", nextUrl));
      }
      return true;
    },
    jwt({ token, user }) {
      if (user) {
        token.id = user.id as string;
        token.rol = user.rol;
      }
      return token;
    },
    session({ session, token }) {
      session.user.id = token.id;
      session.user.rol = token.rol;
      return session;
    },
  },
} satisfies NextAuthConfig;
