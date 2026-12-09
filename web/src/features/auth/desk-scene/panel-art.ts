import { MathUtils } from 'three'

import { seeded } from './geometry'
import {
  BRIDGE_PLATE,
  CHANNEL_KNOBS,
  CHANNEL_LINES,
  CHANNELS,
  DB_MARKS,
  FADER,
  GROUP_FADERS,
  type Inks,
  KEYS_Z,
  MASTER,
  MASTER_CAP,
  MASTER_KEYS,
  MASTER_KNOBS,
  METER_MARKS,
  PANEL_Z0,
  SEG,
  TINY_KEYS,
  TINY_KEYS_Z,
  WIDTH,
} from './look'
import { brush, grime, printer } from './textures'

type Printer = ReturnType<typeof printer>

const ringRadius = (size: number) => 0.11 * size + 0.006

function base(g: CanvasRenderingContext2D, inks: Inks, s: number, width: number) {
  const { height } = g.canvas
  if (!inks.base) {
    brush(g)
    return
  }
  g.fillStyle = inks.base
  g.fillRect(0, 0, width, height)
  const random = seeded(3)
  for (const channel of CHANNELS) {
    const tone = random() > 0.5 ? '255 255 255' : '0 0 0'
    g.fillStyle = `rgb(${tone} / ${0.015 + random() * 0.03})`
    g.fillRect((channel.x - 0.25 + WIDTH / 2) * s, 0, 0.5 * s, height)
  }
  grime(g, 21)
}

function faderScale(p: Printer, inks: Inks, x: number, wide: number) {
  for (const [label, v] of DB_MARKS) {
    const z = FADER.z + v * FADER.travel
    const unity = label === '0'
    const reach = (unity ? 0.1 : 0.078) * wide
    p.line(x - 0.045 * wide, z, x - reach, z, unity ? 0.006 : 0.0038, inks.ink)
    p.line(x + 0.045 * wide, z, x + 0.065 * wide, z, 0.003, inks.faint)
    p.text(label, x - reach - 0.012, z, 0.024, unity ? inks.ink : inks.faint, 'right', 600)
  }
}

function printChannel(p: Printer, inks: Inks, x: number, dirty: boolean) {
  for (const knob of CHANNEL_KNOBS) {
    const kx = x + knob.dx
    const r = ringRadius(knob.size)
    if (dirty) p.halo(kx, knob.z, r + 0.03, 0.22)
    p.ring(kx, knob.z, r, inks.faint)
    if (!knob.label) continue
    const ink = inks[knob.ink ?? 'ink']
    if (knob.dx === 0) p.text(knob.label, x - r - 0.04, knob.z, 0.026, ink, 'right')
    else p.text(knob.label, x, knob.z, 0.022, ink)
  }
  for (const z of CHANNEL_LINES) p.line(x - 0.21, z, x + 0.21, z, 0.0035, inks.faint)
  for (const key of TINY_KEYS) p.text(key.label, x + key.dx, TINY_KEYS_Z + 0.07, 0.02, inks.ink)
  p.text('SOLO', x - 0.1, KEYS_Z + 0.085, 0.022, inks.ink)
  p.text('MUTE', x + 0.1, KEYS_Z + 0.085, 0.022, inks.ink)
  if (dirty) p.halo(x, FADER.z + 0.25 * FADER.travel, 0.16, 0.12)
  faderScale(p, inks, x, 1)
}

function printMaster(p: Printer, inks: Inks, dirty: boolean) {
  const mx = MASTER.x
  for (const knob of MASTER_KNOBS) {
    const kx = mx + knob.dx
    const r = ringRadius(knob.size)
    if (dirty) p.halo(kx, knob.z, r + 0.04, 0.22)
    p.ring(kx, knob.z, r, inks.faint, knob.size > 1 ? 21 : 11)
    if (knob.label) p.text(knob.label, kx, knob.z + r + 0.05, 0.028, inks.ink)
  }
  const monitor = MASTER_KNOBS.find((knob) => knob.size > 1)
  if (monitor) {
    for (let k = 0; k <= 10; k += 2) {
      const a = MathUtils.degToRad(-135 + k * 27)
      const r = ringRadius(monitor.size) + 0.06
      const kx = mx + monitor.dx
      p.text(String(k), kx + Math.sin(a) * r, monitor.z - Math.cos(a) * r, 0.024, inks.faint)
    }
  }
  for (const key of MASTER_KEYS) {
    p.text(key.label, mx + key.dx, key.z + 0.085, 0.022, inks.ink)
  }
  p.text('MIX', mx, KEYS_Z + 0.085, 0.024, inks.ink)
  p.line(mx - 0.98, -1.5, mx + 0.98, -1.5, 0.0035, inks.faint)
  p.line(mx - 0.98, -0.6, mx + 0.98, -0.6, 0.0035, inks.faint)
  p.line(mx - 0.98, -0.18, mx + 0.98, -0.18, 0.0035, inks.faint)
  for (const group of GROUP_FADERS) {
    faderScale(p, inks, mx + group.dx, 1)
    p.text(group.label, mx + group.dx, FADER.to + 0.07, 0.028, inks.ink)
  }
  faderScale(p, inks, mx, MASTER_CAP)
  p.text('MAIN', mx, FADER.to + 0.07, 0.03, inks.ink)
}

export function drawPanel(g: CanvasRenderingContext2D, inks: Inks) {
  const { width } = g.canvas
  const s = width / WIDTH
  base(g, inks, s, width)
  const dirty = Boolean(inks.base)
  const wear = dirty ? seeded(5) : undefined
  const p = printer(
    g,
    s,
    (x) => (x + WIDTH / 2) * s,
    (z) => (z - PANEL_Z0) * s,
    wear,
  )
  for (const channel of CHANNELS) printChannel(p, inks, channel.x, dirty)
  printMaster(p, inks, dirty)
}

export function drawBridge(g: CanvasRenderingContext2D, inks: Inks) {
  const { width } = g.canvas
  const s = width / BRIDGE_PLATE.width
  base(g, inks, s, width)
  const p = printer(
    g,
    s,
    (x) => (x + BRIDGE_PLATE.width / 2) * s,
    (y) => (BRIDGE_PLATE.height / 2 - y) * s,
  )
  CHANNELS.forEach((channel, index) => {
    p.text(String(index + 1), channel.x, -0.355, 0.04, inks.ink)
    for (const [label, segment] of METER_MARKS) {
      p.text(label, channel.x - 0.1, SEG.y0 + segment * SEG.pitch, 0.022, inks.faint, 'right', 600)
    }
  })
  p.text('L', MASTER.x - 0.5, -0.365, 0.04, inks.ink)
  p.text('R', MASTER.x + 0.5, -0.365, 0.04, inks.ink)
}
