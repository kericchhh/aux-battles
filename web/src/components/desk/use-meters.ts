import { type RefObject, useEffect } from 'react'

import { watchInView } from '@/hooks/use-in-view'
import { newMeter, SEGMENTS, type Signal, signal, STILL_LEVEL, stepMeter } from './meter-signal'

export type MeterMotion = 'live' | 'still' | 'frozen'

type LiveMeter = ReturnType<typeof collectMeters>[number]

function collectMeters(root: HTMLElement) {
  return Array.from(root.querySelectorAll<HTMLElement>('.meter'), (node, index) => ({
    ...newMeter(),
    node,
    segments: Array.from(node.children).reverse(),
    offset: index * 0.17,
    side: node.previousElementSibling ? 1 : 0,
    shownLit: -1,
    shownPeak: -1,
  }))
}

const source = (node: HTMLElement) => node.dataset.sig as Signal | undefined

function paint(meter: LiveMeter, lit: number, peak: number) {
  if (lit === meter.shownLit && peak === meter.shownPeak) return
  meter.segments.forEach((segment, i) =>
    segment.toggleAttribute('data-on', i < lit || i === peak - 1),
  )
  meter.shownLit = lit
  meter.shownPeak = peak
}

function paintStill(meters: LiveMeter[]) {
  for (const meter of meters) {
    paint(meter, source(meter.node) ? Math.round(STILL_LEVEL * SEGMENTS) : 0, 0)
  }
}

function paintFrame(meters: LiveMeter[], t: number, dt: number) {
  for (const meter of meters) {
    const sig = source(meter.node)
    const lit = stepMeter(meter, sig ? signal(sig, t + meter.offset, meter.side) : 0, dt, t)
    paint(meter, lit, meter.peak)
  }
}

function animate(root: HTMLElement, meters: LiveMeter[]) {
  let frame = 0
  let last = 0
  let onScreen = false
  const tick = (now: number) => {
    const dt = Math.min(0.05, Math.max(0, (now - last) / 1000))
    last = now
    paintFrame(meters, now / 1000, dt)
    frame = requestAnimationFrame(tick)
  }
  const sync = () => {
    const run = onScreen && !document.hidden
    if (run && !frame) {
      last = performance.now()
      frame = requestAnimationFrame(tick)
    } else if (!run && frame) {
      cancelAnimationFrame(frame)
      frame = 0
    }
  }
  const stopWatching = watchInView(root, (visible) => {
    onScreen = visible
    sync()
  })
  document.addEventListener('visibilitychange', sync)
  return () => {
    stopWatching()
    document.removeEventListener('visibilitychange', sync)
    cancelAnimationFrame(frame)
  }
}

export function useMeters(ref: RefObject<HTMLElement | null>, motion: MeterMotion) {
  useEffect(() => {
    const root = ref.current
    if (!root || motion === 'frozen') return
    const meters = collectMeters(root)
    if (motion === 'still') {
      paintStill(meters)
      return
    }
    return animate(root, meters)
  }, [ref, motion])
}
