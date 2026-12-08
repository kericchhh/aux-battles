import { opponentName, type Battle } from '@/api/battles'
import { RollingNumber } from '@/components/rolling-number'

export function Scoreboard({ battle }: { battle: Battle }) {
  const opponent = opponentName(battle, 'Opponent')
  const lead = Math.sign(battle.myScore - battle.opponentScore)

  return (
    <section aria-label="Score" className="scoreboard">
      <div className="score" data-leading={lead > 0 || undefined}>
        <span className="score-name">{battle.me.username}</span>
        <RollingNumber value={battle.myScore} className="score-value" />
      </div>
      <p className="score-round">
        Round <span className="font-mono tabular">{battle.currentRound}</span> of{' '}
        <span className="font-mono tabular">{battle.rounds}</span>
      </p>
      <div className="score" data-side="opponent" data-leading={lead < 0 || undefined}>
        <span className="score-name">{opponent}</span>
        <RollingNumber value={battle.opponentScore} className="score-value" />
      </div>
    </section>
  )
}
