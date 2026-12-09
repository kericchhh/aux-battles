import { Link } from 'react-router'

import type { SongStatus } from '@/api/songs'
import { songStatus } from '@/components/song-status'
import { Led } from '@/components/ui/led'

type Row = Pick<SongStatus, 'title' | 'artist' | 'processingError'> & {
  status: SongStatus['status'] | null
}

const unknown = { label: 'Status unavailable', tone: 'gray' } as const

export function ProcessingRow({ song }: { song: Row }) {
  const { label, tone } = song.status ? songStatus[song.status] : unknown

  return (
    <li className="row processing-row">
      <span className="row-led">
        <Led tone={tone} lit={tone !== 'gray'} />
      </span>
      <span className="row-main">
        <span className="row-title">{song.title}</span>
        <span className="row-sub">{song.artist}</span>
      </span>
      <span role="status" className="row-status">
        {label}
      </span>
      {song.status === 'FAILED' && (
        <p className="song-error">
          {song.processingError}{' '}
          <Link to="/admin/songs" className="link">
            Manage it in Songs
          </Link>
        </p>
      )}
    </li>
  )
}
