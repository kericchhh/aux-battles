import { songPreviewUrl, type AdminSong } from '@/api/songs'
import { LiveMessage } from '@/components/live-message'
import { useAudioPreview } from '@/hooks/use-audio-preview'
import { SongRow, type Notice } from './song-row'

const columns = ['Title and artist', 'Genre', 'Added', 'Status', 'Play', 'Actions']

type SongListProps = {
  songs: AdminSong[]
  onNotice: (notice: Notice) => void
  onDeleted: () => void
}

export function SongList({ songs, onNotice, onDeleted }: SongListProps) {
  const preview = useAudioPreview(
    songPreviewUrl,
    songs.map((song) => song.id),
  )

  return (
    <div className="song-table">
      <LiveMessage kind="status" tone="bad">
        {preview.failed && 'That preview could not be played.'}
      </LiveMessage>
      <div className="legend song-head" aria-hidden>
        {columns.map((column) => (
          <span key={column}>{column}</span>
        ))}
      </div>
      <ul className="song-body">
        {songs.map((song) => (
          <SongRow
            key={song.id}
            song={song}
            playing={preview.playing === song.id}
            onPlay={() => preview.toggle(song.id)}
            onNotice={onNotice}
            onDeleted={onDeleted}
          />
        ))}
      </ul>
    </div>
  )
}
