# AuraGridKart on k3s (raw manifests)

Single 8 GB VPS, one node, one replica of everything. Raw manifests and the [Helm chart](../helm/README.md) are **alternatives**. Never deploy both into the `auragridkart` namespace.

On the VPS, `kubectl` below means `sudo k3s kubectl` (or `export KUBECONFIG=/etc/rancher/k3s/k3s.yaml` as root). Run commands from the repository root.

Tested on a throwaway k3s v1.34.3 inside Docker: deploy, HTTPS through Traefik with a self-signed certificate, an order flow, blocked connections, rolling restart, backup job and restore (against an S3 stand-in). **Not tested:** a real VPS, real R2, Cloudflare.

## Files

`namespace`, `serviceaccounts`, `configmap`, `services`, `postgres`, `deployments`, `backup-cronjob`, `networkpolicy`, `ingress`, `kustomization.yaml`. `secret.example.yaml` is deliberately not part of the kustomization.

## Before you start

1. Images are public on Docker Hub as `OWNER/auragridkart-<service>:TAG`, built for the VPS CPU type (normally amd64). The web image **must** be built with `--build-arg VITE_API_BASE_URL=/api/v1`; the URL is baked in at build time.
2. Install k3s: `curl -sfL https://get.k3s.io | sh -`. Open only ports 22, 80 and 443.
3. Replace placeholders:

| Placeholder | Where |
| --- | --- |
| `OWNER`, `TAG` | `kustomization.yaml` (`images`) |
| `auragrid.example.com` | `ingress.yaml` (twice), `configmap.yaml` (`CORS_ORIGIN`) |
| `R2_ACCOUNT_ID`, `R2_PUBLIC_HOST` | `configmap.yaml` |
| secret values | `secret.yaml` |
| TLS secret `auragrid-tls` | created below |

4. In R2: bucket `auragrid-shopping` (public, CORS allowing `https://<domain>` with PUT, GET, HEAD, see the root README) and a **private** bucket `auragrid-backups` with its own token. Add a lifecycle rule to expire old backups, for example after 14 days.

## Deploy

```bash
kubectl apply -f infra/k8s/namespace.yaml

# Secret: copy, edit every value, apply. secret.yaml is gitignored.
cp infra/k8s/secret.example.yaml infra/k8s/secret.yaml
chmod 600 infra/k8s/secret.yaml
openssl rand -hex 32        # once per password and JWT/internal secret
nano infra/k8s/secret.yaml
kubectl apply -f infra/k8s/secret.yaml

# TLS: Cloudflare Origin Certificate saved as origin.crt / origin.key
kubectl -n auragridkart create secret tls auragrid-tls --cert=origin.crt --key=origin.key

kubectl apply --dry-run=client -k infra/k8s/
kubectl apply -k infra/k8s/
kubectl -n auragridkart get pods -w
```

On the first start the database-backed services may restart two or three times while PostgreSQL initialises and network rules take effect. That is expected.

In Cloudflare set SSL to **Full (strict)** and turn on **Always Use HTTPS** (the Ingress serves HTTPS only).

### First data and first admin

Production starts with no categories and no demo accounts. To load the demo catalogue, set `SEED_ON_START: "true"` in `configmap.yaml`, then:

```bash
kubectl apply -k infra/k8s/
kubectl -n auragridkart rollout restart deploy/catalog-service
```

Register in the store, then promote yourself and sign in again:

```bash
kubectl -n auragridkart exec postgres-0 -- psql -U auragrid -d auragridkart -c "UPDATE auth.users SET role='admin' WHERE email='you@example.com'"
```

## Operate

```bash
kubectl -n auragridkart get pods -o wide
kubectl -n auragridkart get svc,ingress,pvc
kubectl -n auragridkart get cronjob,jobs
kubectl -n auragridkart logs deploy/api-gateway -f
kubectl -n auragridkart logs deploy/order-service --previous        # last crash
kubectl -n auragridkart logs statefulset/postgres --tail=100
kubectl -n auragridkart logs -l app.kubernetes.io/part-of=auragridkart --prefix --tail=500 --max-log-requests=12 | grep <request_id>
kubectl -n auragridkart describe pod <pod>
kubectl -n auragridkart get events --sort-by=.lastTimestamp
kubectl -n auragridkart rollout status deploy/api-gateway
```

Logs are JSON on stdout with a `request_id`; there are no sidecar agents. No service exposes `/metrics`, so there are no Prometheus scrape annotations.

