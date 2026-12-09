import {
  Color,
  Fog,
  HalfFloatType,
  InstancedMesh,
  MathUtils,
  Mesh,
  PCFShadowMap,
  PerspectiveCamera,
  Points,
  Scene,
  Vector2,
  WebGLRenderTarget,
  WebGLRenderer,
  type Material,
  type Texture,
} from 'three'
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js'
import { GTAOPass } from 'three/addons/postprocessing/GTAOPass.js'
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js'
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js'

import { buildDesk, spring } from './build'
import { FinishPass } from './finish-pass'
import { OVERLAY_LAYER } from './geometry'
import { createInput, type View } from './input'
import { addLights, buildSpotlight, studioEnvironment } from './lighting'
import { FRAME, LOOK } from './look'
import { createMotion, stepSpring } from './motion'
import { paintTexture, type Paint } from './textures'
import type { Desk, DeskHooks, SceneOptions } from './types'

const SLOW_FRAME_MS = 22
const WARMUP = { skip: 150, window: 600 } as const
const SETTLE_MS = 1000
const STALL_MS = 100
const clamp01 = (value: number) => Math.min(1, Math.max(0, value))

export function createDesk(hooks: DeskHooks): Desk {
  const canvas = document.createElement('canvas')
  const renderer = new WebGLRenderer({ canvas, antialias: false, depth: false, stencil: false })
  try {
    return assemble(canvas, renderer, hooks)
  } catch (error) {
    renderer.dispose()
    renderer.forceContextLoss()
    throw error
  }
}

function makeStage(renderer: WebGLRenderer) {
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = PCFShadowMap
  renderer.shadowMap.autoUpdate = false
  renderer.shadowMap.needsUpdate = true
  const anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy())
  const textures: Texture[] = []
  const paint: Paint = (width, height, draw, color = true) => {
    const made = paintTexture(width, height, draw, color)
    made.anisotropy = anisotropy
    textures.push(made)
    return made
  }
  const room = new Color().setRGB(...LOOK.room)
  const scene = new Scene()
  scene.background = room
  scene.fog = new Fog(room, LOOK.fog.near, LOOK.fog.far)
  const environment = studioEnvironment(renderer)
  scene.environment = environment.texture
  scene.environmentIntensity = LOOK.environment

  const camera = new PerspectiveCamera(30, 1, 0.1, 80)
  camera.layers.enable(OVERLAY_LAYER)
  const aoCamera = camera.clone()
  const target = new WebGLRenderTarget(2, 2, { type: HalfFloatType, samples: 4 })
  const composer = new EffectComposer(renderer, target)
  const ao = new GTAOPass(scene, aoCamera, 2, 2)
  ao.updateGtaoMaterial({ radius: LOOK.ao.radius, thickness: LOOK.ao.thickness, samples: 12 })
  ao.blendIntensity = LOOK.ao.intensity
  const { strength, radius, threshold } = LOOK.bloom
  const bloom = new UnrealBloomPass(new Vector2(256, 256), strength, radius, threshold)
  const finish = new FinishPass()
  composer.addPass(new RenderPass(scene, camera))
  composer.addPass(ao)
  composer.addPass(bloom)
  composer.addPass(finish)

  const compact = Math.min(window.screen.width, window.screen.height) < 600
  const keyLight = addLights(scene, compact ? 1024 : 2048)
  const parts = buildDesk(scene, paint)
  const light = buildSpotlight(scene, paint)

  function dispose() {
    scene.traverse((object) => {
      if (!(object instanceof Mesh) && !(object instanceof Points)) return
      if (object instanceof InstancedMesh) object.dispose()
      object.geometry.dispose()
      const materials: Material[] = Array.isArray(object.material)
        ? object.material
        : [object.material]
      for (const material of materials) material.dispose()
    })
    for (const made of textures) made.dispose()
    environment.dispose()
    keyLight.shadow.dispose()
    for (const pass of [ao, bloom, finish]) pass.dispose()
    composer.dispose()
  }

  return { scene, camera, aoCamera, target, composer, ao, bloom, finish, parts, light, dispose }
}

