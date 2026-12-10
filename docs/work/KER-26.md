# KER-26: Add a verification skill with a per-feature map

Linear: https://linear.app/kericchhh/issue/KER-26/add-a-verification-skill-with-a-per-feature-map. Branch: `feat/ker-26-verify-skill`.

## Brief

Agents get one repeatable way to prove a change in the running app.

- `scripts/verify-stack up|seed|sql|down <run-dir>` starts a disposable
  stack: a `postgres:18` container on a private network, this checkout's API
  and worker binaries running in the dev API image, and Vite. The worker
  uses a fake Demucs, so uploads turn `READY` in seconds through the real
  queue. `VERIFY_SOURCE` builds another checkout for bug-fix pairs. `down`
  removes exactly what `<run-dir>/stack.env` lists.
- `.claude/skills/verify/` holds the skill (steps, fixed verdict wording,
  bug-fix pairs, sweep order), a two-player battle driver, and one feature
  file per area answering: what exists, how a user reaches it, how to drive
  it, what usually goes wrong.
- The browser-check recipe in `docs/agent-notes.md` is replaced by a pointer;
  `06_testing-and-checks.md` and AGENTS.md point at the skill.
- Approved deviation from the issue's wording: the plan proposed running the
  API on the host, but `cmd/api` hardcodes `:8080`, which clashes with the
  developer's compose stack, so the API and worker run in the dev image as
  the old recipe did, as the caller's uid, so no 777 media folder is needed.
- Also deletes the merged `docs/work/KER-29.md` (user) and the DESIGN.md
  reference to its uncommitted screenshots.
- Out of scope: visual regression in CI, load testing, replacing the e2e
  smoke test, a convention test for the map.
- Proof: one verified run of a real flow, one deliberately broken change that
  reports failed, `scripts/check-go` exits 0.

## Seams

| Seam | Linear | Contract | State |
| --- | --- | --- | --- |
| 1 | KER-26 | `drive-battle.js` on a seeded stack yields round points host 75, guest 100, then 110 and 110; a build without the streak bonus yields 100 and 100 in round 2 | green |

## Handoff log
