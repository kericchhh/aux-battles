# Agent working agreement

The repository and Linear are the only memory agents share: write lasting
context to a file here or to the Linear issue.

## Where things live

- **Code structure**: the graph in `graphify-out/`. Start every codebase
  question there: `graphify def`, `callers`, `callees`, `chain`, `importers`,
  `tests`, `outline`, `affected` for lookups, `graphify query "<question>"`
  for how a feature spans files, `graphify path` and `explain` for
  relationships. Read raw files for the lines it points to. Run
  `graphify update .` after changing code. Pass this rule on to every agent
  you start.
- **Feature state and roles**: the work file `docs/work/<KER-n>.md`, run as
  in [docs/agents/workflow.md](docs/agents/workflow.md). Every task follows
  that doc; a small one may skip the tester and implementer.
- **Backlog**: Linear, as in [docs/agents/linear.md](docs/agents/linear.md).
- **Why**: [docs/decisions.md](docs/decisions.md). Add an entry when a choice
  would otherwise be re-argued.
- **Look and motion**: [DESIGN.md](DESIGN.md).
- **Frontend rules**: [docs/frontend.md](docs/frontend.md), before changing
  anything in `web/`.
- **Tooling gotchas**: [docs/agent-notes.md](docs/agent-notes.md).

## The loop

1. **Read.** The work file, the Linear issue, and the code the graph points
   to. Keep the changes already in the worktree. Done when you can name the
   existing code you will reuse.
2. **Propose.** The behaviour, the files, and how you will prove it. Wait for
   the user's explicit approval. A file outside that boundary needs a new
   approval.
3. **Build red to green.** A failing test first, then the smallest change that
   turns it green.
4. **Gate.** `scripts/check-go` for Go, `pnpm check` in `web/` for the client.
   Done when the gate exits 0. Fix a failure at its cause. Thresholds and
   exclusions change only with approval; the function allowance in
   `.golangci.yml` only shrinks.
5. **Review.** A separate reviewer, as in
   [docs/agents/workflow.md](docs/agents/workflow.md#reviewer).
6. **Hand back.** The gate output, the review verdict, and what could not
   run. The work is pending until the user validates it. Commit only when the
   user asks.

Write and edit every Markdown doc, this file included, with the
`writing-for-agents` skill.

A correction the user makes twice moves into the strongest layer that can
catch it: the architecture, then a type, a test or a lint rule, then a line
here.

## Generated files

Edit the source and regenerate the output.

| Source | Output | Command |
| --- | --- | --- |
| `db/queries/`, `db/migrations/` | `internal/dbgen/` | `go tool -modfile=tools/go.mod sqlc generate` |
| Go API response types | `web/src/api/types.gen.ts` | `go test ./internal/server -run TestAPITypesAreCurrent -update` |

## Go

- Follow [Effective Go](https://go.dev/doc/effective_go),
  [Go Code Review Comments](https://go.dev/wiki/CodeReviewComments) and the
  [Go documentation](https://go.dev/doc/) for anything they don't cover.
- Song processing spans the API, the worker, the database and the media
  store. Trace a change through all four.

## Talking to the user

When the user says a concept is new to them, explain it in plain language
with an example from this task and a link to a reliable reference.
