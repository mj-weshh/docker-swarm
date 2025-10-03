# --- Build Stage ---
FROM node:18-alpine AS builder
WORKDIR /app

# Copy package files first to leverage Docker's build cache
COPY package*.json ./

# Install production dependencies using npm (not yarn)
# Use npm install if package-lock.json doesn't exist
RUN npm install --production

# Copy the application source code
COPY . .

# --- Production Stage ---
FROM node:18-alpine
WORKDIR /app

# Install curl for health checks
RUN apk add --no-cache curl

# Copy built artifacts from the 'builder' stage
COPY --from=builder /app /app

# Expose the application port
EXPOSE 3000

# Add a health check to let the orchestrator know if the app is healthy
HEALTHCHECK --interval=30s --timeout=5s --start-period=5s --retries=3 \
  CMD curl --fail http://localhost:3000/health || exit 1

# Define the command to run the application
CMD ["node", "server.js"]