# syntax=docker/dockerfile:1

# ── 1. Build del sito statico ────────────────────────────────────────────────
FROM node:24-slim AS build
ENV ASTRO_TELEMETRY_DISABLED=1
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY . .
# Le immagini già generate restano nella cache di BuildKit tra una build e l'altra: si rielaborano solo
# le foto nuove o modificate. Per ripartire da zero: docker builder prune --filter type=exec.cachemount
RUN --mount=type=cache,id=tiziana-guerra-art-immagini,target=/app/node_modules/.astro/assets,sharing=locked \
  npm run build

# ── 2. Server web: nginx senza root, solo file statici (niente PHP, niente database) ──
FROM nginxinc/nginx-unprivileged:stable-alpine
COPY deploy/nginx.conf /etc/nginx/conf.d/default.conf
COPY deploy/snippets/ /etc/nginx/snippets/
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 8080
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s \
  CMD wget -q --spider http://127.0.0.1:8080/ || exit 1
