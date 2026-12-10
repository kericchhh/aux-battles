# KER-29: Redesign the web client as a brutal console

Linear: https://linear.app/kericchhh/issue/KER-29/redesign-the-web-client-as-a-brutal-console-no-leds-no-metal. Branch: `feat/ker-29-brutal-console`, worktree `../aux-battles-ker-29`.

## Brief

North Star: "A club booth in the dark: raw concrete structure, hairline grid,
and one amber beam on whatever is live." References:
[structure](../design-refs/structure-architecture-board.png),
[light](../design-refs/light-dj-booth.png), and the
[before screenshot](KER-29-shots/user-before-home.png).

- Keep: amber accent (cyan opponent, green correct, red wrong or error),
  Archivo width as volume, Chivo Mono, rolling counters, the four channels as
  hairline columns, the 3D sign-in desk.
- Remove: every LED, brushed metal, screws, button and title shadows, tape
  labels, the VU needle dial, rounded corners (avatar excepted).
- Add: mono bracket labels in amber (`[ DRUMS ]`), hairlines and crosshair
  marks, static faint grain on `room` only, one amber haze beam on battle and
  sign-in only.
- State without LEDs: result word in its signal colour, inverted fill on an
  on toggle, number or thin segmented bar on the stepper, word for processing
  status.
- In-game desk: faders become solid fill bars, meters flat segmented bars.
  Stats: a large number and a thin bar.
- 3D desk: matte concrete and graphite, no LEDs or screws, lit by the beam;
  still frame under reduced motion and the flat fallback stay.
- Vocabulary in DESIGN.md: module → panel, key → button, latch → toggle,
  plate → heading label, tape → bracket label. Code: `.latch` → `.toggle`,
  `.tape` → `.bracket`, `led.tsx` deleted. The game glossary is unchanged.
- Process: ui-ux-pro-max sets tokens and spec, impeccable builds and
  critiques, unslop runs a final pass, impeccable's documenter rewrites
  DESIGN.md from the result.
- Out of scope: API, game rules, worker, schema, light theme, photography.
- Proof: `pnpm check` exits 0; before and after screenshots at 390px and
  1280px of sign-in, home, the battle at each stage and the results; a
  separate Claude reviewer with a "no leftover console ornament" lens.

## Seams

KER-25 is unmerged and edits `DESIGN.md` and most of `web/src/styles/`
(base, desk, game, home, layout), `auth-layout`, `desk-hero`, `battle-bar`,
`battle-lists` and `home`. Seams 1 and 2 avoid those files and can run now;
seams 3 and 4 wait for the rebase onto the new `main`.

| Seam | Linear | Contract | State |
| --- | --- | --- | --- |
| 1 | KER-29 | Tokens and primitives: `theme.css`, `ui.css`, `components/ui/*`, `pending`, `transport-key`. No `.led` element renders; an on toggle is the inverted fill, exposed by its checked or selected state | green |
| 2 | KER-29 | 3D desk: `features/auth/desk-scene/`. Matte graphite and concrete, no metalness; screws, tape, dials and cables kept but restyled (user, Q21); solo keys plain; amber only on the playing fader cap; the amber beam is the only strong light; reduced-motion still frame and flat fallback kept | green |
| 3 | KER-29 | Pages and game surfaces after rebase: remaining styles, desk, battle bar, rows, auth layout, stats; every transitional token removed | green |
| 4 | KER-29 | DESIGN.md rewrite and unslop pass after rebase | green, in review |

## Spec (ui-ux-pro-max pass)

The design-system search matched Brutalism: 0 radius, visible borders and
grid, heavy type, near-instant transitions. Its palette (indigo, green) and
fonts (Righteous, Poppins) were rejected: the brief keeps amber, Archivo and
Chivo Mono.

**Neutrals become concrete**: the blue tint is removed to match the
structure reference.

| Token | Hex | Note |
| --- | --- | --- |
| room | `#0A0A09` | page, carries the grain |
| panel | `#131312` | panels, app bar, battle bar |
| raised | `#1C1C1A` | buttons, menus |
| hover | `#262624` | hover fill |
| groove | `#060606` | wells, rows, meters: darker fill, no inset shadow |
| seam | `#2C2C29` | hairlines, decorative only |
| edge | `#706F6A` | input and control borders, 3.69:1 on panel |
| ink | `#EDECE8` | text, and the fill of an on toggle |
| muted | `#A6A49E` | 7.46:1 on panel |
| placeholder | `#8F8D87` | 6.11:1 on groove |

