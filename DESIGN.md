---
# gstack: design-md-format=spec
name: "aux/battles"
description: "A studio console after hours: graphite hardware, one amber solo light and loud wide type for a head-to-head song-guessing game."
colors:
  room: "#0B0D10"
  panel: "#13161A"
  raised: "#1B1F24"
  hover: "#252A31"
  groove: "#07080A"
  groove-hover: "#0F1115"
  seam: "#2A3038"
  edge: "#687280"
  edge-hover: "#8A94A0"
  ink: "#ECEEF1"
  muted: "#A1AAB5"
  placeholder: "#8B95A1"
  amber: "#FFB224"
  amber-hi: "#FFC24F"
  amber-s1: "#B87A0E"
  amber-s2: "#5C3D07"
  on-amber: "#1A1204"
  cyan: "#5BC0FF"
  cyan-s1: "#2A7CB3"
  cyan-s2: "#123A55"
  green: "#45D97E"
  green-s1: "#23934F"
  green-s2: "#0F4425"
  red: "#FF5B4F"
  red-s1: "#B8382E"
  red-s2: "#5A1813"
  tape: "#EDE8DF"
  on-tape: "#13161A"
  key-s1: "#08090B"
  key-s2: "#020203"
  metal-hi: "#181B20"
  metal-lo: "#121519"
  cap: "#A7AEB8"
  cap-hi: "#C3C9D1"
  cap-lo: "#8E959F"
  cap-line: "#24282E"
  scale: "#3A414B"
  screw-hi: "#5F6772"
  screw-mid: "#2B3139"
  screw-lo: "#090A0C"
  vu-face: "#050607"
typography:
  display-result:
    fontFamily: Archivo
    fontWeight: 900
    fontVariation: "'wdth' 125"
    fontSize: "clamp(64px, 25cqi, 104px)"
    lineHeight: 0.84
    letterSpacing: "-0.04em"
    textTransform: uppercase
  display-title:
    fontFamily: Archivo
    fontWeight: 900
    fontVariation: "'wdth' 125"
    fontSize: "clamp(44px, 10cqi, 84px)"
    lineHeight: 0.84
    letterSpacing: "-0.04em"
    textTransform: uppercase
  display-flash:
    fontFamily: Archivo
    fontWeight: 900
    fontVariation: "'wdth' 125"
    fontSize: "clamp(34px, 13cqi, 86px)"
    lineHeight: 0.86
    letterSpacing: "-0.03em"
    textTransform: uppercase
  display-stage:
    fontFamily: Archivo
    fontWeight: 900
    fontVariation: "'wdth' 125"
    fontSize: "clamp(34px, 14cqi, 70px)"
    lineHeight: 0.84
    letterSpacing: "-0.03em"
    textTransform: uppercase
  display-entry:
    fontFamily: Archivo
    fontWeight: 900
    fontVariation: "'wdth' 125"
    fontSize: "clamp(34px, 7cqi, 60px)"
    lineHeight: 0.86
    letterSpacing: "-0.035em"
    textTransform: uppercase
  display-card:
    fontFamily: Archivo
    fontWeight: 900
    fontVariation: "'wdth' 125"
    fontSize: "clamp(26px, 5cqi, 40px)"
    lineHeight: 0.9
    letterSpacing: "-0.03em"
    textTransform: uppercase
  song-title:
    fontFamily: Archivo
    fontWeight: 800
    fontSize: "clamp(32px, 11cqi, 44px)"
    lineHeight: 1.02
    letterSpacing: "-0.02em"
  lede:
    fontFamily: Archivo
    fontWeight: 400
    fontSize: 17px
    lineHeight: 1.5
  body:
    fontFamily: Archivo
    fontWeight: 400
    fontSize: 15px
    lineHeight: 1.5
  small:
    fontFamily: Archivo
    fontWeight: 400
    fontSize: 13px
    lineHeight: 1.5
  field-label:
    fontFamily: Archivo
    fontWeight: 500
    fontSize: 14px
    lineHeight: 1.5
  label:
    fontFamily: Archivo
    fontWeight: 600
    fontVariation: "'wdth' 75"
    fontSize: 12px
    lineHeight: 1
    letterSpacing: "0.08em"
    textTransform: uppercase
  plate:
    fontFamily: Archivo
    fontWeight: 700
    fontVariation: "'wdth' 75"
    fontSize: 14px
    lineHeight: 1
    letterSpacing: "0.12em"
    textTransform: uppercase
  tape:
    fontFamily: Archivo
    fontWeight: 800
    fontVariation: "'wdth' 75"
    fontSize: 11px
    lineHeight: 1.25
    letterSpacing: "0.06em"
    textTransform: uppercase
  control:
    fontFamily: Archivo
    fontWeight: 700
    fontVariation: "'wdth' 87.5"
    fontSize: 13px
    lineHeight: 1
    letterSpacing: "0.08em"
    textTransform: uppercase
  tab:
    fontFamily: Archivo
    fontWeight: 800
    fontVariation: "'wdth' 87.5"
    fontSize: 15px
    lineHeight: 1
    letterSpacing: "0.08em"
    textTransform: uppercase
  key:
    fontFamily: Archivo
    fontWeight: 600
    fontSize: 15px
    lineHeight: 1
  key-wide:
    fontFamily: Archivo
    fontWeight: 800
    fontVariation: "'wdth' 112"
    fontSize: 16px
    lineHeight: 1
    letterSpacing: "0.04em"
    textTransform: uppercase
  wordmark:
    fontFamily: Archivo
    fontWeight: 700
    fontVariation: "'wdth' 112"
    fontSize: 17px
    lineHeight: 1
    letterSpacing: "-0.01em"
  value-countdown:
    fontFamily: Chivo Mono
    fontWeight: 700
    fontSize: 168px
    lineHeight: 1
    fontFeature: tnum
  value-total:
    fontFamily: Chivo Mono
    fontWeight: 600
    fontSize: 52px
    lineHeight: 1
    fontFeature: tnum
  value-lg:
    fontFamily: Chivo Mono
    fontWeight: 600
    fontSize: 24px
    lineHeight: 1
    fontFeature: tnum
  value-md:
    fontFamily: Chivo Mono
    fontWeight: 600
    fontSize: 18px
    lineHeight: 1
    fontFeature: tnum
  value-sm:
    fontFamily: Chivo Mono
    fontWeight: 400
    fontSize: 13px
    lineHeight: 1.5
    fontFeature: tnum
  value-code:
    fontFamily: Chivo Mono
    fontWeight: 400
    fontSize: 22px
    lineHeight: 1
    letterSpacing: "0.32em"
    textTransform: uppercase
