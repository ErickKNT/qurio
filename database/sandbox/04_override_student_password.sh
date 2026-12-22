#!/bin/sh
set -e

if [ -n "${SANDBOX_DB_PASSWORD:-}" ]; then
  psql -v ON_ERROR_STOP=1 --username "$POSTGRES_USER" --dbname "$POSTGRES_DB" -v pw="$SANDBOX_DB_PASSWORD" <<'EOSQL'
SELECT format('ALTER ROLE readonly_student WITH PASSWORD %L', :'pw') \gexec
EOSQL
fi
