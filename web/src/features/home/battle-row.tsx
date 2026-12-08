import { Link } from 'react-router'

import type { BattleSummary } from '@/api/battles'
import { statusLabel } from '@/components/game/status-label'
import { ScoreLine } from '@/components/score-line'
import { countLabel } from '@/lib/format'
import { stepState } from '@/lib/step-state'

const ledTones = { WIN: 'green', LOSS: 'red', DRAW: 'gray' } as const

function StatusLed({ battle }: { battle: BattleSummary }) {
  if (battle.outcome) return <span className="led" data-tone={ledTones[battle.outcome]} data-lit />
  if (battle.status === 'PENDING') return <span className="led" data-pulse />
  if (battle.status === 'CANCELLED') return <span className="led" data-tone="gray" />
  return <span className="led" data-lit />
}

function Title({ battle }: { battle: BattleSummary }) {
  if (battle.opponent) {
    return (
      <>
        vs <span className="text-cyan">{battle.opponent.username}</span>
      </>
    )
  }
  return battle.status === 'PENDING' ? 'Waiting for a player' : 'No opponent joined'
}

function Detail({ battle }: { battle: BattleSummary }) {
  if (battle.status === 'ONGOING') {
    return (
      <>
        Round {battle.currentRound} of {battle.rounds}
        <span className="pips" aria-hidden>
          {Array.from({ length: battle.rounds }, (_, i) => (
            <i key={`round-${i + 1}`} data-state={stepState(i + 1, battle.currentRound)} />
          ))}
        </span>
      </>
    )
  }
  return (
    <>
      {countLabel(battle.rounds, 'round')}
      {battle.status === 'PENDING' && battle.inviteCode && (
        <span className="tape">
          <span className="sr-only">Invite code </span>
          {battle.inviteCode}
        </span>
      )}
    </>
  )
}

function BattleRow({ battle }: { battle: BattleSummary }) {
  const scored = battle.status === 'ONGOING' || battle.status === 'FINISHED'

  return (
    <Link to={`/battles/${battle.id}`} className="row">
      <span className="row-led" aria-hidden>
        <StatusLed battle={battle} />
      </span>
      <span className="row-main">
        <span className="row-title">
          <Title battle={battle} />
        </span>
        <span className="row-sub">
          <Detail battle={battle} />
        </span>
      </span>
      {scored && <ScoreLine mine={battle.myScore} theirs={battle.opponentScore} />}
      <span className="row-status">{statusLabel(battle.status, battle.outcome)}</span>
    </Link>
  )
}

export function BattleRows({ battles }: { battles: BattleSummary[] }) {
  return (
    <ul className="rows">
      {battles.map((battle) => (
        <li key={battle.id}>
          <BattleRow battle={battle} />
        </li>
      ))}
    </ul>
  )
}