rounded:
  xs: 1px
  sm: 4px
  md: 6px
  lg: 10px
  full: 9999px
spacing:
  xs: 4px
  sm: 8px
  md: 12px
  lg: 16px
  xl: 20px
  2xl: 28px
  3xl: 40px
  4xl: 64px
components:
  key:
    backgroundColor: "{colors.raised}"
    textColor: "{colors.ink}"
    rounded: "{rounded.sm}"
    height: 44px
    padding: "0 18px"
  key-hover:
    backgroundColor: "{colors.hover}"
  key-primary:
    backgroundColor: "{colors.amber}"
    textColor: "{colors.on-amber}"
    rounded: "{rounded.sm}"
  key-primary-hover:
    backgroundColor: "{colors.amber-hi}"
  key-danger:
    backgroundColor: "{colors.raised}"
    textColor: "{colors.red}"
  key-square:
    height: 52px
    width: 52px
  key-wide:
    height: 58px
  latch:
    backgroundColor: "{colors.raised}"
    textColor: "{colors.muted}"
    rounded: "{rounded.sm}"
    height: 46px
  latch-on:
    backgroundColor: "{colors.hover}"
    textColor: "{colors.ink}"
  input:
    backgroundColor: "{colors.groove}"
    textColor: "{colors.ink}"
    borderColor: "{colors.edge}"
    rounded: "{rounded.sm}"
    height: 48px
    padding: "0 14px"
  input-hover:
    borderColor: "{colors.edge-hover}"
  input-focus:
    borderColor: "{colors.amber}"
  input-invalid:
    borderColor: "{colors.red}"
  module:
    backgroundColor: "{colors.panel}"
    rounded: "{rounded.md}"
    padding: "24px 22px"
  row:
    backgroundColor: "{colors.groove}"
    rounded: "{rounded.sm}"
    height: 64px
    padding: "10px 14px"
  row-hover:
    backgroundColor: "{colors.groove-hover}"
  tape:
    backgroundColor: "{colors.tape}"
    textColor: "{colors.on-tape}"
    rounded: "{rounded.xs}"
    padding: "3px 8px 2px"
  app-bar:
    backgroundColor: "{colors.panel}"
    height: 64px
  game-bar:
    backgroundColor: "{colors.panel}"
    height: 60px
  nav-link:
    textColor: "{colors.muted}"
  nav-link-current:
    textColor: "{colors.ink}"
  notice:
    backgroundColor: "{colors.raised}"
    rounded: "{rounded.md}"
  dialog:
    backgroundColor: "{colors.panel}"
    rounded: "{rounded.lg}"
  info-card-lead:
    backgroundColor: "{colors.amber}"
    textColor: "{colors.on-amber}"
    rounded: "{rounded.md}"
  link:
    textColor: "{colors.amber}"
---

# aux/battles

## Overview

**Creative North Star:** It plays like a real mixing desk. Each stage of a round solos one stem, and the interface behaves like the console doing it: a channel lights up, its fader springs up, the meters move with the music and the prize rolls down on a tape counter.

