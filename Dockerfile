# syntax=docker/dockerfile:1

FROM node:24.15.0-bookworm-slim AS build

WORKDIR /app

# Keep the local npm binaries available without relying on an undefined
# Nixpacks variable in the generated Dockerfile.
ENV NIXPACKS_PATH=/app/node_modules/.bin \
    NPM_CONFIG_FUND=false \
    NPM_CONFIG_UPDATE_NOTIFIER=false

COPY package.json package-lock.json ./

# Prisma only validates the URL while generating the client; no connection is
# opened. The real DATABASE_URL is injected by the deployment at runtime.
RUN DATABASE_URL="postgresql://dummy:dummy@localhost:5432/dummy?schema=public" npm ci

COPY . .

RUN DATABASE_URL="postgresql://dummy:dummy@localhost:5432/dummy?schema=public" npm run build

FROM node:24.15.0-bookworm-slim AS runner

WORKDIR /app

ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    NIXPACKS_PATH=/app/node_modules/.bin

COPY --from=build /app ./

EXPOSE 3000

CMD ["npm", "start"]
