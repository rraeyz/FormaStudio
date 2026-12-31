FROM node:24-bookworm-slim AS base
WORKDIR /app
RUN mkdir -p /data && chown node:node /data
COPY --chown=node:node home/ ./home/
COPY --chown=node:node index.html ./
COPY --chown=node:node FormaStudio.html team.mjs content.mjs backup.js presets.js model.js ./
USER node
ENV BIND_HOST=0.0.0.0 FORMA_DB=/data/team.sqlite PORT=3100
EXPOSE 3100
CMD ["node","team.mjs"]

FROM base AS accounts
COPY --chown=node:node accounts/package.json accounts/package-lock.json ./accounts/
RUN --mount=type=secret,id=npm_ca,uid=1000 if [ -f /run/secrets/npm_ca ]; then export NODE_EXTRA_CA_CERTS=/run/secrets/npm_ca; fi; npm ci --prefix accounts --omit=dev --ignore-scripts --no-audit --no-fund
COPY --chown=node:node accounts/server.mjs accounts/assistant.mjs accounts/ui.js ./accounts/
COPY --chown=node:node mail.js ./
ENV FORMA_ACCOUNTS=1

FROM base AS studio