**Product context:** a two-player song-guessing game. You hear your opponent's song one stem at a time, drums first, then bass, melody and the full mix, and earlier correct guesses score more. The web client covers sign-in and register, the lobby, upload, battles from the waiting room to the results, and admin song management.

**Mode per surface:**
- Sign in and register: Persuade. They are the branded entry; there is no landing page in front of them.
- Lobby, upload and admin: Operate. Precise and calm, in the register of Prime Intellect.
- Battle, from the waiting room to the results: Experience. The loudest part of the app, in the register of Krillion.
- How-to-play cards: Read.

**Reference sites:** primeintellect.ai (the improve section) for precision in the app chrome, krillion.io for energy in the game, bandle.app for how a stem-by-stem guessing game is paced.

**Key characteristics:**
- Graphite console hardware: modules with screws, scribble-strip tape on channel names, fader caps, LED ladders.
- One amber light that moves: the solo light walks across the channels as a round advances.
- Wide, heavy uppercase titles that sit on two hard extruded shadows.
- Every number sits on a tape counter and rolls when it changes.
- A procedural 3D desk behind the sign-in and register forms.

## Colors

**Strategy:** Committed. Graphite neutrals carry the interface, amber is the one dominant light, and cyan, green and red are signal lights with one meaning each. Amber fills a whole surface only on primary keys, the ticker band and the first info card.

**Light or dark:** dark only. The scene is a studio after hours, and lights only read as lights on a dark console. There is no light theme and no theme switch; `color-scheme` is `dark` and `theme-color` is `room`.

Surfaces stack like the layers of a console:
- `groove` is cut into the surface: fader slots, meters, input wells and list rows. An inset is always darker than the surface around it.
- `room` is the page background and the 3D room.
- `panel` is modules, channel strips, the app bar and the game bar, rendered as brushed metal from `metal-hi` to `metal-lo`.
- `raised` is key faces, the master strip and menus.
- `hover` is the hover fill on keys and latches.

`seam` separates surfaces where a fill change is not enough. `edge` is the input border. The hardware shades (`cap*`, `screw*`, `scale`, `vu-face`) draw hardware only, never text or surfaces.

Signal colors are lights, and each means one thing:
- **Amber** is the solo light: the playing channel, the main action, focus and you. `amber-hi` is the hover face of amber keys. Amber never means warning.
- **Cyan** is the opponent, and nothing else.
- **Green** is correct guesses, wins and the meter's safe zone.
- **Red** is wrong guesses, errors, the last 10 seconds and the meter's clip zone.

Each signal color has two shadow shades (`-s1`, `-s2`), used only for the stacked hard shadows of keys and extruded type in that color; `key-s1` and `key-s2` do the same for neutral keys and modules. Tinted fills (notices, the current scoring step) mix 13 to 16% of a signal color into the surface below in OKLab. Glows use the signal color itself at reduced alpha.

Contrast, WCAG AA, measured on `panel` unless noted:

| Pair | Ratio | Used for |
|------|-------|----------|
| `ink` on `panel` | 15.6:1 | Text |
| `muted` on `panel` | 7.7:1 | Secondary text and legends |
| `amber` on `panel` | 10.1:1 | Lit values, links |
| `cyan` on `panel` | 9.0:1 | Opponent values |
| `green` on `panel` | 9.9:1 | Correct |
| `red` on `panel` | 5.9:1 | Errors; 4.7:1 on `hover`, the lowest text pair |
| `on-amber` on `amber` | 10.3:1 | Primary keys, the first info card |
| `on-tape` on `tape` | 14.9:1 | Channel names on tape |
| `placeholder` on `groove` | 6.6:1 | Input placeholders |
| `edge` on `panel` | 3.7:1 | Input borders, which need 3:1 |

## Typography

Two variable families from the same foundry, Omnibus-Type, bundled with the app through Fontsource. They replace Geist and Geist Mono.
- **Archivo** sets every word. Its weight (100 to 900) and width (62 to 125%) axes are both loaded.
- **Chivo Mono** sets every value: scores, points, the timer, codes, durations and counts.

**Width is volume.** Archivo's width axis carries the hierarchy, like the print on a console:
- 75%: legends, plates and tape, condensed capitals like the print under a fader.
- 87.5%: navigation, latching keys and tabs.
- 100%: app text, keys and song titles.
- 112%: the wordmark and wide keys.
- 125%: display type, always heavy and uppercase.

Set width with `font-stretch`; the Fontsource face maps it to the `wdth` axis.

**Display type** is for five words or fewer: a page title, a stage, a result, a moment. Never song titles or sentences. It sits on the same two hard shadows as a key, in the shades of its tone: `-s1` at 0.03em and `-s2` at 0.06em below the glyphs. Display sizes use container units clamped by the token, so a title fills the component it sits in, not the viewport.

