---
# gstack: design-md-format=spec
name: "aux/battles"
description: "A club booth in the dark: raw concrete structure, hairline grid, and one amber beam on whatever is live."
colors:
  room: "#060605"
  panel: "#131312"
  raised: "#1C1C1A"
  hover: "#262624"
  groove: "#030303"
  seam: "#2C2C29"
  edge: "#706F6A"
  ink: "#EDECE8"
  muted: "#A6A49E"
  placeholder: "#8F8D87"
  amber: "#FFB224"
  on-amber: "#1A1204"
  cyan: "#5BC0FF"
  green: "#45D97E"
  red: "#FF5B4F"
typography:
  display-result:
    fontFamily: "Archivo Variable"
    fontWeight: 900
    fontVariation: "'wdth' 125"
    fontSize: "clamp(64px, 25cqi, 104px)"
    lineHeight: 0.84
    letterSpacing: "-0.04em"
  display-title:
    fontFamily: "Archivo Variable"
    fontWeight: 900
    fontVariation: "'wdth' 125"
    fontSize: "clamp(44px, 10cqi, 84px)"
    lineHeight: 0.84
    letterSpacing: "-0.04em"
  display-entry:
    fontFamily: "Archivo Variable"
    fontWeight: 900
    fontVariation: "'wdth' 125"
    fontSize: "clamp(34px, 7cqi, 60px)"
    lineHeight: 0.86
    letterSpacing: "-0.035em"
  display-card:
    fontFamily: "Archivo Variable"
    fontWeight: 900
    fontVariation: "'wdth' 125"
    fontSize: "clamp(26px, 5cqi, 40px)"
    lineHeight: 0.9
    letterSpacing: "-0.03em"
  lede:
    fontFamily: "Archivo Variable"
    fontWeight: 400
    fontSize: "17px"
    lineHeight: 1.5
  body:
    fontFamily: "Archivo Variable"
    fontWeight: 400
    fontSize: "15px"
    lineHeight: 1.5
  small:
    fontFamily: "Archivo Variable"
    fontWeight: 400
    fontSize: "13px"
    lineHeight: 1.5
  field-label:
    fontFamily: "Archivo Variable"
    fontWeight: 500
    fontSize: "14px"
    lineHeight: 1.5
  control:
    fontFamily: "Archivo Variable"
    fontWeight: 600
    fontSize: "15px"
    lineHeight: 1
  legend:
    fontFamily: "Archivo Variable"
    fontWeight: 500
    fontSize: "12px"
    lineHeight: 1
  bracket:
    fontFamily: "Chivo Mono Variable"
    fontWeight: 500
    fontSize: "12px"
    lineHeight: 1.2
    letterSpacing: "0.08em"
  readout:
    fontFamily: "Chivo Mono Variable"
    fontWeight: 500
    fontSize: "40px"
    lineHeight: 1
    fontFeature: "tnum"
rounded:
  none: "0px"
  full: "9999px"
spacing:
  gutter: "clamp(16px, 4vw, 40px)"
  shell: "1240px"
components:
  button-primary:
    backgroundColor: "{colors.amber}"
    textColor: "{colors.on-amber}"
    typography: "{typography.control}"
    rounded: "{rounded.none}"
    padding: "0 18px"
    height: "44px"
  button-secondary:
    backgroundColor: "{colors.raised}"
    textColor: "{colors.ink}"
    typography: "{typography.control}"
    rounded: "{rounded.none}"
    padding: "0 18px"
    height: "44px"
  button-ghost:
    backgroundColor: "transparent"
    textColor: "{colors.muted}"
    rounded: "{rounded.none}"
    padding: "0 12px"
    height: "44px"
  button-pressed:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.panel}"
    rounded: "{rounded.none}"
  toggle:
    backgroundColor: "{colors.raised}"
    textColor: "{colors.muted}"
    rounded: "{rounded.none}"
    padding: "0 10px"
    height: "46px"
  toggle-on:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.panel}"
    rounded: "{rounded.none}"
  input:
    backgroundColor: "{colors.groove}"
    textColor: "{colors.ink}"
    rounded: "{rounded.none}"
    padding: "0 14px"
    height: "48px"
  panel:
    backgroundColor: "{colors.panel}"
    rounded: "{rounded.none}"
    padding: "24px 22px"
  row:
    backgroundColor: "{colors.groove}"
    rounded: "{rounded.none}"
    padding: "10px 14px"
    height: "64px"
  avatar:
    backgroundColor: "{colors.hover}"
    textColor: "{colors.ink}"
    rounded: "{rounded.full}"
    size: "34px"
