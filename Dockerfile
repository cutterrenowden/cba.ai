# ARCHITECT client (Next.js standalone) — used by Railway for staging and
# production. Build context is the repository root.
#
#   docker build -t cba-client .
#   docker run --rm -p 3000:3000 \
#     -e DATABASE_URL=... -e AUTH_SECRET=... \
#     -e INTEGRATION_CREDENTIALS_KEY=... -e APP_URL=... cba-client
#
# Migrations are NOT run at container start. Run them as a release step
# (Railway preDeployCommand, see railway.json):
#   /opt/prisma-cli/node_modules/.bin/prisma migrate deploy --schema /app/packages/db/prisma/schema.prisma

# Client production build output directory. Must match the
# NODE_ENV=production branch of `distDir` in apps/client/next.config.ts
# (COPY cannot execute the config, so the value is mirrored here once).
ARG CLIENT_DIST_DIR=.next-build

# ---------- build ----------
FROM node:22-slim AS build

# openssl is required by the Prisma engines.
RUN apt-get update \
  && apt-get install -y --no-install-recommends openssl ca-certificates \
  && rm -rf /var/lib/apt/lists/*

# Pin pnpm explicitly: the first pnpm command below runs before package.json
# (and its packageManager field) is in the image.
RUN corepack enable && corepack prepare pnpm@9.15.0 --activate

WORKDIR /app
# NEXT_STANDALONE opts the Next.js config into `output: "standalone"`.
ENV NEXT_TELEMETRY_DISABLED=1 \
    NEXT_STANDALONE=1

COPY . .
RUN pnpm install --frozen-lockfile

# Prisma client + production build (no live secrets required: DATABASE_URL
# validation is lazy and env assertions run at server start, not build).
RUN pnpm --filter @cba/db generate
RUN pnpm --filter @cba/client build

# Next's output tracing drops the generated Prisma client (`.prisma/client`,
# including the native query engine). Mirror it into the standalone tree at
# the same pnpm store path, which is where the runtime resolves it.
ARG CLIENT_DIST_DIR
RUN SRC="$(find /app/node_modules/.pnpm -type d -path '*@prisma+client*/node_modules/.prisma' -print -quit)" \
  && test -n "$SRC" \
  && DEST="/app/apps/client/${CLIENT_DIST_DIR}/standalone/${SRC#/app/}" \
  && mkdir -p "$(dirname "$DEST")" \
  && cp -r "$SRC" "$DEST"

# Standalone Prisma CLI for `migrate deploy` in the runtime image, pinned to
# the exact version resolved by the workspace lockfile.
RUN PRISMA_VERSION="$(node -p "require('/app/packages/db/node_modules/prisma/package.json').version")" \
  && test -n "$PRISMA_VERSION" \
  && mkdir -p /opt/prisma-cli \
  && cd /opt/prisma-cli \
  && npm init -y >/dev/null \
  && npm install --no-audit --no-fund "prisma@$PRISMA_VERSION"

# ---------- runtime ----------
FROM node:22-slim AS runner

RUN apt-get update \
  && apt-get install -y --no-install-recommends openssl ca-certificates \
  && rm -rf /var/lib/apt/lists/*

ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    HOSTNAME=0.0.0.0 \
    PORT=3000 \
    PRICING_SNAPSHOT_PATH=/app/tools/docs-agents/data/pricing-snapshot.json

WORKDIR /app

# Standalone output is rooted at the repo root (outputFileTracingRoot), so it
# already contains apps/client/server.js plus the traced node_modules. The
# server resolves static assets under its configured distDir, so the static
# copy must land in <distDir>/static, not .next/static.
ARG CLIENT_DIST_DIR
COPY --from=build --chown=node:node /app/apps/client/${CLIENT_DIST_DIR}/standalone ./
COPY --from=build --chown=node:node /app/apps/client/${CLIENT_DIST_DIR}/static ./apps/client/${CLIENT_DIST_DIR}/static

# Prisma schema + migrations + CLI for the release-phase migrate step.
COPY --from=build --chown=node:node /app/packages/db/prisma ./packages/db/prisma
COPY --from=build --chown=node:node /opt/prisma-cli /opt/prisma-cli

# Pricing snapshot: Next's output tracing does not follow loadPricingTable's
# runtime readFileSync, so without this copy (resolved via
# PRICING_SNAPSHOT_PATH above) deployed environments silently fall back to
# conservative blended rates.
COPY --from=build --chown=node:node /app/tools/docs-agents/data/pricing-snapshot.json ./tools/docs-agents/data/pricing-snapshot.json

USER node
EXPOSE 3000

CMD ["node", "apps/client/server.js"]
