-- MySQL 8.4 : mysql_native_password est désactivé par défaut, on utilise caching_sha2_password (supporté par mysql2)
ALTER USER 'logme-user'@'%' IDENTIFIED WITH caching_sha2_password BY 'password';
FLUSH PRIVILEGES;
