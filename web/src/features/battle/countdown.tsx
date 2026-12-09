import { useQueryClient } from '@tanstack/react-query'
import { useEffect, useState } from 'react'

import { battleKeys, type Battle } from '@/api/battles'
import { useCountdown } from '@/hooks/use-countdown'
import { countLabel } from '@/lib/format'
import { Announce } from '@/components/live-message'

type CountdownProps = { battle: Battle; endsAt: string; receivedAt: number }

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

export function Countdown({ battle, endsAt, receivedAt }: CountdownProps) {
  const remaining = useCountdown(endsAt, battle.serverTime, receivedAt) ?? 0
  const seconds = Math.ceil(remaining / 1000)
  const expired = remaining === 0
  const warning = useWarning(endsAt, seconds)
  useRefreshWhenExpired(expired, battle.id)

  return (
    <>
      <span
        role="timer"
        aria-live="off"
        aria-label="Time left"
        className="timer"
        data-numeric={!expired || undefined}
        data-urgent={seconds <= 10 || undefined}
      >
        {expired ? 'Time’s up' : `0:${String(seconds).padStart(2, '0')}`}
      </span>
      <Announce>{expired ? 'Time is up on this stem.' : warning}</Announce>
    </>
  )
}
