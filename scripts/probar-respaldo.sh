#!/usr/bin/env bash
# Prueba de respaldo y restauración en una base temporal. No toca la base local.
# Comprueba que lo restaurado trae los mismos datos y que las protecciones siguen (RLS, auditoría intocable).
set -euo pipefail
cd "$(dirname "$0")/.."
export MSYS_NO_PATHCONV=1  # Git Bash en Windows no debe convertir las rutas del contenedor
command -v docker >/dev/null || export PATH="$PATH:$HOME/AppData/Local/Programs/DockerDesktop/resources/bin"
c="supabase_db_$(sed -n 's/^ *"project_id": "\(.*\)",*$/\1/p' supabase/config.jsonc)"
psql_() { docker exec -i "$c" psql -U postgres -qAt -v ON_ERROR_STOP=1 "$@"; }

# Respaldo del esquema public (formato personalizado, dentro del contenedor)
docker exec "$c" sh -c 'pg_dump -U postgres -Fc --schema=public --schema=auth postgres > /tmp/alveo.dump'

psql_ -c "drop database if exists respaldo_prueba" 2>/dev/null
psql_ -c "create database respaldo_prueba" >/dev/null
# Base nueva: extensiones donde las espera el esquema y sin el esquema public vacío
psql_ -d respaldo_prueba -c "create schema if not exists extensions; create extension btree_gist with schema extensions; create extension pgcrypto with schema extensions; create extension \"uuid-ossp\" with schema extensions; alter database respaldo_prueba set search_path = public, extensions; drop schema public cascade" >/dev/null
docker exec "$c" pg_restore -U postgres -d respaldo_prueba --no-owner /tmp/alveo.dump 2>&1 | grep -E 'error' | grep -vE 'already exists|role .* does not exist|extension|default privileges|errors ignored' || true

tablas="negocios perfiles tratamientos pacientes citas auditoria presupuestos"
fallos=0
for t in $tablas; do
  a=$(psql_ -d postgres -c "select count(*) from public.$t")
  b=$(psql_ -d respaldo_prueba -c "select count(*) from public.$t")
  if [ "$a" != "$b" ]; then echo "FALLÓ: $t original=$a restaurada=$b" >&2; fallos=1; fi
done
rls=$(psql_ -d respaldo_prueba -c "select count(*) from pg_tables where schemaname='public' and not rowsecurity")
[ "$rls" = "0" ] || { echo "FALLÓ: $rls tablas sin RLS tras restaurar" >&2; fallos=1; }
trig=$(psql_ -d respaldo_prueba -c "select count(*) from pg_trigger where tgname='auditoria_sin_cambios'")
[ "$trig" = "1" ] || { echo "FALLÓ: falta el disparador de auditoría intocable" >&2; fallos=1; }

psql_ -c "drop database respaldo_prueba" >/dev/null
docker exec "$c" rm -f /tmp/alveo.dump
[ "$fallos" = "0" ] && echo "ok: respaldo y restauración"
exit "$fallos"