---

# Design System: aux/battles

## Overview

**Creative North Star: "A club booth in the dark: raw concrete structure, hairline grid, and one amber beam on whatever is live."**

aux/battles is a two-player song-guessing game: you hear your opponent's song one stem at a time (drums, bass, melody, full mix), and earlier correct guesses score more. The interface is the booth, not the gear. Surfaces are flat concrete greys separated by 1px hairlines, the structure shows (crosshair marks at panel corners, hairline columns between the four channels), and light is rationed: amber marks what is live or yours, and a single haze beam falls on the playing channel.

The chrome (home, upload, songs, admin) is calm and dense. The battle is the loudest part: the beam walks across the channels, numbers roll, and correct and wrong guesses get authored moments. The anti-reference is the previous "studio console" system (`docs/work/KER-29-shots/before-*.png`): indicator lamps, brushed metal, corner fasteners, paper name strips, a needle dial, extruded title shadows and rounded corners. None of it comes back.

**Key Characteristics:**
- Concrete neutrals with no blue tint, depth from fill steps and hairlines only.
- Square corners everywhere; the avatar is the one circle.
- Amber is rare and means "live or mine"; cyan is the opponent.
- Wide heavy Archivo for display, Chivo Mono for numbers and bracket labels.
- State is a word, a fill inversion or a thin bar, never a light.

### Vocabulary

Use these words for UI parts in code reviews, tickets and copy about the interface. They live here only, not in `docs/internals/00_glossary.md`, which holds game terms.

| Word | What it is | Was | Code |
| --- | --- | --- | --- |
| panel | a bordered container with crosshair marks | module | `.card`, `.card-pop` |
| button | anything that performs an action | key | `.btn` / `.btn-face` |
| toggle | a choice that stays on or off: tabs, segmented options | latch | `.toggle` / `.toggle-face` |
| heading label | a panel's title: a bracket label followed by a hairline that runs to the panel edge | plate | `.card-title` |
| bracket label | mono uppercase text between amber `[ ]` marks | tape | `.bracket` |

The old system's names for indicator lamps and corner fasteners are retired with the parts themselves; do not reintroduce them.

### References

| Image | Borrowed | Not borrowed |
| --- | --- | --- |
| [structure-architecture-board.png](docs/design-refs/structure-architecture-board.png) | Raw concrete greys, exposed structure, hairline grid lines, crosshair registration marks, the mono bracket caption (`[ A NEW SPATIAL LANGUAGE ]`) | Photography, the logo and its lowercase wordmark, white and light surfaces, rounded photo tiles, circular type |
| [light-dj-booth.png](docs/design-refs/light-dj-booth.png) | One warm beam through haze on the live spot, everything else in the dark, film grain | Photography and figures, the red-orange hue (the beam is the product amber), bokeh, colour washing the whole frame |

## Colors

A near-black concrete ramp with four signal colours, each with one job. Values live in [theme.css](web/src/styles/theme.css); components use the tokens, never hex.