**Case:** all copy is sentence case in the source. Display type, legends, plates, tape, navigation and wide keys are uppercased in CSS, so screen readers and copied text get normal case. Usernames keep their own case and spacing, even inside a legend. One-line ledes, captions and status lines have no final full stop; errors and multi-sentence text keep theirs.

**Values** always use Chivo Mono with tabular figures and roll on a tape counter when they change (see Components). Counts inside a sentence, such as "Round 2 of 3" or "Guess 1 of 4", set only their figures in mono.

No pixel, dot-matrix or segment-display fonts anywhere, including the timer and the counters.

## Layout

- **Battle screens are phone first**, from the waiting room to the results: designed at 390px and working down to 320px. **Admin and upload are desktop first.** Every screen works from 320px to wide desktop with no sideways scroll.
- Content is at most 1240px wide. The side gutter is 16px on phones and grows to 40px on desktop.
- Components respond to their container (`container-type: inline-size` and `@container` queries), not to the viewport. Container widths in use: 340px (compact game bar), 520px (list rows on one line), 640px (app bar navigation appears), 760px (sign-in splits into stage and form; the battle gains a side column) and 900px (the lobby becomes a 5fr / 7fr grid).
- Spacing follows the scale: `xs` and `sm` inside controls, `md` to `lg` between related items, `xl` between controls in a form, `2xl` between blocks on a page, `3xl` for desktop page padding and `4xl` between major sections on wide screens. Hardware internals may step by 2px.
- **App pages** use the app bar: mark and wordmark, navigation and the avatar. Below 640px the navigation moves into a menu.
- **Battle screens** replace the app bar with the game bar: you on the left, the round and the timer in the middle, the opponent on the right, and a menu with how to play and forfeit. On phones the guess field is pinned to the bottom of the screen.
- **Lobby order:** host or join, then ongoing battles, then finished battles with stats, then the three info cards. A new player with no battles sees the info cards right after the actions.
- **Sign in and register** split the screen: the 3D desk stage on the left (1.15fr) and the form on a screwed metal panel on the right (1fr). On phones the stage becomes a band at least 340px tall above the form. There is no hard edge between them: the desk fades into `room` over its last 160px, and the panel's metal fades in from transparent (over 16 to 120px from the left on wide screens, and over the top 48px on phones), with screws only on its outer corners.
- **Intentional breaks:** the amber ticker band is rotated −1.4° and bleeds past the gutters, and each tape label sits a little crooked (between −1.5° and 1°). Nothing else is rotated.

## Elevation & Depth

Depth comes from hardware, not from blur:
- **Keys** sit on a dark base with two stacked hard shadows: `key-s1`, then `key-s2` below it, or `amber-s1` and `amber-s2` for amber keys. The face has a 1px light top edge, `inset 0 1px 0 rgb(255 255 255 / 0.1)`. Pressing moves the face 4px down onto the base.
- **Modules** use the module shadow: `inset 0 1px 0 rgb(255 255 255 / 0.07), inset 0 -1px 0 rgb(0 0 0 / 0.5), 0 3px 0 key-s1, 0 5px 0 key-s2, 0 24px 40px -22px rgb(0 0 0 / 0.95)`.
- **Insets** (fader slots, inputs, rows, meters) are cut into the surface: `inset 0 2px 4px rgb(0 0 0 / 0.7)`.
- **Menus and dialogs** float: `inset 0 1px 0 rgb(255 255 255 / 0.06), 0 2px 4px rgb(0 0 0 / 0.45), 0 24px 48px -16px rgb(0 0 0 / 0.85)`.
- **Plates** (module headings) are engraved into the metal: `0 -1px 0 rgb(0 0 0 / 0.85), 0 1px 0 rgb(255 255 255 / 0.05)` as a text shadow.

**Only light sources glow:** lit latching keys, meter segments, the current-page underline, the master fader's cap line and the solo spotlight. Status LEDs are flat and do not glow. A glow is the source's color as a zero-offset shadow. This is a deliberate exception to the usual no-glow rule, because these are lights. Light may spill onto the panel right under its source: the spotlight beam, and the warm wash over the desk when the full mix plays. Panels, cards and text never glow on their own.

The brushed metal finish is the only texture: no scanlines, no noise, no glass or backdrop blur, no gradient blobs.

## Shapes

- `xs`: tape and meter segments.
- `sm`: keys, latches, inputs and rows.
- `md`: modules, the desk and notices.
- `lg`: dialogs, the reveal card and the 3D desk's frame.
- `full`: LEDs and the avatar.

A nested corner uses the outer radius minus the gap. Drawn hardware keeps its own small radii: 3px on a fader cap, 2px on a fader slot.

## Components

Every control has a touch target of at least 44px.

