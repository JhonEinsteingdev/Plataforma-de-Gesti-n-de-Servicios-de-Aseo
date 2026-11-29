import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { obtenerUsuarioActual } from "@/modulos/seguridad/sesion";
import { FormularioRegistro } from "./formulario-registro";

export const metadata: Metadata = { title: "Crear cuenta — Aseo" };

export default async function PaginaRegistro() {
  if (await obtenerUsuarioActual()) redirect("/panel");
  return <FormularioRegistro />;
}
