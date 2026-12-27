# Architecture (as built, v1)

Principles: learning first, evolve in versions, the UI looks like a real product, images never in the database, every service has `/health`, JSON logs, env config and a Dockerfile.

```
Browser -> (Cloudflare -> host Nginx TLS, in production) -> web (Nginx + React build)
Browser -> api-gateway :8080  /api/v1/*
             |-- auth-service    :3001   schema auth
             |-- user-service    :3002   schema users      -> auth
             |-- catalog-service :3003   schema catalog
             |-- cart-service    :3004   schema cart       -> catalog
             |-- order-service   :3005   schema orders     -> auth, user, cart, catalog
             |-- payment-service :3006   schema payments   -> order
             `-- media-service   :3007   R2 / MinIO
Browser -> object storage (presigned PUT, public GET)
```

## Placing an order

1. order-service takes a per-user advisory lock, so a double click cannot create two orders.
2. It reads the account, the address (checked to belong to the user) and the cart.
3. catalog-service checks and decrements stock for all lines in one transaction.
4. The order, item name and price snapshots and the first status row are inserted together. On failure the stock is released.
5. The cart is cleared. A failure here is logged and does not fail the order.

## Layout

- `apps/web/src`: `app` (router), `pages`, `components`, `features` (auth, cart, order), `lib`.
- `services/<name>/src`: `routes`, `controllers`, `services`, `repositories` (the only place SQL lives, apart from transactions in services), `db/migrations`, `config/env.ts`. The gateway and media service have no database.
- `packages/shared`: logger, errors, env loading, auth middleware, migration runner, service bootstrap, internal HTTP client. Keep it small.

## Database

One database, `auragridkart`. Numbered SQL migrations run at service start, once each, under an advisory lock. Never edit an applied migration; add `002_...sql`. Money is integer paise, timestamps are `timestamptz`, ids are UUIDs. There are no foreign keys across schemas, so the database can be split later. Products have no `seller_id`; adding it is the v2 lesson.

## Deployment evolution

v1 Compose on a VPS · v2 CI build/push/deploy and scheduled backups · v3 k3s with Ingress, ConfigMap, Secret · v4 ArgoCD, Helm, Prometheus, Grafana, Loki · v5 Terraform/Ansible, load tests, DR drill
