FROM node:22-alpine AS base
WORKDIR /repo

FROM base AS dependencies
COPY package.json package-lock.json ./
COPY tsconfig.base.json ./tsconfig.base.json
COPY apps/api/package.json ./apps/api/package.json
COPY apps/extension ./apps/extension
COPY packages/shared ./packages/shared
RUN WXT_API_BASE_URL=https://api.build.invalid npm ci

FROM dependencies AS builder
COPY . .
RUN DATABASE_URL=postgresql://build:build@localhost:5432/readtrack AUTH_SECRET=readtrack-build-only-placeholder-secret npm run build:api

FROM node:22-alpine AS runner
ENV NODE_ENV=production
ENV PORT=3001
ENV HOSTNAME=0.0.0.0
WORKDIR /app

COPY --from=builder --chown=node:node /repo/apps/api/.next/standalone ./
COPY --from=builder --chown=node:node /repo/apps/api/.next/static ./apps/api/.next/static
RUN mkdir -p /app/apps/api/.next/cache && chown -R node:node /app
USER node

EXPOSE 3001
CMD ["node", "apps/api/server.js"]
