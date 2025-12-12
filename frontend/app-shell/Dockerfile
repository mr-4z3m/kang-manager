# Build Stage
FROM node:24-alpine AS builder

WORKDIR /app

COPY package.json ./
# If you have a package-lock.json specific to this repo, copy it too
# COPY package-lock.json ./

RUN npm install

COPY . .

RUN npm install

ARG VITE_API_URL
ENV VITE_API_URL=$VITE_API_URL

RUN npm run build

# Production Stage
FROM nginx:alpine

COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=builder /app/dist /usr/share/nginx/html

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]
