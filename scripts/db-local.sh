#!/bin/bash
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
PG_BIN="/opt/homebrew/opt/postgresql@17/bin"
DATA_DIR="/opt/homebrew/var/postgresql@17"
LOG_FILE="/opt/homebrew/var/log/postgresql@17.log"
DB_NAME="barber_agenda"

export PATH="$PG_BIN:$PATH"

if ! pg_isready -q; then
  mkdir -p "$(dirname "$LOG_FILE")"
  pg_ctl -D "$DATA_DIR" -l "$LOG_FILE" start
  pg_isready -q
fi

dropdb --if-exists --force "$DB_NAME"
createdb "$DB_NAME"

for migration in "$ROOT"/supabase/migrations/*.sql; do
  psql -v ON_ERROR_STOP=1 -d "$DB_NAME" -f "$migration"
done

psql -v ON_ERROR_STOP=1 -d "$DB_NAME" -f "$ROOT/supabase/seed.sql"
psql -v ON_ERROR_STOP=1 -d "$DB_NAME" -c "begin;" -f "$ROOT/scripts/db-check.sql" -c "rollback;"

echo "Banco local pronto: ${DB_NAME}"
echo "Conexão: postgresql://localhost/${DB_NAME}"
