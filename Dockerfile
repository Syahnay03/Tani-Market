FROM node:20-bookworm-slim

# Prisma membutuhkan OpenSSL
RUN apt-get update -y \
 && apt-get install -y --no-install-recommends openssl ca-certificates \
 && rm -rf /var/lib/apt/lists/*

WORKDIR /app

# Dependensi (devDependencies ikut: prisma CLI dibutuhkan untuk migrate saat start)
COPY backend/package.json backend/package-lock.json backend/
RUN cd backend && npm ci

COPY backend backend
COPY frontend frontend
RUN cd backend && npx prisma generate

ENV NODE_ENV=production
WORKDIR /app/backend
EXPOSE 5000

# migrate deploy -> seed (idempoten) -> jalankan server
CMD ["npm", "run", "start:prod"]
