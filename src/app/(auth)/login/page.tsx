import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { rutaSegura } from "@/modulos/seguridad/rutas";
import { obtenerUsuarioActual } from "@/modulos/seguridad/sesion";
import { FormularioLogin } from "./formulario-login";

export const metadata: Metadata = { title: "Iniciar sesión — Aseo" };

// Cuentas creadas por prisma/seed.ts cuando SEED_DEMO=true.
const CUENTAS_DEMO = [
  ["Administrador", "admin@demo.co"],
  ["Coordinador", "coordinador@demo.co"],
  ["Supervisor", "supervisor@demo.co"],
  ["Talento humano", "talento@demo.co"],
  ["Trabajador", "trabajador@demo.co"],
  ["Cliente hogar", "hogar@demo.co"],
  ["Cliente empresa", "empresa@demo.co"],
] as const;

export default async function PaginaLogin({
  searchParams,
}: {
  searchParams: Promise<{ callbackUrl?: string }>;
}) {
  const { callbackUrl } = await searchParams;
  const destino = rutaSegura(callbackUrl);

  // Si ya hay una sesión válida (usuario activo en BD), no tiene sentido mostrar el login.
  if (await obtenerUsuarioActual()) redirect(destino);

  const esDemo = process.env.SEED_DEMO === "true";

  return (
    <div className="space-y-6">
      <FormularioLogin callbackUrl={destino} />
      {esDemo && (
        <details className="rounded-md border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
          <summary className="cursor-pointer font-medium">Cuentas de demostración</summary>
          <p className="mt-2">
            Contraseña de todas: <code className="font-mono">Demo1234</code>
          </p>
          <ul className="mt-2 space-y-0.5">
            {CUENTAS_DEMO.map(([rol, email]) => (
              <li key={email}>
                {rol}: <code className="font-mono">{email}</code>
              </li>
            ))}
          </ul>
        </details>
      )}
    </div>
  );
}
