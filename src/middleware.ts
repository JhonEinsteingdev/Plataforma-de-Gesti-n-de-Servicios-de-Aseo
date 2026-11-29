import NextAuth from "next-auth";
import { authConfig } from "@/auth.config";

// Primera barrera: revisa sesión y permiso de ruta (callback `authorized`).
// Las páginas y acciones vuelven a verificar contra la base de datos
// (src/modulos/seguridad/sesion.ts), porque el rol del token puede estar desactualizado.
export default NextAuth(authConfig).auth;

export const config = {
  matcher: ["/((?!api|_next/static|_next/image|favicon.ico).*)"],
};
