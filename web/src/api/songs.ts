import { infiniteQueryOptions, keepPreviousData, queryOptions } from '@tanstack/react-query'

import { api, apiUrl } from './client'
import type {
  AdminSong,
  AdminSongPage,
  QueuedSong,
  SongPage,
  SongState,
  SongStatus,
} from './types.gen'

export type { AdminSong, AdminSongPage, Song, SongPage, SongStatus } from './types.gen'

export const songPageSize = 20

export const songKeys = {
  all: ['songs'] as const,
  list: (search: string) => ['songs', 'list', search] as const,
  admin: (search: string, status: SongFilter) => ['songs', 'admin', search, status] as const,
  status: (id: string) => ['songs', 'status', id] as const,
}

const songPages = <Page extends { nextCursor: string | null }>(
  path: string,
  queryKey: readonly unknown[],
  filters: Record<string, string>,
) =>
  infiniteQueryOptions({
    queryKey,
    queryFn: ({ pageParam, signal }) => {
      const params = new URLSearchParams({ limit: String(songPageSize) })
      for (const [name, value] of Object.entries(filters)) if (value) params.set(name, value)
      if (pageParam) params.set('cursor', pageParam)
      return api<Page>(`${path}?${params}`, { signal })
    },
    initialPageParam: '',
    getNextPageParam: (page: Page) => page.nextCursor ?? undefined,
    placeholderData: keepPreviousData,
  })

export const songsQuery = (search: string) =>
  songPages<SongPage>('/songs', songKeys.list(search), { q: search })

export const songStatusQuery = (id: string) =>
  queryOptions({
    queryKey: songKeys.status(id),
    queryFn: () => api<SongStatus>(`/songs/${encodeURIComponent(id)}/status`),
    refetchInterval: (query) => {
      const status = query.state.data?.status
      return status === 'READY' || status === 'FAILED' ? false : 3000
    },
  })

export const songPreviewUrl = (id: string) => apiUrl(`/songs/${encodeURIComponent(id)}/audio/full`)

export const uploadSong = (form: FormData) =>
  api<QueuedSong>('/songs', { method: 'POST', body: form })

export type SongFilter = '' | SongState
export type SongDetails = Pick<AdminSong, 'title' | 'artist' | 'genre'>

const adminSongPath = (id: string) => `/admin/songs/${encodeURIComponent(id)}`

const isProcessing = (pages: AdminSongPage[] = []) =>
  pages.some((page) => page.songs.some((song) => song.status === 'PROCESSING'))

export const adminSongsQuery = (search: string, status: SongFilter) => ({
  ...songPages<AdminSongPage>('/admin/songs', songKeys.admin(search, status), {
    q: search,
    status,
  }),
  refetchInterval: (query: { state: { data?: { pages: AdminSongPage[] } } }) =>
    isProcessing(query.state.data?.pages) ? 5000 : false,
})

export const editSong = (id: string, details: SongDetails) =>
  api<AdminSong>(adminSongPath(id), { method: 'PATCH', body: JSON.stringify(details) })

export const retrySong = (id: string) =>
  api<AdminSong>(`${adminSongPath(id)}/retry`, { method: 'POST' })

export const deleteSong = (id: string) => api<void>(adminSongPath(id), { method: 'DELETE' })
