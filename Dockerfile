FROM node:22-bookworm-slim AS build

ENV NEXT_TELEMETRY_DISABLED=1
WORKDIR /app

COPY --chown=node:node package.json package-lock.json ./
COPY --chown=node:node frontend/package.json frontend/package.json
COPY --chown=node:node backend/package.json backend/package.json
RUN chown node:node /app
USER node
RUN npm ci

COPY --chown=node:node . .
RUN npm run build && npm prune --omit=dev

FROM node:22-bookworm-slim AS runtime

ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    HOST=0.0.0.0 \
    BACKEND_BIND_HOST=127.0.0.1
WORKDIR /app

RUN chown node:node /app
COPY --from=build --chown=node:node /app /app
USER node

EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s --start-period=30s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:4000/health/ready').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"

CMD ["node", "scripts/workspaces.mjs", "start"]
