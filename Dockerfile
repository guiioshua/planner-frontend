# syntax=docker/dockerfile:1.7
#
# Frontend (Vite + React) — build multi-stage com dois alvos.
#
#   deps ──┬── dev    : Vite dev server com hot reload   (docker-compose.yml)
#          └── build ── prod : estático servido pelo nginx (docker-compose.prod.yml)
#
# O alvo é escolhido pelo compose em build.target.

# ---------- ESTÁGIO 1: Dependências ----------
FROM node:24-alpine AS deps
WORKDIR /app

# Dependências: camada só é refeita se package*.json mudar.
COPY package.json package-lock.json ./
RUN --mount=type=cache,target=/root/.npm \
    npm ci

# ---------- TARGET dev: Vite com hot reload ----------
FROM deps AS dev

ENV CHOKIDAR_USEPOLLING=true
EXPOSE 8080
# docker-compose monta ./planner-frontend em /app
CMD ["npm", "run", "dev", "--", "--host", "0.0.0.0", "--port", "8080"]

# ---------- ESTÁGIO 2: Bundle estático ----------
FROM deps AS build
COPY . .

# O Vite embute VITE_* no bundle em tempo de build; mudar a URL exige rebuild.
ARG VITE_API_BASE_URL=http://localhost:8081/api/v1
ENV VITE_API_BASE_URL=${VITE_API_BASE_URL}
RUN npm run build

# ---------- TARGET prod: Nginx servindo bundle estático ----------
FROM nginx:1.27-alpine AS prod

COPY nginx.conf /etc/nginx/conf.d/default.conf

COPY --from=build /app/dist /usr/share/nginx/html

EXPOSE 80
HEALTHCHECK --interval=30s --timeout=3s CMD wget -qO- http://localhost/ >/dev/null || exit 1
