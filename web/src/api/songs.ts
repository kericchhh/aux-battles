import { infiniteQueryOptions, keepPreviousData, queryOptions } from '@tanstack/react-query'

import { api } from './client'

export type Song = { id: string; title: string; artist: string }
export type SongPage = { songs: Song[]; nextCursor: string | null }

export type SongStatus = Song & {
  status: 'PROCESSING' | 'READY' | 'FAILED'
  processingError: string | null
}

export const songPageSize = 20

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
  songPages<SongPage>('/songs', ['songs', 'list', search], { q: search })

export const songStatusQuery = (id: string) =>
  queryOptions({
    queryKey: ['songs', id, 'status'],
    queryFn: () => api<SongStatus>(`/songs/${encodeURIComponent(id)}/status`),
    refetchInterval: (query) => {
      const status = query.state.data?.status
      return status === 'READY' || status === 'FAILED' ? false : 3000
    },
  })

export const songPreviewUrl = (id: string) => `/api/songs/${encodeURIComponent(id)}/audio/full`

export const uploadSong = (form: FormData) =>
  api<{ id: string; status: string }>('/songs', { method: 'POST', body: form })

export type AdminSong = SongStatus & { genre: string; attempts: number; createdAt: string }
export type AdminSongPage = { songs: AdminSong[]; nextCursor: string | null }
export type SongFilter = '' | SongStatus['status']
export type SongDetails = Pick<AdminSong, 'title' | 'artist' | 'genre'>

const adminSongPath = (id: string) => `/admin/songs/${encodeURIComponent(id)}`

const isProcessing = (pages: AdminSongPage[] = []) =>
  pages.some((page) => page.songs.some((song) => song.status === 'PROCESSING'))

export const adminSongsQuery = (search: string, status: SongFilter) => ({
  ...songPages<AdminSongPage>('/admin/songs', ['songs', 'admin', search, status], {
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
