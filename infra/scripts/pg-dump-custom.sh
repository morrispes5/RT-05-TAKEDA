#!/usr/bin/env bash
# Tulis dump dari pg_dump PostgreSQL 17 ke stdout.
set -euo pipefail
: "${DATABASE_URL:?DATABASE_URL wajib diisi}"
export DATABASE_URL
docker run --rm -e DATABASE_URL -e PGSSLROOTCERT=system postgres:17-alpine \
  sh -ec 'exec pg_dump -Fc --no-owner --no-privileges --no-password "$DATABASE_URL"'
