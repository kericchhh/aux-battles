import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useId } from 'react'

import { deleteSong, retrySong, songKeys, type AdminSong } from '@/api/songs'
import { ConfirmButton } from '@/components/confirm-button'
import { SongLabel } from '@/components/song-label'
import { songStatus } from '@/components/song-status'
import { TransportKey } from '@/components/transport-key'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { shortDate } from '@/lib/format'
import { EditSongDialog } from './edit-song-dialog'

export type Notice = { tone: 'good' | 'bad'; text: string }

type SongRowProps = {
  song: AdminSong
  playing: boolean
  onPlay: () => void
  onNotice: (notice: Notice) => void
  onDeleted: () => void
}

function useSongActions(
  song: AdminSong,
  onNotice: SongRowProps['onNotice'],
  onDeleted: () => void,
) {
  const queryClient = useQueryClient()
  const action = (run: (id: string) => Promise<unknown>, done: string, after?: () => void) => ({
    mutationFn: () => run(song.id),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: songKeys.all })
      onNotice({ tone: 'good', text: done })
      after?.()
    },
    onError: (error: Error) => onNotice({ tone: 'bad', text: error.message }),
  })
  const retry = useMutation(action(retrySong, `Retrying ${song.title}.`))
  const remove = useMutation(action(deleteSong, `Deleted ${song.title}.`, onDeleted))
  return { retry, remove }
}

function SongState({ song }: { song: AdminSong }) {
  const { label, tone } = songStatus[song.status]

  return (
    <span className="song-state">
      <Badge tone={tone}>{label}</Badge>
      {song.status === 'FAILED' && song.attempts > 0 && (
        <span className="text-sm text-muted">
          after <span className="font-mono">{song.attempts}</span>{' '}
          {song.attempts === 1 ? 'attempt' : 'attempts'}
        </span>
      )}
    </span>
  )
}

export function SongRow({ song, playing, onPlay, onNotice, onDeleted }: SongRowProps) {
  const { retry, remove } = useSongActions(song, onNotice, onDeleted)
  const holdId = useId()
  const processing = song.status === 'PROCESSING'

  return (
    <li className="song-entry">
      <SongLabel song={song} />
      <span className="song-genre">{song.genre}</span>
      <time className="song-added" dateTime={song.createdAt}>
        {shortDate(song.createdAt)}
      </time>
      <SongState song={song} />
      <span className="song-play">
        {song.status === 'READY' && (
          <TransportKey label={`Play ${song.title}`} playing={playing} onClick={onPlay} />
        )}
      </span>
      <span className="song-actions">
        <EditSongDialog song={song} onSaved={(text) => onNotice({ tone: 'good', text })} />
        {song.status === 'FAILED' && (
          <Button variant="secondary" disabled={retry.isPending} onClick={() => retry.mutate()}>
            Retry <span className="sr-only">{song.title}</span>
          </Button>
        )}
        <ConfirmButton
          title={`Delete ${song.title}?`}
          description="The song leaves the catalog and its audio is removed. Finished battles keep its title."
          confirm="Delete"
          cancel="Keep song"
          disabled={remove.isPending || processing}
          aria-describedby={processing ? holdId : undefined}
          onConfirm={() => remove.mutate()}
        >
          Delete <span className="sr-only">{song.title}</span>
        </ConfirmButton>
        {processing && (
          <span id={holdId} className="sr-only">
            Can’t delete while processing.
          </span>
        )}
      </span>
      {song.processingError && <p className="song-error">{song.processingError}</p>}
    </li>
  )
}