function assemble(canvas: HTMLCanvasElement, renderer: WebGLRenderer, hooks: DeskHooks): Desk {
  let shaderError = false
  renderer.debug.onShaderError = () => {
    shaderError = true
  }
  const stage = makeStage(renderer)
  const { scene, camera, aoCamera, composer, finish } = stage
  const motion = createMotion(stage.parts, stage.light, () => {
    renderer.shadowMap.needsUpdate = true
  })
  const view: View = { yaw: spring(0), pitch: spring(0), parallax: { x: 0, y: 0, tx: 0, ty: 0 } }
  const state = { stage: 0, paused: false, reduced: false }
  const size = { width: 0, height: 0, ratio: 0 }
  const probe = { from: 0, total: 0, frames: 0, window: SETTLE_MS }
  let host: HTMLElement | undefined
  let options: SceneOptions | undefined
  let distance = 10
  let wideFrame = true
  let visible = false
  let running = false
  let revealed = false
  let disposed = false
  let frame = 0
  let last = 0
  let clock = 0
  let tier = 0
  let maxRatio = 2

  const input = createInput(
    view,
    () => host,
    () => running && revealed,
  )

  function placeCamera(dt: number, t: number) {
    const p = view.parallax
    const ease = 1 - Math.exp(-dt / 0.4)
    p.x += (p.tx - p.x) * ease
    p.y += (p.ty - p.y) * ease
    const wide = clamp01(motion.wide.v)
    const focusX = wideFrame
      ? motion.spot.v * FRAME.wideFocus
      : motion.spot.v * 0.5 * (1 - wide) + 0.45 * wide
    const drift = state.reduced ? 0 : Math.sin(t * 0.21) * 0.05
    const yaw = FRAME.yaw + p.x * 0.08 + drift + view.yaw.v
    const pitch = FRAME.pitch - p.y * 0.04 + view.pitch.v
    camera.position.set(
      focusX + distance * Math.sin(yaw) * Math.cos(pitch),
      FRAME.focusY + distance * Math.sin(pitch),
      FRAME.focusZ + distance * Math.cos(yaw) * Math.cos(pitch),
    )
    camera.lookAt(focusX, FRAME.focusY, FRAME.focusZ)
    camera.updateMatrixWorld()
    aoCamera.copy(camera)
    aoCamera.layers.set(0)
  }

  function update(dt: number, t: number) {
    const steps = Math.max(1, Math.ceil(dt * 120))
    for (let k = 0; k < steps; k += 1) {
      stepSpring(view.yaw, 140, 14, dt / steps)
      stepSpring(view.pitch, 140, 14, dt / steps)
    }
    motion.step(dt, t, state.reduced)
    placeCamera(dt, t)
  }

  function fit() {
    if (!host) return
    const width = Math.max(1, host.clientWidth)
    const height = Math.max(1, host.clientHeight)
    const ratio = Math.min(window.devicePixelRatio || 1, width < 700 ? 2 : 1.5, maxRatio)
    if (width === size.width && height === size.height && ratio === size.ratio) return
    Object.assign(size, { width, height, ratio })
    renderer.setPixelRatio(ratio)
    renderer.setSize(width, height, false)
    composer.setPixelRatio(ratio)
    composer.setSize(width, height)
    camera.aspect = width / height
    camera.updateProjectionMatrix()
    wideFrame = width >= FRAME.narrowView
    const tanTall = Math.tan(MathUtils.degToRad(camera.fov / 2))
    const half = wideFrame ? FRAME.wideHalf : FRAME.narrowHalf
    distance = MathUtils.clamp(
      Math.max(half / (tanTall * camera.aspect), wideFrame ? FRAME.tallHalf / tanTall : 0),
      FRAME.minDistance,
      FRAME.maxDistance,
    )
    restartProbe()
  }

  function restartProbe() {
    probe.from = performance.now() + (revealed ? SETTLE_MS : WARMUP.skip)
    probe.window = revealed ? SETTLE_MS : WARMUP.window
    probe.total = 0
    probe.frames = 0
  }

  function renderOnce() {
    if (disposed) return
    update(0, clock)
    composer.render(0)
  }

  function fail() {
    hooks.fail()
    const fallback = options?.onFallback
    dispose()
    fallback?.()
  }

  const savings = [
    () => {
      if (renderer.getPixelRatio() <= 1) return false
      maxRatio = 1
      fit()
      return true
    },
    () => {
      stage.ao.enabled = false
      return true
    },
    () => {
      stage.bloom.enabled = false
      finish.focus = false
      finish.uniforms.uBlur.value = 0
      return true
    },
  ]

  function degrade() {
    while (tier < savings.length) {
      const saving = savings[tier]
      tier += 1
      if (saving?.()) return
    }
    fail()
  }

  function reveal() {
    if (revealed || !options) return
    revealed = true
    host?.toggleAttribute('data-grab', running)
    options.onStart()
  }

  function measure(now: number, ms: number) {
    if (now < probe.from) return
    probe.total += Math.min(ms, STALL_MS)
    probe.frames += 1
    if (probe.total < probe.window) return
    const slow = probe.total / probe.frames > SLOW_FRAME_MS
    probe.total = 0
    probe.frames = 0
    probe.window = revealed ? SETTLE_MS : WARMUP.window
    if (slow) degrade()
    else reveal()
  }

  function loop(now: number) {
    const ms = now - last
    const dt = Math.min(0.05, Math.max(0, ms / 1000))
    last = now
    clock += dt
    update(dt, clock)
    composer.render(dt)
    if (shaderError) {
      fail()
      return
    }
    measure(now, ms)
    if (running) frame = requestAnimationFrame(loop)
  }

  function sync() {
    const still = state.paused || state.reduced
    const should = !disposed && !!host && visible && !document.hidden && !still
    if (should && !running) {
      running = true
      last = performance.now()
      restartProbe()
      frame = requestAnimationFrame(loop)
    } else if (!should && running) {
      running = false
      cancelAnimationFrame(frame)
    }
    host?.toggleAttribute('data-grab', running && revealed)
    if (!revealed && host && still) {
      renderOnce()
      reveal()
    }
  }

  const shown = () => !!host && visible && !document.hidden

  function wake() {
    sync()
    if (!running && shown()) renderOnce()
  }

  const resizer = new ResizeObserver(() => {
    fit()
    if (!running && shown()) renderOnce()
  })
  const watcher = new IntersectionObserver(
    ([entry]) => {
      visible = entry?.isIntersecting ?? false
      wake()
    },
    { threshold: 0.02 },
  )

  function detach() {
    if (!host) return
    running = false
    cancelAnimationFrame(frame)
    resizer.disconnect()
    watcher.disconnect()
    document.removeEventListener('visibilitychange', wake)
    input.unlisten(host)
    host.removeAttribute('data-grab')
    canvas.remove()
    host = undefined
    options = undefined
    visible = false
  }

  function dispose() {
    if (disposed) return
    disposed = true
    detach()
    hooks.disposed(desk)
    stage.dispose()
    renderer.dispose()
    if (!renderer.getContext().isContextLost()) renderer.forceContextLoss()
  }

  canvas.addEventListener('webglcontextlost', () => {
    if (!disposed) fail()
  })

  const desk: Desk = {
    attach(nextHost, nextOptions, warmStart) {
      host = nextHost
      options = nextOptions
      canvas.toggleAttribute('data-warm', warmStart)
      host.append(canvas)
      input.listen(host)
      document.addEventListener('visibilitychange', wake)
      resizer.observe(host)
      watcher.observe(host)
      const next = options.state()
      state.paused = next.paused
      state.reduced = next.reduced
      state.stage = next.stage
      motion.applyStage(next.stage, false)
      Object.assign(size, { width: 0, height: 0, ratio: 0 })
      fit()
      revealed = false
      renderOnce()
      if (warmStart) reveal()
      else options.onProgress(0.92)
      sync()
    },
    attached: () => host !== undefined,
    async compile() {
      renderer.setRenderTarget(stage.target)
      try {
        await renderer.compileAsync(scene, camera)
      } finally {
        renderer.setRenderTarget(null)
      }
      composer.render(0)
      if (shaderError) throw new Error('The desk shaders failed to compile')
    },
    set(next) {
      if (disposed) return
      const staged = next.stage !== state.stage
      const restyled = next.reduced !== state.reduced
      state.paused = next.paused
      state.reduced = next.reduced
      state.stage = next.stage
      if (staged) motion.applyStage(next.stage, running && !next.reduced)
      if (restyled && next.reduced) motion.snap()
      sync()
      if (!running && shown() && (staged || restyled)) renderOnce()
    },
    release() {
      if (disposed) return
      detach()
      hooks.release(desk)
    },
    dispose,
  }
  return desk
}
