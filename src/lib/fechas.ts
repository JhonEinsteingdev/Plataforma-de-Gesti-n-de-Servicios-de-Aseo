const formato = new Intl.DateTimeFormat("es-CO", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "America/Bogota",
});

export function formatearFechaHora(fecha: Date | null | undefined): string {
  return fecha ? formato.format(fecha) : "—";
}
