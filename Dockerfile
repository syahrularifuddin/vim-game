# Build the static site, then serve it with nginx. TLS and compression happen in
# halosyahrul.com's Caddy, which proxies vim.halosyahrul.com to this container.
FROM node:22-slim AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
RUN npm run build

FROM nginx:1.27-alpine
COPY deploy/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html
