#!/usr/bin/env bash
# Recrea una BD local desde cero: shim de Supabase + todas las migraciones + seed.
# Equivalente a `supabase db reset` cuando no hay Docker. Uso: PGHOST=... PGPORT=... ./reset-local.sh
set -euo pipefail
DB=${DB:-asesor_test}
cd "$(dirname "$0")/.."
psql -v ON_ERROR_STOP=1 -q -d postgres -c "drop database if exists $DB" -c "create database $DB"
psql -v ON_ERROR_STOP=1 -q -d "$DB" -f tests/00_shim_supabase_local.sql
for f in migrations/*.sql; do
  echo "→ $f"
  psql -v ON_ERROR_STOP=1 -q -d "$DB" -f "$f"
done
echo "→ seed.sql"
psql -v ON_ERROR_STOP=1 -q -d "$DB" -f seed.sql
echo "OK: migraciones + seed aplicadas en $DB"
