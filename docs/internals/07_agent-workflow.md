# Agent workflow

Any provider can fill any role.

| Role | Model and effort |
| --- | --- |
| Lead | The agent the user starts the thread with, or the one that picks the thread up from Linear. Astra or Opus at medium effort |
| Tester | A model at high effort, to find edge cases and design regression tests |
| Implementer | Opus, Astra or a comparable coding model at medium effort |
| Reviewer | A fresh agent independent of the authors |

The lead talks to the user and coordinates the tester and implementer one
seam at a time. For a small task with one seam, the lead may write both
tests and implementation. Review stays independent.

## The work file

`docs/work/<KER-n>.md`, committed on the feature branch. The lead, the tester
and the implementer read it before their first action and append to it before
they hand back. Agents pass its path to each other, not its contents. Log
entries are true when written; check branch and issue state before acting on
one.

```markdown
# KER-n: <title>

Linear: <issue url>. Branch: `<branch>`.

## Brief

Intent, approved behaviour, out of scope, and any number the work must hit
(a latency, a line count), fixed before anyone measures. Written by the lead,
approved by the user.

## Seams

| Seam | Linear | Contract | State |
| --- | --- | --- | --- |
| 1 | KER-n1 | What the test pins: names, roles, request and response shape | red / green / accepted |

## Handoff log

### <date time> <role>, seam <n>
- Changed: files.
- Proof: the command, and its trimmed red or green output.
- For the next agent: names, shapes or traps the other side must know.
- Open: questions for the lead.
```

A **seam** is one tracer bullet: a thin path through every layer it touches
that can be proven on its own. Work any seam whose blockers are accepted.

## Roles

**Lead**
1. Writes the brief and the seams with the user, and creates the Linear
   sub-issues.
2. Starts the tester and the implementer once each and continues them seam by
   seam. A message names the seam and points at the work file.
3. When the tester hands back, records `sha256sum` of the seam's test files.
   Accepts the seam when the gate exits 0 and the hashes still match.
4. Before review, writes lasting choices into the area doc they belong to,
   gotchas into `docs/agent-notes.md` and follow-ups into Linear.

**Tester**
1. Writes the tests for one seam and nothing else.
2. Proves each one goes red for the missing behaviour. A test that is green
   on arrival is proven by a mutation that turns it red, then reverted.
3. Fills in the seam's contract and appends a log entry naming the test files.

**Implementer**
1. Makes the seam green with the tests as written. A test that looks wrong
   goes in the log as an open question, and the implementer stops there.
2. Runs the gate and appends a log entry. Tester and implementer may message
   each other about the contract; the outcome goes in the log.

## Reviewer

Give one independent reviewer the brief and seams from the work file and
the diff without the work file (`git diff <base> -- . ':!docs/work'`).
Keep the handoff log private so the reviewer judges the change on its merits.

The reviewer follows these steps.

1. Restate the intent in one sentence.
2. Run the gate and quote its result. A failing gate is a blocker.
3. Check edge cases, operation ordering, swallowed errors and unsupported
   claims. Trace changes to auth, database state and media lifecycles.
4. Use the graph to check reuse and package boundaries. Check that functions
   have one job and terms match the [glossary](00_glossary.md). Flag
   unnecessary abstractions, duplicate code and redundant tests.
5. For a `web/` diff, apply the [frontend review checks](05_frontend.md).
6. Report each suspected flaw with its location, impact and whether it was
   proven, including flaws the tests missed.

The lead reports a missing or empty review as missing.

The lead then accepts or rejects each finding with a reason, and shows both to
the user.

## Proof

- A bug fix is proven by a pair: red on the base commit, green on the branch.
  Green on both means the test misses the bug.
- Assert on observable outcomes: HTTP status and body, rows, files, log
  lines. A run's wording never decides a verdict.
- A check that cannot run here (no key, no platform) is reported as
  unverifiable, naming what is missing.

## When the issue closes

The work file stays in the repo until its Linear issue moves to Done, so the
issue's link keeps pointing at the live record. Then the lead moves anything
still true into an area doc, `docs/agent-notes.md` or Linear, deletes the
file, and repoints the issue's link at the file in the merge commit, so the
link outlives the deleted branch.

## Linear

The backlog lives in the [Aux Battles](https://linear.app/kericchhh/project/aux-battles-0e64e9ce1f04)
project, team `KER`, reached through the `linear` MCP server. Linear is where
the user reads progress; the work file is where agents read detail.

- Search with `list_issues` before creating an issue.
- Write a new issue as a spec, following Matt Pocock's `to-spec` skill, and
  split a spec into seam sub-issues following `to-tickets`. Both run only
  when the user types them, so read their `SKILL.md` in the
  `mattpocock-skills` plugin and follow its template. This section is the
  issue tracker those skills ask for; Linear has no triage labels here.
- Name branches and commits after the key: `feat/ker-12-short-name`,
  `fix(api): ... (KER-12)`.
- A feature issue links its work file while it is open. Its seams are sub-issues, with native
  blocking relations between them.
- A feature issue moves from Backlog to In Progress when work starts, and to
  Done after the user validates it. A seam sub-issue moves to Done when the
  lead accepts it.
- Comment on the feature issue at milestones only: brief approved, review
  verdict, ready for validation.
- File every follow-up as an issue instead of a to-do list in the docs.

## Why it works this way

- **The repo and Linear are the only shared memory.** Briefs kept in a
  scratchpad were lost after the frontend rework, and relaying every message
  through the lead hid each agent's notes from the others. Knowledge that
  changes how work is done goes in this repo, not in one tool's private notes.
- **graphify is the one code graph.** It builds `graphify-out/` locally from
  code only, offline, so no source leaves the machine, and git hooks keep it
  current. It is preferred over the codebase-memory MCP server so agents get
  one answer, not two; disable that server per machine with `/mcp`.
