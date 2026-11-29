"use client";

import Link from "next/link";
import { useActionState } from "react";
import { Alerta, BotonEnviar, Campo } from "@/components/formulario";
import { registrarse } from "./acciones";

export function FormularioRegistro() {
  const [estado, accion] = useActionState(registrarse, undefined);
  const errores = estado?.errores ?? {};

  return (
    <form action={accion} className="space-y-4" noValidate>
      <h1 className="text-lg font-semibold">Crear cuenta de hogar</h1>
      {estado?.error && <Alerta tipo="error">{estado.error}</Alerta>}
      <Campo etiqueta="Nombre completo" nombre="nombre" autoComplete="name" required error={errores.nombre} />
      <Campo etiqueta="Correo" nombre="email" type="email" autoComplete="email" required error={errores.email} />
      <Campo
        etiqueta="Celular (opcional)"
        nombre="telefono"
        type="tel"
        inputMode="numeric"
        autoComplete="tel-national"
        placeholder="3001234567"
        error={errores.telefono}
      />
      <Campo
        etiqueta="Contraseña"
        nombre="password"
        type="password"
        autoComplete="new-password"
        required
        error={errores.password}
      />
      <Campo
        etiqueta="Confirmar contraseña"
        nombre="confirmacion"
        type="password"
        autoComplete="new-password"
        required
        error={errores.confirmacion}
      />
      <p className="text-xs text-slate-500">Mínimo 8 caracteres, con letras y números.</p>

      <div className="space-y-1">
        <label className="flex items-start gap-2 text-sm text-slate-700">
          <input type="checkbox" name="aceptaDatos" className="mt-1" />
          <span>
            Autorizo el tratamiento de mis datos personales conforme a la Ley 1581 de 2012 y la política
            de tratamiento de datos de la empresa.
          </span>
        </label>
        {errores.aceptaDatos && <p className="text-sm text-red-600">{errores.aceptaDatos}</p>}
      </div>

      <BotonEnviar className="w-full" textoEnviando="Creando cuenta…">
        Crear cuenta
      </BotonEnviar>
      <p className="text-center text-sm text-slate-600">
        ¿Ya tienes cuenta?{" "}
        <Link href="/login" className="font-medium text-teal-700 hover:underline">
          Inicia sesión
        </Link>
      </p>
    </form>
  );
}
