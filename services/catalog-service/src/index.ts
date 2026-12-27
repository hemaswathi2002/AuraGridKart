import path from 'node:path';
import { fatal, listen, migrate } from '@auragrid/shared';
import { app } from './app';
import { env } from './config/env';
import { log, pool } from './db/pool';
import { seed } from './db/seed';

async function main() {
  await migrate(pool, 'catalog', path.join(__dirname, 'db/migrations'), log);
  if (env.SEED_ON_START === 'true') await seed();
  listen(app, env.SERVICE_PORT, log, pool);
}
main().catch(fatal(log));
