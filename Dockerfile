# Multi-stage Dockerfile for Support Rates & Contracts Tracker (Ledger)
# Builds client static frontend and serves API + App on port 4000 from a single container.

FROM node:20-alpine AS client-builder
WORKDIR /app/client
COPY client/package*.json ./
RUN npm install
COPY client/ ./
RUN npm run build

FROM node:20-alpine AS server-builder
WORKDIR /app
RUN apk add --no-cache python3 make g++ gcc

# Install server dependencies
COPY server/package*.json ./server/
WORKDIR /app/server
RUN npm install --production=false

# Copy server code
COPY server/ ./
# Copy client production dist
COPY --from=client-builder /app/client/dist ../client/dist

# Seed database on build if needed
RUN npm run seed

EXPOSE 4000

ENV PORT=4000
ENV NODE_ENV=production
ENV DB_PATH=./data/tracker.db

CMD ["node", "src/index.js"]
