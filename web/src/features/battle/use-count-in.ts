import { useEffect, useState } from 'react'

import type { RoundView } from '@/api/battles'
import { stages } from '@/components/game/stages'
import { useReducedMotion } from '@/hooks/use-reduced-motion'

export const TICK = 767
export const FROM = 3

const isNewRound = (round: RoundView) =>
  round.myStage === stages[0].id && round.myAttempts === 0 && !round.myFinished

const storageKey = (roundId: string) => `counted-in:${roundId}`

function countedIn(roundId: string) {
  try {
    return sessionStorage.getItem(storageKey(roundId)) !== null
  } catch {
    return false
  }
}

function markCountedIn(roundId: string) {
  try {
    sessionStorage.setItem(storageKey(roundId), '1')
  } catch {}
}

function powerOf(countIn: boolean, count: number) {
  if (!countIn) return undefined
  return count > 0 ? 'off' : 'on'
}

export function useCountIn(round: RoundView) {
  const reduced = useReducedMotion()
  const [countIn] = useState(() => isNewRound(round) && !reduced && !countedIn(round.id))
  const [count, setCount] = useState(countIn ? FROM : 0)

  useEffect(() => {
    if (!countIn) return
    markCountedIn(round.id)
    const timers = Array.from({ length: FROM }, (_, i) =>
      window.setTimeout(() => setCount(FROM - 1 - i), TICK * (i + 1)),
    )
    return () => timers.forEach((timer) => window.clearTimeout(timer))
  }, [countIn, round.id])

  return { count, countIn, power: powerOf(countIn, count) }
}
