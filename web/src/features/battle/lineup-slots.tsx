import { ArrowDown, ArrowUp, X } from 'lucide-react'

import type { Song } from '@/api/songs'
import { SongLabel } from '@/components/song-label'
import { Button } from '@/components/ui/button'
import type { Lineup } from './use-lineup'

export function LineupSlots({ rounds, lineup }: { rounds: number; lineup: Lineup }) {
  const songs = lineup.lineup

  return (
    <ol ref={lineup.slots} tabIndex={-1} aria-label="Lineup" className="grid gap-1">
      {Array.from({ length: rounds }, (_, slot) => {
        const song = songs[slot]
        return (
          <li
            key={song?.id ?? `empty-${slot}`}
            className="lineup-slot"
            data-empty={!song || undefined}
          >
            <span className="font-mono text-muted tabular">{slot + 1}</span>
            {song ? (
              <>
                <SongLabel song={song} />
                <SlotActions
                  song={song}
                  first={slot === 0}
                  last={slot === songs.length - 1}
                  onMove={(by, button) => lineup.move(slot, by, button)}
                  onRemove={() => lineup.remove(slot)}
                />
              </>
            ) : (
              <span className="text-muted">Pick a song</span>
            )}
          </li>
        )
      })}
    </ol>
  )
}

type SlotActionsProps = {
  song: Song
  first: boolean
  last: boolean
  onMove: (by: number, button: HTMLButtonElement) => void
  onRemove: () => void
}

const moves = [
  { by: -1, name: 'up', Icon: ArrowUp },
  { by: 1, name: 'down', Icon: ArrowDown },
] as const

function SlotActions({ song, first, last, onMove, onRemove }: SlotActionsProps) {
  return (
    <span className="flex">
      {moves.map(({ by, name, Icon }) => {
        const blocked = by < 0 ? first : last
        return (
          <Button
            key={name}
            variant="ghost"
            size="icon"
            aria-label={`Move ${song.title} ${name}`}
            aria-disabled={blocked}
            onClick={(event) => blocked || onMove(by, event.currentTarget)}
          >
            <Icon aria-hidden />
          </Button>
        )
      })}
      <Button variant="ghost" size="icon" aria-label={`Remove ${song.title}`} onClick={onRemove}>
        <X aria-hidden />
      </Button>
    </span>
  )
}
