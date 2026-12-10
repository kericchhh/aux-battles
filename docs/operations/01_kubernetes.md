# Kubernetes

The app runs on a local [k3d](https://k3d.io) cluster. Argo CD deploys it from
`main`, together with the monitoring stack, so after the one-time setup below a
merged pull request is a deploy.

| Path | Contents |
| --- | --- |
| [`deploy/k8s/k3d.yaml`](../../deploy/k8s/k3d.yaml) | Cluster config: one node, Traefik's Gateway on `localhost:8088` |
| [`deploy/k8s/traefik-config.yaml`](../../deploy/k8s/traefik-config.yaml) | Switches on Traefik's Gateway API support; k3d copies it into new clusters |
| [`deploy/k8s/database/`](../../deploy/k8s/database) | Namespace, the CloudNativePG `Cluster`, its `PodMonitor`, backup store, daily backup and backup alerts |
| [`deploy/k8s/restore/`](../../deploy/k8s/restore) | Manifests for the [restore drill and recovery](../runbooks/backup-restore.md#on-kubernetes), applied by hand |
| [`deploy/backup-store/`](../../deploy/backup-store) | [Garage](https://garagehq.deuxfleurs.fr), the S3 backup store, run with Docker Compose outside the cluster |
| [`deploy/k8s/chart/aux-battles/`](../../deploy/k8s/chart/aux-battles) | Helm chart for the API, worker, web client, migrations, the `HTTPRoute` and the song backup |
| [`deploy/k8s/argocd/root.yaml`](../../deploy/k8s/argocd/root.yaml) | Root Application that deploys everything in `apps/` |
| [`deploy/k8s/argocd/apps/`](../../deploy/k8s/argocd/apps) | Applications for the app, the CloudNativePG operator, backup plugin and database, cert-manager, kube-prometheus-stack, the Grafana dashboard, Sealed Secrets and the sealed Secrets |
| [`deploy/k8s/secrets/`](../../deploy/k8s/secrets) | `SealedSecret`s for Grafana's admin login, the Telegram bot and the backup store's access key |

PostgreSQL stays outside the chart because the migrate hook runs before any
chart resource exists, so the database must already be there. On a new
cluster, the migrate Job waits for the database's `db-app` Secret and Argo CD
retries until PostgreSQL is ready. Argo CD never prunes or deletes the
namespace or the `Cluster`, so neither removing them from Git nor deleting the
`database` Application deletes the data. Deleting the Application does remove
the `PodMonitor`, so the database metrics stop and `DatabaseDown` fires.

On a cluster where CloudNativePG was first installed with Helm, Argo CD adopts
the operator but the old Helm release record stays. Once `cnpg` is `Synced`,
delete the record so a later `helm uninstall cnpg` cannot remove the operator:

```sh
kubectl delete secret -n cnpg-system -l owner=helm,name=cnpg
```

## Set up

You need Docker, `kubectl`, Helm, k3d and
[`kubeseal`](https://github.com/bitnami/sealed-secrets#kubeseal). The commands
use bash.

1. Create the cluster:

   ```sh
   k3d cluster create --config deploy/k8s/k3d.yaml --wait
   ```

   k3s's Traefik then creates the `traefik-gateway` Gateway in `kube-system`,
   and the chart's `HTTPRoute` attaches to it. A cluster created before
   `traefik-config.yaml` existed needs it applied once:

   ```sh
   kubectl apply -f deploy/k8s/traefik-config.yaml
   ```

2. Start the backup store. Backups live outside the cluster, so they survive
   deleting it. The first time, generate its secrets; keep a copy of the file
   with your sealing key backup. The command does nothing if the file
   exists, because new secrets would no longer match the sealed `backup-s3`:

   ```sh
   [ -e deploy/backup-store/.env ] || (umask 077; printf 'GARAGE_RPC_SECRET=%s\nGARAGE_DEFAULT_ACCESS_KEY=GK%s\nGARAGE_DEFAULT_SECRET_KEY=%s\n' \
     "$(openssl rand -hex 32)" "$(openssl rand -hex 12)" "$(openssl rand -hex 32)" > deploy/backup-store/.env)
   docker compose -f deploy/backup-store/compose.yaml up -d --wait
   ```

   Garage creates the `aux-backups` bucket and the access key on start and
   keeps its data in the `aux-backup-store_garage` volume. It listens only on
   Docker's bridge address `172.17.0.1:3900`, which pods can reach but other
   machines cannot. If `ip -4 addr show docker0` shows another address, change
   it in `compose.yaml`, `database/objectstore.yaml`, the chart's
   `mediaBackup.endpoint` and `restore/media.yaml`.

3. Install Argo CD:

   ```sh
   helm repo add argo https://argoproj.github.io/argo-helm
   helm install argocd argo/argo-cd --version 10.11.7 -n argocd --create-namespace --wait
   ```

4. If you are rebuilding this project's own cluster, restore the sealing key
   from your backup (see [Secrets](#secrets)) so the controller can decrypt
   the files in `deploy/k8s/secrets/`:

   ```sh
   kubectl apply -f ~/sealed-secrets-key.yaml
   ```

   On a fork, skip the restore. Instead, point every `repoURL` that names this
   repository at your fork (`grep -rn aux-battles.git deploy/k8s/argocd`),
   commit and push, so Argo CD follows your fork from the start.

5. Hand over to Argo CD. This is the last manual apply:

   ```sh
   kubectl apply -f deploy/k8s/argocd/root.yaml
   kubectl get applications -n argocd
   ```

   Argo CD installs the CloudNativePG operator and its backup plugin, creates
   the database, whose connection string the operator stores in the `db-app`
   Secret, and then deploys the app. After a few minutes `root`, `cnpg`,
   `cert-manager`, `barman-cloud`, `database`, `aux-battles`, `monitoring`,
   `dashboards`, `sealed-secrets` and `secrets` are all `Synced` and
   `Healthy`, and the game is at <http://localhost:8088>. On a fork,
   `secrets` and `monitoring` only get there, and backups only start, after
   step 6.

6. On a fork, the committed `SealedSecret`s were encrypted for this project's
   cluster, so your controller cannot decrypt them: Grafana and Alertmanager
   wait for their Secrets and backups fail. Once `sealed-secrets` is `Healthy`,
   seal your own values. Grafana's admin password is random; the Telegram
   values are the same as `TELEGRAM_BOT_TOKEN` and `TELEGRAM_CHAT_ID` in
   `.env` (see [Telegram setup](02_observability.md#telegram-notifications)):

   ```sh
   kubectl create secret generic grafana-admin -n monitoring --dry-run=client -o yaml \
     --from-literal=admin-user=admin --from-literal=admin-password="$(openssl rand -base64 24)" \
     | kubeseal -o yaml > deploy/k8s/secrets/grafana-admin.yaml
   read -rsp 'Bot token: ' TG_TOKEN; echo; read -rsp 'Chat ID: ' TG_CHAT; echo
   kubectl create secret generic alertmanager-telegram -n monitoring --dry-run=client -o yaml \
     --from-file=bot-token=<(printf %s "$TG_TOKEN") --from-file=chat-id=<(printf %s "$TG_CHAT") \
     | kubeseal -o yaml > deploy/k8s/secrets/alertmanager-telegram.yaml
   unset TG_TOKEN TG_CHAT
   kubectl create secret generic backup-s3 -n aux-battles --dry-run=client -o yaml \
     --from-env-file=<(sed -n 's/^GARAGE_DEFAULT_ACCESS_KEY=/ACCESS_KEY_ID=/p; s/^GARAGE_DEFAULT_SECRET_KEY=/ACCESS_SECRET_KEY=/p' deploy/backup-store/.env) \
     | kubeseal -o yaml > deploy/k8s/secrets/backup-s3.yaml
   ```

   `--dry-run=client` only prints the plain Secret into the pipe; it never
   reaches the cluster. Commit the three files and push. Argo CD applies them
   and the controller creates the Secrets. Then back up your key as described
   in [Secrets](#secrets).

To upload songs, an account needs the admin role:

```sh
kubectl exec -n aux-battles db-1 -c postgres -- psql -d aux -c "UPDATE users SET role = 'ADMIN' WHERE lower(username) = lower('USERNAME')"
```

## Open the dashboards

| Tool | Command | Address | Login |
| --- | --- | --- | --- |
| Argo CD | `kubectl port-forward -n argocd svc/argocd-server 8443:443` | <https://localhost:8443> | `admin`, password in Secret `argocd-initial-admin-secret` |
| Grafana | `kubectl port-forward -n monitoring svc/monitoring-grafana 3000:80` | <http://localhost:3000> | `admin`, password in Secret `grafana-admin` |
| Prometheus | `kubectl port-forward -n monitoring svc/monitoring-kube-prometheus-prometheus 9090:9090` | <http://localhost:9090> | none |
| Alertmanager | `kubectl port-forward -n monitoring svc/monitoring-kube-prometheus-alertmanager 9093:9093` | <http://localhost:9093> | none |

Read a password without it landing in your shell history:

```sh
kubectl get secret grafana-admin -n monitoring -o jsonpath='{.data.admin-password}' | base64 -d; echo
```

## Deploy

Merge to `main`. Argo CD checks Git every three minutes; **Refresh** in its UI
checks at once.

To release a new app version, first tag it as in the
[deploy runbook](../runbooks/deploy.md#release) and wait for CI to publish the
images. Then change `appVersion` and bump `version` in
[`Chart.yaml`](../../deploy/k8s/chart/aux-battles/Chart.yaml). The same rule
applies as there: migrations only add, so going back to an older
`appVersion` still works.

Do not use `helm upgrade` or `kubectl edit` on the app: self-heal reverts any
change that is not in Git. Only `root.yaml`, the sealing key backup and the
Argo CD install are applied by hand, plus `traefik-config.yaml` on a cluster
older than that file.

## Secrets

Grafana's admin login and the Telegram bot token are in Git as
[Sealed Secrets](https://github.com/bitnami/sealed-secrets). `kubeseal`
encrypts a Secret with the controller's public key, and only the controller's
private key in the cluster can decrypt it. Each file is bound to its name and
namespace, so it cannot be reused under another one.

The controller keeps one key (key renewal is off in
[`sealed-secrets.yaml`](../../deploy/k8s/argocd/apps/sealed-secrets.yaml)), so
back it up once after setup and keep the file out of Git, for example in a
password manager. Without it, a rebuilt cluster cannot decrypt the committed
files and they have to be sealed again:

```sh
(umask 077; kubectl get secret -n kube-system -l sealedsecrets.bitnami.com/sealed-secrets-key -o yaml > ~/sealed-secrets-key.yaml)
```

Deleting a file from `deploy/k8s/secrets/` also deletes its Secret: Argo CD
prunes the `SealedSecret` and Kubernetes removes the Secret it owns.

To change a value, seal a new file over the old one with the commands from
[step 6](#set-up) and merge it. The controller updates the Secret; restart the
pod that reads it if it only reads it at startup, for example
`kubectl rollout restart -n monitoring deploy/monitoring-grafana`.

## Alerts

Prometheus evaluates the stack's community rules, four app rules from the
chart and two backup rules from `deploy/k8s/database/`, and Alertmanager
sends firing and resolved alerts to Telegram:

| Alert | Fires when |
| --- | --- |
| `WorkerDown` | No worker has been scrapeable for 2 minutes, including when none exists |
| `DatabaseDown` | PostgreSQL has been down or unscrapeable for 2 minutes; see the [runbook](../runbooks/database-unavailable.md#on-kubernetes) |
| `DatabaseBackupTooOld` | The newest database backup is more than 26 hours old |
| `DatabaseWALArchivingFailing` | WAL has been waiting to be archived to the backup store for 10 minutes |
| `MediaBackupTooOld` | The song files have not been backed up for more than 3 hours |
| `SongProcessingFailing` | More than 3 processing attempts failed in 30 minutes; one bad upload makes 3 |

The backup alerts link to the [backup runbook](../runbooks/backup-restore.md#on-kubernetes).

The always-firing `Watchdog` alert is routed to a `null` receiver.

## Maintenance

To change the cluster by hand, for example to test `WorkerDown` by scaling the
worker to 0, pause sync on `root` first. Otherwise it restores the
`aux-battles` Application, whose self-heal undoes the change:

```sh
kubectl patch app root -n argocd --type merge -p '{"spec":{"syncPolicy":{"automated":null}}}'
kubectl patch app aux-battles -n argocd --type merge -p '{"spec":{"syncPolicy":{"automated":{"selfHeal":false}}}}'
kubectl scale deploy/worker -n aux-battles --replicas=0
```

Resume with `kubectl apply -f deploy/k8s/argocd/root.yaml`. Root restores the
Applications from Git and self-heal brings the worker back.

## Stop and start

```sh
k3d cluster stop aux-battles
k3d cluster start aux-battles
```

Data survives a stop. After a start, the API and worker restart a few times
until PostgreSQL is ready. Prometheus and Alertmanager keep no history across
restarts.

The backup store restarts with Docker. If you stopped it, start it before
the cluster, or WAL archiving fails until it is back:

```sh
docker compose -f deploy/backup-store/compose.yaml up -d --wait
```

Deleting the cluster deletes the database, songs and the sealing key, but not
the backups. Restore the key from your backup before handing over to Argo CD,
and the data as in [recover after losing the cluster](../runbooks/backup-restore.md#recover-after-losing-the-cluster).
