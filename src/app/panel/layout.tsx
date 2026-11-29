import Link from "next/link";
import { navegacionPara } from "@/modulos/seguridad/permisos";
import { ETIQUETAS_ROL } from "@/modulos/seguridad/roles";
import { requerirUsuario } from "@/modulos/seguridad/sesion";
import { cerrarSesion } from "./acciones";

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  const usuario = await requerirUsuario();
  const menu = navegacionPara(usuario.rol);

  return (
    <div className="min-h-screen">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-3">
          <div className="flex items-center gap-6">
            <Link href="/panel" className="text-lg font-bold text-teal-800">
              Aseo
            </Link>
            <nav aria-label="Principal" className="flex gap-4 text-sm">
              {menu.map((item) => (
                <Link key={item.href} href={item.href} className="text-slate-600 hover:text-teal-700">
                  {item.etiqueta}
                </Link>
              ))}
            </nav>
          </div>
          <div className="flex items-center gap-3 text-sm">
            <div className="text-right">
              <p className="font-medium">{usuario.nombre}</p>
              <p className="text-xs text-slate-500">{ETIQUETAS_ROL[usuario.rol]}</p>
            </div>
            <form action={cerrarSesion}>
              <button
                type="submit"
                className="rounded-md border border-slate-300 px-3 py-1.5 text-slate-700 hover:bg-slate-100"
              >
                Salir
              </button>
            </form>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-8">{children}</main>
    </div>
  );
}
