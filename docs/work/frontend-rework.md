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
| 4b | Battle motion moments and Motion wiring | Validated, not committed |
| 5 | Songs, upload, admin | Not started |

After slice 5: an impeccable pass (critique, audit, polish), then the antislop
core, ui, copywriting, human and layoutmobile skills, a final review and one
pull request. Slices are approved one at a time.

## Known issues for later slices

- Slice 4b: the authored motion moments (results letter-rise and counter
  roll, round reveal flip, stage sweep) and wiring Motion.
- The guess bar's Skip key needs a Go skip action (moves to the next stem,
  scores 0) in a later backend slice.
- Debt: `src/features/auth/desk-scene/**` is exempt from the size, complexity and
  parameter lint limits in `web/.oxlintrc.json`. Split `runtime.ts` (`assemble`,
  `sync`), `build.ts`, `textures.ts`, `motion.ts`, `materials.ts`, `input.ts` and
  `lighting.ts`, then remove the override.

## Open, optional follow-ups

- The enum lists in `internal/server/api_types_test.go` are written by hand.
- The e2e database guard only checks that `E2E_DATABASE_URL` is set.
- A failed admin-menu chunk shows the error page.
- The current-page underline disappears in forced-colors mode.
- DESIGN.md doesn't list `.confirm-title` or the avatar's 340 and 374 px widths.
- No tests cover the app shell.

## Constraints that shaped the work

- Accessibility and 60 fps are hard constraints; no pixel text.
- The desk stays matte and calm: emissives below the bloom threshold, no
  glints or flashing. Both were rejected twice.
- Copy is plain sentence case, with personality only in game moments.
