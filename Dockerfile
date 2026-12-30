# The public version of the app: static files served by nginx, without the
# server and therefore without Stockfish.
#
#   docker build -t open-chess-analyzer .
#   docker run --rm -p 8080:5330 open-chess-analyzer
FROM node:24-alpine AS build
WORKDIR /app
RUN npm install --global --no-update-notifier pnpm@11.24.0
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN CI=true pnpm install --frozen-lockfile
COPY . .
RUN pnpm exec vite build

FROM nginxinc/nginx-unprivileged:1.27-alpine
COPY deploy/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist/public /usr/share/nginx/html
EXPOSE 5330
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD wget -q -O /dev/null http://127.0.0.1:5330/ || exit 1
