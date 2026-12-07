import { Pause, Play } from 'lucide-react'
import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react'

import { Desk } from '@/components/desk/desk'
import { STAGE_SIGNALS } from '@/components/desk/meter-signal'
import { Brand } from '@/components/layout/brand'
import { Button } from '@/components/ui/button'
import type { DeskScene, SceneOptions, SceneState } from './desk-scene'

type Mode = 'loading' | 'flat' | '3d'

const REDUCED_MOTION = '(prefers-reduced-motion: reduce)'
const STAGE_MS = 3000
const LOAD_TIMEOUT_MS = 10_000
const LOADER_LEDS = 12

let scenes: typeof import('./desk-scene') | undefined

function subscribeReducedMotion(onChange: () => void) {
  const query = window.matchMedia?.(REDUCED_MOTION)
  query?.addEventListener('change', onChange)
  return () => query?.removeEventListener('change', onChange)
}

const prefersReducedMotion = () => window.matchMedia?.(REDUCED_MOTION).matches ?? false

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

export function DeskStage() {
  const reduced = useSyncExternalStore(subscribeReducedMotion, prefersReducedMotion)
  const [paused, setPaused] = useState(false)
  const [stage, setStage] = useState(0)
  const [mode, setMode] = useState(initialMode)
  const [progress, setProgress] = useState(0.08)
  const hostRef = useRef<HTMLDivElement>(null)
  const sceneRef = useRef<DeskScene>(undefined)
  const stateRef = useRef<SceneState>({ stage, paused, reduced })
  const moving = !paused && !reduced

  useEffect(() => {
    if (!moving) return
    const id = setInterval(() => {
      if (!document.hidden) setStage((current) => (current + 1) % STAGE_SIGNALS.length)
    }, STAGE_MS)
    return () => clearInterval(id)
  }, [moving])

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
    let cancel = () => {}
    let timer: ReturnType<typeof setTimeout> | undefined
    const warm = scenes?.reuseDeskScene(host, options)
    if (warm) {
      keep(warm)
    } else if (scenes?.deskStatus() !== 'failed') {
      timer = setTimeout(() => {
        fallBack()
        controller.abort()
      }, LOAD_TIMEOUT_MS)
      cancel = whenIdle(() => {
        import('./desk-scene')
          .then((module) => {
            scenes = module
            setProgress(0.3)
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
    }
    return () => {
      cancel()
      clearTimeout(timer)
      controller.abort()
      sceneRef.current?.release()
      sceneRef.current = undefined
    }
  }, [])

  return (
    <header className="desk-stage" data-mode={mode}>
      <div className="desk-console" aria-hidden>
        <div ref={hostRef} className="desk-canvas" />
        <div className="desk-loader">
          <span className="desk-loader-meter">
            {Array.from({ length: LOADER_LEDS }, (_, i) => (
              <i
                key={i}
                data-on={i < Math.round(progress * LOADER_LEDS) || undefined}
                data-zone={i >= LOADER_LEDS - 3 ? 'hot' : undefined}
              />
            ))}
          </span>
          <span className="desk-loader-label">Loading the desk</span>
        </div>
        <div className="desk-flat">
          <Desk
            stage={stage}
            motion={mode !== 'flat' || paused ? 'frozen' : reduced ? 'still' : 'live'}
          />
        </div>
      </div>
      <div className="desk-copy">
        <div className="flex items-start justify-between gap-2">
          <Brand />
          {!reduced && (
            <Button
              variant="ghost"
              size="icon"
              aria-label="Pause animation"
              aria-pressed={paused}
              title="Pause animation"
              onClick={() => setPaused((value) => !value)}
            >
              {paused ? <Play aria-hidden /> : <Pause aria-hidden />}
            </Button>
          )}
        </div>
        <p className="desk-line">Name it on the drums</p>
      </div>
    </header>
  )
}
