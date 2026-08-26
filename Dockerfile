# ---------- Stage 1: Build frontend ----------
FROM node:24-alpine AS frontend-build
WORKDIR /build/frontend
COPY frontend/package*.json ./
RUN npm ci
COPY frontend/ ./
RUN npm run build

# ---------- Stage 2: Build backend ----------
FROM node:24-alpine AS backend-build
WORKDIR /build/backend
COPY backend/package*.json ./
RUN npm ci
COPY backend/ ./
RUN npm run build

# ---------- Stage 3: Runtime ----------
FROM node:24-alpine AS runtime
ENV NODE_ENV=production
WORKDIR /app

# Arguments for metadata / logging
ARG VERSION=0.0.0-dev
ENV VERSION=$VERSION

# Backend production dependencies (package.json contains the node-pg-migrate config)
COPY --from=backend-build /build/backend/package*.json ./
COPY --from=backend-build /build/backend/node_modules ./node_modules
COPY --from=backend-build /build/backend/dist ./dist
# JS migrations required by node-pg-migrate at runtime
COPY --from=backend-build /build/backend/migrations ./migrations

# Frontend static build is served by the Express app
COPY --from=frontend-build /build/frontend/dist ./frontend/dist

EXPOSE 8080

# Run pending migrations (e.g. seed data), then start the server
CMD ["sh", "-c", "node_modules/.bin/node-pg-migrate up && node dist/server.js"]
