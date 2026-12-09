type Song = { title: string; artist: string }

export function SongLabel({ song }: { song: Song }) {
  return (
    <span className="grid min-w-0 flex-1">
      <span className="line-clamp-2 font-medium wrap-anywhere">{song.title}</span>
      <span className="truncate text-sm text-muted">{song.artist}</span>
    </span>
  )
}

export function SongCredit({ song }: { song: Song }) {
  return (
    <>
      {song.title} <span className="text-muted">by {song.artist}</span>
    </>
  )
}
