import { useEffect } from 'react'

import type { useAudio } from '@/hooks/use-audio'
import { clipSeconds, clipStart } from './upload-schema'

type Audio = ReturnType<typeof useAudio>

export function useClipPreview(audio: Audio, start: number | null) {
  const { playing, time, toggle, seek } = audio

  useEffect(() => {
    if (playing && (start === null || time >= start + clipSeconds)) toggle()
  }, [playing, time, start, toggle])

  return {
    playing,
    toggle: () => {
      if (!playing && start !== null) seek(start)
      toggle()
    },
    restart: (value: string) => {
      const next = clipStart(value)
      if (playing && next !== null) seek(next)
    },
  }
}
