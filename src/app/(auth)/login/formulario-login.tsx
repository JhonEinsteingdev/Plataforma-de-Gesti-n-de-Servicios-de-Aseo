"use client";

import Link from "next/link";
import { useActionState } from "react";
import { Alerta, BotonEnviar, Campo } from "@/components/formulario";
import { iniciarSesion } from "./acciones";

export function FormularioLogin({ callbackUrl }: { callbackUrl: string }) {
  const [estado, accion] = useActionState(iniciarSesion, undefined);

  return (
    <form action={accion} className="space-y-4" noValidate>
      <h1 className="text-lg font-semibold">Iniciar sesión</h1>
      {estado?.error && <Alerta tipo="error">{estado.error}</Alerta>}
      <input type="hidden" name="callbackUrl" value={callbackUrl} />
      <Campo etiqueta="Correo" nombre="email" type="email" autoComplete="email" required error={estado?.errores?.email} />
      <Campo
        etiqueta="Contraseña"
        nombre="password"
        type="password"
        autoComplete="current-password"
        required
        error={estado?.errores?.password}
      />
      <BotonEnviar className="w-full" textoEnviando="Ingresando…">
        Ingresar
      </BotonEnviar>
      <p className="text-center text-sm text-slate-600">
        ¿Necesitas aseo en tu hogar?{" "}
        <Link href="/registro" className="font-medium text-teal-700 hover:underline">
          Crea tu cuenta
        </Link>
      </p>
    </form>
  );
}
