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

- Run the app with the `verify` skill (`.claude/skills/verify/SKILL.md`) and
  `scripts/verify-stack`; it keeps the compose stack and its database out of
  the run.
- The Playwright MCP browser blocks `file://`, refuses screenshot paths
  outside the repo, and writes `.playwright-mcp/` into the repo root. Delete
  that folder afterwards.
- Each `browser_run_code_unsafe` call starts a fresh scope, so globals don't
  survive between calls. Reach another player's page through
  `page.context().browser().contexts()`.
- Rolling numbers keep every digit in the DOM, so `textContent` reads
  `7501234...` for 75. Read numbers from rows, the API or the accessibility
  snapshot.
- Headless Chromium renders WebGL on SwiftShader at about 400 ms per frame,
  so the desk's frame rate can't be judged there. CSS animations measure
  correctly.
- Full-page screenshots wrap past about 8192 px; capture one screen at a time.
- Wait about 300 ms after a key press before measuring focus styles; the skip
  link and outline colors transition.
- Stopping a background server with `pkill -f` on its own command pattern
  also kills the calling shell. Stop a process group by the PID you captured,
  as `scripts/verify-stack down` does.
