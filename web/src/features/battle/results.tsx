import { type CSSProperties, Fragment } from 'react'
import { Link } from 'react-router'

import { opponentName, type Battle } from '@/api/battles'
import { ReadoutBridge } from '@/components/readout-bridge'
import { RoundSongs } from '@/components/game/round-songs'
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
  return battle.rounds === 1 ? '1 round played.' : `All ${battle.rounds} rounds played.`
}

function readouts(battle: Battle, mine: number, theirs: number) {
  return [
    { key: 'me', side: 'me' as const, label: battle.me.username, value: mine },
    {
      key: 'opponent',
      side: 'opponent' as const,
      label: opponentName(battle, 'Opponent'),
      value: theirs,
    },
  ]
}

const stagger = (n: number) => ({ '--n': n }) as CSSProperties

function words(text: string) {
  let start = 0
  return text.split(' ').map((word) => {
    const at = start
    start += word.length + 1
    return { word, at }
  })
}

const longest = (text: string) => Math.max(...text.split(' ').map((word) => word.length))

function Headline({ text, tone }: { text: string; tone?: Battle['outcome'] }) {
  return (
    <h2
      className="page-title"
      data-size="result"
      data-tone={tone ?? undefined}
      style={{ '--longest': longest(text) } as CSSProperties}
    >
      <span className="sr-only">{text}</span>
      <span aria-hidden>
        {words(text).map(({ word, at }) => (
          <Fragment key={at}>
            {at > 0 && ' '}
            <span className="rise-word">
              {Array.from(word, (char, i) => (
                <span key={i} className="rise-letter" style={stagger(at + i)}>
                  {char}
                </span>
              ))}
            </span>
          </Fragment>
        ))}
      </span>
    </h2>
  )
}

export function Results({ battle }: { battle: Battle }) {
  return (
    <div
      className="grid gap-6"
      style={{ '--rounds': battle.completedRounds.length } as CSSProperties}
    >
      <div className="grid gap-3">
        <Headline text={headline(battle)} tone={battle.outcome} />
        <p className="lede">{reason(battle)}</p>
      </div>
      <ReadoutBridge items={readouts(battle, battle.myScore, battle.opponentScore)} />
      {battle.completedRounds.length > 0 && (
        <Card title="Rounds">
          <ol className="grid gap-1">
            {battle.completedRounds.map((round, i) => (
              <li key={round.number} className="round-result" style={stagger(i)}>
                <span className="font-mono text-muted tabular">{round.number}</span>
                <RoundSongs
                  round={round}
                  names={{ me: battle.me.username, opponent: opponentName(battle, 'Opponent') }}
                  className="sm:grid-cols-2"
                />
                <ReadoutBridge
                  items={readouts(battle, round.myPoints, round.opponentPoints)}
                  size="sm"
                />
              </li>
            ))}
          </ol>
        </Card>
      )}
      <Button asChild data-moment="last" className="w-fit">
        <Link to="/">Play again</Link>
      </Button>
    </div>
  )
}
