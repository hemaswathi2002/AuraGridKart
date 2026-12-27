# AuraGridKart Helm chart

Chart: `infra/helm/auragridkart`. It creates the same objects as `infra/k8s` (same names, ports, env, probes, resources). Differences: a `checksum/config` annotation, the `managed-by` label, and no Namespace object. **Use Helm or the raw manifests, never both in one namespace.**

Read [infra/k8s/README.md](../k8s/README.md) for prerequisites, R2 setup, the network policy, resource totals, backups, restore, troubleshooting and trade-offs. They apply unchanged.

## Install

On the VPS: install Helm, then `export KUBECONFIG=/etc/rancher/k3s/k3s.yaml` (root).

```bash
kubectl create namespace auragridkart

# Secret (not managed by Helm)
cp infra/k8s/secret.example.yaml infra/k8s/secret.yaml && chmod 600 infra/k8s/secret.yaml
nano infra/k8s/secret.yaml
kubectl apply -f infra/k8s/secret.yaml

kubectl -n auragridkart create secret tls auragrid-tls --cert=origin.crt --key=origin.key

cp infra/helm/auragridkart/values-prod.example.yaml infra/helm/auragridkart/values-prod.yaml   # gitignored
nano infra/helm/auragridkart/values-prod.yaml      # OWNER, TAG, domain (ingress.host and CORS_ORIGIN), R2 values

helm lint infra/helm/auragridkart -f infra/helm/auragridkart/values-prod.yaml
helm template auragridkart infra/helm/auragridkart -n auragridkart -f infra/helm/auragridkart/values-prod.yaml | less
helm upgrade --install auragridkart infra/helm/auragridkart -n auragridkart \
  -f infra/helm/auragridkart/values-prod.yaml --wait --timeout 8m
```

Keep the release name `auragridkart`.

## Check

```bash
helm -n auragridkart status auragridkart
helm -n auragridkart history auragridkart
kubectl -n auragridkart get pods,svc,ingress,pvc,cronjob,jobs
kubectl -n auragridkart rollout status deploy/api-gateway
kubectl -n auragridkart logs deploy/api-gateway -f
kubectl -n auragridkart describe pod <pod>
kubectl -n auragridkart get events --sort-by=.lastTimestamp
```

## Change

```bash
P=infra/helm/auragridkart
# new release of everything
helm upgrade auragridkart $P -n auragridkart -f $P/values-prod.yaml --set image.tag=v2 --wait
# one service only (put it in values-prod.yaml to make it stick)
helm upgrade auragridkart $P -n auragridkart -f $P/values-prod.yaml --set services.order-service.tag=v2 --wait
# load the demo catalogue once
helm upgrade auragridkart $P -n auragridkart -f $P/values-prod.yaml --set config.SEED_ON_START=true --wait
```

Config changes restart the pods that use them. **Secret changes do not:** `kubectl -n auragridkart rollout restart deploy`.

## Roll back and uninstall

```bash
helm -n auragridkart history auragridkart
helm -n auragridkart rollback auragridkart <revision> --wait
helm -n auragridkart uninstall auragridkart --wait
```

Uninstall keeps the database volume (`data-postgres-0`) and the two secrets. Deleting the namespace or that PVC destroys the data. A rollback does not undo database migrations.

## Values

`image.{registry,owner,tag,pullPolicy}`, `existingSecret`, `config.*`, `serviceDefaults.*`, `services.<name>.{port,tag,replicas,resources,probes,configKeys,secretKeys,calls,db,internet}`, `ingress.*`, `postgres.{image,storageSize,storageClassName,resources}`, `backup.{enabled,schedule,uploadImage,resources}`, `networkPolicy.enabled`. `calls`, `db` and `internet` generate the network policies.

`postgres.storageSize` cannot be changed on an existing StatefulSet. After editing the chart, regenerate or hand-update `infra/k8s` so the two stay equal.
