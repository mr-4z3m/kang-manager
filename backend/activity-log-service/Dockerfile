# Build stage
FROM node:24-alpine AS builder

WORKDIR /app

COPY package*.json ./
RUN npm ci

COPY tsconfig.json ./
COPY src ./src
COPY migrations ./migrations

RUN npm run build

# Final stage
FROM node:24-alpine

ENV TZ Asia/Jakarta

ENV DOTENV_CONFIG_QUIET true

WORKDIR /app

RUN chown node:node /app

USER node

COPY --chown=node:node package*.json ./
RUN npm ci --production

COPY --chown=node:node --from=builder /app/dist ./dist
COPY --chown=node:node --from=builder /app/migrations ./migrations

COPY --chown=node:node docker-entrypoint.sh ./
RUN chmod +x docker-entrypoint.sh

ENTRYPOINT ["./docker-entrypoint.sh"]
CMD ["npm", "start"]