Signal colours keep their values: amber, on-amber, cyan, green, red.
Measured on the new panel: amber 10.31, cyan 9.23, green 10.16, red 6.07
(4.95 on hover), on-amber on amber 10.29.

**Deleted tokens**: every `-s1` and `-s2`, `amber-hi` (hover becomes ink
outline, not a lighter fill), `groove-hover`, `edge-hover`, `tape`,
`on-tape`, `key-s*`, `metal-*`, `cap*`, `scale`, `screw-*`, `vu-face`; the
`--metal`, `--screws`, `--engrave` variables; the `extrude` utility;
`shadow-module`, `shadow-slot`, `inset-shadow-well`, `inset-shadow-face`.

**Radius**: `--radius-*` is 0, plus `full` for the avatar.

**Depth**: none from shadows. A panel is a fill plus a 1px `seam` border.
Menus and dialogs are `panel` with a 1px `edge` border over a 70% `room`
scrim, with no shadow.

**New pieces**:
- `--grain`: a static SVG `feTurbulence` data URI on `room` at about 5%
  opacity, never animated, never on panels.
- `--beam`: an amber cone from the top of its container, a linear plus radial
  gradient of `amber` at 0 to 22% alpha. Used once per screen, battle and
  sign-in only.
- `.bracket`: Chivo Mono 12px, uppercase, 0.08em tracking, `amber`; brackets
  come from `::before` and `::after` with `content: "[ " / ""` so assistive
  technology skips them.
- `.marks`: crosshair `+` marks on a panel's outer corners, drawn in `seam`.
- `.toggle`: `raised` with an `edge` border when off; `ink` fill with `panel`
  text when on.
- Buttons: flat. Hover brings in a 1px `ink` border; press moves the face
  1px down; primary is a solid `amber` slab with `on-amber` text and no
  glint. The focus ring stays: 2px `amber` at a 3px offset.

**Motion**: colour and border transitions at 100ms. Rolling counters, the
beam slide and the meters keep their timings. Everything stops under reduced
motion, as today.

## Handoff log

### 2026-12-10 18:25 lead, seam 1
- Changed: `web/src/styles/` theme, ui, rows, readouts, songs, moments;
  `components/ui/` badge, card, segmented, tabs, sonner, stepper, and
  `led.tsx` deleted; `pending`, `transport-key`, `signal-lost`,
  `song-status`, `desk/desk.tsx`, `game/info/match-card.tsx`;
  `features/home/battle-row`, `features/upload/processing-row`, `file-well`.
- Proof: no new test. Deleting `led.tsx` makes any leftover use a type error,
  which is a stronger check than a DOM assertion. `pnpm check` exits 0: 20
  files, 135 tests, build green. `catalog.test.tsx` failed once under full
  parallel load and passed alone and on rerun; it looks like a timing flake.
  Screenshots were superseded by seam 3's set.
- For the next agent: `.latch` became `.toggle`/`.toggle-face`, `.tape`
  became `.bracket` (ui.css), and `Badge` exports `Tone`. Status text takes
  `data-tone` (amber, green, red, gray) on `.badge` and `.row-status`. The
  stepper's LEDs became `.stepper-bar` with a `--fill` ratio.
- Transitional, to be removed in seam 3: these tokens are kept only because
  KER-25 files still use them: `amber-s*`, `green-s*`, `red-s*`, `key-s*`,
  `cap*`, `scale`, `vu-face`, `groove-hover`, `edge-hover`; `--metal` is now
  flat `panel`; `shadow-module` is a 1px seam ring; `shadow-slot` and
  `inset-shadow-well` are `none`; `radius-xs` to `-lg` are 0, and their names
  go in seam 3. `--grain` and `--beam` are defined but not applied yet
  (body lives in `base.css`, a KER-25 file).
- Open: before screenshots need a clean `main` checkout; take them in seam 3.

### 2026-12-10 18:30 lead, seam 2
- Decisions (user, Q19 to Q23): the wooden cheeks become concrete, the
  leather and plate become matte graphite, and every knob cap is one
  graphite. Screws, tape, VU dials and cables stay, restyled: matte screws,
  mono bracket tape with no tilt, dark dials with an amber needle, grey cables
  plus one amber. The solo keys lose their glow, and the playing channel's
  fader cap tints amber. The rim light and the studio light boxes are
  removed.
- Changed: `desk-scene/` look, materials, textures (`drawConcrete` replaces
  `drawWood`; `drawPebbleNormals` and `brush` are deleted), panel-art,
  lighting, build, motion.
