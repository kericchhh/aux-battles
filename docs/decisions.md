# Decisions

Project decisions and the reasons behind them, newest first. Design decisions
(colors, type, motion, the 3D desk) live in the Decisions Log in
[DESIGN.md](../DESIGN.md). Add an entry when a choice would otherwise be
re-argued or undone by the next person or agent.

## 2026-12-10: Agents share state through a work file

Agents working on one feature share a committed work file,
`docs/work/<KER-n>.md`, plus the Linear issue, as described in
[agents/workflow.md](agents/workflow.md). Briefs kept in a scratchpad were
lost after the frontend rework, and relaying every message through the lead
hid each agent's notes from the others. The reviewer is treated as a grader,
kept apart from the authors' reasoning, because a grader that reads the
author's case tends to agree with it. A Claude reviewer is required: on the
KER-24 review, three Gemini reviewers found nothing of substance that one
Claude reviewer missed. Gate failures print the command or change that fixes
them, because agents act on the last line they read.

## 2026-12-10: One deterministic Go gate

`scripts/check-go` is the backend gate, and CI runs the same script. Its
result doesn't depend on git history or what happens to be installed. Two
steps can still turn red without a code change, on purpose: `govulncheck`
reads the live vulnerability database, and the fuzz run explores random
inputs.

- Go tools are pinned in a separate `tools/go.mod` and run with
  `go tool -modfile=tools/go.mod`, so the app's `go.mod` doesn't carry the
  linters' dependencies.
- golangci-lint checks the whole repository. Linting only lines changed since
  `origin/main` hid the existing debt and made the result depend on the merge
  base.
- The functions that were already too large or complex are listed by name at
  the end of `.golangci.yml`. The list only shrinks (KER-3); any new function
  must meet the limits.
- Test files are exempt from the complexity limits, `gosec` and `noctx`.
  Table and integration tests read better as one flow, and `httptest`
  requests don't need a context.
- `gosec` G204 and G702 are off because the worker and upload probe run FFmpeg
  by design. G124 and G109 are excluded only in the two files where they are
  false positives.
- The gate fails when the test database variables are unset, so integration
  tests can't pass by skipping.

## 2026-12-09: Conventions are checks, not reminders

Rules that agents kept being reminded of now fail a check:

- `web/scripts/check-source.ts` (in `pnpm check`) rejects comments, raw
  colours in TypeScript outside the 3D desk scene, and more than 5 classes
  in a `className`.
- `internal/conventions` rejects Go comments other than `//go:` directives.
- oxlint `no-restricted-imports` keeps shared code off features and routes,
  and features off routes and each other.
- `.golangci.yml` adds golangci-lint with size, complexity and `depguard`
  package-boundary limits, reported only on lines changed since
  `origin/main`. Size and complexity are reported on the `func` line, so new
  functions and changed signatures are checked, but edits inside an existing
  function are not. The existing debt is a to-do list in
  work/frontend-rework.md, not something the lint forces down.
- `FuzzMatchesTitle` checks title-matching properties; CI fuzzes it for 30 s.
- `scripts/git-hooks/commit-msg`, also run in CI, requires a one-line
  conventional subject with no body or co-author line.
- `.claude/hooks/guard.sh` stops agents reading `.env` files, touching the
  developer's database or staging `web/.impeccable`.

## 2026-12-08: Reduced motion skips the count-in

With `prefers-reduced-motion: reduce` the round-start count-in does not run at
all and the first stem's audio starts at once, so nothing waits on a timer.

## 2026-12-08: Motion for the feedback exit only, CSS for the rest

Battle moments are CSS animations in `web/src/styles/moments.css`, using only
transform and opacity and the existing easing tokens. Motion is wired in
`main.tsx` with `LazyMotion` (features load from `lib/motion-features.ts` in
their own chunk) and `MotionConfig reducedMotion="user"`, and is used only
where CSS falls short: the feedback word's exit, which needs `AnimatePresence`.

## 2026-12-08: One strict frontend gate for CI and reviewers

`pnpm check` in `web/` runs typecheck, strict oxlint (suspicious and perf rules
as errors; at most 250 lines per file, 50 per function, complexity 10, depth 3,
4 parameters; no nested ternaries or non-null assertions), Prettier, jscpd with
a zero-clone threshold, knip for unused code, tests and the build. CI runs the
same command, and every reviewer runs it before reading the diff. Repeated
"no duplicates" and "one job per function" corrections now fail the build
instead of relying on review. knip 6 is used because knip 5 needs the
TypeScript JS API, which TypeScript 7 removed. The one exception: the 3D desk scene
is exempt from the size limits until it is split (tracked in
[work/frontend-rework.md](work/frontend-rework.md)).

## 2026-12-08: Shared context lives in the repo

The codebase is the memory every agent and person shares. Knowledge that
affects how work is done goes into this folder, [AGENTS.md](../AGENTS.md) or
[DESIGN.md](../DESIGN.md), not into one tool's private notes. When a
correction repeats, move it to the strongest layer that can catch it: the
architecture, then a type, test or lint rule, then a rule in AGENTS.md.

## 2026-12-08: graphify for code navigation

[graphify](https://github.com/Graphify-Labs/graphify) builds a local code
graph in `graphify-out/`, which is gitignored and rebuilt by git hooks.
Extraction is code-only and offline, so no source leaves the machine. It is
the preferred graph over the codebase-memory MCP server, so agents get one
answer, not two; disable that server per machine with `/mcp`.

## 2026-12-07: API types are generated from Go

`TestAPITypesAreCurrent` in `internal/server` writes
`web/src/api/types.gen.ts` with `internal/tsgen` and fails when it drifts.
A small custom generator was chosen over tygo because tygo makes nil pointers
optional instead of `| null`. Status values are typed in
`internal/battle/values.go` so they become literal unions.

## 2026-12-07: zod/mini for form validation

Moving from `zod` to `zod/mini` cut it from 76 kB to 17.5 kB of the bundle.
The large shared `button` chunk is react-router plus `cn`, shared vendor code,
so it stays as is.

## 2026-12-07: One Playwright smoke test, no visual regression in CI

`web/e2e/smoke.spec.ts` covers register, host, join and the lineup screen
against a real API and a disposable database. Visual checks stay manual, at
375 px and 1280 px, because the 3D desk can't be judged headless.

## 2026-12-04: Frontend rework scope

Every existing screen is redesigned in slices on `feat/frontend-rework`, with
layout and UX changes allowed and routes and API unchanged. Motion
(`motion/react`) is the only animation library, and three.js is
lazy-loaded for the sign-in and register desk only. Status is in
[work/frontend-rework.md](work/frontend-rework.md).
