#!/bin/sh
# Sauvegarde quotidienne de toutes les bases applicatives du MySQL mutualisé.
# Cron (crontab -e) :
#   15 3 * * * /home/antoine/infra/backup.sh >> /home/antoine/backups/mysql/backup.log 2>&1
set -eu

# Les dumps contiennent toute la base : fichiers créés lisibles uniquement par le propriétaire (600)
umask 077

CONTAINER=${MYSQL_CONTAINER:-mysql}
BACKUP_DIR=${BACKUP_DIR:-$HOME/backups/mysql}
RETENTION_DAYS=${RETENTION_DAYS:-14}
STAMP=$(date +%F_%H%M)

mkdir -p "$BACKUP_DIR"
chmod 700 "$BACKUP_DIR"

DBS=$(docker exec "$CONTAINER" sh -c 'exec mysql -uroot -p"$MYSQL_ROOT_PASSWORD" -N -e "SHOW DATABASES"' 2>/dev/null \
  | grep -Ev '^(mysql|sys|information_schema|performance_schema)$')

for DB in $DBS; do
  FILE="$BACKUP_DIR/$DB-$STAMP.sql.gz"
  # Écrit dans un fichier temporaire pour ne jamais laisser un dump tronqué sous le nom final.
  if docker exec "$CONTAINER" sh -c "exec mysqldump -uroot -p\"\$MYSQL_ROOT_PASSWORD\" --single-transaction --routines --triggers --events \"$DB\"" 2>/dev/null \
      | gzip > "$FILE.tmp" && [ -s "$FILE.tmp" ]; then
    mv "$FILE.tmp" "$FILE"
    echo "$(date '+%F %T') ✔ $DB → $FILE"
  else
    rm -f "$FILE.tmp"
    echo "$(date '+%F %T') ✖ échec de la sauvegarde de $DB" >&2
    FAILED=1
  fi
done

find "$BACKUP_DIR" -name '*.sql.gz' -mtime +"$RETENTION_DAYS" -delete
exit "${FAILED:-0}"
