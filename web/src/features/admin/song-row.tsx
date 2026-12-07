import { useMutation, useQueryClient } from '@tanstack/react-query'

import { deleteSong, retrySong, songKeys, type AdminSong } from '@/api/songs'
import { ConfirmButton } from '@/components/confirm-button'
import { SongLabel } from '@/components/song-label'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { EditSongDialog } from './edit-song-dialog'

export type Notice = { tone: 'good' | 'bad'; text: string }

const statusBadge = {
  READY: { label: 'Ready', tone: 'win' },
  FAILED: { label: 'Failed', tone: 'alarm' },
  PROCESSING: { label: 'Processing', tone: 'live' },
} as const

type SongRowProps = {
  song: AdminSong
  onNotice: (notice: Notice) => void
  onDeleted: () => void
}

export function SongRow({ song, onNotice, onDeleted }: SongRowProps) {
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
  const badge = statusBadge[song.status]

  return (
    <li className="admin-song">
      <SongLabel song={song} />
      <div className="admin-song-status">
        <Badge tone={badge.tone}>{badge.label}</Badge>
        {song.status === 'FAILED' && (
          <span className="text-sm text-muted">
            after <span className="font-mono">{song.attempts}</span>{' '}
            {song.attempts === 1 ? 'attempt' : 'attempts'}
          </span>
        )}
      </div>
      {song.processingError && <p className="admin-song-error">{song.processingError}</p>}
      <div className="admin-song-actions">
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
          disabled={remove.isPending || song.status === 'PROCESSING'}
          onConfirm={() => remove.mutate()}
        >
          Delete <span className="sr-only">{song.title}</span>
        </ConfirmButton>
      </div>
    </li>
  )
}
