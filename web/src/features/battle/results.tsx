import { Link } from 'react-router'

import { opponentName, type Battle } from '@/api/battles'
import { ReadoutBridge } from '@/components/readout-bridge'
import { RoundSongs } from '@/components/game/round-songs'
import { countLabel } from '@/lib/format'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'

function headline(battle: Battle) {
  if (battle.status === 'CANCELLED') return 'Battle cancelled'
  if (battle.outcome === 'WIN') return 'You won'
  if (battle.outcome === 'LOSS') return 'You lost'
  return 'It’s a draw'
}

function reason(battle: Battle) {
  const opponent = opponentName(battle, 'Your opponent')
  if (battle.status === 'CANCELLED') {
    return battle.endReason === 'FORFEIT'
      ? 'The lobby was cancelled before anyone joined.'
      : 'Nobody made a move in time, so the battle does not count.'
  }
  if (battle.endReason === 'FORFEIT') {
    return battle.outcome === 'WIN' ? `${opponent} forfeited.` : 'You forfeited.'
  }
  if (battle.endReason === 'TIMEOUT') {
    return battle.outcome === 'WIN'
      ? `${opponent} stopped playing, so you win.`
      : 'You were inactive for too long.'
  }
  return `All ${countLabel(battle.rounds, 'round')} played.`
}

function readouts(battle: Battle, mine: number, theirs: number) {
  return [
    { key: 'me', label: battle.me.username, value: mine },
    { key: 'opponent', label: opponentName(battle, 'Opponent'), value: theirs },
  ]
}

export function Results({ battle }: { battle: Battle }) {
  return (
    <div className="grid gap-6">
      <div className="grid gap-3">
        <h2 className="page-title" data-size="result">
          {headline(battle)}
        </h2>
        <p className="lede">{reason(battle)}</p>
      </div>
      <ReadoutBridge items={readouts(battle, battle.myScore, battle.opponentScore)} />
      {battle.completedRounds.length > 0 && (
        <Card title="Rounds">
          <ol className="grid gap-1">
            {battle.completedRounds.map((round) => (
              <li key={round.number} className="round-result">
                <span className="font-mono text-muted tabular">{round.number}</span>
                <RoundSongs round={round} className="sm:grid-cols-2" />
                <ReadoutBridge
                  items={readouts(battle, round.myPoints, round.opponentPoints)}
                  size="sm"
                />
              </li>
            ))}
          </ol>
        </Card>
      )}
      <Button asChild className="w-fit">
        <Link to="/">Play again</Link>
      </Button>
    </div>
  )
}
