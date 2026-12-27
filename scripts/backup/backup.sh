#!/bin/sh
# Dumps the whole database to backups/. Run from the repository root.
set -eu
mkdir -p backups
file="backups/auragridkart-$(date -u +%Y%m%dT%H%M%SZ).sql.gz"
# Dump to a temp file first: in a pipe a failed pg_dump would be hidden by gzip.
docker compose exec -T postgres sh -c 'pg_dump --clean --if-exists -U "$POSTGRES_USER" -d "$POSTGRES_DB"' > "$file.tmp"
gzip -c "$file.tmp" > "$file"
rm "$file.tmp"
echo "wrote $file"
if [ -n "${BACKUP_S3_URI:-}" ]; then
  aws s3 cp "$file" "$BACKUP_S3_URI/" --endpoint-url "$S3_ENDPOINT"
fi
