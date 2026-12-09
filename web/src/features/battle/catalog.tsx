import { Check, Pause, Play, Plus } from 'lucide-react'

import { songPreviewUrl, songsQuery, type Song } from '@/api/songs'
import { LiveMessage } from '@/components/live-message'
import { SongResults, SongSearchField } from '@/components/song-results'
import { SongLabel } from '@/components/song-label'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { useAudioPreview } from '@/hooks/use-audio-preview'
import { useSongSearch } from '@/hooks/use-song-search'
import { countLabel } from '@/lib/format'

type CatalogProps = {
  rounds: number
  picked: Song[]
  full: boolean
  onAdd: (song: Song) => void
}

export function Catalog({ rounds, picked, full, onAdd }: CatalogProps) {
  const search = useSongSearch(songsQuery)
  const preview = useAudioPreview(
    songPreviewUrl,
    search.list.map((song) => song.id),
  )
  const pickedIds = new Set(picked.map((song) => song.id))

  return (
    <Card title="Catalog" description={`Pick ${countLabel(rounds, 'song')}, one per round.`}>
      <SongSearchField search={search} />
      <LiveMessage kind="status">
        {preview.failed && 'That preview could not be played.'}
      </LiveMessage>
      <SongResults
        search={search}
        error="Could not load the catalog."
        emptyText={
          search.query
            ? `No songs match “${search.query}”.`
            : 'The catalog is empty. Ask an admin to upload songs.'
        }
      >
        <ul className="grid gap-1">
          {search.list.map((song) => (
            <CatalogRow
              key={song.id}
              song={song}
              playing={preview.playing === song.id}
              picked={pickedIds.has(song.id)}
              full={full}
              onPreview={() => preview.toggle(song.id)}
              onAdd={() => onAdd(song)}
            />
          ))}
        </ul>
      </SongResults>
    </Card>
  )
}

type CatalogRowProps = {
  song: Song
  playing: boolean
  picked: boolean
  full: boolean
  onPreview: () => void
  onAdd: () => void
}

function CatalogRow({ song, playing, picked, full, onPreview, onAdd }: CatalogRowProps) {
  const unavailable = full || picked

  return (
    <li className="song-row">
      <Button
        variant="ghost"
        size="icon"
        aria-label={`${playing ? 'Stop' : 'Preview'} ${song.title}`}
        aria-pressed={playing}
        onClick={onPreview}
      >
        {playing ? <Pause aria-hidden /> : <Play aria-hidden />}
      </Button>
      <SongLabel song={song} />
      <Button
        variant="secondary"
        size="icon"
        aria-label={`${picked ? 'Added' : 'Add'} ${song.title}`}
        aria-disabled={unavailable}
        onClick={() => unavailable || onAdd()}
      >
        {picked ? <Check aria-hidden /> : <Plus aria-hidden />}
      </Button>
    </li>
  )
}
