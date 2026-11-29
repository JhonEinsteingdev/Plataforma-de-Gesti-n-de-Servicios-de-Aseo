-- AlterTable
ALTER TABLE "turnos" ADD COLUMN     "llegada_distancia" INTEGER,
ADD COLUMN     "llegada_en" TIMESTAMP(3),
ADD COLUMN     "llegada_latitud" DOUBLE PRECISION,
ADD COLUMN     "llegada_longitud" DOUBLE PRECISION,
ADD COLUMN     "motivo_revision" TEXT,
ADD COLUMN     "requiere_revision" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "salida_en" TIMESTAMP(3),
ADD COLUMN     "salida_latitud" DOUBLE PRECISION,
ADD COLUMN     "salida_longitud" DOUBLE PRECISION;
