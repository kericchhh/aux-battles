# Architecture

Two Go binaries share one PostgreSQL database and one media directory, and
nothing else. The API (`cmd/api`) serves the web client and runs the game;
the worker (`cmd/worker`) turns uploads into clips and stems. Each can be
restarted, scaled or deployed without the other.

## Ownership

| Package | Owns |
| --- | --- |
| `internal/server` | HTTP routes, sessions and auth, request logging, and the battle event stream |
| `internal/battle` | The game rules: lobbies, lineups, rounds, guesses, scoring and endings, each in its own transaction |
| `internal/worker` | The song job queue: leases, attempts, retries, FFmpeg and Demucs, and media cleanup |
| `internal/media` | Paths and files under `MEDIA_ROOT`, shared by the API and the worker |
| `internal/live` | Turning PostgreSQL `battle_events` notifications into per-battle change signals |
| `internal/dbgen` | Generated queries; the source is `db/queries/` |
| `internal/postgres`, `internal/observability`, `internal/tsgen` | Connecting, logging, and generating the web client's API types |

## Boundaries

`depguard` in `.golangci.yml` enforces these, so a change that crosses one
fails the gate:

- `media`, `live`, `observability`, `postgres` and `tsgen` are leaf packages
  and import no other internal package.
- `battle` imports neither `server`, `worker` nor `live`. The game rules don't
  know about HTTP, so they are tested against the database directly.
- `worker` and `battle` are independent of each other.
- `server` doesn't import `worker`. The API and the worker meet only in the
  database and the media store.

## How state moves

- **The database is the source of truth.** The API changes battles in
  transactions; triggers then send a `battle_events` notification, and
  `live` passes it to each open event stream as `changed`. Clients refetch
  the battle instead of receiving state over the stream, so a missed event
  costs one refetch, not a wrong screen.
- **Song processing is a queue in the database.** An upload stores the MP3
  under `MEDIA_ROOT` and queues a job. The worker leases the job, writes the
  clip and stems, and marks the song `READY` only once every file is present.
  Details are in [worker and media](03_worker-and-media.md).
- **The web client calls the API through `/api` on the same origin**, so the
  session cookie stays `SameSite=Lax` and there is no CORS. Its API types are
  generated from the Go response types; see the [frontend](05_frontend.md).

A change to song processing touches the API, the worker, the database and the
media store. Trace it through all four.
