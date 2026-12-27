# Backup and restore

Backup (from the repository root): `sh scripts/backup/backup.sh` writes `backups/auragridkart-<time>.sql.gz`.
Set `BACKUP_S3_URI` and `S3_ENDPOINT` with AWS CLI credentials to also copy it to a private R2 bucket (never the public image bucket).

Restore **replaces current data**:

```bash
docker compose stop api-gateway auth-service user-service catalog-service cart-service order-service payment-service
gunzip -c backups/<file>.sql.gz | docker compose exec -T postgres sh -c 'psql -v ON_ERROR_STOP=1 -U "$POSTGRES_USER" -d "$POSTGRES_DB"'
docker compose up -d --wait
```

On a VPS add `-f docker-compose.yml -f docker-compose.prod.yml` to each command. Images live in object storage and are not part of this backup. Drill a restore on a throwaway machine once a month.
