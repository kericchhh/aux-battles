import { Upload } from 'lucide-react'
import { useRef, useState } from 'react'
import { Link } from 'react-router'

import { adminSongsQuery, type SongFilter } from '@/api/songs'
import { LiveMessage } from '@/components/live-message'
import { PageHeader } from '@/components/page-header'
import { RollingNumber } from '@/components/rolling-number'
import { SongResults, SongSearchField } from '@/components/song-results'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Segmented } from '@/components/ui/segmented'
import { SongList } from '@/features/admin/song-list'
import type { Notice } from '@/features/admin/song-row'
import { useSongSearch, type SongSearch } from '@/hooks/use-song-search'

const filters = [
  { value: '', label: 'All' },
  { value: 'PROCESSING', label: 'Processing' },
  { value: 'READY', label: 'Ready' },
  { value: 'FAILED', label: 'Failed' },
] as const satisfies readonly { value: SongFilter; label: string }[]

function SongsHeader() {
  return (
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
  )
}

function SongCount({ search }: { search: SongSearch }) {
  if (!search.songs.isSuccess) return null
  return (
    <p className="song-count" aria-hidden>
      <RollingNumber value={search.list.length} /> shown
    </p>
  )
}

export function AdminSongs() {
  const [status, setStatus] = useState<SongFilter>('')
  const [notice, setNotice] = useState<Notice | null>(null)
  const searchField = useRef<HTMLInputElement>(null)
  const search = useSongSearch((query) => adminSongsQuery(query, status))

  return (
    <div className="grid gap-8">
      <SongsHeader />
      <Card title="All songs" action={<SongCount search={search} />}>
        <div className="grid gap-5 md:grid-cols-2">
          <SongSearchField ref={searchField} search={search} />
          <Segmented
            legend="Status"
            name="song-status"
            options={filters}
            value={status}
            onChange={setStatus}
          />
        </div>
        <LiveMessage kind="status" tone={notice?.tone}>
          {notice?.text}
        </LiveMessage>
        <SongResults
          search={search}
          error="Could not load songs."
          emptyText={
            search.query || status ? 'No songs match.' : 'No songs yet. Upload one to get started.'
          }
        >
          <SongList
            songs={search.list}
            onNotice={setNotice}
            onDeleted={() => searchField.current?.focus()}
          />
        </SongResults>
      </Card>
    </div>
  )
}