After changing `configmap.yaml` or the Secret, pods do not restart by themselves: `kubectl -n auragridkart rollout restart deploy`.

### Update and roll back

```bash
# update: change newTag in kustomization.yaml, then
kubectl apply -k infra/k8s/
# roll back one service
kubectl -n auragridkart rollout history deploy/order-service
kubectl -n auragridkart rollout undo deploy/order-service
kubectl -n auragridkart rollout status deploy/order-service
```

Database migrations are forward only. Take a backup before every update.

### Uninstall

```bash
# keeps the database volume and secrets
kubectl -n auragridkart delete deploy,statefulset,cronjob,job,svc,ingress,networkpolicy --all
kubectl -n auragridkart delete configmap auragridkart-config
```

**Destroys all data:** `kubectl delete -k infra/k8s/` or `kubectl delete namespace auragridkart` removes the namespace, and with it the database volume and the secrets.

## Backups

The `postgres-backup` CronJob runs daily at 20:30 UTC (02:00 IST): `pg_dump`, gzip, upload to `auragrid-backups/postgres/` with rclone.

```bash
kubectl -n auragridkart create job --from=cronjob/postgres-backup backup-manual
kubectl -n auragridkart wait --for=condition=complete job/backup-manual --timeout=300s
kubectl -n auragridkart logs job/backup-manual -c dump
kubectl -n auragridkart logs job/backup-manual -c upload     # expect "Copied (new)"
kubectl -n auragridkart get cronjob postgres-backup          # LAST SCHEDULE
kubectl -n auragridkart delete job backup-manual
```

### Restore (manual, replaces current data)

1. Download the file from the R2 backup bucket (dashboard or `rclone copy`) to the VPS.
2. Check it, because an empty file would "restore" without error: `test -s backup.sql.gz && gunzip -t backup.sql.gz`
3. Stop writers, restore, start again:

```bash
NS=auragridkart
APPS="api-gateway auth-service user-service catalog-service cart-service order-service payment-service"
for d in $APPS; do kubectl -n $NS scale deploy/$d --replicas=0; done
kubectl -n $NS wait --for=delete pod -l app.kubernetes.io/component=backend --timeout=120s || true
gunzip -c backup.sql.gz | kubectl -n $NS exec -i postgres-0 -- sh -c 'psql -v ON_ERROR_STOP=1 -U "$POSTGRES_USER" -d "$POSTGRES_DB"'
for d in $APPS; do kubectl -n $NS scale deploy/$d --replicas=1; done
```

`media-service` is in the `backend` group but has no database, so the wait may time out harmlessly.

## Network policy

Default deny for ingress and egress. Allowed: Traefik to web (80) and api-gateway (8080); gateway to the seven services; user to auth; cart to catalog; order to auth, user, catalog, cart; payment to order; database users to PostgreSQL; DNS; HTTPS 443 to public addresses for media-service and the backup job.

Check that it blocks and allows what it should:

```bash
kubectl -n auragridkart exec deploy/web -- wget -T 4 -qO- http://auth-service:3001/health           # must fail
kubectl -n auragridkart exec deploy/auth-service -- wget -T 4 -qO- http://1.1.1.1/                   # must fail
kubectl -n auragridkart exec deploy/cart-service -- wget -T 4 -qO- http://catalog-service:3003/health # must succeed
curl -sS https://<domain>/api/v1/categories                                                            # must succeed
```

If something that should work is blocked, confirm by removing the policies (`kubectl -n auragridkart delete networkpolicy --all`), then re-apply with `kubectl apply -k infra/k8s/`. New pods can be blocked for a few seconds before k3s applies the rules.

## Resources

| Workload | Count | Request each | Limit each |
| --- | --- | --- | --- |
| Node services | 8 | 50m / 96Mi | 500m / 256Mi |
| web | 1 | 10m / 16Mi | 200m / 64Mi |
| postgres | 1 | 250m / 512Mi | 1000m / 1Gi |
| backup job | while running | 50m / 128Mi | 500m / 512Mi |

| Total | Requests | Limits |
| --- | --- | --- |
| Steady | 660m / 1296Mi | 5200m / 3136Mi |
| All deployments rolling at once (surge) | 1070m / 2080Mi | 9400m / 5248Mi |
| Surge during a backup | 1120m / 2208Mi | 9900m / 5760Mi |

