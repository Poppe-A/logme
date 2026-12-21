# Déploiement VPS – LogMe

## Architecture

```
Internet ──443──▶ nginx (natif, certbot)
                   ├─ logme.apoppe.com          → 127.0.0.1:3001 → conteneur logme frontend
                   └─ logme-backend.apoppe.com  → 127.0.0.1:3000 → conteneur logme backend
                                                                     │ réseau Docker « shared-db »
                                                                     ▼
                                                 conteneur mysql (stack infra, MySQL 8.4)
                                                 publié sur 127.0.0.1:3306 uniquement
Poste de dev ──ssh -L 33066:localhost:3306──▶ 127.0.0.1:3306 (TablePlus, dumps…)
```

| Dossier sur le VPS      | Contenu                                   | Source dans le repo                     |
|-------------------------|-------------------------------------------|-----------------------------------------|
| `/home/antoine/infra`   | MySQL mutualisé, sauvegardes              | `deploy/vps/infra/`                     |
| `/home/antoine/logme`   | Backend + frontend LogMe                  | `deploy/vps/logme/docker-compose.prod.yml` |
| `/home/antoine/backups/mysql` | Dumps quotidiens (`backup.sh`, 14 jours) | —                                   |

### Règles de sécurité
- **Aucun port applicatif n'est exposé sur Internet** : tout est publié sur `127.0.0.1`, seul nginx (443) est public.
- **Docker contourne UFW** pour les ports publiés : c'est le préfixe `127.0.0.1:` qui protège. Ne jamais écrire `"3306:3306"` ou `"3000:3000"`.
- MySQL n'est joignable que depuis le VPS (réseau `shared-db` ou `127.0.0.1`) ; depuis l'extérieur, **uniquement via tunnel SSH**.
- `root` n'existe qu'en `root@localhost` : utilisable seulement via `docker exec mysql …`. Chaque application a sa base et son utilisateur dédiés.
- Les `.env` sont en `chmod 600` et ne sont jamais commités.

