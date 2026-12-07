import { useInfiniteQuery } from '@tanstack/react-query'
import { Upload } from 'lucide-react'
import { useRef, useState } from 'react'
import { Link } from 'react-router'

import { adminSongsQuery, type SongFilter } from '@/api/songs'
import { DataState } from '@/components/data-state'
import { Field } from '@/components/field'
import { PageHeader } from '@/components/page-header'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Segmented } from '@/components/ui/segmented'
import { SongRow, type Notice } from '@/features/admin/song-row'
import { useDebounced } from '@/hooks/use-debounced'
import { countLabel } from '@/lib/format'

const filters = [
  { value: '', label: 'All' },
  { value: 'READY', label: 'Ready' },
  { value: 'FAILED', label: 'Failed' },
] as const satisfies readonly { value: SongFilter; label: string }[]

export function AdminSongs() {
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState<SongFilter>('')
  const [notice, setNotice] = useState<Notice | null>(null)
  const searchField = useRef<HTMLInputElement>(null)
  const query = useDebounced(search.trim(), 250)
  const songs = useInfiniteQuery(adminSongsQuery(query, status))
  const list = songs.data?.pages.flatMap((page) => page.songs) ?? []
  const searching = search.trim() !== query || songs.isPlaceholderData || songs.isPending

  return (
    <div className="grid gap-8">
      <PageHeader
        title="Songs"
        description="Fix song details, retry failed uploads and remove songs from the catalog."
        action={
          <Button asChild>
            <Link to="/upload">
              <Upload aria-hidden />
              Upload song
            </Link>
          </Button>
        }
      />
      <Card title="All songs">
        <div className="grid gap-5 md:grid-cols-2">
          <Field
            ref={searchField}
            label="Search songs"
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            maxLength={100}
            autoComplete="off"
            placeholder="Title or artist"
          />
          <Segmented
            legend="Status"
            name="song-status"
            options={filters}
            value={status}
            onChange={setStatus}
          />
        </div>
        <div role="status" className="live">
          {notice && (
            <p className="feedback" data-tone={notice.tone}>
              {notice.text}
            </p>
          )}
        </div>
        <p role="status" className="sr-only">
          {!searching && songs.isSuccess && `${countLabel(list.length, 'song')} shown`}
        </p>
        <DataState
          query={songs}
          loading="Loading songs…"
          error="Could not load songs."
          empty={
            list.length === 0 && (
              <p className="text-muted">
                {searching
                  ? 'Searching songs…'
                  : query || status
                    ? 'No songs match.'
                    : 'No songs yet. Upload one to get started.'}
              </p>
            )
          }
        >
          <ul className="grid gap-2">
            {list.map((song) => (
              <SongRow
                key={song.id}
                song={song}
                onNotice={setNotice}
                onDeleted={() => searchField.current?.focus()}
              />
            ))}
          </ul>
        </DataState>
        {songs.hasNextPage && !searching && (
          <Button
            variant="secondary"
            disabled={songs.isFetchingNextPage}
            onClick={() => songs.fetchNextPage()}
            className="w-fit"
          >
            {songs.isFetchingNextPage ? 'Loading…' : 'Load more'}
          </Button>
        )}
      </Card>
    </div>
  )
}