Even the worst case (about 5.6 GiB of memory limits) leaves room on 8 GB for the OS and k3s (assume about 1 GiB). CPU limits exceed a small VPS's cores, which only means throttling; 2 vCPU or more is assumed. These are starting values, not load-tested.

## Scheduling choices

No anti-affinity, no PodDisruptionBudgets. With one node and one replica, anti-affinity could leave the surge pod Pending, and a PDB requiring one available pod would block `kubectl drain` for good. `maxUnavailable: 0, maxSurge: 1` still starts the new pod before stopping the old one.

`securityContext`: everything runs as non-root (services uid 100, web 101, postgres 70) with a read-only root filesystem, no capabilities and `RuntimeDefault` seccomp. web and postgres get `emptyDir` mounts for the paths they write. web uses the safe sysctl `net.ipv4.ip_unprivileged_port_start=0` to listen on 80 without root.

## Troubleshooting

| Symptom | Check | Usual cause and fix |
| --- | --- | --- |
| `ImagePullBackOff` / `InvalidImageName` | `describe pod` | `OWNER`/`TAG` not replaced, tag not pushed, repo private, wrong CPU type, or Docker Hub rate limit (wait) |
| `CrashLoopBackOff` | `logs --previous` | `invalid environment` or `placeholder secrets` names the key; wrong password in `DATABASE_URL`; database still starting |
| `CreateContainerConfigError` | `describe pod` | a key is missing from `auragridkart-secret` |
| `OOMKilled` | `describe pod`, `top pod` | raise that container's memory limit and recheck the totals |
| PVC `Pending` | `describe pvc data-postgres-0` | it binds only when postgres-0 is scheduled; check `get sc` shows `local-path` and the disk has space |
| Ingress 404 | `get ingress`, `describe ingress` | host does not match the domain, or you used `http://` (HTTPS only) |
| 502 / 503 | `get endpoints` | the target pod is not Ready |
| Store loads, "Cannot reach the server" | browser network tab | web image not built with `/api/v1` |
| Image upload fails (CORS) | browser console | R2 CORS must list `https://<domain>` exactly and allow PUT with `content-type` |
| Image upload fails (403) | `logs deploy/media-service` | wrong R2 keys or bucket; placeholders still in `S3_ENDPOINT` |
| Uploaded image does not show | open the URL | public access off or wrong `S3_PUBLIC_URL` |
| Everyone gets 429 | gateway logs | see client IP below |

Changing `POSTGRES_PASSWORD` in the Secret does not change an existing database. Use `ALTER USER` as well.

## Trade-offs of single-node k3s

- One machine, one replica: a reboot, disk failure or node upgrade is downtime.
- The database lives on the VPS disk (`local-path`); the 5Gi size is not enforced. The daily R2 backup is the only copy elsewhere, so up to 24 hours of data can be lost.
- **Client IP and rate limits:** by default k3s hides the visitor's address behind its load balancer, and Cloudflare adds another hop. All visitors can then share the gateway's limits (20 sign-ins and 600 requests per minute). To fix, give Traefik `externalTrafficPolicy: Local` and Cloudflare's ranges as `forwardedHeaders.trustedIPs` (a k3s `HelmChartConfig`), and set `TRUST_PROXY` to `"2"`. **Not tested here**; verify with the gateway logs before opening to users.
- Liveness uses `/health`, which also checks PostgreSQL. A long database outage restarts the services; the thresholds are lenient (2 minutes).
- Secrets are stored unencrypted in k3s unless you enable `--secrets-encryption`.
- All services share one database user.

## Where the project and this setup differ

Nothing in the application, Dockerfiles or Compose was changed. Found along the way:

- `DOCKER.md` does not exist.
- The web Dockerfile has no `USER`; the manifests force uid 101.
- Service Dockerfiles use `USER app` by name, so Kubernetes needs the numeric `runAsUser: 100`.
- `nginx.conf` proxies `/api/` using Docker's DNS (`127.0.0.11`), which does not exist in Kubernetes. The Ingress sends `/api` to the gateway, so it is never used.
- The Compose default for the web API URL is `http://localhost:8080/api/v1`; production images need `/api/v1`.
- Compose uses `TRUST_PROXY=2` (two Nginx hops); here it is `1` (Traefik).
- `INTERNAL_API_KEY` is also a secret, and the R2 keys are named `S3_ACCESS_KEY` / `S3_SECRET_KEY` in the code.
- `BACKUP_S3_*` settings are new and used only by the backup job.
- The public auth image contains the local demo passwords. They are not seeded when `NODE_ENV=production`.
