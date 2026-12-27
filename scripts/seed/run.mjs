// Re-runs the idempotent seeders inside the running containers: npm run seed
import { execFileSync } from 'node:child_process';

for (const service of ['auth-service', 'catalog-service']) {
  execFileSync('docker', ['compose', 'exec', '-T', service, 'node', 'dist/db/seed.js'], { stdio: 'inherit' });
}
