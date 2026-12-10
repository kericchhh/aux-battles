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
- **Docs**: [docs/README.md](docs/README.md) indexes them. Before changing an
  area, read its doc:

  | Area | Read first |
  | --- | --- |
  | Naming anything: code, API fields, copy, docs | [00_glossary.md](docs/internals/00_glossary.md) |
  | Packages, boundaries, how state moves | [01_architecture.md](docs/internals/01_architecture.md) |
  | Routes and game rules | [02_api.md](docs/internals/02_api.md) |
  | Song processing and media | [03_worker-and-media.md](docs/internals/03_worker-and-media.md) |
  | Migrations and schema | [04_database.md](docs/internals/04_database.md) |
  | Anything in `web/` | [05_frontend.md](docs/internals/05_frontend.md), [DESIGN.md](DESIGN.md) |
  | Tests, gates and convention checks | [06_testing-and-checks.md](docs/internals/06_testing-and-checks.md) |
  | Roles, work files, review, Linear | [07_agent-workflow.md](docs/internals/07_agent-workflow.md) |

- **Every task** runs as in
  [07_agent-workflow.md](docs/internals/07_agent-workflow.md), with its work
  file at `docs/work/<KER-n>.md`. A small task may skip the tester and
  implementer.

- **Tooling gotchas**: [docs/agent-notes.md](docs/agent-notes.md).

## Ways to do damage

1. **The developer's data.** Test against disposable PostgreSQL containers
   only. The Compose stack and its `aux_battles` database belong to the
   developer, in use while you work.
2. **Secrets.** Read `.env.example`, never `.env` files, and keep secret
   values off the command line.
3. **Killing by pattern.** `pkill -f` on a command pattern also matches your
   own shell. Stop only processes you started, by the PID you captured.

## The loop

1. **Read.** The work file, the Linear issue, the area doc, and the code the
   graph points to. Keep the changes already in the worktree. Done when you
   can name the existing code you will reuse.
2. **Propose.** The behaviour, the files, and how you will prove it. Wait for
   the user's explicit approval. A file outside that boundary needs a new
   approval.
3. **Build red to green.** A failing test first, then the smallest change that
   turns it green.
4. **Touch every surface.** Say which of these the change reaches, and handle
   each: API routes and status codes, the game rules, the worker and its
   jobs, the schema and its rollback, the media store, the web client and its
   generated types, and the docs.
5. **Gate.** `scripts/check-go` for Go, `pnpm check` in `web/` for the client.
   Done when the gate exits 0. Fix a failure at its cause. Thresholds and
   exclusions change only with approval; the function allowance in
   `.golangci.yml` only shrinks.
6. **Review.** A separate reviewer, as in
   [07_agent-workflow.md](docs/internals/07_agent-workflow.md#reviewer).
7. **Hand back.** The gate output, the review verdict, and what could not
   run. The work is pending until the user validates it. Commit only when the
   user asks.

A correction the user makes twice moves into the strongest layer that can
catch it: the architecture, then a type, a test or a lint rule, then a line
here.

## Documentation

Agents can read the code, so most changes need no doc change.

- An area doc holds the area's current rules, each with its reason, and the
  traps the source doesn't reveal. Before adding a line, ask what someone
  would get wrong without it.
- When a rule changes, rewrite or remove it where it lives. The merged pull
  request is the record of what changed and when.
- Lists of fields, functions or files, and summaries of pull requests, drift;
  link to the source instead.
- A change to a feature updates its file in `.claude/skills/verify/features/`
  in the same change.
- `docs/agent-notes.md` holds tooling gotchas; `docs/runbooks/` holds what to
  do when an alert fires.
- Write and edit every Markdown doc, this file included, with the
  `writing-for-agents` skill.

## Generated files

Edit the source and regenerate the output.

| Source | Output | Command |
| --- | --- | --- |
| `db/queries/`, `db/migrations/` | `internal/dbgen/` | `go tool -modfile=tools/go.mod sqlc generate` |
| Go API response types | `web/src/api/types.gen.ts` | `go test ./internal/server -run TestAPITypesAreCurrent -update` |

## Go

Follow [Effective Go](https://go.dev/doc/effective_go),
[Go Code Review Comments](https://go.dev/wiki/CodeReviewComments) and the
[Go documentation](https://go.dev/doc/) for anything they don't cover.

## Talking to the user

When the user says a concept is new to them, explain it in plain language
with an example from this task and a link to a reliable reference.
