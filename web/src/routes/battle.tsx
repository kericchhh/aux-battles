import { useQueryClient } from '@tanstack/react-query'
import { useEffect, useLayoutEffect, useRef } from 'react'
import { Link, useParams } from 'react-router'

import { meQuery } from '@/api/auth'
import { battlesQuery, isActive, statsQuery, type Battle } from '@/api/battles'
import { isApiError } from '@/api/client'
import { countLabel } from '@/lib/format'
import { ErrorText } from '@/components/error-text'
import { PageHeader } from '@/components/page-header'
import { PageLoader } from '@/components/page-loader'
import { Button } from '@/components/ui/button'
import { ForfeitButton } from '@/features/battle/forfeit-button'
import { LineupPicker } from '@/features/battle/lineup-picker'
import { Results } from '@/features/battle/results'
import { RoundPlay } from '@/features/battle/round-play'
import { Scoreboard } from '@/features/battle/scoreboard'
import { StatusBadge } from '@/components/game/status-badge'
import { WaitingRoom } from '@/features/battle/waiting-room'
import { useLiveBattle } from '@/hooks/use-live-battle'
import { Announce, LiveMessage } from '@/components/live-message'

const describe = (battle: Battle) =>
  `${countLabel(battle.rounds, 'round')}, ${
    battle.guessSeconds ? `${battle.guessSeconds} seconds per stem` : 'no timer'
  }`

export function BattlePage() {
  const { battleId = '' } = useParams()
  return <BattleScreen key={battleId} battleId={battleId} />
}

function useRefreshListsWhenEnded(ended: boolean) {
  const queryClient = useQueryClient()
  useEffect(() => {
    if (!ended) return
    void queryClient.invalidateQueries({ queryKey: battlesQuery.queryKey, exact: true })
    void queryClient.invalidateQueries({ queryKey: statsQuery.queryKey })
  }, [ended, queryClient])
}

function useRecheckSessionOn401(error: Error | null) {
  const queryClient = useQueryClient()
  const signedOut = isApiError(error, 401)
  useEffect(() => {
    if (signedOut) void queryClient.invalidateQueries(meQuery)
  }, [signedOut, queryClient])
}

function BattleMissing({ error }: { error: Error }) {
  const missing = isApiError(error, 404)
  return (
    <div className="grid gap-4">
      <PageHeader title={missing ? 'Battle not found' : 'Can’t load battle'} />
      <ErrorText>
        {missing ? 'This battle does not exist, or you are not playing in it.' : error.message}
      </ErrorText>
      <Button variant="secondary" asChild className="w-fit">
        <Link to="/">Back to battles</Link>
      </Button>
    </div>
  )
}

function refreshText(error: Error | null) {
  if (!error) return null
  return error instanceof TypeError
    ? 'Connection lost. Retrying…'
    : 'Could not refresh the battle. Retrying…'
}

function BattleScreen({ battleId }: { battleId: string }) {
  const battle = useLiveBattle(battleId)
  useRefreshListsWhenEnded(battle.data ? !isActive(battle.data.status) : false)
  useRecheckSessionOn401(battle.error)

  if (battle.isPending) return <PageLoader label="Loading battle" />
  if (!battle.data) return <BattleMissing error={battle.error} />

  const data = battle.data
  return (
    <div className="grid gap-6">
      <PageHeader
        title={data.opponent ? 'Battle' : 'New battle'}
        description={describe(data)}
        badge={
          <>
            {data.opponent && (
              <span className="tape" data-kind="name">
                vs {data.opponent.username}
              </span>
            )}
            <StatusBadge status={data.status} outcome={data.outcome} />
          </>
        }
        action={isActive(data.status) && <ForfeitButton battle={data} />}
      />
      <LiveMessage kind="status">{refreshText(battle.error)}</LiveMessage>
      {data.status === 'ONGOING' && <Scoreboard battle={data} />}
      <BattleStage battle={data} receivedAt={battle.dataUpdatedAt} />
    </div>
  )
}

function battlePhase(battle: Battle) {
  if (battle.status === 'PENDING') return { key: 'waiting', label: 'Waiting for an opponent.' }
  if (battle.status === 'SELECTING') return selectingPhase(battle)
  if (battle.status !== 'ONGOING')
    return { key: battle.status, label: 'Battle ended. Results are ready.' }
  return roundPhase(battle)
}

function selectingPhase(battle: Battle) {
  return battle.myLineupLocked
    ? { key: 'locked', label: 'Lineup locked. Waiting for the first round.' }
    : { key: 'picking', label: 'Pick your song lineup.' }
}

function roundPhase(battle: Battle) {
  const round = battle.round
  return {
    key: `${round?.id}:${round?.myFinished}`,
    label: round?.myFinished
      ? `Round ${round.number} complete for you. Waiting for your opponent.`
      : `Round ${round?.number ?? battle.currentRound}. Guess the song.`,
  }
}

function BattleStage({ battle, receivedAt }: { battle: Battle; receivedAt: number }) {
  const phase = battlePhase(battle)
  const previous = useRef(phase.key)
  const region = useRef<HTMLElement>(null)
  useLayoutEffect(() => {
    if (previous.current !== phase.key) {
      const active = document.activeElement
      if (active === document.body || region.current?.contains(active))
        region.current?.focus({ preventScroll: true })
    }
    previous.current = phase.key
  }, [phase.key])
  return (
    <section ref={region} tabIndex={-1} aria-label={phase.label}>
      <Announce>{phase.label}</Announce>
      <BattleBody battle={battle} receivedAt={receivedAt} />
    </section>
  )
}

function BattleBody({ battle, receivedAt }: { battle: Battle; receivedAt: number }) {
  switch (battle.status) {
    case 'PENDING':
      return <WaitingRoom battle={battle} />
    case 'SELECTING':
      return <LineupPicker battle={battle} />
    case 'ONGOING':
      return <RoundPlay battle={battle} receivedAt={receivedAt} />
    default:
      return <Results battle={battle} />
  }
}
