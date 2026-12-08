import { useQuery, type UseQueryResult } from '@tanstack/react-query'

import { battlesQuery, type BattleSummary } from '@/api/battles'

import { DataState } from '@/components/data-state'
import { InfoCards } from '@/components/game/info/info-cards'
import { ScoreCard } from '@/components/game/info/score-card'
import { PageHeader } from '@/components/page-header'
import { PauseKey } from '@/components/pause-key'
import { Card } from '@/components/ui/card'
import { BattleLists } from '@/features/home/battle-lists'
import { StartCard } from '@/features/home/start-card'
import { StatsCard } from '@/features/home/stats-card'
import { usePause } from '@/hooks/use-pause'

type BattlesResult = UseQueryResult<BattleSummary[]>

function isFresh(battles: BattlesResult) {
  return battles.data?.length === 0
}

function BattlesColumn({ battles, moving }: { battles: BattlesResult; moving: boolean }) {
  if (isFresh(battles)) return <ScoreCard moving={moving} />
  if (battles.data) return <BattleLists battles={battles.data} />
  return (
    <Card title="Your battles" aria-busy={battles.isPending}>
      <DataState query={battles} loading="Loading battles…" error="Could not load your battles." />
    </Card>
  )
}

export function Home() {
  const pause = usePause()
  const battles = useQuery(battlesQuery)

  return (
    <div className="lobby" data-paused={pause.paused || undefined}>
      <PageHeader
        title="Play"
        description="Name your opponent’s song from as few stems as you can."
        action={<PauseKey pause={pause} />}
      />
      <div className="lobby-grid">
        <div className="lobby-col">
          <StartCard className="lobby-start" />
          <StatsCard className="lobby-stats" />
        </div>
        <div className="lobby-col">
          <BattlesColumn battles={battles} moving={pause.moving} />
        </div>
      </div>
      <InfoCards moving={pause.moving} withScore={!isFresh(battles)} />
    </div>
  )
}
