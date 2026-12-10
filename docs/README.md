# Aux Battles docs

## Internals

The current rules for each area and the reasons behind them. Read an area's
doc before changing it.

- [00 · Glossary](internals/00_glossary.md): the one word for each game and media term
- [01 · Architecture](internals/01_architecture.md): packages, boundaries and how state moves
- [02 · API](internals/02_api.md): routes, game rules and examples
- [03 · Worker and media](internals/03_worker-and-media.md): song jobs, retries and media handling
- [04 · Database](internals/04_database.md): migrations that need care on live data
- [05 · Frontend](internals/05_frontend.md): the web client's stack, styling and accessibility rules
- [06 · Testing and checks](internals/06_testing-and-checks.md): what earns a test, and the gates
- [07 · Agent workflow](internals/07_agent-workflow.md): roles, work files, review and Linear

The look and motion live in [DESIGN.md](../DESIGN.md).

## Operations

- [00 · Development](operations/00_development.md): running the API, worker and client on your host, and tests
- [01 · Kubernetes](operations/01_kubernetes.md): cluster setup, Argo CD, monitoring, alerts and maintenance
- [02 · Observability](operations/02_observability.md): Prometheus, Grafana, Loki and Telegram alerts on Compose
- [Runbooks](runbooks): deploys, backups, and what to do when an alert fires

## Agents

- [Agent notes](agent-notes.md): tooling gotchas
- `work/`: work files for features in progress, one per branch
