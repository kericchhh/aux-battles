import type { ReactNode } from 'react'

import type { CompletedRound } from '@/api/battles'
import { SongCredit } from '@/components/song-label'
import { cn } from '@/lib/utils'

type RoundSongsProps = {
  round: Pick<CompletedRound, 'mySong' | 'opponentSong'>
  names: { me: string; opponent: string }
  className?: string
  children?: ReactNode
}

export function RoundSongs({ round, names, className, children }: RoundSongsProps) {
  return (
    <dl className={cn('facts', className)}>
      <div>
        <dt>Picked by {names.opponent}</dt>
        <dd>
          <SongCredit song={round.opponentSong} />
        </dd>
      </div>
      <div>
        <dt>Picked by {names.me}</dt>
        <dd>
          <SongCredit song={round.mySong} />
        </dd>
      </div>
      {children}
    </dl>
  )
}
