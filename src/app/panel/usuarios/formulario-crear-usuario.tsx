"use client";

import { useActionState, useEffect, useRef } from "react";
import { Alerta, BotonEnviar, Campo } from "@/components/formulario";
import { ETIQUETAS_ROL, ROLES } from "@/modulos/seguridad/roles";
import { crearUsuario } from "./acciones";

export function FormularioCrearUsuario() {
  const [estado, accion] = useActionState(crearUsuario, undefined);
  const formulario = useRef<HTMLFormElement>(null);
  const errores = estado?.errores ?? {};

  useEffect(() => {
    if (estado?.exito) formulario.current?.reset();
  }, [estado]);

  return (
    <form ref={formulario} action={accion} className="space-y-4" noValidate>
      {estado?.exito && <Alerta tipo="exito">{estado.exito}</Alerta>}
      {estado?.error && <Alerta tipo="error">{estado.error}</Alerta>}
      <div className="grid gap-4 sm:grid-cols-2">
        <Campo etiqueta="Nombre completo" nombre="nombre" required error={errores.nombre} />
        <Campo etiqueta="Correo" nombre="email" type="email" required error={errores.email} />
        <Campo
          etiqueta="Celular (opcional)"
          nombre="telefono"
          type="tel"
          inputMode="numeric"
          placeholder="3001234567"
          error={errores.telefono}
        />
        <div className="space-y-1">
          <label htmlFor="rol" className="block text-sm font-medium text-slate-700">
            Rol
          </label>
          <select
            id="rol"
            name="rol"
            defaultValue="TRABAJADOR"
            className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm"
          >
            {ROLES.map((rol) => (
              <option key={rol} value={rol}>
                {ETIQUETAS_ROL[rol]}
              </option>
            ))}
          </select>
          {errores.rol && <p className="text-sm text-red-600">{errores.rol}</p>}
        </div>
        <Campo
          etiqueta="Contraseña temporal"
          nombre="password"
          type="password"
          autoComplete="new-password"
          required
          error={errores.password}
        />
      </div>
      <BotonEnviar textoEnviando="Creando…">Crear usuario</BotonEnviar>
    </form>
  );
}
