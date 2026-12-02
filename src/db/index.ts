import { drizzle } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import { attachDatabasePool } from '@vercel/functions';
import * as schema from './schema';

if (!process.env.DATABASE_URL) {
  throw new Error('DATABASE_URL tidak ditemukan di environment variables.');
}

const globalForDb = globalThis as unknown as {
  __pgPool?: Pool;
};

const pool =
  globalForDb.__pgPool ??
  new Pool({
    connectionString: process.env.DATABASE_URL,
    max: 1,
    idleTimeoutMillis: 5_000,
    connectionTimeoutMillis: 10_000,
  });


globalForDb.__pgPool = pool;


attachDatabasePool(pool);

export const db = drizzle(pool, { schema });