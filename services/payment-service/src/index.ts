import path from 'node:path';
import { fatal, listen, migrate } from '@auragrid/shared';
import { app } from './app';
import { env } from './config/env';
import { log, pool } from './db/pool';

async function main() {
  await migrate(pool, 'payments', path.join(__dirname, 'db/migrations'), log);
  listen(app, env.SERVICE_PORT, log, pool);
}
main().catch(fatal(log));
