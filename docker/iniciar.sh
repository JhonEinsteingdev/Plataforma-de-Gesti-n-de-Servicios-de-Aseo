#!/bin/sh
# Arranque del contenedor: aplica migraciones, siembra datos de demo e inicia Next.js.
set -e

echo "→ Aplicando migraciones…"
npx prisma migrate deploy

echo "→ Sembrando datos iniciales…"
npx prisma db seed

echo "→ Iniciando la aplicación en http://localhost:3000"
exec npm start
