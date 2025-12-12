# Build stage
FROM node:24-alpine AS builder

WORKDIR /app

COPY package*.json ./
RUN npm ci

COPY tsconfig.json ./
COPY src ./src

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

CMD ["npm", "start"]
