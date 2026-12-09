import type { CSSProperties } from 'react'

import { TransportKey } from '@/components/transport-key'
import { clock } from '@/lib/format'
import { clipSeconds } from './upload-schema'

type ClipPreviewProps = {
  start: number | null
  duration: number
  playing: boolean
  onToggle: () => void
}

export function ClipPreview({ start, duration, playing, onToggle }: ClipPreviewProps) {
  if (start === null || duration <= 0) return null
  const span = {
    '--clip-start': start / duration,
    '--clip-width': Math.min(clipSeconds / duration, 1),
  } as CSSProperties

  return (
    <div className="clip-preview">
      <TransportKey label="Play clip" playing={playing} onClick={onToggle} />
      <div className="clip-bar" aria-hidden>
        <span className="clip-window" data-lit={playing || undefined} style={span} />
      </div>
      <p className="clip-time">
        {`${clock(start)}–${clock(start + clipSeconds)} of ${clock(duration)}`}
      </p>
    </div>
  )
}
