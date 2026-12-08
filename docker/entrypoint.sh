#!/bin/sh
# Aplica migrations pendentes e sobe o servidor. Falha de migration = contêiner não sobe (o deploy acusa no health check).
set -e
node ./migrator/migrate.mjs
exec node apps/web/server.js
