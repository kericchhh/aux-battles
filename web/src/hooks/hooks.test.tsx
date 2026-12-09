import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, renderHook, waitFor } from '@testing-library/react'
import type { ReactNode } from 'react'

import { useAudio } from './use-audio'
import { useAudioPreview } from './use-audio-preview'
import { useCountdown } from './use-countdown'
import { useDebounced } from './use-debounced'
import { useLiveBattle } from './use-live-battle'
import { stubLocalAudio } from '@/test/audio'
import { battle } from '@/test/fixtures'
import { json, mockFetch } from '@/test/render'

class TestSource extends EventTarget {
  static OPEN = 1
  static instances: TestSource[] = []
  readyState = 1
  onerror: (() => void) | null = null
  close = vi.fn()
  url: string
  constructor(url: string) {
    super()
    this.url = url
    TestSource.instances.push(this)
  }
}

afterEach(() => vi.useRealTimers())

it('does not reload unchanged audio when autoplay changes and releases downloads on cleanup', () => {
  const audio = stubLocalAudio()
  const { result, rerender, unmount } = renderHook(({ auto }) => useAudio('/stem', auto), {
    initialProps: { auto: true },
  })
  const [element] = audio.elements()
  act(() => {
    element!.currentTime = 4
    element!.dispatchEvent(new Event('timeupdate'))
  })
  rerender({ auto: false })
  expect(audio.elements()).toHaveLength(1)
  expect(result.current.time).toBe(4)
  audio.fail(element!)
  expect(result.current.failed).toBe(true)
  unmount()
  expect(audio.pause.mock.contexts).toContain(element)
  expect(element!.hasAttribute('src')).toBe(false)
  expect(audio.load.mock.contexts).toContain(element)
})

it('stops the previous preview and reports audio errors', () => {
  const audio = stubLocalAudio()
  const { result } = renderHook(() => useAudioPreview((id) => `/songs/${id}`, ['first', 'second']))
  act(() => result.current.toggle('first'))
  const [first] = audio.elements()
  act(() => result.current.toggle('second'))
  expect(audio.pause.mock.contexts).toContain(first)
  expect(first!.hasAttribute('src')).toBe(false)
  audio.fail(audio.elements()[1]!)
  expect(result.current.playing).toBeNull()
  expect(result.current.failed).toBe('second')
  act(() => result.current.toggle('second'))
  const third = audio.elements()[2]
  expect(audio.play.mock.contexts.filter((context) => context === third)).toHaveLength(1)
  expect(result.current.failed).toBeNull()
})

it('stops a preview whose song leaves the list', () => {
  const audio = stubLocalAudio()
  const { result, rerender } = renderHook(
    ({ ids }) => useAudioPreview((id) => `/songs/${id}`, ids),
    { initialProps: { ids: ['first'] } },
  )
  act(() => result.current.toggle('first'))
  rerender({ ids: [] })
  expect(result.current.playing).toBeNull()
  expect(audio.pause.mock.contexts).toContain(audio.elements()[0])
})

it('uses the server clock and cancels countdown/debounce timers on unmount', async () => {
  vi.useFakeTimers()
  const now = Date.now()
  const countdown = renderHook(() =>
    useCountdown(
      new Date(now - 60_000 + 3000).toISOString(),
      new Date(now - 60_000).toISOString(),
      now,
    ),
  )
  expect(countdown.result.current).toBe(3000)
  const debounced = renderHook(({ value }) => useDebounced(value, 250), {
    initialProps: { value: 'first' },
  })
  debounced.rerender({ value: 'second' })
  expect(debounced.result.current).toBe('first')
  await act(async () => {
    await vi.advanceTimersByTimeAsync(1000)
  })
  expect(debounced.result.current).toBe('second')
  expect(countdown.result.current).toBe(2000)
  debounced.unmount()
  countdown.unmount()
  expect(vi.getTimerCount()).toBe(0)
})

it('refreshes on live events and closes the stream when a battle ends', async () => {
  TestSource.instances = []
  vi.stubGlobal('EventSource', TestSource)
  let view = battle()
  const fetch = mockFetch(() => json(view))
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  )
  const { result, unmount } = renderHook(() => useLiveBattle('b1'), { wrapper })
  await waitFor(() => expect(result.current.isSuccess).toBe(true))
  const source = TestSource.instances[0]!
  expect(source.url).toBe('/api/battles/b1/events')
  view = battle({ status: 'FINISHED', round: null })
  act(() => source.dispatchEvent(new Event('changed')))
  await waitFor(() => expect(result.current.data?.status).toBe('FINISHED'))
  expect(fetch).toHaveBeenCalledTimes(2)
  expect(source.close).toHaveBeenCalled()
  unmount()
  client.clear()
})
