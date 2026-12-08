# Escurinho — imagem da web/API (Next.js standalone). O app mobile (apps/mobile) é publicado pelo EAS, não entra aqui.
# syntax=docker/dockerfile:1.7
FROM node:22-alpine AS deps
WORKDIR /repo
COPY package.json package-lock.json ./
COPY apps/web/package.json apps/web/
COPY packages/shared/package.json packages/shared/
RUN npm ci --workspace @claquete/web --include-workspace-root --no-audit --no-fund

FROM deps AS build
COPY packages/shared packages/shared
COPY apps/web apps/web
ENV NEXT_TELEMETRY_DISABLED=1
RUN npm run build -w @claquete/web

# dependências mínimas só para o script de migrations (drizzle-orm + postgres)
FROM node:22-alpine AS migrator
WORKDIR /migrator
COPY apps/web/package.json /tmp/web.json
RUN DRIZZLE=$(node -p "require('/tmp/web.json').dependencies['drizzle-orm']") \
 && PG=$(node -p "require('/tmp/web.json').dependencies.postgres") \
 && npm init -y >/dev/null && npm install --omit=dev --no-audit --no-fund "drizzle-orm@$DRIZZLE" "postgres@$PG"

FROM node:22-alpine AS runner
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1 PORT=3200 HOSTNAME=0.0.0.0 MIGRATIONS_DIR=/app/drizzle
WORKDIR /app
COPY --from=build --chown=node:node /repo/apps/web/.next/standalone ./
COPY --from=build --chown=node:node /repo/apps/web/.next/static ./apps/web/.next/static
COPY --from=build --chown=node:node /repo/apps/web/public ./apps/web/public
COPY --from=build --chown=node:node /repo/apps/web/drizzle ./drizzle
COPY --from=migrator --chown=node:node /migrator/node_modules ./migrator/node_modules
COPY --chown=node:node apps/web/scripts/migrate.mjs ./migrator/migrate.mjs
COPY --chown=node:node docker/entrypoint.sh ./entrypoint.sh
USER node
EXPOSE 3200
HEALTHCHECK --interval=30s --timeout=4s --start-period=40s --retries=3 \
  CMD wget -qO- http://127.0.0.1:3200/api/health >/dev/null || exit 1
CMD ["sh", "./entrypoint.sh"]
