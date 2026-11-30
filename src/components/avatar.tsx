const COLORES = ["bg-teal-600", "bg-sky-600", "bg-violet-600", "bg-rose-600", "bg-amber-600", "bg-emerald-600"];

/**
 * Foto del usuario. Mientras no exista carga de fotos (requiere almacenamiento
 * de archivos), muestra un avatar con sus iniciales.
 */
export function Avatar({ nombre, tamano = "md" }: { nombre: string; tamano?: "md" | "lg" }) {
  const iniciales = nombre
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]!.toUpperCase())
    .join("");
  const color = COLORES[[...nombre].reduce((suma, c) => suma + c.charCodeAt(0), 0) % COLORES.length];
  const medidas = tamano === "lg" ? "h-14 w-14 text-lg" : "h-10 w-10 text-sm";
  return (
    <span
      role="img"
      aria-label={`Foto de ${nombre}`}
      className={`inline-flex shrink-0 items-center justify-center rounded-full font-semibold text-white ${color} ${medidas}`}
    >
      {iniciales}
    </span>
  );
}
