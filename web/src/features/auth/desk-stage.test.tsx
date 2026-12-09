import { act } from '@testing-library/react'

import { renderRoute } from '@/test/render'
import type { DeskScene } from './desk-scene'
import { DeskStage } from './desk-stage'

const scene = vi.hoisted(() => ({
  load: vi.fn(),
  mount: vi.fn((): Promise<DeskScene | undefined> => new Promise(() => {})),
  gpu: vi.fn(() => false),
}))

vi.mock('./webgl-support', () => ({ hasHardwareWebGL2: scene.gpu }))

vi.mock('./desk-scene', () => {
  scene.load()
  return {
    deskStatus: () => 'cold',
    reuseDeskScene: () => undefined,
    mountDeskScene: scene.mount,
  }
})

beforeEach(() => {
  scene.load.mockClear()
  scene.mount.mockClear()
  scene.gpu.mockReturnValue(false)
})

afterEach(() => {
  vi.useRealTimers()
})

describe('DeskStage', () => {
  it('shows the flat desk at once and never loads the 3D scene without hardware WebGL2', async () => {
    const { container } = renderRoute(<DeskStage />)
    await new Promise((resolve) => {
      setTimeout(resolve, 400)
    })

    expect(scene.load).not.toHaveBeenCalled()
    expect(scene.mount).not.toHaveBeenCalled()
    expect(container.querySelector('.desk-stage')).toHaveAttribute('data-mode', 'flat')
    expect(container.querySelector('.desk')).toBeInTheDocument()
  })

  it('shows the loader and loads the 3D scene once the page is idle', async () => {
    scene.gpu.mockReturnValue(true)
    const { container } = renderRoute(<DeskStage />)

    expect(container.querySelector('.desk-stage')).toHaveAttribute('data-mode', 'loading')
    expect(scene.mount).not.toHaveBeenCalled()
    await vi.waitFor(() => expect(scene.mount).toHaveBeenCalledOnce())
  })

  it('falls back to the flat desk when the 3D scene fails', async () => {
    scene.gpu.mockReturnValue(true)
    scene.mount.mockRejectedValueOnce(new Error('no context'))
    const { container } = renderRoute(<DeskStage />)

    await vi.waitFor(() =>
      expect(container.querySelector('.desk-stage')).toHaveAttribute('data-mode', 'flat'),
    )
  })

  it('falls back to the flat desk when the 3D scene takes too long to load', () => {
    vi.useFakeTimers()
    scene.gpu.mockReturnValue(true)
    const { container } = renderRoute(<DeskStage />)

    act(() => vi.advanceTimersByTime(9_999))
    expect(container.querySelector('.desk-stage')).toHaveAttribute('data-mode', 'loading')
    act(() => vi.advanceTimersByTime(1))
    expect(container.querySelector('.desk-stage')).toHaveAttribute('data-mode', 'flat')
  })

  it('falls back to the flat desk when the 3D scene gives up without an error', async () => {
    scene.gpu.mockReturnValue(true)
    scene.mount.mockResolvedValueOnce(undefined)
    const { container } = renderRoute(<DeskStage />)

    await vi.waitFor(() =>
      expect(container.querySelector('.desk-stage')).toHaveAttribute('data-mode', 'flat'),
    )
  })

  it('hands back a 3D scene that finishes loading after the page is gone', async () => {
    scene.gpu.mockReturnValue(true)
    const late = { set: vi.fn(), release: vi.fn() }
    let finish: (scene: DeskScene) => void = () => {}
    scene.mount.mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          finish = resolve
        }),
    )
    const { unmount } = renderRoute(<DeskStage />)
    await vi.waitFor(() => expect(scene.mount).toHaveBeenCalledOnce())
    unmount()
    finish(late)

    await vi.waitFor(() => expect(late.release).toHaveBeenCalledOnce())
    expect(late.set).not.toHaveBeenCalled()
  })
})
