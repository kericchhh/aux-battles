import { useQueryClient } from '@tanstack/react-query'
import { useEffect, useState, type CSSProperties } from 'react'

import { battleKeys, type Battle } from '@/api/battles'
import { useCountdown } from '@/hooks/use-countdown'
import { countLabel } from '@/lib/format'
import { Announce } from '@/components/live-message'

type CountdownProps = { battle: Battle; endsAt: string; seconds: number; receivedAt: number }

const warningFor = (seconds: number) =>
  seconds > 0 && seconds <= 10 ? `${countLabel(seconds, 'second')} left.` : ''

function useWarning(endsAt: string, seconds: number) {
  const text = warningFor(seconds)
  const [warning, setWarning] = useState({ endsAt, text })
  if (warning.endsAt !== endsAt || (!warning.text && text)) {
    setWarning({ endsAt, text })
  }
  return warning.endsAt === endsAt ? warning.text : ''
}

function useRefreshWhenExpired(expired: boolean, battleId: string) {
  const queryClient = useQueryClient()

  useEffect(() => {
    if (!expired) return
    const timer = window.setInterval(() => {
      void queryClient.invalidateQueries(
        { queryKey: battleKeys.detail(battleId) },
        { cancelRefetch: false },
      )
    }, 2500)
    return () => window.clearInterval(timer)
  }, [expired, battleId, queryClient])
}

export function Countdown({ battle, endsAt, seconds: total, receivedAt }: CountdownProps) {
  const remaining = useCountdown(endsAt, battle.serverTime, receivedAt) ?? 0
  const seconds = Math.ceil(remaining / 1000)
  const expired = remaining === 0
  const urgent = seconds <= 5 || undefined
  const warning = useWarning(endsAt, seconds)
  useRefreshWhenExpired(expired, battle.id)

  return (
    <div className="grid gap-2">
      <div className="flex items-baseline justify-between">
        <span className="label">Time left</span>
        <span
          role="timer"
          aria-live="off"
          className="timer"
          data-numeric={!expired || undefined}
          data-urgent={urgent}
        >
          {expired ? 'Time’s up' : `0:${String(seconds).padStart(2, '0')}`}
        </span>
      </div>
      <div
        className="timer-track"
        style={{ '--progress': remaining / (total * 1000) } as CSSProperties}
        aria-hidden
      >
        <span className="timer-fill" data-urgent={urgent} />
      </div>
      <Announce>{expired ? 'Time is up on this stem.' : warning}</Announce>
    </div>
  )
}
