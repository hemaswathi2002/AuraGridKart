import { createLogger, createService, fatal, listen } from '@auragrid/shared';
import { env } from './config/env';
import { router } from './routes';
import { ensureBucket } from './services/storage.service';

const log = createLogger('media-service');

async function main() {
  if (env.S3_AUTO_CREATE_BUCKET === 'true') await ensureBucket(log);
  listen(createService('media-service', log, router), env.SERVICE_PORT, log);
}
main().catch(fatal(log));
