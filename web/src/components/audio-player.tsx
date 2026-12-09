import type { CSSProperties } from 'react'

import { ErrorText } from '@/components/error-text'
import { TransportKey } from '@/components/transport-key'
import type { useAudio } from '@/hooks/use-audio'
import { clock } from '@/lib/format'

export function AudioPlayer({
  label,
  audio,
}: {
  label: string
  audio: ReturnType<typeof useAudio>
}) {
  const progress = audio.duration ? audio.time / audio.duration : 0

  if (audio.failed) {
    return <ErrorText>This audio could not be loaded.</ErrorText>
  }

  return (
    <div role="group" aria-label={label} className="player">
      <TransportKey label="Play" playing={audio.playing} onClick={audio.toggle} />
      <input
        type="range"
        aria-label="Seek"
        aria-valuetext={`${clock(audio.time)} of ${clock(audio.duration)}`}
        min={0}
        max={audio.duration || 1}
        step={1}
        value={audio.time}
        onChange={(event) => audio.seek(Number(event.target.value))}
        className="player-seek"
        style={{ '--progress': progress } as CSSProperties}
      />
      <span className="player-time">
        {clock(audio.time)} / {clock(audio.duration)}
      </span>
    </div>
  )
}
