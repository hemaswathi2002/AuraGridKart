import bcrypt from 'bcryptjs';
import { env } from '../config/env';
import { log, pool } from './pool';

/** Demo accounts for local development only. Passwords are public: never seed production. */
export async function seed(): Promise<void> {
  if (env.NODE_ENV === 'production') {
    log.warn('seed skipped: demo accounts are never created in production');
    return;
  }
  const accounts = [
    ['AuraGrid Admin', 'admin@auragrid.local', 'Admin@123', 'admin'],
    ['Demo Customer', 'customer@auragrid.local', 'Customer@123', 'customer'],
  ];
  for (const [name, email, password, role] of accounts) {
    const res = await pool.query(
      `INSERT INTO auth.users (name, email, password_hash, role) VALUES ($1,$2,$3,$4) ON CONFLICT (email) DO NOTHING`,
      [name, email, await bcrypt.hash(password, 10), role],
    );
    if (res.rowCount) log.info('seeded account', { email, role });
  }
}

if (require.main === module) {
  seed()
    .then(() => pool.end())
    .catch((err) => {
      log.error('seed failed', { error: String(err) });
      process.exit(1);
    });
}
