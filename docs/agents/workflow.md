# Agent workflow

A feature runs with four roles. The **lead** talks to the user and
orchestrates. The **tester** and the **implementer** build it red to green,
one seam at a time. The **reviewer** grades the result cold. On a small task
with one seam the lead may build it alone; the reviewer is always separate.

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
4. Before review, moves lasting choices to `docs/decisions.md`, gotchas to
   `docs/agent-notes.md` and follow-ups to Linear.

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

The reviewer is a grader. A fresh Claude reviewer is required; a reviewer on
another model is optional. It gets the brief and the seams from the work file
and the diff without the work file (`git diff <base> -- . ':!docs/work'`), so
the authors' reasoning stays out of the verdict.

1. Restates the intent in one sentence.
2. Runs the gate and quotes its result. A failing gate is a blocker.
3. Answers every lens, reporting each suspected flaw with a location, an
   impact and whether it was proven, including flaws no test exposed:

   | Lens | Asks |
   | --- | --- |
   | Skeptic | Which inputs, states or orderings break it? Which errors are swallowed? What is claimed but unproven? Auth, database and media lifecycle. |
   | Architect | Does it reuse what the graph shows? Is anything duplicated? Are package boundaries and one-job functions kept? |
   | Minimalist | What can be deleted without losing the intent? Which abstraction has one caller? Which test repeats another? |

4. A missing or empty review is reported as missing.

The lead then accepts or rejects each finding with a reason, and shows both to
the user.

## Proof

- A bug fix is proven by a pair: red on the base commit, green on the branch.
  Green on both means the test misses the bug.
- Assert on observable outcomes: HTTP status and body, rows, files, log
  lines. A run's wording never decides a verdict.
- A check that cannot run here (no key, no platform) is reported as
  unverifiable, naming what is missing.

## When the branch merges

The lead deletes the work file once everything still true in it lives in
`docs/decisions.md`, `docs/agent-notes.md` or Linear. Git history keeps the
rest.
