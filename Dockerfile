FROM node:24-bookworm-slim
WORKDIR /app
RUN mkdir -p /data && chown node:node /data
COPY --chown=node:node FormaStudio.html team.mjs backup.js presets.js model.js ./
USER node
ENV BIND_HOST=0.0.0.0 FORMA_DB=/data/team.sqlite PORT=3100
EXPOSE 3100
CMD ["node","team.mjs"]
