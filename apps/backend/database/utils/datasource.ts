import { DataSource, DataSourceOptions } from 'typeorm';
import { join } from 'path';
import { config } from 'dotenv';

// La CLI TypeORM (migrations) ne passe pas par le ConfigModule de Nest :
// on charge apps/backend/.env ici. Les variables déjà définies (ex. env_file Docker) restent prioritaires.
config({ path: join(__dirname, '../../.env') });

export const connectionSourceOptions: DataSourceOptions = {
  type: 'mysql',
  host: process.env.MYSQL_HOST,
  port: parseInt(process.env.MYSQL_PORT || '3306'),
  username: process.env.MYSQL_USER,
  password: process.env.MYSQL_PASSWORD,
  database: process.env.MYSQL_DATABASE,
  logging: false,
  entities: [__dirname + '/../**/*.entity{.ts,.js}'],
  synchronize: false,
  migrationsRun: false,
};

export const migrationConnectionSourceOptions: Pick<
  DataSourceOptions,
  'migrations' | 'migrationsTableName' | 'logging'
> = {
  migrations: [join(__dirname, '/../../', 'database/migrations/**/*{.ts,.js}')],
  migrationsTableName: 'typeorm_migrations',
  logging: true,
};

export const connectionSource = new DataSource({
  ...connectionSourceOptions,
  ...migrationConnectionSourceOptions,
});
