# Linear

The backlog lives in the [Aux Battles](https://linear.app/kericchhh/project/aux-battles-0e64e9ce1f04)
project, team `KER`, reached through the `linear` MCP server. Linear is where
the user reads progress; the work file is where agents read detail.

- Search with `list_issues` before creating an issue.
- Write a new issue as a spec, following Matt Pocock's `to-spec` skill, and
  split a spec into seam sub-issues following `to-tickets`. Both run only
  when the user types them, so read their `SKILL.md` in the
  `mattpocock-skills` plugin and follow its template. This file is the issue
  tracker those skills ask for; Linear has no triage labels here.
- Name branches and commits after the key: `feat/ker-12-short-name`,
  `fix(api): ... (KER-12)`.
- A feature issue links its work file. Its seams are sub-issues, with native
  blocking relations between them.
- A feature issue moves from Backlog to In Progress when work starts, and to
  Done after the user validates it. A seam sub-issue moves to Done when the
  lead accepts it.
- Comment on the feature issue at milestones only: brief approved, review
  verdict, ready for validation.
- File every follow-up as an issue instead of a to-do list in the docs.
