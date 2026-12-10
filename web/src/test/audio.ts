import { act } from '@testing-library/react'

export function stubLocalAudio() {
  const media = new Set<HTMLMediaElement>()
  const listen = EventTarget.prototype.addEventListener
  vi.spyOn(HTMLMediaElement.prototype, 'addEventListener').mockImplementation(function (
    this: HTMLMediaElement,
    ...args: Parameters<EventTarget['addEventListener']>
  ) {
    media.add(this)
    listen.apply(this, args)
  })
  vi.spyOn(URL, 'createObjectURL').mockImplementation((file) => `blob:${(file as File).name}`)
  vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {})
  const paused = new WeakMap<HTMLMediaElement, boolean>()
  vi.spyOn(HTMLMediaElement.prototype, 'paused', 'get').mockImplementation(function (
    this: HTMLMediaElement,
  ) {
    return paused.get(this) ?? true
  })
  const play = vi.spyOn(HTMLMediaElement.prototype, 'play').mockImplementation(function (
    this: HTMLMediaElement,
  ) {
    paused.set(this, false)
    this.dispatchEvent(new Event('play'))
    return Promise.resolve()
  })
  const pause = vi.spyOn(HTMLMediaElement.prototype, 'pause').mockImplementation(function (
    this: HTMLMediaElement,
  ) {
    paused.set(this, true)
    this.dispatchEvent(new Event('pause'))
  })

  const load = vi.spyOn(HTMLMediaElement.prototype, 'load')

  function fail(element: HTMLMediaElement) {
    Object.defineProperty(element, 'error', { value: { code: 4 } })
    act(() => void element.dispatchEvent(new Event('error')))
  }

  function loadMetadata(seconds: number) {
    vi.spyOn(HTMLMediaElement.prototype, 'duration', 'get').mockReturnValue(seconds)
    vi.spyOn(HTMLMediaElement.prototype, 'readyState', 'get').mockReturnValue(1)
    const elements = new Set([...media, ...document.querySelectorAll('audio')])
    act(() => {
      for (const element of elements) element.dispatchEvent(new Event('loadedmetadata'))
    })
  }

  const elementFor = (name: string) => [...media].find((element) => element.src === `blob:${name}`)!

  function playTo(name: string, seconds: number) {
    const element = elementFor(name)
    act(() => {
      element.currentTime = seconds
      element.dispatchEvent(new Event('timeupdate'))
    })
  }

  return { play, pause, load, elements: () => [...media], fail, loadMetadata, elementFor, playTo }
}
