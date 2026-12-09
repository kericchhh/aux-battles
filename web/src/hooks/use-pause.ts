import { useState } from 'react'

import { useReducedMotion } from '@/hooks/use-reduced-motion'

export function usePause() {
  const reduced = useReducedMotion()
  const [paused, setPaused] = useState(false)

  return { paused, setPaused, reduced, moving: !paused && !reduced }
}

export type Pause = ReturnType<typeof usePause>
