# syntax=docker/dockerfile:1.7
# Runnable 3D Low-Poly Playable Web Client (Three.js + Vite -> Hardened Non-Root Nginx)

FROM node:20-alpine AS builder
WORKDIR /app

COPY web-client/package.json ./
RUN npm install --no-audit --no-fund

COPY web-client/ ./
RUN npm run build

FROM nginxinc/nginx-unprivileged:1.27-alpine
ENV API_UPSTREAM=http://host.docker.internal:8080

COPY deploy/nginx/default.conf.template /etc/nginx/templates/default.conf.template
COPY --from=builder /app/dist /usr/share/nginx/html

EXPOSE 8080
USER 101
