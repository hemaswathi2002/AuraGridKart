# Rollback

1. Note the bad and last good commits (`git log --oneline`).
2. `git checkout <good>`
3. `docker compose -f docker-compose.yml -f docker-compose.prod.yml up -d --build --wait`
4. Verify the store, sign-in and one order.

Migrations are forward only. If the bad release changed the schema in a way the old code cannot read, write a new fixing migration or restore the pre-deploy backup (this loses newer orders). Take a backup before every deploy.
