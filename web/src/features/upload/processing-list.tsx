import { useInfiniteQuery, useQuery } from '@tanstack/react-query'

import { adminSongsQuery, songStatusQuery } from '@/api/songs'
import { ErrorText } from '@/components/error-text'
import { Card } from '@/components/ui/card'
import { ProcessingRow } from './processing-row'

const checking = {
  title: 'New upload',
  artist: '',
  status: 'PROCESSING',
  processingError: null,
} as const

const unavailable = { ...checking, status: null }

function UploadedRow({ id }: { id: string }) {
  const status = useQuery(songStatusQuery(id))
  return <ProcessingRow song={status.data ?? (status.isError ? unavailable : checking)} />
}

type ProcessingListProps = { uploads: string[]; className?: string }

export function ProcessingList({ uploads, className }: ProcessingListProps) {
  const server = useInfiniteQuery(adminSongsQuery('', 'PROCESSING'))
  const waiting = (server.data?.pages.flatMap((page) => page.songs) ?? []).filter(
    (song) => !uploads.includes(song.id),
  )
  const empty = server.isSuccess && uploads.length === 0 && waiting.length === 0

  return (
    <Card title="Processing" className={className}>
      {server.isError && <ErrorText>Songs already processing could not be loaded.</ErrorText>}
      {empty && <p className="text-muted">Nothing processing.</p>}
      {!empty && (
        <ul className="rows">
          {uploads.map((id) => (
            <UploadedRow key={id} id={id} />
          ))}
          {waiting.map((song) => (
            <ProcessingRow key={song.id} song={song} />
          ))}
        </ul>
      )}
    </Card>
  )
}
