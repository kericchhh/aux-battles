import { useEffect, useEffectEvent } from 'react'

type Player = { playing: boolean; toggle: () => void }

export function usePlayOnCue(cue: boolean, audio: Player) {
  const play = useEffectEvent(() => {
    if (!audio.playing) audio.toggle()
  })

  useEffect(() => {
    if (cue) play()
  }, [cue])
}
