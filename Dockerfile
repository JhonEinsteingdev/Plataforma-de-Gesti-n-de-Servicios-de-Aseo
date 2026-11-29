# Imagen de la aplicación (demo). Se usa desde docker-compose.yml.

FROM node:22-bookworm-slim AS base
# Prisma necesita OpenSSL
RUN apt-get update \
  && apt-get install -y --no-install-recommends openssl \
  && rm -rf /var/lib/apt/lists/*
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1 \
    PRISMA_HIDE_UPDATE_MESSAGE=1

# Dependencias (incluye las de desarrollo: Prisma CLI y tsx para migrar y sembrar, Vitest para pruebas)
FROM base AS deps
COPY package.json package-lock.json ./
COPY prisma ./prisma
RUN npm ci

# Build de producción
FROM deps AS build
COPY . .
RUN npm run build

# Imagen final
FROM base AS runner
ENV NODE_ENV=production
COPY --from=build /app ./
RUN chown -R node:node /app
USER node
EXPOSE 3000
CMD ["sh", "./docker/iniciar.sh"]
