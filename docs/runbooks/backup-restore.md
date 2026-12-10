# Back up and restore

A backup holds the PostgreSQL database and the song files from the `media`
volume. Always restore both together. In `~/aux-deploy`, export `AUX_VERSION`
first, as in the [deploy runbook](deploy.md#start-and-stop-production).

The examples use bash. In fish, set the drill variable with
`set DRILL docker compose -p aux-restore -f compose.yaml -f compose.restore-drill.yaml`.

## Take a backup

Stop the services that write data, so the database and files match:

```sh
mkdir -p backups
docker compose stop web api worker
docker compose --profile backup run --rm backup
docker compose start web api worker
```

This writes `backups/<UTC timestamp>/` with `db.dump`, a `pg_dump` of the
whole database, and `media.tar.gz`, with `songs/` and `incoming/`. A directory
still named `.<timestamp>.partial` is an incomplete backup; delete it. The
files are readable only by you, because the dump contains password hashes.
They belong to `BACKUP_UID:BACKUP_GID` from `.env`, default `1000:1000`; set
them to your `id -u` and `id -g`, or `0` with rootless Docker. `backups/` is
ignored by Git; keep a copy off this machine.

## Restore drill

Prove a backup works by restoring it into a separate project, `aux-restore`,
next to the running stack:

```sh
BACKUP=20261114T183129Z
DRILL="docker compose -p aux-restore -f compose.yaml -f compose.restore-drill.yaml"
$DRILL up -d --wait db
$DRILL run --rm --no-deps --entrypoint sh backup -c \
  'pg_restore --single-transaction --exit-on-error --no-owner -d "$PGDATABASE" "/backups/'"$BACKUP"'/db.dump"'
$DRILL run --rm --no-deps -v media:/restore --entrypoint sh backup -c \
  'tar -xzf "/backups/'"$BACKUP"'/media.tar.gz" -C /restore && chown 65532:65532 /restore'
$DRILL up -d --wait api
```

Compare row counts with the normal stack; they match if nothing changed since
the backup. The last value is the backup's migration version:

```sh
COUNTS="SELECT (SELECT count(*) FROM users), (SELECT count(*) FROM songs), (SELECT count(*) FROM battles), (SELECT max(version_id) FROM goose_db_version)"
docker compose exec -T db sh -c "psql -U \"\$POSTGRES_USER\" -d \"\$POSTGRES_DB\" -Atc \"$COUNTS\""
$DRILL exec -T db sh -c "psql -U \"\$POSTGRES_USER\" -d \"\$POSTGRES_DB\" -Atc \"$COUNTS\""
$DRILL down -v
```

## Restore the normal stack

This replaces the current data. Use the code version that took the backup, or
a newer one: migrations can move an old database forward, but old code cannot
run on a newer schema. The drill shows the backup's migration version.

1. Stop the app and back up the current state, in case you need to go back:

   ```sh
   docker compose stop web api worker
   docker compose --profile backup run --rm backup
   ```

2. Recreate the database and restore it:

   ```sh
   BACKUP=20261114T183129Z
   docker compose run --rm --no-deps --entrypoint sh backup -c \
     'dropdb --if-exists "$PGDATABASE" && createdb "$PGDATABASE" && pg_restore --single-transaction --exit-on-error --no-owner -d "$PGDATABASE" "/backups/'"$BACKUP"'/db.dump"'
   ```

3. Replace the song files:

   ```sh
   docker compose run --rm --no-deps -v media:/restore --entrypoint sh backup -c \
     'rm -rf /restore/songs /restore/incoming && tar -xzf "/backups/'"$BACKUP"'/media.tar.gz" -C /restore && chown 65532:65532 /restore'
   ```

4. Start the stack, then sign in and play a song:

   ```sh
   docker compose up -d --no-build
   curl -fsS http://localhost:8080/healthz
   ```

If step 2 fails after `dropdb`, the database is empty: fix the cause and run
step 2 again.

## On Kubernetes

CloudNativePG's [Barman Cloud plugin](https://cloudnative-pg.io/plugin-barman-cloud/)
archives the database's WAL continuously and takes a full backup every day at
03:00 UTC, kept for 14 days, so the database can be restored to any moment
in that window. The `media-backup` CronJob copies new song files every hour
and never deletes them from the backup. Both go to the `aux-backups` bucket
in the [backup store](../operations/01_kubernetes.md#set-up), which runs outside the
cluster. It is still on the same machine, and the one access key can delete
everything in the bucket, so keep a copy elsewhere if the data matters.

The database and the songs are backed up at different times. A restored
database can name a song uploaded in the last hour before the loss; that song
does not play until it is uploaded again.

The commands in this section use bash.

### Check

```sh
kubectl get scheduledbackup,backup -n aux-battles
kubectl get cluster db -n aux-battles -o jsonpath='{.status.conditions[?(@.type=="ContinuousArchiving")].message}{"\n"}'
kubectl get cronjob media-backup -n aux-battles
```

**DatabaseBackupTooOld** and **DatabaseWALArchivingFailing** usually mean the
backup store is not running or not reachable; start it, then check the logs of
the `plugin-barman-cloud` container in `db-1`. WAL that cannot be archived
stays on the database's 1 GiB volume, so a long outage of the store fills it
and stops PostgreSQL. **MediaBackupTooOld** means the `media-backup` Jobs fail;
check their logs.

To take a backup now:

```sh
kubectl create -f - <<'YAML'
apiVersion: postgresql.cnpg.io/v1
kind: Backup
metadata:
  generateName: db-manual-
  namespace: aux-battles
spec:
  cluster:
    name: db
  method: plugin
  pluginConfiguration:
    name: barman-cloud.cloudnative-pg.io
YAML
kubectl create job -n aux-battles --from=cronjob/media-backup "media-backup-$(date +%s)"
```

### Restore drill

Restore the database into a second cluster, `db-restore`, next to the running
one, and compare row counts. They match unless the data changed in the last
five minutes, which may not be archived yet. The drill restores from the
`serverName` in [`db-drill.yaml`](../../deploy/k8s/restore/db-drill.yaml),
which must match the one in `postgres.yaml`:

```sh
kubectl apply -f deploy/k8s/restore/db-drill.yaml
kubectl wait cluster/db-restore -n aux-battles --for=condition=Ready --timeout=10m
COUNTS="SELECT (SELECT count(*) FROM users), (SELECT count(*) FROM songs), (SELECT count(*) FROM battles), (SELECT max(version_id) FROM goose_db_version)"
kubectl exec -n aux-battles db-1 -c postgres -- psql -d aux -Atc "$COUNTS"
kubectl exec -n aux-battles db-restore-1 -c postgres -- psql -d aux -Atc "$COUNTS"
```

Restore the songs into a scratch volume. The Job's log lists each file and
ends with `Transferred: N / N, 100%`; an `Errors:` line means some failed:

```sh
kubectl apply -f - <<'YAML'
apiVersion: v1
kind: PersistentVolumeClaim
metadata:
  name: media-drill
  namespace: aux-battles
spec:
  accessModes: [ReadWriteOnce]
  resources:
    requests:
      storage: 5Gi
YAML
sed 's/claimName: media$/claimName: media-drill/' deploy/k8s/restore/media.yaml | kubectl apply -f -
kubectl wait job/media-restore -n aux-battles --for=condition=Complete --timeout=10m
kubectl logs -n aux-battles job/media-restore | tail -5
```

Clean up:

```sh
kubectl delete cluster db-restore -n aux-battles
kubectl delete job media-restore -n aux-battles
kubectl delete pvc media-drill -n aux-battles
```

### Server names

Each database writes its backups to its own folder in the bucket, named by
`serverName` under `plugins` in `postgres.yaml`, and the plugin only starts
archiving into an empty folder. So whenever `db` is created again, whether
restored or empty, it needs the next name: `db`, then `db-2`, and so on.
Otherwise WAL archiving never starts and **DatabaseWALArchivingFailing** fires.
To start with an empty database instead of restoring, bump `serverName` and
keep `initdb`, or remove the `aux-backup-store_garage` volume.

Retention only applies to the current folder: an old one keeps its last
backups until you delete it with an S3 client, for example rclone's `purge`
on `aux-backups/db`. A restore to a moment before the first backup in the
current folder must come from the previous one.

### Recover after losing the cluster

This brings back the database and the songs when the cluster is gone but the
backup store and its volume are not.

1. In `deploy/k8s/database/postgres.yaml`, replace `bootstrap` with a recovery
   from the current server name, and set `serverName` under `plugins` to the
   next one. `database` and `owner` must stay `aux`, or the app connects to a
   new, empty database. For the first recovery:

   ```yaml
     plugins:
       - name: barman-cloud.cloudnative-pg.io
         isWALArchiver: true
         parameters:
           barmanObjectName: aux-backups
           serverName: db-2
     bootstrap:
       recovery:
         source: backup
         database: aux
         owner: aux
     externalClusters:
       - name: backup
         plugin:
           name: barman-cloud.cloudnative-pg.io
           parameters:
             barmanObjectName: aux-backups
             serverName: db
   ```

   To restore to an earlier moment instead of the latest, for example before
   a bad change, add `recoveryTarget: {targetTime: "2026-11-30 12:00:00+00"}`
   under `recovery`. Set `serverName` in `restore/db-drill.yaml` to the new
   name too. Commit and merge.

2. Rebuild the cluster as in [Set up](../operations/01_kubernetes.md#set-up), skipping the
   backup store's secrets. Argo CD creates `db` from the backup, then deploys
   the app.

3. Check that the app uses the restored database, then restore the songs:

   ```sh
   kubectl get secret db-app -n aux-battles -o jsonpath='{.data.dbname}' | base64 -d; echo
   kubectl apply -f deploy/k8s/restore/media.yaml
   kubectl wait job/media-restore -n aux-battles --for=condition=Complete --timeout=10m
   kubectl delete job media-restore -n aux-battles
   ```

   The first command prints `aux`. Sign in with an existing account and play a
   song.

Leave the `recovery` bootstrap in Git: it only applies when the cluster is
created, and the next recovery replaces it anyway.

### Roll back the database

To return a running database to an earlier moment, for example before a bad
change:

1. Pause sync on `root`, `database` and `aux-battles`, stop the app so nothing
   writes after the target time, then delete the cluster:

   ```sh
   for app in root database aux-battles; do
     kubectl patch app "$app" -n argocd --type merge -p '{"spec":{"syncPolicy":{"automated":null}}}'
   done
   kubectl scale deploy/api deploy/worker -n aux-battles --replicas=0
   kubectl delete cluster db -n aux-battles
   ```

   Everything up to this point is already archived, so the current state can
   still be restored later from the same folder.

2. Commit and merge the change from step 1 of the recovery above, with a
   `targetTime`.
3. Resume with `kubectl apply -f deploy/k8s/argocd/root.yaml`. Argo CD creates
   `db` from the backup and starts the app again, which then uses the new
   database password. Check it as in step 3 of the recovery.

The songs stay as they are.
