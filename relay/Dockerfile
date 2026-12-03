# The hosted relay. Build from the repository root:  docker build -f relay/Dockerfile .
FROM node:22-alpine AS build
WORKDIR /app
RUN corepack enable && corepack prepare pnpm@12.25.1 --activate
COPY pnpm-workspace.yaml pnpm-lock.yaml ./
COPY relay/package.json relay/
COPY web/package.json web/
RUN pnpm install --frozen-lockfile
COPY relay/tsconfig.json relay/
COPY relay/src relay/src
COPY web web
RUN pnpm --filter @craftmcp/web build \
 && pnpm --filter @craftmcp/relay build \
 && pnpm --filter @craftmcp/relay deploy --prod --legacy /out

FROM node:22-alpine
ENV NODE_ENV=production CRAFTMCP_MODE=cloud CRAFTMCP_HOST=0.0.0.0 CRAFTMCP_PORT=8787 CRAFTMCP_WEB_ROOT=/app/web
WORKDIR /app
COPY --from=build /out ./
COPY --from=build /app/web/dist ./web
USER node
EXPOSE 8787
HEALTHCHECK --interval=30s --timeout=5s CMD wget -qO- http://127.0.0.1:8787/health || exit 1
CMD ["node", "dist/main.js"]
