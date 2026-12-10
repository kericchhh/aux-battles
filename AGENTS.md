# Agent working agreement

## Shared context

The repository is the memory every agent and person shares. Read the pieces a task touches:

- Code structure: the graph in `graphify-out/` (see below).
- How things look and move: [DESIGN.md](DESIGN.md).
- Why things are the way they are: [docs/decisions.md](docs/decisions.md). Add an entry when a choice would otherwise be re-argued.
- Work in progress and handoff notes: [docs/work/](docs/work/). Update the file when its state changes.
- Backlog and bugs: the [Aux Battles](https://linear.app/kericchhh/project/aux-battles-0e64e9ce1f04) project in Linear (team `KER`, via the `linear` MCP server). Put the issue key, such as `KER-12`, in branch names and commits. Create an issue instead of writing a to-do list in docs.
- Tooling gotchas: [docs/agent-notes.md](docs/agent-notes.md).

When a correction repeats, move it to the strongest layer that can catch it: the architecture, then a type, test or lint rule, then a line in this file. Propose that change instead of relying on a reminder.

### Code graph

`graphify-out/` is gitignored and built locally from code only; install with `uv tool install "graphifyy[sql]"`, build with the commands in [docs/agent-notes.md](docs/agent-notes.md), and run `graphify hook install` to rebuild it on commit and checkout.

- Start a codebase question with the graph, and include this rule in prompts for subagents that explore code. For structural lookups use `graphify def`, `callers`, `callees`, `chain`, `importers`, `tests`, `outline` or `affected`; `callers` already cross-checks with `rg`. Use `graphify query "<question>"` for how a feature spans files, and `graphify path "<A>" "<B>"` or `graphify explain "<X>"` for relationships. Read raw files for the lines these point to.
- Read `graphify-out/GRAPH_REPORT.md` only for broad architecture review.
- After changing code, run `graphify update .` so the graph stays current.

## Before changing files

1. Inspect the relevant code, tests, and current worktree. Preserve changes already present in the worktree. Search the graph for existing code to reuse before writing new code; keep files small and each function to one job.
2. Before proposing a Go code change, consult the relevant official Go guidance. Start with [Effective Go](https://go.dev/doc/effective_go) and [Go Code Review Comments](https://go.dev/wiki/CodeReviewComments); use the [current Go documentation](https://go.dev/doc/) for features and APIs those guides do not cover.
3. Present the intended behavior, the files to be changed, and the validation plan to the user. Obtain explicit approval before creating, editing, deleting, or generating files. Obtain new approval before expanding that boundary.

## Implementing approved changes

- Keep edits within the approved boundary. If review or testing reveals another needed change, propose it and wait for approval before editing.
- For SQL or schema changes, change the source in `db/queries/` or `db/migrations/` and regenerate affected `internal/dbgen/` files with `sqlc`; treat generated Go files as outputs.
- For API response changes, regenerate `web/src/api/types.gen.ts` with `go test ./internal/server -run TestAPITypesAreCurrent -update`; treat it as an output.
- When changing song processing, trace effects across the API, worker, database, and media storage. Update tests that cover changed behavior.
- Format changed Go code with `gofmt`.
- Backend validation: `scripts/check-go` from the repository root, the same gate CI runs. It needs `TEST_DATABASE_URL` and `TEST_WORKER_DATABASE_URL` pointing at disposable, migrated databases (see [docs/development.md](docs/development.md)). Fix a failure at its cause; change `.golangci.yml` thresholds or exclusions only with approval. The function allowance at the end of `.golangci.yml` may only shrink (KER-3).

## Communication

- When the user says a concept or practice introduced in the conversation is unfamiliar, explain it in plain language, give a task-relevant example, and link to a reliable reference for further learning.

## Validation and handoff

1. Run relevant tests and checks. Use [README.md](README.md) for local and PostgreSQL integration test setup. Report commands, results, and relevant tests that were skipped or could not run.
2. Launch a separate reviewer agent to review the complete task diff against the approved scope. The reviewer first checks the diff against the existing code, using the graph, for duplication, non-optimal code, oversized files and functions that do more than one job. It then inspects correctness, idiomatic Go, error handling, authentication and authorization, database and media lifecycle, and test coverage where relevant. Report every suspected flaw with its location and likely impact, including concerns that tests did not expose. Wait for a separate reviewer agent if one is unavailable; self-review does not satisfy this step.
3. Show the final change summary, test results, and review findings to the user. Ask the user to validate the changes; treat the work as pending until they explicitly do so.

## Frontend (`web/`)

The web client is a Vite, React, TypeScript, Tailwind CSS v4 and shadcn/ui app in `web/`, managed with pnpm. The working agreement above applies to it unchanged.

- Before proposing a frontend change, consult the official [React](https://react.dev/reference/react), [Tailwind CSS](https://tailwindcss.com/docs), [shadcn/ui](https://ui.shadcn.com/docs), [TanStack Query](https://tanstack.com/query/latest/docs/framework/react/overview), [React Router](https://reactrouter.com/home), [Motion](https://motion.dev/docs/react) and [three.js](https://threejs.org/docs/) documentation.
- The client calls the API through `/api`, which the Vite dev server proxies to `http://localhost:8080` (override with `API_URL`). Keep requests same-origin; the API uses `SameSite=Lax` session cookies and no CORS.
- Server state lives in TanStack Query; do not add a global store without approval.
- Styling:
  - Read [DESIGN.md](DESIGN.md) before changing how anything in `web/` looks or moves: new or changed UI, CSS and tokens, motion, or the 3D desk. Ask before departing from it, and record each approved departure in its Decisions Log.
  - Design tokens live in `web/src/styles/theme.css`; use them, never raw hex values in components.
  - Keep `className` in JSX to short layout utilities (roughly five or fewer). Move a single element's look into a semantic class in `web/src/styles/`, with variants selected by `data-*` attributes; extract a React component for anything larger.
- Accessibility:
  - Use semantic landmarks and one `h1` per page, and keep the skip link working.
  - Every input needs a visible label, with errors linked through `aria-describedby`.
  - Everything must work from the keyboard with a visible focus ring.
  - Announce asynchronous results with live regions.
  - Text must meet WCAG AA contrast, and touch targets must be at least 44px.
  - Respect `prefers-reduced-motion`.
- Validation, from `web/`: `pnpm check`, the same gate CI runs: typecheck, strict lint (size, complexity and one-job limits), format, duplicate code (`jscpd`), unused code (`knip`), tests with axe checks, and build. Fix a failure at its cause; change the gate's thresholds or exceptions only with approval. For UI changes, also run the app against a local API and check phone and desktop widths in a browser. Never use the developer's app database for this; use a disposable PostgreSQL container.
- End-to-end: `E2E_DATABASE_URL=<disposable, migrated database> pnpm e2e` starts the API on :8080 and Vite on :5181 and runs `web/e2e/`.
- Reviewers run `pnpm check` themselves, include its output, and treat any failure as a blocker. They then review by hand for duplication and non-optimal code that the tools miss, and additionally check accessibility, responsive layout, loading, empty and error states, and adherence to DESIGN.md and the styling rules above.
