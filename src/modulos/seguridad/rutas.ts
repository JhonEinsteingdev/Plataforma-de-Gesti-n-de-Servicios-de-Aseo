/**
 * Convierte un destino de redirección (p. ej. el `callbackUrl` que pone Auth.js,
 * que puede venir como URL completa) en una ruta interna. Descarta el dominio
 * para evitar redirecciones abiertas hacia sitios externos.
 */
export function rutaSegura(destino: unknown, porDefecto = "/panel"): string {
  if (typeof destino !== "string" || destino.trim() === "") return porDefecto;
  // "//dominio" y "/\dominio" son URLs relativas al protocolo que apuntan a otro host.
  if (/^\s*[/\\]{2}/.test(destino)) return porDefecto;
  try {
    const url = new URL(destino, "http://interno.local");
    const ruta = url.pathname + url.search;
    if (ruta.startsWith("//") || ruta.startsWith("/\\")) return porDefecto;
    if (ruta === "/login" || ruta.startsWith("/login?") || ruta.startsWith("/registro")) {
      return porDefecto;
    }
    return ruta;
  } catch {
    return porDefecto;
  }
}
