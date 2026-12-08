# syntax=docker/dockerfile:1

# Production image for the Next.js app. Secrets stay out of the image.
# Pass them when the container starts:
#
#   DATABASE_URL          Postgres connection string. Required.
#   AUTH_JWT_SECRET       Session HMAC secret, 32 characters or more. Required.
#   S3_ENDPOINT           S3 API reachable from this container. Required.
#   S3_BUCKET             Bucket for artwork and generated images. Required.
#   S3_ACCESS_KEY_ID      S3 access key. Required.
#   S3_SECRET_ACCESS_KEY  S3 secret key. Required.
#   S3_PUBLIC_URL         Image URL prefix reachable from browsers. Required.
#   S3_REGION             S3 region. Optional. Defaults to us-east-1.
#   PORT                  Listen port. Optional. Defaults to 3000.
#
# The process listens on 0.0.0.0 so published ports reach it.

ARG NODE_IMAGE=node:26.14.0-bookworm-slim

FROM ${NODE_IMAGE} AS deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN --mount=type=cache,target=/root/.npm \
  npm ci --no-audit --no-fund

FROM ${NODE_IMAGE} AS builder
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1
COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN npm run build

FROM ${NODE_IMAGE} AS runner
WORKDIR /app

ARG VERSION=dev
ARG REVISION=unknown
ARG CREATED=
ARG SOURCE=

LABEL org.opencontainers.image.title="Billboard Manager" \
  org.opencontainers.image.description="Track outdoor billboards, artwork, destinations, and visits." \
  org.opencontainers.image.version="${VERSION}" \
  org.opencontainers.image.revision="${REVISION}" \
  org.opencontainers.image.created="${CREATED}" \
  org.opencontainers.image.source="${SOURCE}"

ENV NODE_ENV=production \
  NEXT_TELEMETRY_DISABLED=1 \
  PORT=3000 \
  HOSTNAME=0.0.0.0

RUN addgroup --system --gid 1001 nodejs \
  && adduser --system --uid 1001 --ingroup nodejs nextjs

COPY --from=builder /app/public ./public
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static
COPY --from=builder --chown=nextjs:nodejs /app/drizzle ./drizzle
COPY docker/entrypoint.sh /usr/local/bin/entrypoint.sh
RUN chmod 755 /usr/local/bin/entrypoint.sh

USER nextjs
EXPOSE 3000
STOPSIGNAL SIGTERM

HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:'+(process.env.PORT||3000)+'/health').then((response)=>process.exit(response.ok?0:1)).catch(()=>process.exit(1))"

ENTRYPOINT ["/usr/local/bin/entrypoint.sh"]
CMD ["node", "server.js"]
