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

## Known issues for later slices

- Go size and complexity debt: golangci-lint reports only on lines changed
  since `origin/main`, which for these limits means the `func` line, so it
  won't force these down. Split them by hand when working nearby:
  `SubmitLineup`, `SubmitGuess`, `recordAttempt`, `Join`, `timeoutEnding`,
  `cleanupAttempts`, `cleanupIncoming`, `loginUser`, `battleEvents`,
  `logRequests`, `getSongAudio`, `songListParams`, `probeMP3Duration`,
  `mediaSnapshot`, `Runner.Run`, `MonitorQueue`, the two `run` commands, and
  three unchecked `Close` calls (`media/store.go`, `server/rounds.go`,
  `server/song_audio.go`), and staticcheck `QF1001` in `battle/lobby.go`.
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
- DESIGN.md doesn't list `.confirm-title`.
- No tests cover the app shell.
- A real master volume fader (a Web Audio gain node, remembered per device); the desk fader is drawn only.

## Constraints that shaped the work

- Accessibility and 60 fps are hard constraints; no pixel text.
- The desk stays matte and calm: emissives below the bloom threshold, no
  glints or flashing. Both were rejected twice.
- Copy is plain sentence case, with personality only in game moments.
