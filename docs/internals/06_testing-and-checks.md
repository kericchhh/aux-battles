# Testing and checks

Two gates decide whether a change is done, and CI runs the same commands:
`scripts/check-go` for Go and `pnpm check` in `web/` for the client. A rule
that agents kept being reminded of becomes a check, so it fails the build
instead of relying on review.

## What earns a test

Keep the smallest test that fails when the behaviour breaks. A new test must
catch a regression the types, the linters and the existing tests miss, on a
path users hit or in a high-consequence area: auth, scoring, data
loss, the job queue, migrations. Fold a new case into an existing table
instead of adding a test, and leave out checks that another test already
makes. Reviewers flag test bloat under the minimalist lens.

## Rewrites keep their outputs

A rewrite may change everything inside a function as long as the same input
gives the same output: HTTP status and body, database rows, media files and
log lines. Pin that output with a test that passes on the old code, and keep
that test unedited until the rewrite passes it. Concurrency is part of the
output, and timing-based tests rarely overlap the racing requests, so pin a
race by holding the lock in the test, as the locking integration test does.

## The Go gate

`scripts/check-go` runs formatting, tidy modules, generated SQL, build, vet,
golangci-lint, dead code, known vulnerabilities, the race-detector tests and
a short fuzz run. Every failure ends with a `Fix:` line, because agents act on
the last line they read.

- Its result doesn't depend on git history or on what is installed. Go tools
  are pinned in `tools/go.mod` and run with `go tool -modfile=tools/go.mod`,
  so the app's `go.mod` doesn't carry the linters' dependencies.
- Two steps can turn red without a code change, on purpose: `govulncheck`
  reads the live vulnerability database, and the fuzz run explores random
  inputs.
- golangci-lint checks the whole repository. Linting only lines changed since
  `origin/main` hid existing debt and made the result depend on the merge
  base.
- No function is exempt from the size and complexity limits. The allowance
  list at the end of `.golangci.yml` is empty and only shrinks.
- Test files are exempt from the complexity limits, `gosec` and `noctx`:
  table and integration tests read better as one flow, and `httptest`
  requests need no context.
- `gosec` G204 and G702 are off because the worker and the upload probe run
  FFmpeg by design. G124 and G109 are excluded only in the two files where
  they are false positives.
- The gate fails when the test database variables are unset, so integration
  tests can't pass by skipping.

## The frontend gate

`pnpm check` runs typecheck, strict oxlint (suspicious and perf rules as
errors; at most 250 lines per file, 50 per function, complexity 10, depth 3,
4 parameters; no nested ternaries or non-null assertions), Prettier, jscpd
with a zero-clone threshold, knip for unused code, tests with axe checks, and
the build. Every reviewer runs it before reading the diff.

- knip 6 is used because knip 5 needs the TypeScript JS API, which
  TypeScript 7 removed.
- `web/.oxlintrc.json` exempts the 3D desk scene from the size,
  complexity and parameter limits until it is split (KER-8), and gives
  test files their own size limits.

## Convention checks

- `internal/conventions` rejects Go comments other than `//go:` directives,
  caps source files at 350 non-blank lines and test files at 400, resolves
  every relative link in the docs, and requires the Brief, Seams and Handoff
  log sections in every work file.
- `web/scripts/check-source.ts` rejects comments, raw colours in TypeScript
  outside the 3D desk scene, and more than five classes in a `className`.
- oxlint `no-restricted-imports` keeps shared code off features and routes,
  and features off routes and each other. `depguard` does the same for the Go
  packages; see the [architecture](01_architecture.md).
- `scripts/git-hooks/commit-msg`, also run in CI, requires a one-line
  conventional subject with no body or co-author line.
- `.claude/hooks/guard.sh` stops agents reading `.env` files, touching the
  developer's database or staging `web/.impeccable`.

## End-to-end and visual checks

`web/e2e/smoke.spec.ts` covers register, host, join and the lineup screen
against a real API and a disposable database. Visual checks stay manual, at
375px and 1280px, because the 3D desk can't be judged headless. Every other
claim about the running app is proven with the `verify` skill
(`.claude/skills/verify/SKILL.md`): a disposable stack, a feature map, and a
verified, failed or unverifiable verdict.
