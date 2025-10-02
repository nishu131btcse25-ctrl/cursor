# Multi-stage build for production optimization
FROM node:18-alpine AS base

# Install pnpm
RUN npm install -g pnpm

# Set working directory
WORKDIR /app

# Copy package files
COPY package.json pnpm-workspace.yaml ./
COPY packages/shared/package.json ./packages/shared/
COPY apps/backend/package.json ./apps/backend/

# Install dependencies
RUN pnpm install --frozen-lockfile

# Build stage
FROM base AS build

# Copy source code
COPY packages/shared ./packages/shared
COPY apps/backend ./apps/backend
COPY turbo.json ./

# Build the application
RUN pnpm build

# Production stage
FROM node:18-alpine AS production

# Install FFmpeg for media processing
RUN apk add --no-cache ffmpeg

# Install pnpm
RUN npm install -g pnpm

# Create app user
RUN addgroup -g 1001 -S nodejs
RUN adduser -S backend -u 1001

# Set working directory
WORKDIR /app

# Copy package files
COPY package.json pnpm-workspace.yaml ./
COPY packages/shared/package.json ./packages/shared/
COPY apps/backend/package.json ./apps/backend/

# Install production dependencies only
RUN pnpm install --prod --frozen-lockfile

# Copy built application
COPY --from=build --chown=backend:nodejs /app/packages/shared/dist ./packages/shared/dist
COPY --from=build --chown=backend:nodejs /app/apps/backend/dist ./apps/backend/dist

# Copy package.json files for runtime
COPY --chown=backend:nodejs packages/shared/package.json ./packages/shared/
COPY --chown=backend:nodejs apps/backend/package.json ./apps/backend/

# Create directories for uploads and temp files
RUN mkdir -p /app/uploads /app/temp && chown -R backend:nodejs /app/uploads /app/temp

# Switch to non-root user
USER backend

# Expose port
EXPOSE 3001

# Health check
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD node -e "require('http').get('http://localhost:3001/api/v1/health', (res) => { process.exit(res.statusCode === 200 ? 0 : 1) })"

# Start the application
CMD ["node", "apps/backend/dist/index.js"]