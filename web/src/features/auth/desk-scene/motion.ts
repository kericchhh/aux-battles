import { Color, Matrix4, Quaternion, Vector3 } from 'three'

import {
  signal,
  type Signal,
  STILL_LEVEL,
  SEGMENTS,
  stepMeter,
} from '@/components/desk/meter-signal'
import { type DeskParts, type Spring, spring } from './build'
import type { buildSpotlight } from './lighting'
import {
  CAP_LINE_Y,
  CAP_Y,
  CHANNELS,
  FADER,
  FULL,
  GROUP_FADERS,
  GROUPS,
  LOOK,
  MASTER,
  MASTER_CAP,
} from './look'

const clamp01 = (value: number) => Math.min(1, Math.max(0, value))

export function stepSpring(s: Spring, stiffness: number, damping: number, h: number) {
  s.vel += (-stiffness * (s.v - s.t) - damping * s.vel) * h
  s.v += s.vel * h
}

const settle = (s: Spring) => {
  s.v = s.t
  s.vel = 0
}

const groupCenter = (group: number) => {
  const members = CHANNELS.filter((channel) => channel.group === group)
  return members.reduce((sum, channel) => sum + channel.x, 0) / members.length
}

function meterTarget(source: unknown, smooth: number, channel: number, still: boolean) {
  if (!source) return 0
  return still ? STILL_LEVEL - (channel % 3) * 0.06 : smooth
}

export function createMotion(
  parts: DeskParts,
  light: ReturnType<typeof buildSpotlight>,
  shadowsDirty: () => void,
) {
  const { channels, master, caps, segments, segmentColors, dials } = parts
  const spot = spring(groupCenter(0))
  const wide = spring(0)
  const matrix = new Matrix4()
  const at = new Vector3()
  const size = new Vector3()
  const upright = new Quaternion()
  let bus: Signal = GROUPS[0] ?? 'drums'
  let shadowKey = Number.NaN
  const capBase = new Color(LOOK.fader)
  const capLit = new Color(LOOK.amber)
  const capTint = new Color()
  const masterIndex = channels.length + GROUP_FADERS.length

  function snap() {
    for (const channel of channels) {
      settle(channel.fader)
      channel.lit = channel.litTarget
    }
    settle(master.fader)
    master.lit = master.litTarget
    settle(spot)
    settle(wide)
  }

  function applyStage(stage: number, animate: boolean) {
    const full = stage === FULL
    for (const channel of channels) {
      const on = full || channel.group === stage
      channel.litTarget = on && !full ? 1 : 0
      channel.fader.t = on ? channel.up : channel.rest
      channel.source = on ? channel.signal : undefined
    }
    master.litTarget = full ? 1 : 0
    bus = GROUPS[stage] ?? 'full'
    spot.t = full ? 0.1 : groupCenter(stage)
    wide.t = full ? 1 : 0
    if (!animate) snap()
  }

  function placeCap(index: number, x: number, v: number, width: number, line: boolean) {
    const z = FADER.z + v * FADER.travel
    size.set(width, 1, 1)
    caps.bodies.setMatrixAt(index, matrix.compose(at.set(x, CAP_Y, z), upright, size))
    if (line) caps.lines.setMatrixAt(index, matrix.compose(at.set(x, CAP_LINE_Y, z), upright, size))
    return z * (index + 1)
  }

  function placeCaps() {
    let key = 0
    channels.forEach((channel, i) => {
      key += placeCap(i, channel.x, channel.fader.v, 1, true)
    })
    GROUP_FADERS.forEach((group, i) => {
      key += placeCap(channels.length + i, MASTER.x + group.dx, group.v, 1, true)
    })
    key += placeCap(masterIndex, MASTER.x, master.fader.v, MASTER_CAP, false)
    caps.masterLine.position.set(MASTER.x, CAP_LINE_Y, FADER.z + master.fader.v * FADER.travel)
    if (Math.abs(key - shadowKey) < 1e-5) return
    shadowKey = key
    caps.bodies.instanceMatrix.needsUpdate = true
    caps.lines.instanceMatrix.needsUpdate = true
    shadowsDirty()
  }

  function meters(dt: number, t: number, still: boolean) {
    let changed = false
    channels.forEach((channel, c) => {
      const level = channel.source
        ? signal(channel.source, t + c * 0.17, 0) * (0.8 + (c % 3) * 0.1)
        : 0
      channel.smooth += (level - channel.smooth) * (1 - Math.exp(-dt / 0.16))
      const target = meterTarget(channel.source, channel.smooth, c, still)
      const lit = still ? Math.round(target * SEGMENTS) : stepMeter(channel.meter, target, dt, t)
      const peak = still ? 0 : channel.meter.peak
      if (lit === channel.shownLit && peak === channel.shownPeak) return
      channel.shownLit = lit
      channel.shownPeak = peak
      segmentColors.forEach((colors, i) => {
        const on = i < lit || i === peak - 1
        segments.setColorAt(c * SEGMENTS + i, on ? colors.on : colors.off)
      })
      changed = true
    })
    if (changed && segments.instanceColor) segments.instanceColor.needsUpdate = true
    dials.forEach((dial, side) => {
      const level = still ? STILL_LEVEL - side * 0.04 : clamp01(signal(bus, t + side * 0.013, side))
      dial.level = still ? level : dial.level + (level - dial.level) * (1 - Math.exp(-dt / 0.14))
      dial.needle.rotation.z = 0.82 - dial.level * 1.5
    })
  }

  function placeBeam(t: number) {
    const x = spot.v
    const spread = clamp01(wide.v)
    const { spot: lamp, beam, beamOpacity, dust } = light
    lamp.position.set(x, 6.6, 1.9)
    lamp.target.position.set(x, 0.55, 0.45)
    lamp.angle = LOOK.spot.angle + spread * 0.36
    lamp.intensity = LOOK.spot.intensity * (1 + spread * 0.5)
    lamp.target.updateMatrixWorld()
    beam.position.copy(lamp.position)
    beam.lookAt(lamp.target.position)
    const length = lamp.position.distanceTo(lamp.target.position) * 1.04
    const radius = length * Math.tan(0.12 + spread * 0.28)
    beam.scale.set(radius, radius, length)
    beamOpacity.value = LOOK.haze.opacity * (1 - spread * 0.35)
    dust.rotation.z = t * 0.07
  }

  function step(dt: number, t: number, still: boolean) {
    const steps = Math.max(1, Math.ceil(dt * 120))
    const h = dt / steps
    for (let k = 0; k < steps; k += 1) {
      for (const channel of channels) stepSpring(channel.fader, 150, 15, h)
      stepSpring(master.fader, 150, 15, h)
      stepSpring(spot, 55, 11, h)
      stepSpring(wide, 55, 12, h)
    }
    placeCaps()
    const ease = dt ? 1 - Math.exp(-dt / 0.07) : 0
    const strips = [...channels, master]
    strips.forEach((strip, i) => {
      strip.lit += (strip.litTarget - strip.lit) * ease
      const index = strip === master ? masterIndex : i
      caps.bodies.setColorAt(index, capTint.lerpColors(capBase, capLit, strip.lit))
    })
    if (caps.bodies.instanceColor) caps.bodies.instanceColor.needsUpdate = true
    meters(dt, t, still)
    placeBeam(t)
  }

  return { spot, wide, snap, applyStage, step }
}