**Keys** (buttons): a face on a dark base with two hard shadows.
- Default: a `raised` face with `ink` text. Square icon keys and wide keys use their own sizes; wide keys set uppercase 112% type.
- Hover: the face turns `hover`, or `amber-hi` on a primary key. A primary key also runs one light glint across its face (700ms).
- Active: the face drops 4px in 90ms.
- Focus-visible: a 2px `amber` outline at a 3px offset.
- Disabled: shown pressed, at 50% opacity, with a `not-allowed` cursor.
- Primary (amber face, `on-amber` text, amber shadows) is the one main action in a view. Danger (`red` text on a neutral face) is for forfeit and delete.

**Latching keys** (toggles and tabs) stay down 3px while on, with a lit LED and a faint amber hairline inside the face. They are built on a real checkbox or radio input, or on `role="tab"` with `aria-selected`.

**Ghost and icon keys** are for secondary actions: no face until hover, `muted` text that turns `ink`.

**Inputs** are inset `groove` wells with a visible `edge` border and 16px text, so iOS does not zoom. Hover brightens the border to `edge-hover`; focus turns it `amber` and adds the focus outline; an invalid field gets a `red` border and an error line (a red dot and the message) linked with `aria-describedby`; disabled is 50% opacity. The join code field uses `value-code`. The rounds stepper shows its value in amber mono between two square keys, with one LED per round below.

**Modules** (cards) are brushed metal panels with a screw in each corner, the module shadow and an engraved plate for a heading: condensed capitals followed by a rule that fades out. A module never sits inside another module.

**Tape** (scribble strips) is off-white tape with dark condensed capitals and torn edges. It is used for channel names and short hardware labels only.

**LEDs** are flat 8px dots. Off, the color is mixed 20% into black; on, it shows in full, with no halo. Nothing pulses or chases: a waiting state simply shows the lit color. An LED never carries meaning alone; a word or a number always sits next to it.

**Rows** (battle and song lists) are inset `groove` rows: a status LED, a title of at most two lines, the score (amber for you, cyan for the opponent) and the status. Long titles wrap; they never push the score off screen.

**The song table** (admin Songs) uses the same inset `groove` rows. On wide screens the columns are title and artist, genre, the date added in mono, status (LED and word, plus the attempt count when failed) and actions, under a plain header row; a failed song's error spans the row beneath. On phones each song is a stacked block in the same order.

**The file well** is an inset `groove` drop area with a dashed `edge` border that holds the real file input, so keyboard and screen readers still use it. Drag-over turns the border `amber`; an invalid file turns it `red` with the field's error line. A chosen file shows its name on tape, its size and length in mono, and a "Change file" key.

**The clip window** is a bar over the track length with the 12-second clip dimmed amber while idle and fully lit while playing, a Play clip transport key and a mono readout such as `0:42–0:54 of 3:31`. The preview plays from the clip start and stops by itself at the end of the clip.

**The desk** has four channel strips: Drums, Bass, Melody and Master. Each has a tape name, its points on a counter, a solo LED with a legend, a fader and an L/R meter. Strip states:
- next: dark, fader down;
- now: amber points, solo LED lit, fader up and the spotlight on it;
- past: points struck through;
- all (the full mix): every fader up and a warm wash over the desk.

The spotlight beam slides to the soloed strip on the spring. The desk comes in a small size for the game and a large one for sign-in and the info cards.

**Meters** have 12 segments per channel: 7 green, 3 amber and 2 red at the top. They show real left and right levels from Web Audio on the playing clip, with peak hold. Meters and the timer update outside React renders.

**The master fader** sets real playback volume through a Web Audio gain node. It is keyboard operable (a range input underneath) and remembered per device.

**The game bar** is a 60px brushed-metal bar that replaces the app bar on a battle. It shows your name with your score in amber on the left, the opponent's score and name in cyan on the right, and the round ("Round 2 of 3") and timer in the middle. Before the battle starts the middle reads "Waiting" or "Pick songs", and after it ends it shows the result word; scores appear only while the battle is playing, since the results show them. The timer turns red for the last 10 seconds. Your side flashes green on a correct guess. A menu key on the right holds Back to battles, How to play and, while the battle can be forfeited, Forfeit. Below a 340px container each side stacks its name over its score.

**The guess bar** holds the guess input, a submit key and a skip key. On phones it is pinned to the bottom of the screen, above the keyboard.

**Rolling counters:** every value that changes rolls digit by digit like a tape counter, on the spring, over 760ms. Assistive technology gets the final value once, as text, never the frames in between.

**Notices** are inline status messages on `raised`, tinted green or red for results, with a 600ms flash when they appear. They are announced through a live region.

**The app bar** is brushed metal: the mark and wordmark, navigation in condensed capitals (the current page gets a glowing amber underline), and the avatar with an amber ring.

**Info cards** (three) explain how a battle runs, how scoring works and what counts as a correct guess. Each runs a small demo: a playhead moving through the four stages, the points ladder stepping down, a guess being typed and matched. Demos run only while on screen and stop with the pause key. The first card is solid amber. With a mouse, a card tilts slightly toward the pointer (at most 3.5°) under a soft highlight. The same cards appear in the how-to-play dialog.

