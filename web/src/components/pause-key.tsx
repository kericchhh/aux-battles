import { Pause, Play } from 'lucide-react'

import { Button } from '@/components/ui/button'
import type { Pause as PauseState } from '@/hooks/use-pause'

export function PauseKey({ pause }: { pause: PauseState }) {
  if (pause.reduced) return null
  return (
    <Button
      variant="ghost"
      size="icon"
      aria-label="Pause animation"
      aria-pressed={pause.paused}
      title="Pause animation"
      onClick={() => pause.setPaused(!pause.paused)}
    >
      {pause.paused ? <Play aria-hidden /> : <Pause aria-hidden />}
    </Button>
  )
}
