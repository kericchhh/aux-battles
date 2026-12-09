import { opponentName, type Battle } from '@/api/battles'
import { RoundSongs } from '@/components/game/round-songs'
import { Card } from '@/components/ui/card'
import { cn } from '@/lib/utils'

export function RoundReveal({ battle, className }: { battle: Battle; className?: string }) {
  const last = battle.completedRounds.at(-1)
  const opponent = opponentName(battle, 'Your opponent')

  if (!last) {
    return (
      <Card as="aside" title="Opponent" className={className}>
        <p className="text-muted">
          {battle.round?.opponentFinished
            ? `${opponent} has finished this round.`
            : `${opponent} is still guessing.`}{' '}
          Songs are revealed once you both finish a round.
        </p>
      </Card>
    )
  }
  return (
    <Card
      key={last.number}
      as="aside"
      title={`Round ${last.number} reveal`}
      data-moment="reveal"
      className={cn('max-lg:order-first', className)}
    >
      <RoundSongs round={last} names={{ me: battle.me.username, opponent }}>
        <div>
          <dt>Points</dt>
          <dd>
            You <span className="font-mono tabular">{last.myPoints}</span>, them{' '}
            <span className="font-mono tabular">{last.opponentPoints}</span>
          </dd>
        </div>
      </RoundSongs>
    </Card>
  )
}
