# ADR 001: One PostgreSQL, one schema per service

**Context:** v1 runs on a single VPS; services should still be separable later.
**Decision:** one database, a schema per service, no cross-schema queries or foreign keys. Data is shared through internal HTTP calls.
**Consequences:** cheap to run and back up. Order creation spans services, so it needs compensating actions instead of one transaction. All services currently use the same database user; per-schema roles are a hardening exercise.
