import { z } from "zod";
import { DURACIONES, FRANJAS } from "./cotizacion";

const textoOpcional = (max: number) =>
  z.preprocess(
    (v) => (typeof v === "string" && v.trim() === "" ? undefined : v),
    z.string().trim().max(max).optional(),
  );

const coordenada = (min: number, max: number) =>
  z.preprocess(
    (v) => (v === null || v === undefined || (typeof v === "string" && v.trim() === "") ? undefined : v),
    z.coerce.number().min(min).max(max).optional(),
  );

export const esquemaSede = z
  .object({
    nombre: z.string().trim().min(2, "Ponle un nombre, por ejemplo «Casa» o «Apartamento»").max(60),
    direccion: z.string().trim().min(5, "Escribe la dirección completa").max(150),
    barrio: textoOpcional(80),
    ciudad: z.string().trim().min(2, "La ciudad es obligatoria").max(60),
    indicaciones: textoOpcional(300),
    latitud: coordenada(-90, 90),
    longitud: coordenada(-180, 180),
  })
  .refine((d) => (d.latitud === undefined) === (d.longitud === undefined), {
    message: "La ubicación está incompleta",
    path: ["latitud"],
  });

export const esquemaSolicitud = z.object({
  sedeId: z.string().min(1, "Elige la dirección"),
  tipoServicioId: z.string().min(1, "Elige el tipo de servicio"),
  fecha: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Elige una fecha"),
  hora: z.enum(FRANJAS, { errorMap: () => ({ message: "Elige una hora de inicio" }) }),
  duracionHoras: z.coerce
    .number()
    .refine((v) => (DURACIONES as readonly number[]).includes(v), "Elige 4 u 8 horas"),
  observaciones: textoOpcional(500),
});
