# Frontend rework

Status and handoff notes for the `web/` redesign on `feat/frontend-rework`.
The look is defined in [DESIGN.md](../../DESIGN.md); the reasons for the
bigger choices are in [decisions.md](../decisions.md). Update this file when
a slice changes state.

## Slices

| Slice | Screens | State |
| --- | --- | --- |
| 1 | Foundation: tokens, app bar, menu, dialogs | Done, `bef5649` |
| 2 | Sign-in and register with the 3D desk | Done, `075dc7c` |
| 3 | Home, plus the whole-frontend de-duplication and the strict `pnpm check` gate | Done, `c2f3225` |
| 4a | Battle structure: header, game bar, round desk, guess bar, results, error and not-found pages | Done, `ff831b8` |
| 4b | Battle motion moments and Motion wiring | Done, `7483905` |
| G | Guardrails: source checks, import boundaries, golangci-lint, title fuzzing, commit and agent hooks | Done, `f3d3e7f` |
| 5 | Songs, upload, admin | Done, `e9d08d2` |
| 6 | Polish: impeccable fixes (game bar, results, flat LEDs), then unslop and a branch-wide simplification review | Done, `438f3e8`…`ac6c811` |

Slice 6: an impeccable pass (critique, audit, fixes), then an unslop pass in
polish mode with DESIGN.md as the direction, a branch-wide simplification
review and one pull request. Slices are approved one at a time.

## Known issues and follow-ups

Tracked in the [Aux Battles](https://linear.app/kericchhh/project/aux-battles-0e64e9ce1f04)
project in Linear.

## Constraints that shaped the work

- Accessibility and 60 fps are hard constraints; no pixel text.
- The desk stays matte and calm: emissives below the bloom threshold, no
  glints or flashing. Both were rejected twice.
- Copy is plain sentence case, with personality only in game moments.