**Dialogs and menus** are `panel` with the floating shadow and `lg` corners.

**The VU meter** (stats) is a needle on a `vu-face` dial with a red zone. The needle swings on a slow spring, over 1.6 seconds.

**The ticker band** is an amber band of condensed capitals scrolling slowly, at most one per page. It stops with the pause key and stands still under reduced motion.

**The wordmark** is "aux/battles" with a muted slash, in Archivo at 112% width. **The mark** is two fader slots on a panel tile, the left cap amber and high, the right cap ink and low. The mark is also the favicon.

## Do's and Don'ts

- Do light only what is live: LEDs, lit keys, meters and the solo spotlight. Light may spill onto the panel right under it.
- Do use amber for the solo light, the main action, focus and you, and cyan only for the opponent.
- Do set every value in Chivo Mono and roll it on a counter when it changes.
- Do use width as volume: condensed legends, normal app text, and wide, heavy display type for titles and moments of five words or fewer.
- Do take ornament from the studio: screws, scribble-strip tape, fader scales and cables, each where real hardware would have it.
- Do animate only transform and opacity, stop the 3D desk and the meters when they are off screen, and give anything that moves for more than 5 seconds a pause key.
- Do keep the color and number changes under reduced motion, show the 3D desk as a still frame and drop the movement.
- Don't use amber for warnings. Errors and the last 10 seconds are red; other warnings are plain words.
- Don't put a panel inside a panel, or a colored stripe on a panel's edge.
- Don't add generic grids, noise, blurred color blobs or glass panels.
- Don't let the 3D desk carry information on its own: the stage, the points and the scores always exist as text.
- Don't set wide display type on song titles or sentences.
- Don't use pixel or segment-display fonts, confetti, UI sounds, a mascot or raster images.

## Motion

- **Approach:** expressive in the battle, intentional in the app chrome. Every animation shows a state change. The only motion that is pure atmosphere is the sign-in desk, the ticker and the info card demos, and all three stop with the pause key.
- **Tools:** Motion (`motion/react`) is wired in `main.tsx` through `LazyMotion` with lazily loaded features (`lib/motion-features.ts`) and `MotionConfig reducedMotion="user"`. It is used only for the feedback word's exit; the battle moments are CSS animations in `styles/moments.css`; React Router view transitions for page changes; plain CSS for hover, focus and press. Meters, the timer and the 3D desk run on `requestAnimationFrame` outside React renders.
- **Easing:**
  - out, `cubic-bezier(0.16, 1, 0.3, 1)`, to enter and exit;
  - move, `cubic-bezier(0.65, 0, 0.35, 1)`, for things that travel across the screen;
  - spring, stiffness 190, damping 15 and mass 1, which settles in about 620ms with a small overshoot. It drives faders, the spotlight, counters and rising letters. In CSS it is a `linear()` curve sampled from the same spring, with `cubic-bezier(0.34, 1.4, 0.64, 1)` as the fallback;
  - linear for constant motion: the ticker and the playhead.
  - Never ease-in on UI.
- **Durations:** press 90ms; hover and color 150ms; LEDs 180ms; small state changes 200 to 250ms; the notice flash 600ms; sections power on over 800ms with a 90ms stagger; faders and the spotlight about 620ms; counters 760ms. Battle moments run 1 to 2 seconds, but the state they show is applied at once: input never waits for an animation.
- **The authored moments:**
  - Countdown: amber numerals 3, 2, 1, each scaling in over 760ms. Then the desk powers on: the meters sweep to the top and back, and the faders drive to their marks.
  - Stage change: the spotlight walks to the next channel, its fader springs up and the prize rolls down.
  - Correct guess: a green sweep crosses the screen (820ms), the word slams in, and your side of the game bar flashes green as your score rolls.
  - Wrong guess: a red edge flash and a short shake (420ms), the word drops in, then the stage change.
  - Round reveal: the song card flips in around its vertical axis (950ms), then the title, the artist and both results rise into place.
  - Results: the headline rises letter by letter, the totals spin up on their counters and each round stands up as a pair of meters. The rematch key arrives last. No confetti.
- **Reduced motion:** every moment keeps its colors and numbers and drops the movement. The green sweep becomes a green wash and the red edge flash stays, both fading over their normal duration without movement. Counters jump to their final value, loops stop, and the 3D desk shows a still frame.
- **Frame budget:** 60fps or better. In browser checks at 375px and 1280px, no frame takes over 50ms and at least 95% of frames land within one refresh.

## 3D desk

The sign-in and register pages show a procedural 3D mixing desk behind the headline. Nothing else in the app uses 3D.

