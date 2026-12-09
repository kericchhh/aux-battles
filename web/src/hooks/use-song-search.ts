import {
  useInfiniteQuery,
  type InfiniteData,
  type UseInfiniteQueryOptions,
} from '@tanstack/react-query'
import { useState } from 'react'

import { useDebounced } from '@/hooks/use-debounced'

type PageOptions<Page> = UseInfiniteQueryOptions<
  Page,
  Error,
  InfiniteData<Page>,
  readonly unknown[],
  string
>

export function useSongSearch<Page extends { songs: unknown[] }>(
  options: (query: string) => PageOptions<Page>,
) {
  const [search, setSearch] = useState('')
  const query = useDebounced(search.trim(), 250)
  const songs = useInfiniteQuery(options(query))
  const list: Page['songs'] = songs.data?.pages.flatMap((page) => page.songs) ?? []
  const searching = search.trim() !== query || songs.isPlaceholderData || songs.isPending

  return { search, setSearch, query, songs, list, searching }
}

export type SongSearch = ReturnType<typeof useSongSearch>
