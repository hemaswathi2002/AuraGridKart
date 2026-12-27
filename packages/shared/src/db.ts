import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { Pool, PoolClient } from 'pg';
import type { Logger } from './logger';

export function createPool(connectionString: string, log: Logger): Pool {
  const pool = new Pool({ connectionString, max: 10, connectionTimeoutMillis: 5000 });
  pool.on('error', (err) => log.error('idle postgres client error', { error: err.message }));
  return pool;
}

export async function withTransaction<T>(pool: Pool, fn: (client: PoolClient) => Promise<T>): Promise<T> {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const result = await fn(client);
    await client.query('COMMIT');
    return result;
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

/** Applies numbered .sql files once each. Safe to run on every start and from parallel replicas. */
export async function migrate(pool: Pool, schema: string, dir: string, log: Logger): Promise<void> {
  const files = (await readdir(dir)).filter((f) => f.endsWith('.sql')).sort();
  await withTransaction(pool, async (db) => {
    await db.query('SELECT pg_advisory_xact_lock(727001)');
    await db.query(`CREATE SCHEMA IF NOT EXISTS ${schema}`);
    await db.query(
      `CREATE TABLE IF NOT EXISTS ${schema}.schema_migrations (name text PRIMARY KEY, applied_at timestamptz NOT NULL DEFAULT now())`,
    );
    const done = new Set(
      (await db.query(`SELECT name FROM ${schema}.schema_migrations`)).rows.map((r) => r.name),
    );
    for (const file of files) {
      if (done.has(file)) continue;
      await db.query(await readFile(path.join(dir, file), 'utf8'));
      await db.query(`INSERT INTO ${schema}.schema_migrations (name) VALUES ($1)`, [file]);
      log.info('migration applied', { schema, file });
    }
  });
}
