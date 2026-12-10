# Agent notes

Tooling gotchas that no config file reveals. Add one when a tool surprises
you; delete it when the tool stops doing it.

## Code graph

- Install with `uv tool install "graphifyy[sql]"`. Build it with
  `GRAPHIFY_BACKEND=none graphify extract . --code-only`, then
  `graphify cluster-only . --no-label`. Refresh with `graphify update .`; the
  git hooks from `graphify hook install` do this on commit and checkout.
- Compare the commit in `graphify-out/GRAPH_REPORT.md` with
  `git rev-parse HEAD` to see whether the graph is stale.
- `callers` misses member calls such as `module.mountDeskScene(...)` but
  prints an `rg` cross-check. Some Go to TypeScript import edges are false,
  for example the Go `battle` package matching `web/src/api/battles.ts`.
- Read `graphify-out/GRAPH_REPORT.md` only for a broad architecture review.
- Keep extraction code-only. An LLM backend sends source to a provider.

## Checks and hooks

- Run golangci-lint with `go tool -modfile=tools/go.mod golangci-lint run ./...`.
  Releases older than v2.16 can't read Go 1.27 export data and fail with
  `export data version 5 is greater than maximum supported version 2`.
- Go source can't hold comments (`internal/conventions`), so `//nolint`
  isn't available. Exclusions go in `.golangci.yml` with a path and text.
- `deadcode` without `-test` reports `internal/tsgen` as unreachable because
  only a test drives it.
- Install the commit hook once per clone with
  `ln -sf ../../scripts/git-hooks/commit-msg .git/hooks/commit-msg`. The
  graphify hooks live in the same folder, so `core.hooksPath` is not used.
- oxlint's `no-restricted-imports` patterns need `/**`: `@/features/*`
  does not match `@/features/battle/feedback`.
- The agent guard hook matches `.env` only as a path argument, so docs can
  mention it in backticks.

## Browser checks

- Leave the compose stack and its database alone. Build the API with
  `CGO_ENABLED=0 go build -o <scratch>/api ./cmd/api` and run it in the
  `ghcr.io/kericchhh/aux-battles-api:dev` image with `--entrypoint /api`,
  next to a `postgres:18` container on a private docker network, published
  on `127.0.0.1:18080` and `127.0.0.1:15432`. Pass `DATABASE_URL` and
  `MEDIA_ROOT=/media` on a scratch directory with mode 777.
- Run Vite with
  `API_URL=http://127.0.0.1:18080 pnpm exec vite --port 5180 --strictPort --host 127.0.0.1`.
- For an admin, register in the UI, then
  `UPDATE users SET role = 'ADMIN'` through `docker exec <db> psql`.
- Registration allows a burst of 3, then 1 per minute, per source IP. Behind
  the Vite proxy every browser shares 127.0.0.1, so all test users share it.
- The Playwright MCP browser blocks `file://`, refuses screenshot paths
  outside the repo, and writes `.playwright-mcp/` into the repo root. Delete
  that folder afterwards.
- Headless Chromium renders WebGL on SwiftShader at about 400 ms per frame,
  so the desk's frame rate can't be judged there. CSS animations measure
  correctly.
- Full-page screenshots wrap past about 8192 px; capture one screen at a time.
- Wait about 300 ms after a key press before measuring focus styles; the skip
  link and outline colors transition.
- Stopping a background server with `pkill -f` on its own command pattern
  also kills the calling shell. Run the cleanup in a separate call.
