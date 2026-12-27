import { createService } from '@auragrid/shared';
import { log, pool } from './db/pool';
import { router } from './routes';

export const app = createService('payment-service', log, router, pool);
