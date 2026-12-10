import { useQuery } from '@tanstack/react-query'

import { statsQuery, type Stats } from '@/api/battles'
import { ErrorText } from '@/components/error-text'
import { ReadoutBridge } from '@/components/readout-bridge'
import { Card } from '@/components/ui/card'
import { LevelMeter } from '@/components/level-meter'

const readouts: [keyof Stats, string][] = [
  ['played', 'Played'],
  ['wins', 'Wins'],
  ['losses', 'Losses'],
  ['draws', 'Draws'],
  ['bestScore', 'Best'],
  ['averageScore', 'Average'],
]

export function StatsCard({ className }: { className?: string }) {
  const stats = useQuery(statsQuery)

  if (stats.isError && !stats.data) {
    return (
      <Card title="Your stats" className={className}>
        <ErrorText>Could not load your stats.</ErrorText>
      </Card>
    )
  }
  if (!stats.data?.played) return null

  const winRate = stats.data.wins / stats.data.played

  return (
    <Card title="Your stats" className={className}>
      <div className="stats-panel">
        <LevelMeter label="Win rate" value={winRate} readout={`${Math.round(winRate * 100)}%`} />
        <ReadoutBridge
          items={readouts.map(([key, label]) => ({ key, label, value: stats.data[key] }))}
        />
      </div>
    </Card>
  )
}
