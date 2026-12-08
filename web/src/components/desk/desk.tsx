import { type CSSProperties, useRef } from 'react'

import { stages } from '@/components/game/stages'
import { stepState } from '@/lib/step-state'
import { SEGMENTS, STAGE_SIGNALS } from './meter-signal'
import { type MeterMotion, useMeters } from './use-meters'

const FULL = stages.length - 1
const SEGMENT_ROWS = Array.from({ length: SEGMENTS }, (_, i) => SEGMENTS - 1 - i)

function zoneOf(segment: number) {
  if (segment >= SEGMENTS - 2) return 'clip'
  if (segment >= SEGMENTS - 5) return 'hot'
  return undefined
}

function stripState(index: number, stage: number) {
  if (index === FULL) return stage === FULL ? 'now' : 'bus'
  if (stage === FULL) return 'all'
  return stepState(index, stage)
}

type DeskProps = {
  stage: number
  motion: MeterMotion
}

export function Desk({ stage, motion }: DeskProps) {
  const ref = useRef<HTMLDivElement>(null)
  useMeters(ref, motion)

  return (
    <div ref={ref} className="desk" data-stage={stage} style={{ '--solo': stage } as CSSProperties}>
      <span className="desk-beam" />
      {stages.map((step, i) => {
        const master = i === FULL
        const state = stripState(i, stage)
        const on = state === 'now' || state === 'all'
        const meters = master
          ? [STAGE_SIGNALS[stage], STAGE_SIGNALS[stage]]
          : [on ? STAGE_SIGNALS[i] : undefined]
        return (
          <div key={step.id} className="strip" data-master={master || undefined} data-state={state}>
            <span className="strip-name tape">{master ? 'Master' : step.label}</span>
            <span className="strip-pts">{step.points}</span>
            <span className="strip-solo">
              <span className="led" data-lit={on || undefined} />
              <span className="strip-legend legend">{master ? 'Mix' : 'Solo'}</span>
            </span>
            <div className="strip-body">
              <div className="fader">
                <span className="fader-slot" />
                <span className="fader-cap" />
              </div>
              <div className="meters">
                {meters.map((sig, side) => (
                  <div key={side ? 'right' : 'left'} className="meter" data-sig={sig}>
                    {SEGMENT_ROWS.map((segment) => (
                      <i key={segment} data-zone={zoneOf(segment)} />
                    ))}
                  </div>
                ))}
              </div>
            </div>
          </div>
        )
      })}
    </div>
  )
}
