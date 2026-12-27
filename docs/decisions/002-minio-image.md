# ADR 002: Chainguard MinIO image for local storage

**Context:** `minio/minio` could not be pulled from Docker Hub or Quay when v1 was built.
**Decision:** use `cgr.dev/chainguard/minio`, pinned by digest, local development only. It runs as root there so it can write its named volume.
**Consequences:** override with `MINIO_IMAGE` if needed. Production uses R2, so no MinIO runs on the VPS. Update the digest deliberately.
