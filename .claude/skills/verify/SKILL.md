---
name: verify
description: Prove a change works in the running app on a disposable stack (PostgreSQL, API, worker, web client) and report a verified, failed or unverifiable verdict. Use when a claim needs proof beyond the tests (it works in the UI, the bug is fixed, the flow still runs), for a bug-fix pair against the base commit, or for a pre-release sweep of every feature.
---

# Verify

Every run ends in one verdict, worded exactly:

- **verified**: every check passed on a deterministic observable.
- **failed: <check>**: a check saw the wrong outcome. Name it and quote the evidence.
- **unverifiable: <missing prerequisite>**: a check could not run (no Docker, no dev image, a port taken, a path the stack can't reach). It is never a pass.

Evidence is an observable a second run would reproduce: an HTTP status and body, database rows, a DOM assertion on a role and name, a screenshot. How a summary is worded never decides the verdict.

## Steps

1. **Scope.** Read the feature file for each area the change reaches, from the map below. Done when you can list the paths (success, cancel, error, empty, reload) the change can affect; those are the checks.
2. **Start.** Pick a new run directory in your scratchpad, then:

   ```sh
   scripts/verify-stack up <run-dir>
   scripts/verify-stack seed <run-dir>
   ```

   `up` builds this checkout's API and worker, runs them in the dev API image next to a throwaway `postgres:18` on a private network, migrates it and starts Vite. It prints the URLs (web `http://127.0.0.1:5180`) and records everything it creates in `<run-dir>/stack.env`. `seed` adds `verify_host` (admin) and `verify_guest`, password `verify-password-1`, and seven ready songs. Done when `seed` prints its summary. A `Fix:` line from either is a prerequisite: follow it, or report unverifiable.
3. **Drive.** Run each check with the Playwright MCP browser, `curl` against the API URL, and `scripts/verify-stack sql <run-dir> '<sql>'` for rows. Use a separate browser context per player. A change to `web/` is also checked at 375px and 1280px wide: no horizontal overflow, and a screenshot of each changed screen. Done when every check from step 1 has its evidence.
4. **Clean up.** `scripts/verify-stack down <run-dir>` and close the browser. Copy the screenshots you cite from `.playwright-mcp/` to your scratchpad, then delete that folder from the repo root. Done when `down` prints `removed`.
5. **Hand back** the verdict, the commands, and the evidence: quoted rows and responses, and screenshot paths.

## Bug fixes

Prove a fix with a pair: the same check fails on the base commit and passes on the branch. A check that passes on both misses the bug.

```sh
git worktree add --detach <scratch>/base <base-commit>
pnpm -C <scratch>/base/web install --frozen-lockfile
VERIFY_SOURCE=<scratch>/base scripts/verify-stack up <run-dir>
```

`VERIFY_SOURCE` builds and serves that checkout with this branch's script. Run the check, `down`, remove the worktree, then repeat on the branch.

## Feature map

| Area | File |
| --- | --- |
| Sign-in and registration | [sign-in.md](features/sign-in.md) |
| Home: host, join, stats, battle lists | [home.md](features/home.md) |
| Battle lobby | [lobby.md](features/lobby.md) |
| Lineups | [lineup.md](features/lineup.md) |
| Rounds and guesses | [rounds.md](features/rounds.md) |
| Results | [results.md](features/results.md) |
| Song upload and processing | [songs-and-upload.md](features/songs-and-upload.md) |
| Admin: the Songs page | [admin.md](features/admin.md) |

Split a file when one of its sections needs its own preconditions.

## Sweep

Before a release, run every file in this order, so each area starts from state the previous one made: sign-in, songs and upload, admin, home, lobby, lineup, rounds, results. [drive-battle.js](drive-battle.js) plays a whole two-round battle; pass it as `filename` to the Playwright MCP `browser_run_code_unsafe` tool.
