# Build context is the repository root (npm workspaces). See docker-compose.yml.
# Stage 1: compile
FROM node:24-alpine AS builder
WORKDIR /app
COPY package.json package-lock.json tsconfig.base.json ./
COPY packages/shared/package.json packages/shared/
COPY services/api-gateway/package.json services/api-gateway/
COPY services/auth-service/package.json services/auth-service/
COPY services/user-service/package.json services/user-service/
COPY services/catalog-service/package.json services/catalog-service/
COPY services/cart-service/package.json services/cart-service/
COPY services/order-service/package.json services/order-service/
COPY services/payment-service/package.json services/payment-service/
COPY services/media-service/package.json services/media-service/
COPY apps/web/package.json apps/web/
RUN npm ci -w catalog-service -w @auragrid/shared --include-workspace-root
COPY packages/shared/tsconfig.json packages/shared/
COPY packages/shared/src packages/shared/src
COPY services/catalog-service/tsconfig.json services/catalog-service/
COPY services/catalog-service/src services/catalog-service/src
RUN npm run build -w @auragrid/shared && npm run build -w catalog-service \
  && if [ -d services/catalog-service/src/db/migrations ]; then cp -r services/catalog-service/src/db/migrations services/catalog-service/dist/db/; fi

# Stage 2: production dependencies only
FROM node:24-alpine AS deps
WORKDIR /app
COPY package.json package-lock.json tsconfig.base.json ./
COPY packages/shared/package.json packages/shared/
COPY services/api-gateway/package.json services/api-gateway/
COPY services/auth-service/package.json services/auth-service/
COPY services/user-service/package.json services/user-service/
COPY services/catalog-service/package.json services/catalog-service/
COPY services/cart-service/package.json services/cart-service/
COPY services/order-service/package.json services/order-service/
COPY services/payment-service/package.json services/payment-service/
COPY services/media-service/package.json services/media-service/
COPY apps/web/package.json apps/web/
RUN npm ci -w catalog-service -w @auragrid/shared --include-workspace-root --omit=dev && npm cache clean --force

# Stage 3: runtime. Plain Alpine with only Node (no npm or yarn), to keep the image small.
FROM alpine:3.23 AS runner
RUN apk add --no-cache nodejs
WORKDIR /app
ENV NODE_ENV=production SERVICE_PORT=3003
RUN addgroup -S app && adduser -S app -G app
COPY --from=deps /app/node_modules ./node_modules
COPY --from=builder /app/packages/shared/package.json ./packages/shared/
COPY --from=builder /app/packages/shared/dist ./packages/shared/dist
COPY --from=builder /app/services/catalog-service/dist ./dist
COPY services/catalog-service/package.json ./
USER app
EXPOSE 3003
HEALTHCHECK --interval=10s --timeout=5s --start-period=10s --retries=6 CMD wget -qO- http://127.0.0.1:3003/health || exit 1
CMD ["node","dist/index.js"]
