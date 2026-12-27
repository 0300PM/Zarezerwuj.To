import 'reflect-metadata';
import { DataSource } from 'typeorm';
import { ENTITIES } from '../entities';

export const AppDataSource = new DataSource({
  type: 'mysql',
  host: process.env.DB_HOST ?? 'localhost',
  port: Number(process.env.DB_PORT ?? 3306),
  username: process.env.DB_USERNAME ?? 'zarezerwujto',
  password: process.env.DB_PASSWORD ?? 'secret',
  database: process.env.DB_DATABASE ?? 'zarezerwujto',
  entities: ENTITIES,
  migrations: [`${__dirname}/migrations/*.{ts,js}`],
  charset: 'utf8mb4',
  synchronize: false,
  migrationsRun: false,
});
