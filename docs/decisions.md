# Decisions

Project decisions and the reasons behind them, newest first. Design decisions
(colors, type, motion, the 3D desk) live in the Decisions Log in
[DESIGN.md](../DESIGN.md). Add an entry when a choice would otherwise be
re-argued or undone by the next person or agent.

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
TypeScript JS API, which TypeScript 7 removed. Exceptions: the 3D desk scene
is exempt from the size limits until it is split (tracked in
[work/frontend-rework.md](work/frontend-rework.md)), and jscpd skips
`alert-dialog.tsx`, whose wrapper mirrors `dialog.tsx` over a different Radix
primitive. knip ignores the `motion` dependency, which stays installed
until its first component (see the DESIGN.md Decisions Log).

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
(`motion/react`) is the only animation library, wired in with its first
component (see the 2026-12-08 row in the DESIGN.md Decisions Log), and three.js is
lazy-loaded for the sign-in and register desk only. Status is in
[work/frontend-rework.md](work/frontend-rework.md).