- Proof: `pnpm check` exits 0 (135 tests, build). Real WebGL render in the
  preview: `KER-29-shots/after-desk-3d-1280.png`.
- For the next agent: `LOOK.inks` is one flat ink set now (the `surface` set
  is gone); `LOOK.amber`, `LOOK.cap` and `LOOK.fader` are the colours. Fader
  cap colour is per instance (`caps.bodies.setColorAt`), driven by
  `strip.lit` in `motion.ts`.

### 2026-12-10 18:45 lead, seam 3
- Rebased onto `main` after KER-25 (1a36739); clean.
- Changed: styles base (grain on `html`), layout (bars flat with a seam
  border, the auth panel's metal layer deleted), game (guess bar, result
  title, transport rule removed in favour of `.btn[aria-pressed]`), desk
  (flat desk, hairline strips, fill-bar faders, no meter glow, no tape
  tilt), home, moments, songs, features, readouts. `vu-meter.tsx` became
  `level-meter.tsx` (`LevelMeter`: a mono number and a bar). `desk.tsx`
  lost the `strip-solo` wrapper. Every transitional token from seam 1 is
  gone, along with `radius-xs` to `-lg`.
- Proof: `pnpm check` exits 0 (135 tests, build). `home.test.tsx` caught a
  real regression: the level meter's accessible name dropped its readout.
  It was fixed by keeping the readout inside the `figcaption`.
- Screenshots: `KER-29-shots/{before,after}-{sign-in,home,battle,results}-{1280,390}.png`,
  headless with reduced motion against a throwaway database (container
  `ker29-db`, seed scripts in the lead's scratchpad). Headless shows the
  flat desk; the real 3D render is `after-desk-3d-1280.png`.

### 2026-12-10 19:20 lead, seam 4
- Follow-ups after seam 3 (user): the room and groove are darker (`#060605`
  and `#030303`, grain alpha .03), the grain moved onto `.desk-hero::after`
  so the hero meets the form with no seam, the FinishPass grain is gone,
  and 3D panel and tape labels use Archivo, not mono, so they stay readable.
  This departs from Q19 for readability. The lighting stays dark.
- Unslop polish pass (light slop, direction unchanged):
  - The in-game desk meters are continuous flat bars in `edge`, with amber
    when hot and red at clip. The green segment ladder and its ghosted unlit
    segments are gone, and the power-on sweep is flat too.
  - Nav links, toggles and `.legend` are sentence case with normal
    tracking. The bracket label is the one uppercase tracked style.
  - Amber is quieter: the stepper value is ink and the avatar ring is
    `edge`.
  - Results: the per-round score cells sit on groove, not raised.
  - Bridge padding is on the 4px grid.
  - Removed: the info card's white glare, its `--px/--py` writes, the
    unused `--beam`, the undefined `--key-face-hover`, and the rounded
    playing bars.
- DESIGN.md was rewritten from the shipped code by the impeccable
  documenter, with `.impeccable/design.json` as its sidecar. The rewrite
  dropped the Decisions Log, so `05_frontend.md` line 9 now says to rewrite
  the rule in DESIGN.md.
- Proof: `pnpm check` exits 0 (135 tests, build). The impeccable detector
  flags only the spring easing on the fader and meter motion (advisory, it
  predates this branch, kept as a physical settle). `graphify update .` ran.
  The after shots in `KER-29-shots/` are refreshed.
- Known and kept: the 3D desk still has screws, tape, VU dials and glowing
  meters (Q21). `.desk-line` keeps a text shadow so it reads over the 3D
  scene. The beam also appears on the how-to-play desk card, which is the
  same battle desk.
- Review (separate Claude reviewer): approve-with-fixes. Fixed: toasts no
  longer fall back to sonner's round icons (`icons` set to null), the
  sign-in loader is a flat edge bar, the file name drops `.bracket` (it
  broke the ellipsis and uppercased user text), and DESIGN.md's bracket
  usage, `look.ts` scope and `.desk-line` shadow exception are corrected.
- Current vs Spec: crosshair marks are drawn in `edge`, and the bracket
  text is `ink` between amber marks. DESIGN.md is current, not the Spec.
- Decision (user): the 3D desk's lit meter ladders (`bridge.ts`,
  `LOOK.meter`) stay, like the screws, tape, dials and cables (Q21).
  Recorded in DESIGN.md's 3D section. Kept: `steel` metalness 0.3 on the
  screws and jacks. Battle shots cover one stage only.