- **What it is:** three.js geometry built from primitives, lathes and extrusions, with canvas textures (printed panel legends, brushed-metal roughness, wood, vinyl grain, tape labels, VU dials) drawn at runtime. No model files and no image files. It has real console proportions: 8 channel strips in three groups (drums, bass, melody), each with gain, a 4-band EQ, aux sends, pan, filter and phase keys, solo, mute and a fader, plus a master section, 8 LED ladders and 2 VU meters. The code lives in `web/src/features/auth/desk-scene/`, split by concern, with every material, light and finish value in `look.ts`.
- **What it shows:** a silent loop of the solo walk. The spotlight and the solo lights move across the drums, bass and melody groups and then the master, and the meters and faders follow a smoothed synthetic signal.
- **Look:** a dark studio. One large soft key spotlight with soft shadows, a dim studio environment with softboxes for reflections, a faint cyan rim, and the amber solo light as a soft pool with a faint haze beam. Surfaces are mostly matte: brushed metal with grime and worn print, lacquered wooden end cheeks, knurled knobs and a pebbled vinyl armrest, with ambient occlusion in the gaps. AgX tone mapping with a light saturation and contrast grade, a vignette that fades to `room`, a fixed fine grain and a shallow tilt-shift depth of field. Bloom only touches the brightest points, and nothing in the scene may flash or sparkle.
- **Loading:** the scene is its own lazy chunk, loaded after the form is interactive; three.js adds about 150 to 200 KB compressed to these two pages only. While it loads, the stage shows a 12-segment LED meter labelled "Loading the desk" that fills with real progress. The finished desk runs hidden for about 0.75 seconds to check the device keeps up, then fades in. The flat CSS desk appears only when WebGL2 is missing, the scene fails, the context is lost, the device is too slow or loading takes more than 10 seconds; it scales with the stage. Canvas textures wait for the fonts, for at most 2.5 seconds.
- **Performance governor:** the hidden warm-up and then every second, the scene averages its frame time. Above 22ms it steps down: pixel ratio 1, then ambient occlusion off, then bloom and depth of field off, then the flat desk, with the renderer disposed. Devices that cap the browser at 30fps therefore get the flat desk. The pixel ratio is capped at 2 below 700px wide and at 1.5 above.
- **Pausing:** the loop runs only while the desk is on screen, the tab is visible and the page is not paused. Under reduced motion it renders one still frame.
- **Accessibility:** the canvas is `aria-hidden`; the heading and the form carry the meaning. Pointer parallax follows a mouse only, never touch or device tilt.

## Accessibility

Accessibility is a hard constraint: when a visual idea conflicts with it, accessibility wins.
- Text meets WCAG AA (see the contrast table); input borders and focus rings meet 3:1.
- Focus is always visible as a 2px amber outline at a 2 to 3px offset.
- Touch targets are at least 44px.
- Color never carries meaning alone. LEDs sit next to words, you and the opponent are also told apart by side and name, and scores always exist as text.
- Guess results, round results and errors are announced through live regions; counters announce their final value once.
- Anything that moves for more than 5 seconds has a pause key, and reduced motion is honored everywhere (see Motion).
- Uppercase is a CSS transform; the source text stays in sentence case.

## Implementation

- Tokens live in `web/src/styles/theme.css` under the names in this file: `colors.amber` becomes `--color-amber`, `rounded.sm` becomes `--radius-sm`, and so on. The current token names (`paper`, `dim`, `accent`, `alarm`, and `ink` as a background) are retired.
- The font tokens are `--font-sans: 'Archivo Variable', ui-sans-serif, system-ui, sans-serif` (from `@fontsource-variable/archivo/wdth.css`) and `--font-mono: 'Chivo Mono Variable', ui-monospace, monospace` (from `@fontsource-variable/chivo-mono`).
- Shadows, the metal and screw finishes and the easing curves are tokens in `theme.css` too, not repeated per component.
- The Radix and shadcn primitives keep their behavior and are restyled with these tokens.

## Decisions Log

