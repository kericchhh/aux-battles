import { useMutation, useQueryClient } from '@tanstack/react-query'

import { battleKeys, lockLineup, opponentName, type Battle } from '@/api/battles'
import { Announce, LiveMessage } from '@/components/live-message'
import { Pending } from '@/components/pending'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Catalog } from './catalog'
import { LineupSlots } from './lineup-slots'
import { useLineup } from './use-lineup'

export function LineupPicker({ battle }: { battle: Battle }) {
  if (!battle.myLineupLocked) return <LineupForm battle={battle} />
  return (
    <Card title="Lineup locked" className="max-w-lg">
      <Pending>
        {battle.opponentLineupLocked
          ? 'Starting the first round…'
          : `Waiting for ${opponentName(battle)} to lock their lineup…`}
      </Pending>
    </Card>
  )
}

function lockLabel(pending: boolean, missing: number) {
  if (pending) return 'Locking…'
  return missing ? `Pick ${missing} more` : 'Lock lineup'
}

function LineupForm({ battle }: { battle: Battle }) {
  const queryClient = useQueryClient()
  const lineup = useLineup()
  const missing = battle.rounds - lineup.lineup.length
  const lock = useMutation({
    mutationFn: () =>
      lockLineup(
        battle.id,
        lineup.lineup.map((song) => song.id),
      ),
    onSettled: () => queryClient.invalidateQueries({ queryKey: battleKeys.detail(battle.id) }),
  })

  return (
    <div className="grid items-start gap-5 lg:grid-cols-2">
      <Catalog
        rounds={battle.rounds}
        picked={lineup.lineup}
        full={missing === 0}
        onAdd={lineup.add}
      />
      <Card
        title="Your lineup"
        description="Your opponent guesses these in order. You cannot change them once locked."
      >
        <LineupSlots rounds={battle.rounds} lineup={lineup} />
        <Announce>{lineup.announcement}</Announce>
        <LiveMessage kind="alert">{lock.error?.message}</LiveMessage>
        <Button disabled={missing > 0 || lock.isPending} onClick={() => lock.mutate()}>
          {lockLabel(lock.isPending, missing)}
        </Button>
      </Card>
    </div>
  )
}
