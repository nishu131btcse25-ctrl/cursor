# Multi-stage build for production optimization
FROM node:18-alpine AS base

# Install FFmpeg and other dependencies
RUN apk add --no-cache ffmpeg

# Install pnpm
RUN npm install -g pnpm

# Set working directory
WORKDIR /app

# Copy package files
COPY package.json pnpm-workspace.yaml ./
COPY packages/shared/package.json ./packages/shared/
COPY apps/asset-processor/package.json ./apps/asset-processor/

# Install dependencies
RUN pnpm install --frozen-lockfile

# Build stage
FROM base AS build

# Copy source code
COPY packages/shared ./packages/shared
COPY apps/asset-processor ./apps/asset-processor
COPY turbo.json ./

# Build the application
RUN pnpm build

# Production stage
FROM node:18-alpine AS production

# Install FFmpeg and other dependencies
RUN apk add --no-cache ffmpeg

# Install pnpm
RUN npm install -g pnpm

# Create app user
RUN addgroup -g 1001 -S nodejs
RUN adduser -S worker -u 1001

# Set working directory
WORKDIR /app

# Copy package files
COPY package.json pnpm-workspace.yaml ./
COPY packages/shared/package.json ./packages/shared/
COPY apps/asset-processor/package.json ./apps/asset-processor/

# Install production dependencies only
RUN pnpm install --prod --frozen-lockfile

# Copy built application
COPY --from=build --chown=worker:nodejs /app/packages/shared/dist ./packages/shared/dist
COPY --from=build --chown=worker:nodejs /app/apps/asset-processor/dist ./apps/asset-processor/dist

# Copy package.json files for runtime
COPY --chown=worker:nodejs packages/shared/package.json ./packages/shared/
COPY --chown=worker:nodejs apps/asset-processor/package.json ./apps/asset-processor/

# Create directories for uploads and temp files
RUN mkdir -p /app/uploads /app/temp && chown -R worker:nodejs /app/uploads /app/temp

# Switch to non-root user
USER worker

# Health check
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD ps aux | grep '[n]ode' || exit 1

# Start the application
CMD ["node", "apps/asset-processor/dist/index.js"]