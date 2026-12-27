# SLO draft (not yet measured)

| Signal | Objective over 30 days |
| --- | --- |
| Availability: non-5xx responses at the gateway | 99.5% |
| Latency: p95 of GET /products | under 300 ms |
| Latency: p95 of POST /orders | under 1 s |
| Orders that fail with 5xx | under 0.5% |

Data source today: the gateway's JSON `request` logs (`status`, `duration_ms`). Add an external uptime check on the public health URL, and Prometheus in v4.
