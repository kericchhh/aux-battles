import { maxRounds } from '@/api/battles'
import { InfoCard } from './info-card'

const stations = [
  { label: 'Host', text: `Pick 1 to ${maxRounds} rounds and share your 6-character code.` },
  { label: 'Pick', text: 'Both players secretly pick one song per round.' },
  { label: 'Guess', text: 'Hear your opponent’s song one stem at a time and name it.' },
  { label: 'Result', text: 'The higher total after the last round wins.' },
]

export function RunCard({ moving }: { moving: boolean }) {
  return (
    <InfoCard title="How a battle runs" tone="amber" wide moving={moving}>
      {() => (
        <div className="track">
          <span className="track-rail" aria-hidden>
            <span className="track-head" />
          </span>
          <ol className="track-stations">
            {stations.map((station) => (
              <li key={station.label}>
                <span className="legend">{station.label}</span>
                <p>{station.text}</p>
              </li>
            ))}
          </ol>
        </div>
      )}
    </InfoCard>
  )
}