| Date | Decision | Rationale |
|------|----------|-----------|
| 2026-12-04 | Initial design system created: "studio console after hours" | Created by /design-consultation from a 29-question grilling, the references primeintellect.ai and krillion.io, and research on bandle.app |
| 2026-12-04 | Mixing desk metaphor: each stage solos one stem | The game already reveals a song stem by stem; the desk makes that visible |
| 2026-12-04 | Prime Intellect precision in the app chrome, Krillion energy in the battle | The app pages stay calm so the game can be loud |
| 2026-12-04 | Dark only | Lights only read as lights on a dark console |
| 2026-12-04 | Archivo and Chivo Mono replace Geist | Archivo's width axis gives console-print hierarchy; Chivo Mono is from the same foundry |
| 2026-12-04 | One meaning per light: amber for the solo light, you, the main action and focus; cyan for the opponent; green for correct; red for wrong, errors and the last 10 seconds | The battle reads at a glance |
| 2026-12-04 | No pixel text, UI sounds, mascot, raster images, confetti or scanlines | User constraints |
| 2026-12-04 | Motion is the only animation library; transform and opacity only; a 60fps frame budget | The user asked for smooth 60fps+ motion |
| 2026-12-05 | Take 2: louder hardware styling with screws, tape, latching keys, tape counters, the spotlight, sections that power on and the ticker | The user found take 1 dull and asked for more maximalism and fancier motion |
| 2026-12-05 | Wide display type extends to page titles, and the spotlight counts as a light | Part of take 2 |
| 2026-12-05 | A procedural three.js desk on sign-in and register, with a performance governor and a flat fallback | The user asked to consider 3D models; procedural geometry keeps it free of asset files |
| 2026-12-07 | Menu items draw the focus outline 2px inside the item instead of 2 to 3px outside | Items sit 2px apart, so an outside ring would overlap the next item |
| 2026-12-07 | On narrow phones the app bar drops the avatar: at 374px and below for admins, who also have the menu key, and at 340px and below for everyone | The app bar must fit without sideways scrolling |
| 2026-12-07 | Dragging the 3D desk turns it up to about 25° each way, and it springs back on release. On touch screens a sideways drag turns it and a vertical swipe still scrolls the page | The user asked to be able to rotate the desk a little. This departs from the rule that pointer parallax follows a mouse only |
| 2026-12-07 | An LED meter loader with real progress replaces the flat desk as the first thing on the stage; the flat desk is only a fallback | The user disliked the flat desk flashing before the 3D one |
| 2026-12-07 | A denser, more realistic desk (8 channels, studio lighting, matte materials, AgX, ambient occlusion, depth of field), zoomed out to show the whole console | The user asked for a more real and detailed model, better lighting and a wider view, and then for less shine and no flashing |
| 2026-12-07 | The desk and the sign-in panel meet through a fade instead of a hard edge | The user found the cut between the model and the form blunt |
| 2026-12-07 | Devices that cap the browser at 30fps get the flat desk | Keeps the 60fps rule |
| 2026-12-08 | No ticker band on the lobby | The user disliked the rotated band under the page title |
| 2026-12-08 | The lobby is two independent columns on wide screens: start and your stats on the left, ongoing and finished battles on the right. Stats are their own module. A new player sees the scoring card in the right column | The user found the first layout uneven, with space wasted under the start module |
| 2026-12-08 | Motion stays the animation library but is wired in only with its first component; until then everything animates with CSS, `requestAnimationFrame` and view transitions | No component used Motion, yet every page load fetched its features (about 20 kB gzipped) |
| 2026-12-08 | On a wrong guess the red screen edge shakes instead of the round card | Shaking the card again on a second miss would mean remounting it, which would take focus from the guess field |
| 2026-12-08 | The round desk's master legend reads "Full mix" instead of "Mix", although the stage list calls the fourth stage "Full" | "Full mix" names the master strip clearly for screen readers in the round |
| 2026-12-08 | A correct guess has no points flying into your score; the game-bar scores roll on their counters when they change | The battle score only updates when both players finish a round, so the flight landed on an unchanged score |
| 2026-12-08 | The prize does not roll down on a stage change; the spotlight and the fader carry the change | The desk shows a fixed points ladder, so there is no prize counter to roll |
| 2026-12-09 | Upload previews the chosen clip from its start, on the local file, and refuses a clip that ends after the song | The admin hears the clip players will get before it is processed |
| 2026-12-09 | Each ready song on Songs has its own Play key; one song plays at a time | Admins check a song without leaving the list |
| 2026-12-09 | The Upload processing list is filled from the server, so songs still processing survive a reload | The list used to show only uploads from the current visit |
| 2026-12-09 | Status LEDs are flat color, no halo, no pulse or chase | User preference: simpler, calmer status lights |
| 2026-12-09 | The game bar shows scores only while the battle is playing; before it the middle reads "Waiting" or "Pick songs", after it the result word | The results page shows the final scores loudly, so the bar would repeat them |
| 2026-12-09 | The way home from a battle is a "Back to battles" item in the game bar menu, not a logo link; cancelling a lobby stays a key in the waiting room and the menu's Forfeit appears only from lineup picking on | Keeps the bar to the two sides, the middle and one key |
| 2026-12-09 | The result headline uses `display-result` but shrinks to fit its longest word (125cqi divided by the letter count), so "Cancelled" fits at 320px | 25cqi with a 64px floor overflows long words on small phones |
| 2026-12-09 | A won result headline is green and a lost one red, each with its own shadow shades; a draw and a cancelled battle keep the default | One meaning per light: green for correct, red for wrong |
| 2026-12-09 | Below a 760px auth container the sign-in desk line drops to the `display-card` size | On phones the desk line was louder than the "Sign in" heading |
| 2026-12-09 | Figures in counts like "Round 2 of 3" are mono, and usernames in legends keep their case | Numbers read as values everywhere; names are not hardware labels |
