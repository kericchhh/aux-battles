import type { Desk, DeskHooks, SceneOptions } from './types'

const runtime = vi.hoisted(() => ({
  created: [] as Desk[],
  compile: () => Promise.resolve(),
}))

vi.mock('./textures', () => ({ fontsReady: () => Promise.resolve() }))

vi.mock('./runtime', () => ({
  createDesk(hooks: DeskHooks) {
    let host: HTMLElement | undefined
    let disposed = false
    const desk: Desk = {
      attach: vi.fn((next: HTMLElement) => {
        host = next
      }),
      attached: () => !!host,
      compile: () => runtime.compile(),
      set: vi.fn(),
      release: () => {
        host = undefined
        hooks.release(desk)
      },
      dispose: vi.fn(() => {
        if (disposed) return
        disposed = true
        host = undefined
        hooks.disposed(desk)
      }),
    }
    runtime.created.push(desk)
    return desk
  },
}))

const options = (controller = new AbortController()): SceneOptions => ({
  state: () => ({ stage: 0, paused: false, reduced: false }),
  onProgress: vi.fn(),
  onStart: vi.fn(),
  onFallback: vi.fn(),
  signal: controller.signal,
})

const host = () => document.createElement('div')

function freshModule() {
  vi.resetModules()
  runtime.created = []
  runtime.compile = () => Promise.resolve()
  return import('./index')
}

afterEach(() => {
  vi.useRealTimers()
})

describe('desk scene cache', () => {
  it('builds one desk when a second page mounts while the first is still loading', async () => {
    const scenes = await freshModule()
    let compiled = () => {}
    runtime.compile = () =>
      new Promise((resolve) => {
        compiled = resolve
      })
    const leaving = new AbortController()
    const first = scenes.mountDeskScene(host(), options(leaving))
    await vi.waitFor(() => expect(runtime.created).toHaveLength(1))
    leaving.abort()
    const second = scenes.mountDeskScene(host(), options())
    await new Promise((resolve) => {
      setTimeout(resolve, 50)
    })
    compiled()

    await expect(first).resolves.toBeUndefined()
    const scene = await second
    expect(runtime.created).toHaveLength(1)
    expect(scene).toBe(runtime.created[0])
    expect(runtime.created[0]?.attached()).toBe(true)
  })

  it('reuses a released desk on the next page and frees it once parked too long', async () => {
    const scenes = await freshModule()
    const scene = await scenes.mountDeskScene(host(), options())
    vi.useFakeTimers()
    scene?.release()

    expect(scenes.deskStatus()).toBe('warm')
    const reused = scenes.reuseDeskScene(host(), options())
    expect(reused).toBe(scene)
    reused?.release()
    vi.advanceTimersByTime(4000)

    expect(runtime.created[0]?.dispose).toHaveBeenCalledOnce()
    expect(scenes.deskStatus()).toBe('cold')
  })

  it('parks a desk that finishes after its page left, for the next page to pick up', async () => {
    const scenes = await freshModule()
    const leaving = new AbortController()
    const load = scenes.mountDeskScene(host(), options(leaving))
    leaving.abort()
    await load

    expect(scenes.deskStatus()).toBe('warm')
    expect(scenes.reuseDeskScene(host(), options())).toBe(runtime.created[0])
  })

  it('marks the desk as failed and frees it when compiling throws', async () => {
    const scenes = await freshModule()
    runtime.compile = () => Promise.reject(new Error('shader'))

    await expect(scenes.mountDeskScene(host(), options())).rejects.toThrow('shader')
    expect(runtime.created[0]?.dispose).toHaveBeenCalled()
    expect(scenes.deskStatus()).toBe('failed')
    await expect(scenes.mountDeskScene(host(), options())).resolves.toBeUndefined()
    expect(runtime.created).toHaveLength(1)
  })
})
