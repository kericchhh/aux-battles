import { createDesk } from './runtime'
import { fontsReady } from './textures'
import type { Desk, DeskHooks, DeskScene, SceneOptions } from './types'

export type { DeskScene, SceneOptions, SceneState } from './types'

const PARK_MS = 4000

let cached: Desk | undefined
let parkTimer: ReturnType<typeof setTimeout> | undefined
let failed = false

function park(desk: Desk) {
  cached = desk
  clearTimeout(parkTimer)
  parkTimer = setTimeout(() => desk.dispose(), PARK_MS)
}

const hooks: DeskHooks = {
  fail() {
    failed = true
  },
  release(desk) {
    if (cached === desk) park(desk)
    else desk.dispose()
  },
  disposed(desk) {
    if (cached !== desk) return
    cached = undefined
    clearTimeout(parkTimer)
  },
}

const nextPaint = () =>
  new Promise<void>((resolve) => {
    if (document.hidden) setTimeout(resolve, 0)
    else requestAnimationFrame(() => setTimeout(resolve, 0))
  })

export function deskStatus() {
  if (failed) return 'failed'
  return cached && !cached.attached() ? 'warm' : 'cold'
}

export function reuseDeskScene(host: HTMLElement, options: SceneOptions): DeskScene | undefined {
  const desk = cached
  if (!desk || desk.attached()) return undefined
  clearTimeout(parkTimer)
  try {
    desk.attach(host, options, true)
  } catch {
    failed = true
    desk.dispose()
    options.onFallback()
    return undefined
  }
  return desk
}

type Progress = { value: number; listeners: Set<(value: number) => void> }

let loading: { desk: Promise<Desk>; progress: Progress } | undefined

function report(progress: Progress, value: number) {
  progress.value = value
  for (const listener of progress.listeners) listener(value)
}

async function build(progress: Progress) {
  await fontsReady()
  report(progress, 0.45)
  await nextPaint()
  let desk: Desk | undefined
  try {
    desk = createDesk(hooks)
    report(progress, 0.65)
    await nextPaint()
    await desk.compile()
  } catch (error) {
    failed = true
    desk?.dispose()
    throw error
  }
  park(desk)
  report(progress, 0.85)
  return desk
}

function startLoad() {
  const progress: Progress = { value: 0.3, listeners: new Set() }
  const desk = build(progress).finally(() => {
    loading = undefined
  })
  return { desk, progress }
}

export async function mountDeskScene(
  host: HTMLElement,
  options: SceneOptions,
): Promise<DeskScene | undefined> {
  if (failed || options.signal.aborted) return undefined
  const warm = reuseDeskScene(host, options)
  if (warm || failed) return warm
  loading ??= startLoad()
  const { desk: pending, progress } = loading
  options.onProgress(progress.value)
  progress.listeners.add(options.onProgress)
  let desk: Desk
  try {
    desk = await pending
  } finally {
    progress.listeners.delete(options.onProgress)
  }
  if (options.signal.aborted || desk.attached()) return undefined
  clearTimeout(parkTimer)
  try {
    desk.attach(host, options, false)
  } catch (error) {
    failed = true
    desk.dispose()
    throw error
  }
  return desk
}
