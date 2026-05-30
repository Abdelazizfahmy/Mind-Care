# Build stage
FROM node:22-slim AS builder

WORKDIR /app

RUN npm install -g bun

COPY package.json bun.lock ./
RUN bun install --frozen-lockfile

COPY . .

ARG NEXT_PUBLIC_SUPABASE_URL=http://localhost:8000
ARG NEXT_PUBLIC_SUPABASE_ANON_KEY

ENV DATABASE_URL=postgresql://user:pass@localhost:5432/db
ENV NEXT_TELEMETRY_DISABLED=1
ENV NEXT_PUBLIC_SUPABASE_URL=${NEXT_PUBLIC_SUPABASE_URL}
ENV NEXT_PUBLIC_SUPABASE_ANON_KEY=${NEXT_PUBLIC_SUPABASE_ANON_KEY}

RUN npx next telemetry disable
RUN npm run build

# Runtime stage
FROM node:22-slim AS runner

WORKDIR /app

ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1

RUN npm install -g bun

COPY --from=builder /app/.next ./.next
COPY --from=builder /app/public ./public
COPY --from=builder /app/package.json ./package.json
COPY --from=builder /app/bun.lock ./bun.lock
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/drizzle ./drizzle
COPY --from=builder /app/lib/db ./lib/db
COPY --from=builder /app/scripts ./scripts
COPY --from=builder /app/drizzle.config.ts ./drizzle.config.ts

RUN printf '#!/bin/sh\n\
set -e\n\
echo "Waiting for database..."\n\
MAX_RETRIES=10\n\
RETRY_COUNT=0\n\
until bun run migrate 2>/dev/null; do\n\
  RETRY_COUNT=$((RETRY_COUNT + 1))\n\
  if [ $RETRY_COUNT -ge $MAX_RETRIES ]; then\n\
    echo "Migration failed after $MAX_RETRIES attempts"\n\
    exit 1\n\
  fi\n\
  echo "Migration attempt $RETRY_COUNT failed, retrying in 3s..."\n\
  sleep 3\n\
done\n\
echo "Migrations completed. Applying local auth bootstrap..."\n\
bun run bootstrap-local-auth\n\
echo "Local auth bootstrap completed. Starting server..."\n\
exec "$@"\n' > /app/docker-entrypoint.sh && chmod +x /app/docker-entrypoint.sh

HEALTHCHECK --interval=30s --timeout=10s --start-period=30s --retries=5 CMD ["node", "-e", "fetch('http://127.0.0.1:3000').then((response) => { if (!response.ok) process.exit(1) }).catch(() => process.exit(1))"]

EXPOSE 3000

ENTRYPOINT ["/app/docker-entrypoint.sh"]
CMD ["npx", "next", "start", "-H", "0.0.0.0"]
