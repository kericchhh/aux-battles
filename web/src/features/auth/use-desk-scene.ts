import { useEffect, useLayoutEffect, useRef, useState } from 'react'

import type * as SceneModule from './desk-scene'
import type { DeskScene, SceneOptions, SceneState } from './desk-scene'

export type Mode = 'loading' | 'flat' | '3d'

const LOAD_TIMEOUT_MS = 10_000

let scenes: typeof SceneModule | undefined

const hasWebGL2 = () => typeof WebGL2RenderingContext !== 'undefined'

function initialMode(): Mode {
  const status = scenes?.deskStatus()
  if (!hasWebGL2() || status === 'failed') return 'flat'
  return status === 'warm' ? '3d' : 'loading'
}

function whenIdle(run: () => void) {
  if ('requestIdleCallback' in window) {
    const id = requestIdleCallback(run, { timeout: 2000 })
    return () => cancelIdleCallback(id)
  }
  const id = setTimeout(run, 200)
  return () => clearTimeout(id)
}

type Loader = {
  options: SceneOptions
  keep: (scene: DeskScene | undefined) => void
  fallBack: () => void
  timeOut: () => void
}

function loadScene(host: HTMLElement, { options, keep, fallBack, timeOut }: Loader) {
  const timer = setTimeout(timeOut, LOAD_TIMEOUT_MS)
  const cancel = whenIdle(() => {
    import('./desk-scene')
      .then((module) => {
        scenes = module
        options.onProgress(0.3)
        return module.mountDeskScene(host, options)
      })
      .then(
        (scene) => {
          clearTimeout(timer)
          if (!scene) fallBack()
          keep(scene)
        },
        () => {
          clearTimeout(timer)
          fallBack()
        },
      )
  })
  return () => {
    cancel()
    clearTimeout(timer)
  }
}

export function useDeskScene({ stage, paused, reduced }: SceneState) {
  const [mode, setMode] = useState(initialMode)
  const [progress, setProgress] = useState(0.08)
  const hostRef = useRef<HTMLDivElement>(null)
  const sceneRef = useRef<DeskScene>(undefined)
  const stateRef = useRef<SceneState>({ stage, paused, reduced })

  useEffect(() => {
    stateRef.current = { stage, paused, reduced }
    sceneRef.current?.set(stateRef.current)
  }, [stage, paused, reduced])

  useLayoutEffect(() => {
    const host = hostRef.current
    if (!host || !hasWebGL2()) return
    const controller = new AbortController()
    const options: SceneOptions = {
      state: () => stateRef.current,
      onProgress: setProgress,
      onStart: () => setMode('3d'),
      onFallback: () => setMode('flat'),
      signal: controller.signal,
    }
    const keep = (scene: DeskScene | undefined) => {
      if (controller.signal.aborted) scene?.release()
      else sceneRef.current = scene
    }
    const fallBack = () => {
      if (!controller.signal.aborted) setMode('flat')
    }
    const release = () => {
      controller.abort()
      sceneRef.current?.release()
      sceneRef.current = undefined
    }
    const warm = scenes?.reuseDeskScene(host, options)
    if (warm) keep(warm)
    if (warm || scenes?.deskStatus() === 'failed') return release
    const timeOut = () => {
      fallBack()
      controller.abort()
    }
    const cancel = loadScene(host, { options, keep, fallBack, timeOut })
    return () => {
      cancel()
      release()
    }
  }, [])

  return { hostRef, mode, progress }
}
