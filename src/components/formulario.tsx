"use client";

import { useFormStatus } from "react-dom";

export type EstadoFormulario =
  | { error?: string; errores?: Record<string, string>; exito?: string }
  | undefined;

export function Campo({
  etiqueta,
  nombre,
  error,
  ...props
}: {
  etiqueta: string;
  nombre: string;
  error?: string;
} & React.InputHTMLAttributes<HTMLInputElement>) {
  const idError = `${nombre}-error`;
  return (
    <div className="space-y-1">
      <label htmlFor={nombre} className="block text-sm font-medium text-slate-700">
        {etiqueta}
      </label>
      <input
        id={nombre}
        name={nombre}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? idError : undefined}
        className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm shadow-sm focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/20 aria-[invalid]:border-red-500"
        {...props}
      />
      {error && (
        <p id={idError} className="text-sm text-red-600">
          {error}
        </p>
      )}
    </div>
  );
}

export function BotonEnviar({
  children,
  textoEnviando = "Procesando…",
  className = "",
}: {
  children: React.ReactNode;
  textoEnviando?: string;
  className?: string;
}) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      className={`rounded-md bg-teal-700 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-teal-800 disabled:cursor-wait disabled:opacity-60 ${className}`}
    >
      {pending ? textoEnviando : children}
    </button>
  );
}

export function Alerta({ tipo, children }: { tipo: "error" | "exito"; children: React.ReactNode }) {
  const estilos =
    tipo === "error"
      ? "border-red-200 bg-red-50 text-red-800"
      : "border-emerald-200 bg-emerald-50 text-emerald-800";
  return (
    <div role={tipo === "error" ? "alert" : "status"} className={`rounded-md border px-3 py-2 text-sm ${estilos}`}>
      {children}
    </div>
  );
}
