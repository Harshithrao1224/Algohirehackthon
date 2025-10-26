# Dev Dockerfile for backend
FROM node:20-alpine AS base
WORKDIR /app

# Install build deps
RUN apk add --no-cache curl bash openssl

# Copy manifests first for cached install
COPY package.json package-lock.json* ./
RUN npm install

# Copy source
COPY tsconfig.json ./
COPY prisma ./prisma
COPY src ./src

# Generate Prisma client
RUN npx prisma generate

# Expose port
EXPOSE 4000

# Default command (can be overridden by compose)
CMD ["npm", "run", "dev"]
