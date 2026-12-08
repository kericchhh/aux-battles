import type { Stage } from '@/api/battles'

import { stages } from '@/components/game/stages'
import { stepState } from '@/lib/step-state'

type StemMeterProps = {
  current?: Stage
  done?: boolean
  playing?: boolean
}

export function StemMeter({ current, done, playing }: StemMeterProps) {
  const active = stages.findIndex((s) => s.id === current)

  return (
    <ol className="stem-meter">
      {stages.map((stage, i) => {
        const state = done ? 'past' : stepState(i, active)
        return (
          <li
            key={stage.id}
            data-state={state}
            aria-current={state === 'now' ? 'step' : undefined}
            className="stem-cell"
          >
            <span className="flex items-center justify-between gap-2 text-sm">
              {stage.label}
              {state === 'now' && (
                <span className="levels" data-playing={playing || undefined} aria-hidden>
                  <i />
                  <i />
                  <i />
                  <i />
                </span>
              )}
            </span>
            <span className="stem-points">{stage.points}</span>
          </li>
        )
      })}
    </ol>
  )
}
