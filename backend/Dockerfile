# Fósiles Urbanos — backend API (Node.js + Express + Prisma)
# Multi-stage build for Render Web Service (Docker).

# ---------- Build stage ----------
FROM node:20-slim AS build
WORKDIR /app

# bcrypt may need to compile from source on slim images (no prebuilt
# musl/glibc binary for every Node version). Toolchain is only needed
# at install time.
RUN apt-get update \
  && apt-get install -y --no-install-recommends python3 make g++ \
  && rm -rf /var/lib/apt/lists/*

# Install dependencies reproducibly from the lockfile.
COPY package.json package-lock.json ./
COPY prisma ./prisma
RUN npm ci

# Generate Prisma Client (required before tsc and at runtime).
RUN npx prisma generate

# Compile TypeScript.
COPY tsconfig.json ./
COPY src ./src
RUN npm run build

# ---------- Runtime stage ----------
FROM node:20-slim AS runtime
WORKDIR /app
ENV NODE_ENV=production

# Same toolchain insurance for `npm ci --omit=dev` (bcrypt is a prod dep).
RUN apt-get update \
  && apt-get install -y --no-install-recommends python3 make g++ \
  && rm -rf /var/lib/apt/lists/*

# Production dependencies only. `prisma` is a runtime dependency so that
# `prisma migrate deploy` can run inside the container.
COPY package.json package-lock.json ./
COPY prisma ./prisma
RUN npm ci --omit=dev && npx prisma generate \
  && apt-get purge -y python3 make g++ \
  && apt-get autoremove -y \
  && rm -rf /var/lib/apt/lists/*

COPY --from=build /app/dist ./dist

# Local-disk fallback for images when Cloudinary is not configured.
# NOTE: on Render this filesystem is ephemeral — configure Cloudinary.
RUN mkdir -p uploads

# Render injects PORT automatically; config.port honors process.env.PORT.
EXPOSE 5000

# Apply pending migrations (idempotent) and start the API.
# Alternative: move `npx prisma migrate deploy` to Render's Pre-Deploy
# Command and keep this CMD as `node dist/app.js` — see
# docs/render-deployment.md. Keeping it here guarantees the DB schema
# always matches the running code, including after rollbacks.
CMD ["sh", "-c", "npx prisma migrate deploy && node dist/app.js"]
