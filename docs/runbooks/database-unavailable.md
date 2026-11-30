# Database unavailable

**Database Unavailable** fires when `postgres-exporter` cannot reach
PostgreSQL, or stops reporting, for one minute. Sign-in, battles and uploads
fail, and **Worker Loop Unhealthy** usually fires too. The API's `/healthz`
does not check the database and stays green.

## Check

```sh
docker compose --profile observability ps -a db postgres-exporter db-roles
docker compose logs --tail=100 db
docker compose --profile observability logs --tail=50 postgres-exporter db-roles
```

- **`db` stopped or restarting:** its logs show why, for example a full disk.
- **`password authentication failed for user "aux_monitor"`:** the exporter's
  password changed. Run `docker compose --profile observability up -d` so
  `db-roles` sets it again.

## Recover

```sh
docker compose up -d db
```

The API and worker reconnect on their own; if either was stopped, run
`docker compose up -d api worker`. Confirm `pg_up` is 1 and queued songs are
processed.

## Drill

Run `docker compose stop db`. The alert fires after about a minute. Run
`docker compose start db` and wait for the resolved message.

## On Kubernetes

**DatabaseDown** fires when CloudNativePG reports PostgreSQL as down, or
Prometheus has not scraped it, for two minutes.

```sh
kubectl get pods -n aux-battles -l cnpg.io/cluster=db
kubectl get cluster db -n aux-battles
kubectl logs -n aux-battles -l cnpg.io/cluster=db -c postgres --tail=100
kubectl get pods -n cnpg-system
```

- **Pod missing or `Pending`:** the operator in `cnpg-system` recreates it;
  check its logs and `kubectl describe pod` for scheduling or storage errors.
- **Pod running but the alert fires:** check the `podMonitor/aux-battles/db/0`
  target on Prometheus's targets page and the `database` Application in
  Argo CD.

The API and worker reconnect on their own once PostgreSQL is back.

To drill, hibernate the database. CloudNativePG stops PostgreSQL but keeps
its data, and the alert fires after about three minutes. Meanwhile Argo CD
shows the `database` Application as `Degraded`, which is expected. The
second command brings PostgreSQL back:

```sh
kubectl annotate cluster db -n aux-battles cnpg.io/hibernation=on
kubectl annotate cluster db -n aux-battles cnpg.io/hibernation=off --overwrite
```
