export type Signal = 'drums' | 'bass' | 'melody' | 'full'
export type Meter = { level: number; peak: number; peakAt: number }

export const STAGE_SIGNALS: readonly Signal[] = ['drums', 'bass', 'melody', 'full']

export const SEGMENTS = 12
export const STILL_LEVEL = 0.62

const SHAPES: Record<Signal, (t: number, kick: number, hat: number) => number> = {
  drums: (_, kick, hat) => 0.2 + 0.62 * kick + 0.08 * hat,
  bass: (t, kick) => 0.5 + 0.14 * Math.sin(t * Math.PI) + 0.12 * kick,
  melody: (t) => 0.42 + 0.2 * Math.abs(Math.sin(t * 2.8)) + 0.07 * Math.sin(t * 7.3),
  full: (t, kick) => 0.56 + 0.3 * kick + 0.06 * Math.sin(t * 2.1),
}

export function signal(source: Signal, t: number, side: number) {
  const kick = Math.exp(-((t % 0.5) / 0.5) * 6)
  const hat = Math.exp(-((t % 0.25) / 0.25) * 10)
  const wobble = 0.035 * Math.sin(t * 37.3 + side * 1.7) + 0.025 * Math.sin(t * 83.1 + side)
  return SHAPES[source](t, kick, hat) + wobble - side * 0.04 * (0.5 + 0.5 * Math.sin(t * 1.3))
}

export const newMeter = (): Meter => ({ level: 0, peak: 0, peakAt: 0 })

export function stepMeter(meter: Meter, target: number, dt: number, t: number) {
  meter.level = target > meter.level ? target : Math.max(target, meter.level - dt * 1.4)
  const lit = Math.round(Math.min(1, Math.max(0, meter.level)) * SEGMENTS)
  if (lit >= meter.peak) {
    meter.peak = lit
    meter.peakAt = t
  } else if (t - meter.peakAt > 0.65) {
    meter.peak = Math.max(lit, meter.peak - 1)
    meter.peakAt = t - 0.59
  }
  return lit
}
