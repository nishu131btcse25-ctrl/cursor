# Multi-stage build for Node.js backend
FROM node:18-alpine AS base

# Install dependencies only when needed
FROM base AS deps
RUN apk add --no-cache libc6-compat
WORKDIR /app

# Copy package files
COPY package.json package-lock.json* ./
COPY apps/backend/package.json ./apps/backend/
COPY packages/shared/package.json ./packages/shared/

# Install dependencies
RUN npm ci --only=production

# Rebuild the source code only when needed
FROM base AS builder
WORKDIR /app
COPY . .
COPY --from=deps /app/node_modules ./node_modules

# Build shared package first
RUN npm run build --workspace=@signedge/shared

# Build backend
RUN npm run build --workspace=@signedge/backend

# Production image, copy all the files and run the app
FROM base AS runner
WORKDIR /app

ENV NODE_ENV production

RUN addgroup --system --gid 1001 nodejs
RUN adduser --system --uid 1001 signedge

# Copy built application
COPY --from=builder --chown=signedge:nodejs /app/apps/backend/dist ./dist
COPY --from=builder --chown=signedge:nodejs /app/packages/shared/dist ./packages/shared/dist
COPY --from=deps --chown=signedge:nodejs /app/node_modules ./node_modules
COPY --from=builder --chown=signedge:nodejs /app/apps/backend/package.json ./package.json

# Create directories for uploads and logs
RUN mkdir -p uploads logs && chown -R signedge:nodejs uploads logs

USER signedge

EXPOSE 3001

ENV PORT 3001

# Health check
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD curl -f http://localhost:3001/health || exit 1

CMD ["node", "dist/index.js"]