### Accès à la base depuis le poste de dev
```bash
alias connectVpsDb='ssh -i ~/.ssh/perso -o IdentitiesOnly=yes -L 33066:localhost:3306 antoine@146.59.158.219 -N'
```
TablePlus : hôte `127.0.0.1`, port `33066`, utilisateur `logme_user` (pas d'option « Over SSH », le tunnel est déjà ouvert).

---

## Migration : MySQL natif 8.0 → conteneur MySQL 8.4

État de départ : MySQL 8.0 installé sur Ubuntu (`systemctl mysql`), backend en `network_mode: host`.
> ⚠️ **Ne rien pousser sur `main` pendant la migration** : le déploiement automatique redémarrerait le backend
> (par exemple sur l'ancienne base pendant la bascule). Merger cette PR et attendre la fin de la CI **avant** de commencer.

La migration passe par **dump + restauration** (pas de mise à niveau des fichiers sur place) : le MySQL natif reste intact pour un retour arrière.

### Étape 0 – Copier les fichiers (depuis le poste de dev, à la racine du repo)
```bash
scp -i ~/.ssh/perso -r deploy/vps/infra antoine@146.59.158.219:~/
scp -i ~/.ssh/perso deploy/vps/logme/docker-compose.prod.yml antoine@146.59.158.219:~/logme/docker-compose.prod.yml.new
```

### Étape 1 – Démarrer le MySQL conteneurisé (sans coupure)
Le MySQL natif occupe encore 3306 : on démarre provisoirement sur 3307.
```bash
cd ~/infra
cp .env.example .env && chmod 600 .env
nano .env        # MYSQL_ROOT_PASSWORD=<openssl rand -base64 32>   MYSQL_PUBLISH_PORT=3307
docker compose up -d
docker compose ps          # attendre « healthy »
```

### Étape 2 – Créer la base et l'utilisateur LogMe
Saisir **le même mot de passe** que `MYSQL_PASSWORD` dans `~/logme/.env` (ainsi le `.env` de l'app ne change que pour l'hôte).
```bash
./create-app-db.sh logme logme_user
```

### Étape 3 – Répétition (sans coupure)
```bash
mkdir -p ~/backups/mysql && chmod 700 ~/backups/mysql
export $(grep -E '^MYSQL_(USER|PASSWORD)=' ~/logme/.env | xargs)
MYSQL_PWD="$MYSQL_PASSWORD" mysqldump -h127.0.0.1 -u"$MYSQL_USER" --single-transaction --no-tablespaces logme \
  > ~/backups/mysql/logme-natif-repetition.sql
docker exec -i mysql sh -c 'exec mysql -uroot -p"$MYSQL_ROOT_PASSWORD" logme' < ~/backups/mysql/logme-natif-repetition.sql
docker exec mysql sh -c 'mysql -uroot -p"$MYSQL_ROOT_PASSWORD" -e "SHOW TABLES FROM logme"'
```

### Étape 4 – Bascule (coupure ≈ 5 min)
```bash
# 4.1 Arrêter le backend (plus aucune écriture)
cd ~/logme && docker compose -f docker-compose.prod.yml stop backend

# 4.2 Dump final du MySQL natif et restauration dans une base vide
MYSQL_PWD="$MYSQL_PASSWORD" mysqldump -h127.0.0.1 -u"$MYSQL_USER" --single-transaction --no-tablespaces logme \
  > ~/backups/mysql/logme-natif-final.sql
tail -1 ~/backups/mysql/logme-natif-final.sql      # « -- Dump completed … »
docker exec mysql sh -c 'mysql -uroot -p"$MYSQL_ROOT_PASSWORD" -e "DROP DATABASE logme; CREATE DATABASE logme CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;"'
docker exec -i mysql sh -c 'exec mysql -uroot -p"$MYSQL_ROOT_PASSWORD" logme' < ~/backups/mysql/logme-natif-final.sql

# 4.3 Arrêter le MySQL natif (désactivé, PAS désinstallé)
sudo systemctl stop mysql && sudo systemctl disable mysql

# 4.4 Remettre le conteneur sur 3306
cd ~/infra && sed -i 's/^MYSQL_PUBLISH_PORT=.*/MYSQL_PUBLISH_PORT=3306/' .env && docker compose up -d

# 4.5 Basculer LogMe sur le nouveau compose
cd ~/logme
cp docker-compose.prod.yml docker-compose.prod.yml.old
mv docker-compose.prod.yml.new docker-compose.prod.yml
cp .env .env.old
sed -i 's/^MYSQL_HOST=.*/MYSQL_HOST=mysql/; /^MYSQL_ROOT_PASSWORD=/d; /^DEFAULT_AUTHENTICATION_PLUGIN=/d' .env
chmod 600 .env .env.old
docker compose -f docker-compose.prod.yml up -d
```

### Étape 5 – Vérifications
```bash
# Sur le VPS
docker compose -f ~/logme/docker-compose.prod.yml logs backend | grep -E "successfully started|ERROR"
ss -ltn | grep -E ':(3000|3001|3306)\b'      # uniquement 127.0.0.1:…
```
```bash
# Depuis le poste de dev : tout doit échouer (refused / timeout)
nc -zv -w3 146.59.158.219 3306
nc -zv -w3 146.59.158.219 3000
nc -zv -w3 146.59.158.219 3001
```
Puis : se connecter sur https://logme.apoppe.com, et tester le tunnel + TablePlus.

### Étape 6 – Sauvegardes automatiques
```bash
crontab -e
# 15 3 * * * /home/antoine/infra/backup.sh >> /home/antoine/backups/mysql/backup.log 2>&1
~/infra/backup.sh          # premier passage manuel
```
Copie hors du VPS (depuis le poste de dev, régulièrement) :
```bash
rsync -av -e "ssh -i ~/.ssh/perso" antoine@146.59.158.219:backups/mysql/ ~/Backups/vps-mysql/
```

### Retour arrière
Les écritures faites après la bascule seront perdues (sauf à les re-exporter depuis le conteneur).
```bash
cd ~/logme && docker compose -f docker-compose.prod.yml down
cd ~/infra && docker compose down                   # sans -v : le volume est conservé
sudo systemctl enable --now mysql
cd ~/logme && cp docker-compose.prod.yml.old docker-compose.prod.yml && cp .env.old .env
docker compose -f docker-compose.prod.yml up -d
```
Une fois la nouvelle installation validée (quelques semaines), supprimer `.env.old` (il contient le mot de passe root de l'ancien MySQL) et désinstaller le MySQL natif.

---

## Mise à jour de LogMe (automatique)
Chaque push sur `main` déclenche `.github/workflows/deploy.yml` : construction des images, push sur Docker Hub (`latest`), puis connexion SSH au VPS qui exécute :
```bash
cd logme
docker compose -f docker-compose.prod.yml pull
docker compose -f docker-compose.prod.yml up -d --remove-orphans
```
- Avant le `pull`, la CI recopie `deploy/vps/logme` → `~/logme` et `deploy/vps/infra` → `~/infra` (les `.env` ne sont jamais écrasés : ils ne sont pas dans le repo). Le compose utilisé est donc toujours celui de `main`.
- Les changements de la stack **infra** (MySQL) sont copiés mais **pas appliqués** : redémarrer MySQL reste manuel (`cd ~/infra && docker compose up -d`).
- Les migrations TypeORM sont jouées au démarrage du backend (`start.sh`).

## Ajouter une nouvelle application sur le VPS
1. `~/infra/create-app-db.sh <base> <utilisateur>`
2. Dans son `docker-compose.yml` : rejoindre le réseau externe `shared-db`, hôte MySQL `mysql:3306`, ports publiés **uniquement** sur `127.0.0.1` (ex. `127.0.0.1:3002:80`), en s'inspirant de `deploy/vps/logme/docker-compose.prod.yml`.
3. nginx : nouveau bloc `server` vers `http://localhost:<port>`, puis `sudo certbot --nginx -d <domaine>`.
4. La base est automatiquement incluse dans `backup.sh`.
