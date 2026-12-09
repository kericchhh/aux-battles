import { useQueryClient } from '@tanstack/react-query'
import { useEffect, useLayoutEffect, useRef } from 'react'
import { Link, useParams } from 'react-router'

import { meQuery } from '@/api/auth'
import { battlesQuery, isActive, statsQuery, type Battle } from '@/api/battles'
import { isApiError } from '@/api/client'
import { ErrorText } from '@/components/error-text'
import { PageMain } from '@/components/layout/app-shell'
import { PageHeader } from '@/components/page-header'
import { PageLoader } from '@/components/page-loader'
import { Button } from '@/components/ui/button'
import { GameBar } from '@/features/battle/game-bar'
import { LineupPicker } from '@/features/battle/lineup-picker'
import { Results } from '@/features/battle/results'
import { RoundPlay } from '@/features/battle/round-play'
import { WaitingRoom } from '@/features/battle/waiting-room'
import { useLiveBattle } from '@/hooks/use-live-battle'
import { Announce, LiveMessage } from '@/components/live-message'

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

  return (
    <>
      <GameBar battle={battle.data} receivedAt={battle.dataUpdatedAt} />
      <PageMain>
        {battle.isPending && <PageLoader label="Loading battle" />}
        {!battle.data && battle.error && <BattleMissing error={battle.error} />}
        {battle.data && (
          <div className="grid gap-6">
            <h1 className="sr-only">Battle</h1>
            <LiveMessage kind="status">{refreshText(battle.error)}</LiveMessage>
            <BattleStage battle={battle.data} />
          </div>
        )}
      </PageMain>
    </>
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

function BattleStage({ battle }: { battle: Battle }) {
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
    <section ref={region} tabIndex={-1} aria-label={phase.label} className="outline-none">
      <Announce>{phase.label}</Announce>
      <BattleBody battle={battle} />
    </section>
  )
}

function BattleBody({ battle }: { battle: Battle }) {
  switch (battle.status) {
    case 'PENDING':
      return <WaitingRoom battle={battle} />
    case 'SELECTING':
      return <LineupPicker battle={battle} />
    case 'ONGOING':
      return <RoundPlay battle={battle} />
    default:
      return <Results battle={battle} />
  }
}
