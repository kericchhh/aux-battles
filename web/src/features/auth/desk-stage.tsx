import { Desk } from '@/components/desk/desk'
import type { MeterMotion } from '@/components/desk/use-meters'
import { Brand } from '@/components/layout/brand'
import { PauseKey } from '@/components/pause-key'
import { useDemoStage } from '@/hooks/use-demo-stage'
import { usePause } from '@/hooks/use-pause'
import { useDeskScene, type Mode } from './use-desk-scene'

const LOADER_LEDS = 12

function flatMotion(mode: Mode, paused: boolean, reduced: boolean): MeterMotion {
  if (mode !== 'flat' || paused) return 'frozen'
  return reduced ? 'still' : 'live'
}

function DeskLoader({ progress }: { progress: number }) {
  return (
    <div className="desk-loader">
      <span className="desk-loader-meter">
        {Array.from({ length: LOADER_LEDS }, (_, led) => (
          <i
            key={`led-${led}`}
            data-on={led < Math.round(progress * LOADER_LEDS) || undefined}
            data-zone={led >= LOADER_LEDS - 3 ? 'hot' : undefined}
          />
        ))}
      </span>
      <span className="desk-loader-label legend">Loading the desk</span>
    </div>
  )
}

export function DeskStage() {
  const pause = usePause()
  const { paused, reduced } = pause
  const stage = useDemoStage(pause.moving)
  const { hostRef, mode, progress } = useDeskScene({ stage, paused, reduced })

  return (
    <header className="desk-stage" data-mode={mode}>
      <div className="desk-console" aria-hidden>
        <div ref={hostRef} className="desk-canvas" />
        <DeskLoader progress={progress} />
        <div className="desk-flat">
          <Desk stage={stage} motion={flatMotion(mode, paused, reduced)} />
        </div>
      </div>
      <div className="desk-copy">
        <div className="flex items-start justify-between gap-2">
          <Brand />
          <PauseKey pause={pause} />
        </div>
        <p className="desk-line">Name it on the drums</p>
      </div>
    </header>
  )
}