### Primary
- **Booth Amber** (`amber`, #FFB224): the live thing and the player's own things. The primary button, the now-playing channel (points, fader fill, beam), bracket marks, the current-page nav underline, my score, links, focus rings, the caret and text selection. Text on it is **Amber Ink** (`on-amber`, #1A1204).

### Secondary
- **Opponent Cyan** (`cyan`, #5BC0FF): the opponent's name and score, and nothing else.

### Tertiary
- **Signal Green** (`green`, #45D97E) and **Signal Red** (`red`, #FF5B4F): the result of a guess or a battle (correct, won; wrong, lost), errors, the urgent timer and the clip zone of a meter.

### Neutral
- **Room** (`room`, #060605): the page behind everything, and the only surface that carries grain.
- **Panel** (`panel`, #131312): panels, the app bar, the battle bar, dialogs, menus.
- **Raised** (`raised`, #1C1C1A): buttons and toggles at rest, menu highlight, stat cells, the master strip.
- **Hover** (`hover`, #262624): avatar fill and empty track of the seek bar and clip bar.
- **Groove** (`groove`, #030303): wells set into a panel: inputs, rows, meters, the player, level meters.
- **Seam** (`seam`, #2C2C29): hairlines and empty bar tracks. Decorative only; it is not a control border.
- **Edge** (`edge`, #706F6A): control borders, idle fader fills, idle meter segments and the crosshair marks. 3.69:1 on panel, so input borders meet 3:1.
- **Ink** (`ink`, #EDECE8): text, hover borders, and the fill of an on toggle or pressed button.
- **Muted** (`muted`, #A6A49E): secondary text, legends, idle nav (7.46:1 on panel).
- **Placeholder** (`placeholder`, #8F8D87): input placeholders, above 6:1 on groove.

### Named Rules
**The One Beam Rule.** The amber haze beam appears once per screen, on the battle desk and the sign-in desk only. Home, upload and admin get no beam, because a light that is everywhere stops meaning "live".

**The Amber Means Mine Rule.** Amber covers the primary action, the now-playing strip, bracket marks, the nav underline and my score. Adding it anywhere else dilutes the one signal the battle depends on.

**The Cyan Is Them Rule.** Cyan is reserved for the opponent, so the two players are told apart by colour as well as by side and name.

## Typography

**Display Font:** Archivo Variable at width 125 (with ui-sans-serif, system-ui)
**Body Font:** Archivo Variable at width 100
**Label/Mono Font:** Chivo Mono Variable (with ui-monospace)

**Character:** Archivo's width axis is the volume knob: wide and heavy for the moments that shout, normal width for everything you read. Chivo Mono gives numbers and bracket labels a printed, instrument-like cadence.

### Hierarchy
- **Display** (900, width 125, uppercase, tight negative tracking): page titles `display-title`, the result word `display-result` sized to fit its longest word, the sign-in desk line `display-entry` (drops to `display-card` below a 760px auth container), and dialog and info titles `display-card`. Classes in [ui.css](web/src/styles/ui.css) and [desk.css](web/src/styles/desk.css).
- **Lede** (400, 17px, 50ch max): one line under a page title.
- **Body** (400, 15px, 1.5): running text. **Small** (13px): row details, hints, status words.
- **Control** (600, 15px): buttons; toggles are 14px 600 and tabs 15px 800.
- **Legend** (500, 12px, muted, sentence case): captions above readouts and under channel names.
- **Bracket label** (Chivo Mono 500, 12px, 0.08em, uppercase): see Components.
- **Readouts** (Chivo Mono, tabular): level meter 40px, stepper 32px, channel points 20px, count-in 96px, scores and times.

### Named Rules
**The One Tracked Label Rule.** The bracket label is the only uppercase tracked label. Nav, toggles, tabs, legends, buttons and field labels are sentence case. Display titles are uppercase too, but with negative tracking at display sizes; they are not labels. Source text stays sentence case and the uppercase comes from CSS, so screen readers and copied text get normal case.

**The Flat Type Rule.** No text shadows or extruded title shadows. Weight and width carry the volume. The one exception is `.desk-line`, the sign-in headline over the 3D desk, whose soft dark shadow keeps it readable over the moving scene.

## Layout

Content sits in a `shell`: 1240px max plus a `clamp(16px, 4vw, 40px)` gutter on each side ([layout.css](web/src/styles/layout.css)). Pages pad 28px on top (40px from 640px) and 64px below. Layout responds to container queries more than viewport media queries: the app bar shows its nav from a 640px container, home splits 5fr / 7fr from 900px, info cards 7fr / 5fr from 760px, rows move their status to a third column from 520px, the auth page splits 1.15fr / 1fr from 760px. The songs table becomes a subgrid table from 64rem, and below 40rem the guess bar sticks to the bottom of the screen.

The hairline grid is structural: the in-game desk is four equal channel columns split by seam lines, stat cells are separated by 1px seam gaps, and adjacent toggles share borders (`border-left-width: 0`) so a group reads as one ruled strip. Panel padding is 24px by 22px (`card-pop` 32px by 28px), and gaps step through 8, 12, 16, 20 and 24px.

## Elevation & Depth

Flat. There are no drop shadows and no glows. Depth comes from three things: fill steps (`groove` wells below `panel`, `raised` controls above it), 1px borders (`seam` for structure, `edge` for controls), and the scrim behind dialogs (`room` at 80%). Menus and dialogs are `panel` with an `edge` border and no shadow.

Two box-shadows exist and neither is depth: the avatar's 2px panel plus 1px edge ring, and the 4px inset red frame of the wrong-guess moment.

### Named Rules
**The Light Is Not Elevation Rule.** The amber beam and the faint amber wash on the full-mix stage are light falling on a surface, not lift. Nothing else glows.

**The Grain Stays On The Floor Rule.** A static `feTurbulence` grain (`--grain` in [theme.css](web/src/styles/theme.css)) covers `room` on `html` and the sign-in hero. It never animates and never sits on panels, so content surfaces stay clean and readable.

## Shapes

Square corners everywhere: `--radius-*` is reset in [theme.css](web/src/styles/theme.css), leaving only `full`, which the avatar uses. Hard corners match poured concrete and the hairline grid; one circle makes the person stand out from the hardware.

Panels carry crosshair marks: a 9px `+` drawn in `edge`, inset 8px into each corner, from the `--marks` gradient stack. They are background images, so they cost no markup and never shift layout. Borders are 1px solid; the file well is the one dashed border, because it is a drop target. Bars are thin flat strips: 3px stepper bar, 4px level bar and seek track, 6px clip bar.

## Components

### Buttons
Flat slabs with a 1px line; nothing is lit or bevelled ([ui.css](web/src/styles/ui.css)).
- **Shape:** square, 44px tall, 18px side padding; icon buttons are 44px square.
- **Primary:** solid `amber` with `on-amber` text and an amber border.
- **Secondary:** `raised` with a `seam` border and `ink` text. **Ghost:** transparent and `muted`. **Destructive:** secondary with `red` text.
- **Hover:** the border turns `ink`; the fill never brightens. **Press:** the face moves down 1px. **Pressed state** (`aria-pressed="true"`, the transport button): `ink` fill with `panel` text, the same inversion as a toggle.
- **Focus:** 2px `amber` outline at a 3px offset. **Disabled:** 50% opacity, `not-allowed` cursor.

### Toggles
Tabs and segmented choices share `.toggle` / `.toggle-face`.
- **Off:** `raised` with an `edge` border and `muted` text. **Hover:** `ink` border and text.
- **On:** `ink` fill with `panel` text. The inversion is the state, so nothing else is needed to show it.
- Groups butt together with shared borders. Tabs are 50px tall at 15px 800; segmented options are 46px at 15px 600, tabular.

### Panels
- **Corner style:** square, with crosshair marks.
- **Background:** `panel` with a 1px `seam` border, no shadow.
- **Heading label:** the bracket label followed by a seam hairline to the panel edge.
- **Padding:** 24px by 22px, gap 20px. A panel never sits inside another panel; nested content uses `groove` wells and rows instead.

### Inputs / Fields
- **Style:** `groove` fill, 1px `edge` border, 48px tall, 16px text, `amber` caret.
- **Hover:** `ink` border. **Focus:** `amber` border plus the focus ring. **Error:** `red` border, with the message below in `red` 13px. **Disabled:** 50% opacity.
- **Stepper:** minus and plus icon buttons around a 32px mono number, with a 3px `amber` bar under the row showing value over maximum (`--fill`).

### Rows
Lists of battles, songs and uploads ([rows.css](web/src/styles/rows.css)). `groove` fill, `seam` border that turns `edge` on hover, 64px minimum. Title 600 and up to two lines; sub-line 13px muted; the score line and a status word sit on the right.

### Status words
State is a word in its signal colour, set with `data-tone` on `.badge` or `.row-status` (amber, green, red, gray): "Won" in green, "Lost" in red, "Cancelled" in muted, processing states as plain words. The word carries the meaning, so colour never stands alone.

### Navigation
App bar: `panel`, sticky, with a `seam` bottom border. Nav links are 14px 600 sentence case, `muted` at rest, `raised` fill on hover, `ink` when current with a 2px `amber` underline. Below a 640px bar the nav moves into the menu, which uses the same underline. The battle bar replaces the app bar during a battle: my name and amber score on the left, the round and timer in the middle, cyan score and the opponent's name on the right.

### Bracket label
`.bracket`: Chivo Mono 12px 500, 0.08em tracking, uppercase, `ink` text between `amber` brackets. The brackets come from `::before` / `::after` with empty alt text (`content: '[' / ''`), so assistive technology reads only the word. Used for panel headings and channel names. Never on user text such as file names: the uppercase transform rewrites it and `inline-flex` defeats the ellipsis.

### Meters
Flat continuous bars, no segments lit like lamps and no needle.
- **Channel meters** (in-game desk, [desk.css](web/src/styles/desk.css)): 6px `groove` columns; level cells in `edge`, `amber` in the hot zone, `red` at clip.
- **Faders:** an 8px slot filled from the bottom, `edge` at rest, `amber` on the now-playing channel.
- **Level meter** ([level-meter.tsx](web/src/components/level-meter.tsx)): a legend, a 40px mono number and a 4px `amber` bar. It replaces the old needle dial: the number is exact and the bar is glanceable. The readout stays inside the `figcaption` so the figure's accessible name includes it.

### In-game desk
[desk.tsx](web/src/components/desk/desk.tsx): four channel columns (drums, bass, melody, master) split by seam hairlines, each with a bracket-label name, its points (amber when now, struck through once past), a legend, a fader and meters. The `.desk-beam` cone slides to the live channel on the spring curve; the master strip sits on `raised`.

### Motion
Colour and border changes run at 100 to 150ms linear or ease-out; a press is 90ms. Faders, the beam and counters use the spring (`--ease-spring`, a sampled `linear()` with a cubic-bezier fallback, about 775ms). Counters roll on mono digit strips. The authored battle moments (count-in, desk power-on, correct sweep, wrong edge flash and shake, reveal flip, results rise) live in [moments.css](web/src/styles/moments.css). Under reduced motion every moment keeps its colour and number and drops the movement.

### 3D sign-in desk
A procedural three.js mixing desk behind the sign-in and register forms ([desk-scene/](web/src/features/auth/desk-scene/); palette, lights and finish live in [look.ts](web/src/features/auth/desk-scene/look.ts); material roughness and a few base tints in [materials.ts](web/src/features/auth/desk-scene/materials.ts)).
- **Materials:** matte concrete cheeks and matte graphite panels and knob caps. No brushed or polished finish.
- **Light:** one warm key spotlight, a dim fill, and the amber beam with haze and drifting dust as the only strong light. The fader cap of the playing channel tints amber.
- **Kept hardware (user decision):** screws, paper name strips, VU dials, cables and the lit segment meter ladders ([bridge.ts](web/src/features/auth/desk-scene/bridge.ts), `LOOK.meter`) stay on the 3D desk, restyled matte. The no-LED rule covers the 2D client only; the 3D desk is a picture of real hardware.
- **Labels:** printed panel legends and channel names are painted in Archivo (channel names between mono amber brackets) so they stay legible at the camera's distance.
- **Fallbacks:** under reduced motion it renders one still frame. The flat CSS desk appears when WebGL2 is missing or slow, the scene fails, or loading takes too long. The canvas is `aria-hidden`; the heading and form carry the meaning.

## Do's and Don'ts

### Do:
- **Do** take every colour from [theme.css](web/src/styles/theme.css) tokens, with `seam` for structure and `edge` for anything a user operates.
- **Do** show state with a word in its signal colour, an inverted `ink` fill, or a thin amber bar.
- **Do** keep corners square; only the avatar is round.
- **Do** put numbers in Chivo Mono with tabular figures, and roll them when they change.
- **Do** use the bracket label for headings and channel names, and sentence case for everything else.
- **Do** keep the focus ring visible: 2px `amber`, 2 to 3px offset.

### Don't:
- **Don't** add drop shadows, glows, text shadows or extruded titles; depth is fills and hairlines.
- **Don't** add indicator lamps, metal textures, corner fasteners, paper name strips or a needle dial to the 2D client.
- **Don't** put the amber beam on any screen except the battle desk and the sign-in desk.
- **Don't** animate the grain or put it on panels.
- **Don't** use amber for decoration, or cyan for anything that is not the opponent.
- **Don't** add another uppercase tracked label style.
- **Don't** use photography; the references lend structure and light, not images.
