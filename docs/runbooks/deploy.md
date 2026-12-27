# Deploy to a VPS

1. Ubuntu LTS with Docker Engine and Compose 2.24+. Firewall: allow only SSH, 80 and 443.
2. Clone the repository. `cp .env.example .env`, then `chmod 600 .env`.
3. In `.env`: `NODE_ENV=production`, `SEED_ON_START=false`, strong unique values for every secret (`openssl rand -hex 32`), the same database password in `POSTGRES_PASSWORD` and `DATABASE_URL`, `CORS_ORIGIN=https://your-domain`, and the R2 settings from the README.
4. `docker compose -f docker-compose.yml -f docker-compose.prod.yml up -d --build --wait`
5. Install host Nginx with `infra/nginx/auragrid.conf`, add a certificate (Let's Encrypt or a Cloudflare origin certificate), set Cloudflare SSL to Full (strict).
6. Create the first admin: register in the UI, then
   `docker compose -f docker-compose.yml -f docker-compose.prod.yml exec postgres psql -U auragrid -d auragridkart -c "UPDATE auth.users SET role='admin' WHERE email='you@example.com'"`
   and sign in again.
7. Schedule `scripts/backup/backup.sh` daily and test a restore.

Production has no categories until you create them (`POST /admin/categories`). To load the demo catalogue once instead, set `SEED_ON_START=true` for one start; demo accounts are still not created.

The gateway health check is not published in production. Check `docker compose ... ps` and `https://your-domain/api/v1/categories`.
