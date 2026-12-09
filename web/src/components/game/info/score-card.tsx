import { Desk } from '@/components/desk/desk'
import { stages, streakBonus } from '@/components/game/stages'
import { StemMeter } from '@/components/game/stem-meter'
import { useDemoStage } from '@/hooks/use-demo-stage'
import { InfoCard } from './info-card'

function ScoreDemo({ live }: { live: boolean }) {
  const stage = useDemoStage(live)

  return (
    <>
      <div className="info-desk" aria-hidden>
        <Desk stage={stage} motion={live ? 'live' : 'still'} />
      </div>
      <StemMeter current={stages[stage]?.id} playing={live} />
    </>
  )
}

export function ScoreCard({ moving }: { moving: boolean }) {
  return (
    <InfoCard title="Scoring" moving={moving}>
      {(live) => (
        <>
          <ScoreDemo live={live} />
          <p>
            Name it on the drums alone for {stages[0].points}. Each wrong guess unlocks the next
            stem and lowers the prize.
          </p>
          <p className="text-muted">
            Win rounds in a row for a {streakBonus.step}-point bonus, then {streakBonus.max}. With a
            timer on, running out of time counts as a wrong guess.
          </p>
        </>
      )}
    </InfoCard>
  )
}
