#!/bin/sh
# Crée (ou met à jour) la base et l'utilisateur d'une application dans le MySQL mutualisé.
# Usage : ./create-app-db.sh <base> <utilisateur>
# Le mot de passe est demandé de façon masquée (laisser vide pour en générer un).
set -eu

DB=${1:?Usage: $0 <base> <utilisateur>}
USER=${2:?Usage: $0 <base> <utilisateur>}
CONTAINER=${MYSQL_CONTAINER:-mysql}

case "$DB$USER" in
  *[!A-Za-z0-9_]*) echo "✖ base et utilisateur : lettres, chiffres et _ uniquement" >&2; exit 1 ;;
esac

printf 'Mot de passe pour %s (vide = généré) : ' "$USER"
if [ -t 0 ]; then stty -echo; read -r PASSWORD; stty echo; echo; else read -r PASSWORD || true; fi
if [ -z "$PASSWORD" ]; then
  PASSWORD=$(openssl rand -base64 24 | tr -d '/+=' | cut -c1-24)
  GENERATED=1
fi
case "$PASSWORD" in
  *\'*|*\\*) echo "✖ le mot de passe ne doit contenir ni ' ni \\" >&2; exit 1 ;;
esac

# Le SQL passe par stdin : le mot de passe n'apparaît pas dans la liste des processus.
docker exec -i "$CONTAINER" sh -c 'exec mysql -uroot -p"$MYSQL_ROOT_PASSWORD"' <<SQL
CREATE DATABASE IF NOT EXISTS \`$DB\` CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;
CREATE USER IF NOT EXISTS '$USER'@'%' IDENTIFIED BY '$PASSWORD';
ALTER USER '$USER'@'%' IDENTIFIED BY '$PASSWORD';
GRANT ALL PRIVILEGES ON \`$DB\`.* TO '$USER'@'%';
FLUSH PRIVILEGES;
SQL

echo "✔ Base '$DB' et utilisateur '$USER' prêts (hôte : mysql, port : 3306 depuis le réseau shared-db)."
[ "${GENERATED:-0}" = 1 ] && echo "  Mot de passe généré : $PASSWORD  ← à reporter dans le .env de l'application"
exit 0
