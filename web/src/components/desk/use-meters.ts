import { type RefObject, useEffect } from 'react'

import { newMeter, SEGMENTS, type Signal, signal, STILL_LEVEL, stepMeter } from './meter-signal'

export type MeterMotion = 'live' | 'still' | 'frozen'

export function useMeters(ref: RefObject<HTMLElement | null>, motion: MeterMotion) {
  useEffect(() => {
    const root = ref.current
    if (!root || motion === 'frozen') return
    const meters = Array.from(root.querySelectorAll<HTMLElement>('.meter'), (node, index) => ({
      ...newMeter(),
      node,
      segments: Array.from(node.children).reverse(),
      offset: index * 0.17,
      side: node.previousElementSibling ? 1 : 0,
      shownLit: -1,
      shownPeak: -1,
    }))
    const source = (node: HTMLElement) => node.dataset.sig as Signal | undefined
    const paint = (meter: (typeof meters)[number], lit: number, peak: number) => {
      if (lit === meter.shownLit && peak === meter.shownPeak) return
      meter.segments.forEach((segment, i) =>
        segment.toggleAttribute('data-on', i < lit || i === peak - 1),
      )
      meter.shownLit = lit
      meter.shownPeak = peak
    }

    if (motion === 'still') {
      for (const meter of meters) {
        paint(meter, source(meter.node) ? Math.round(STILL_LEVEL * SEGMENTS) : 0, 0)
      }
      return
    }

    let frame = 0
    let last = 0
    let onScreen = false
    const tick = (now: number) => {
      const t = now / 1000
      const dt = Math.min(0.05, Math.max(0, (now - last) / 1000))
      last = now
      for (const meter of meters) {
        const sig = source(meter.node)
        const lit = stepMeter(meter, sig ? signal(sig, t + meter.offset, meter.side) : 0, dt, t)
        paint(meter, lit, meter.peak)
      }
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
    const observer =
      typeof IntersectionObserver === 'function'
        ? new IntersectionObserver(([entry]) => {
            onScreen = entry?.isIntersecting ?? false
            sync()
          })
        : undefined
    if (observer) observer.observe(root)
    else {
      onScreen = true
      sync()
    }
    document.addEventListener('visibilitychange', sync)
    return () => {
      observer?.disconnect()
      document.removeEventListener('visibilitychange', sync)
      cancelAnimationFrame(frame)
    }
  }, [ref, motion])
}
