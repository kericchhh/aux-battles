import { MatchCard } from './match-card'
import { RunCard } from './run-card'
import { ScoreCard } from './score-card'

type InfoCardsProps = {
  moving: boolean
  withScore?: boolean
}

export function InfoCards({ moving, withScore = true }: InfoCardsProps) {
  return (
    <div className="info-grid">
      <RunCard moving={moving} />
      {withScore && <ScoreCard moving={moving} />}
      <MatchCard moving={moving} wide={!withScore} />
    </div>
  )
}
