# Stage 1: Build
FROM node:20-alpine AS builder
WORKDIR /app

ENV DATABASE_URL=mysql://builder:builder@localhost:3306/placeholder

# Copy dependency definitions
COPY package*.json ./
COPY prisma ./prisma/
COPY prisma.config.ts tsconfig.json ./

# Install dependencies
RUN npm ci

# Generate Prisma Client
RUN npx prisma generate

# Copy source files
COPY . .

# Build the Next.js application
ENV NEXT_TELEMETRY_DISABLED 1
RUN npm run build

# Stage 2: Production runner
FROM node:20-alpine AS runner
WORKDIR /app

ENV NODE_ENV production
ENV PORT 3000
ENV HOSTNAME "0.0.0.0"
ENV NEXT_TELEMETRY_DISABLED 1

# Copy build artifacts and dependencies
COPY --from=builder /app/package*.json ./
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/.next ./.next
COPY --from=builder /app/public ./public
COPY --from=builder /app/src/collab-server.js ./src/collab-server.js
COPY --from=builder /app/src/proxy-server.js ./src/proxy-server.js
COPY --from=builder /app/prisma ./prisma
COPY --from=builder /app/prisma.config.ts ./prisma.config.ts
COPY --from=builder /app/tsconfig.json ./tsconfig.json
COPY --from=builder /app/start.sh ./start.sh

# Grant execute permissions to start script
RUN chmod +x start.sh

# Expose ports: 3000 (Next.js & WebSockets proxy)
EXPOSE 3000

CMD ["./start.sh"]
