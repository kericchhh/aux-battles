import { type CSSProperties, useRef } from 'react'

import { stages } from '@/components/game/stages'
import { stepState } from '@/lib/step-state'
import { SEGMENTS, STAGE_SIGNALS } from './meter-signal'
import { type MeterMotion, useMeters } from './use-meters'
import { Led } from '@/components/ui/led'

const FULL = stages.length - 1
const SEGMENT_ROWS = Array.from({ length: SEGMENTS }, (_, i) => SEGMENTS - 1 - i)

function zoneOf(segment: number) {
  if (segment >= SEGMENTS - 2) return 'clip'
  if (segment >= SEGMENTS - 5) return 'hot'
  return undefined
}

function stripState(index: number, stage: number, done?: boolean) {
  if (done) return 'past'
  if (index === FULL) return stage === FULL ? 'now' : 'bus'
  if (stage === FULL) return 'all'
  return stepState(index, stage)
}

function metersOf(master: boolean, on: boolean, index: number, stage: number) {
  if (master) return [STAGE_SIGNALS[stage], STAGE_SIGNALS[stage]]
  return [on ? STAGE_SIGNALS[index] : undefined]
}

type StripProps = {
  step: (typeof stages)[number]
  index: number
  stage: number
  done?: boolean
}

function Strip({ step, index, stage, done }: StripProps) {
  const master = index === FULL
  const state = stripState(index, stage, done)
  const on = state === 'now' || state === 'all'
  return (
    <li
      className="strip"
      data-master={master || undefined}
      data-state={state}
      aria-current={state === 'now' ? 'step' : undefined}
    >
      <span className="strip-name tape" aria-hidden={master || undefined}>
        {master ? 'Master' : step.label}
      </span>
      <span className="strip-solo">
        <Led lit={on} />
        <span className="strip-legend legend" aria-hidden={!master || undefined}>
          {master ? 'Full mix' : 'Solo'}
        </span>
      </span>
      <span className="strip-pts">{step.points}</span>
      <div className="strip-body" aria-hidden>
        <div className="fader">
          <span className="fader-slot" />
          <span className="fader-cap" />
        </div>
        <div className="meters">
          {metersOf(master, on, index, stage).map((sig, side) => (
            <div key={side ? 'right' : 'left'} className="meter" data-sig={sig}>
              {SEGMENT_ROWS.map((segment) => (
                <i key={segment} data-zone={zoneOf(segment)} />
              ))}
            </div>
          ))}
        </div>
      </div>
    </li>
  )
}

type DeskProps = {
  stage: number
  done?: boolean
  motion: MeterMotion
}

export function Desk({ stage, done, motion }: DeskProps) {
  const ref = useRef<HTMLDivElement>(null)
  useMeters(ref, motion)

  return (
    <div ref={ref} className="desk" data-stage={stage} style={{ '--solo': stage } as CSSProperties}>
      <span className="desk-beam" />
      <ol className="desk-strips">
        {stages.map((step, i) => (
          <Strip key={step.id} step={step} index={i} stage={stage} done={done} />
        ))}
      </ol>
    </div>
  )
}
