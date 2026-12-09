import type { ComponentProps, ReactNode } from 'react'

import { DataState } from '@/components/data-state'
import { Field } from '@/components/field'
import { Button } from '@/components/ui/button'
import type { SongSearch } from '@/hooks/use-song-search'
import { countLabel } from '@/lib/format'
import { Announce } from '@/components/live-message'

type SongSearchFieldProps = Omit<ComponentProps<typeof Field>, 'label'> & { search: SongSearch }

export function SongSearchField({ search, ...props }: SongSearchFieldProps) {
  return (
    <Field
      label="Search songs"
      type="search"
      value={search.search}
      onChange={(event) => search.setSearch(event.target.value)}
      maxLength={100}
      autoComplete="off"
      placeholder="Title or artist"
      {...props}
    />
  )
}

type SongResultsProps = {
  search: SongSearch
  error: string
  emptyText: string
  children: ReactNode
}

export function SongResults({ search, error, emptyText, children }: SongResultsProps) {
  const { songs, list, searching } = search

  return (
    <>
      <Announce>
        {!searching && songs.isSuccess && `${countLabel(list.length, 'song')} shown`}
      </Announce>
      <DataState
        query={songs}
        loading="Loading songs…"
        error={error}
        empty={
          list.length === 0 && (
            <p className="text-muted">{searching ? 'Searching songs…' : emptyText}</p>
          )
        }
      >
        {children}
      </DataState>
      {songs.hasNextPage && !searching && <LoadMore songs={songs} />}
    </>
  )
}

function LoadMore({ songs }: { songs: SongSearch['songs'] }) {
  return (
    <Button
      variant="secondary"
      disabled={songs.isFetchingNextPage}
      onClick={() => songs.fetchNextPage()}
      className="w-fit"
    >
      {songs.isFetchingNextPage ? 'Loading…' : 'Load more'}
    </Button>
  )
}
