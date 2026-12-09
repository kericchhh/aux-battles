import type { Battle } from '@/api/battles'
import { statusLabel } from '@/components/game/status-label'
import { CountOf } from '@/components/count-of'
import { RollingNumber } from '@/components/rolling-number'
import { BattleMenu } from './battle-menu'
import { Countdown } from './countdown'

type GameBarProps = { battle?: Battle; receivedAt: number }

function centerText(battle: Battle) {
  if (battle.status === 'PENDING') return 'Waiting'
  if (battle.status === 'SELECTING') return 'Pick songs'
  if (battle.status === 'ONGOING')
    return <CountOf label="Round" count={battle.currentRound} total={battle.rounds} />
  return statusLabel(battle.status, battle.outcome)
}

type SideProps = { side: 'me' | 'opponent'; name: string; score?: number }

function Side({ side, name, score }: SideProps) {
  return (
    <div className="gamebar-side" data-side={side}>
      <span className="gamebar-name">{name}</span>
      {score !== undefined && <RollingNumber value={score} className="gamebar-score" />}
    </div>
  )
}

function BarTimer({ battle, receivedAt }: { battle: Battle; receivedAt: number }) {
  const round = battle.round
  if (!battle.guessSeconds || !round?.stageEndsAt || round.myFinished) return null
  return <Countdown battle={battle} endsAt={round.stageEndsAt} receivedAt={receivedAt} />
}

function Match({ battle, receivedAt }: { battle: Battle; receivedAt: number }) {
  const playing = battle.status === 'ONGOING'

  return (
    <section className="gamebar-match" aria-label={playing ? 'Score' : undefined}>
      <Side side="me" name={battle.me.username} score={playing ? battle.myScore : undefined} />
      <div className="gamebar-center">
        <span>{centerText(battle)}</span>
        {playing && <BarTimer battle={battle} receivedAt={receivedAt} />}
      </div>
      {battle.opponent && (
        <Side
          side="opponent"
          name={battle.opponent.username}
          score={playing ? battle.opponentScore : undefined}
        />
      )}
    </section>
  )
}

export function GameBar({ battle, receivedAt }: GameBarProps) {
  return (
    <header className="gamebar">
      <div className="gamebar-inner shell">
        {battle ? (
          <Match battle={battle} receivedAt={receivedAt} />
        ) : (
          <span className="gamebar-match" />
        )}
        <BattleMenu battle={battle} />
      </div>
    </header>
  )
}
