FROM node:22-alpine

WORKDIR /app

# Install production dependencies in a cache-friendly layer.
COPY package*.json ./
RUN if [ -f package-lock.json ]; then npm ci --omit=dev; else npm install --omit=dev; fi \
    && npm cache clean --force

COPY . .

ENV NODE_ENV=production
ENV PORT=3001
EXPOSE 3001

# The application must expose GET /health for container orchestration probes.
USER node
CMD ["npm", "start"]

