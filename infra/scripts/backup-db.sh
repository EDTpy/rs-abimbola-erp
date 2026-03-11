#!/bin/bash
# Daily PostgreSQL backup — crontab: 0 2 * * * /path/to/backup-db.sh
DATE=$(date +%Y%m%d_%H%M%S)
BACKUP_DIR="/backups/rs-abimbola"
mkdir -p "$BACKUP_DIR"
docker exec rs_abimbola_db pg_dump -U postgres rs_abimbola_erp \
  | gzip > "$BACKUP_DIR/backup_$DATE.sql.gz"
ls -t "$BACKUP_DIR"/backup_*.sql.gz | tail -n +31 | xargs -r rm
echo "[$(date)] Backup: backup_$DATE.sql.gz"
