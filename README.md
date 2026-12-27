AuraGridKart
E-commerce learning project for DevOps, SRE, Kubernetes, CI/CD, database operations, observability, and AI infrastructure.

I am building the app in stages and operating it like a production system: deploy, monitor, break, fix, document, upgrade.

What It Does
Customer: browse, search, filter, product detail, cart, checkout, orders, order tracking
Admin: categories, products, image upload from dashboard, order status
Later: seller account, wishlist, reviews, coupons, search, notifications, chatbot
Tech Stack
Area	Stack
Frontend	React, Vite, TypeScript, Tailwind CSS
Backend	Node.js, TypeScript, Express microservices
Services	api-gateway, auth, user, catalog, cart, order, payment, media
Database	PostgreSQL
Images	Cloudflare R2 auragrid-shopping, MinIO local
Local	Docker Compose
Registry	Docker Hub public
Production	k3s on VPS, Traefik Ingress, Cloudflare DNS/HTTPS
Packaging	Kubernetes manifests, Helm
CI/CD	GitHub Actions, ArgoCD
Monitoring	Prometheus, Grafana, Loki
Later	Redis, BullMQ, pgvector, LLM API, Ollama, Terraform, Ansible, k6
System Flow
Customer / Admin
       |
Cloudflare DNS + HTTPS
       |
Traefik Ingress (k3s)
   /            /api
   v              v
Web (React)   API Gateway
                  |
   +-------+------+------+-------+--------+
   v       v      v      v       v        v
 Auth    User  Catalog Cart   Order   Payment
                  |
              PostgreSQL

Admin image upload:
Admin Dashboard -> Media Service -> Presigned URL -> Browser -> Cloudflare R2
Image URL saved in PostgreSQL -> Customer sees image from R2
Delivery Flow
Laptop
  | git push
  v
GitHub Repo ----> GitHub Actions CI ----> Docker Hub Images
  |                                              |
  | infra/k8s or infra/helm                      | pull
  v                                              v
ArgoCD -------------------------------------> k3s on VPS
                                                 |
                                                 v
                                           Live Website
Rule: No code build or edit on VPS. VPS only runs images and manifests from GitHub/Docker Hub.

Current Plan
Step	Task	Done When
1	Build multi-stage Docker images	Images build for web + all services
2	Verify with Docker Compose locally	All containers healthy, UI/login/cart/checkout/admin upload work
3	Push images to Docker Hub	Public image pull works
4	Write k8s manifests + Helm chart	Dry-run, helm lint, helm template pass
5	Deploy manually to k3s	Pods Running, Ingress works, domain opens with HTTPS
6	GitHub Actions CI	Git push builds and pushes new image tag
7	ArgoCD CD	Git manifest change syncs to k3s, rollback by Git revert
8	Research and upgrade	Add seller, monitoring, Redis, chatbot, Terraform one by one
Status
 R2 bucket created: auragrid-shopping
 R2 token, CORS, public URL configured
 Docker Compose running locally, all services healthy
 UI running at http://localhost:5175
 Push code to GitHub
 Push all images to Docker Hub
 k8s manifests and Helm chart
 Deploy to k3s on VPS
 Domain and HTTPS
 GitHub Actions CI
 ArgoCD CD
Roadmap
Phase	Build	Learn	Proof
1	Customer + Admin app	Docker, Docker Hub, k3s, Helm, Ingress, TLS	Live site on k3s
2	Seller account	CI/CD, ArgoCD, DB migration, backup/restore	Seller flow + automated deploy
3	Stability	Prometheus, Grafana, Loki, alerts, SLO	Dashboards + alert + postmortem
4	Wishlist, reviews, search	Redis, queue, k6, indexing, security	Load test report with numbers
5	Chatbot	LLM API, RAG, pgvector, Ollama, AI metrics	Chatbot answers product questions
6	Polish	Terraform, Ansible, disaster recovery	Fresh VPS rebuilt from Git + backup
Daily SRE Practice
Day	Task
Monday	CPU, RAM, disk, Grafana check
Tuesday	Read logs, trace one request_id
Wednesday	Verify DB backup in R2
Thursday	Kill pod/container, observe recovery
Friday	Deploy / rollback drill
Saturday	Simulate incident, fix with runbook
Sunday	Write learning note / postmortem
Run Locally
cp .env.example .env
docker compose up --build
docker compose ps
Web: http://localhost:5175
API health: http://localhost:8080/health
Postgres local port: 5433
MinIO console: http://localhost:9001
Deploy To k3s
git clone https://github.com/<owner>/auragridkart.git
cd auragridkart
kubectl create namespace auragridkart
# Create auragridkart-secret and auragrid-tls. See infra/k8s/README.md
kubectl apply -k infra/k8s/
kubectl get pods,svc,ingress -n auragridkart
Helm option:

helm upgrade --install auragridkart infra/helm/auragridkart \
  -n auragridkart --create-namespace -f values-prod.yaml
Deploy raw manifests or Helm in a namespace, not both.

Secrets Rule
Never commit or bake into Docker image:
DATABASE_URL, DB password, JWT secrets, R2 access key, R2 secret key.

Store only in Kubernetes Secret auragridkart-secret and local .env.

Repo Structure
apps/web          Frontend
services/         Backend microservices
infra/k8s         Kubernetes manifests
infra/helm        Helm chart
docs/             Runbooks, incidents, architecture notes
scripts/          Seed, backup, load test
ARCHITECTURE.md   System design
API.md            API list per service
UI.md             UI specification
DOCKER.md         Dockerfile and Compose specification
Note
Learning project. No real payments, no real customer data.