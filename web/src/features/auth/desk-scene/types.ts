export type SceneState = { stage: number; paused: boolean; reduced: boolean }

export type SceneOptions = {
  state: () => SceneState
  onProgress: (progress: number) => void
  onStart: () => void
  onFallback: () => void
  signal: AbortSignal
}

export type DeskScene = {
  set: (state: SceneState) => void
  release: () => void
}

export type Desk = DeskScene & {
  attach: (host: HTMLElement, options: SceneOptions, warm: boolean) => void
  attached: () => boolean
  compile: () => Promise<void>
  dispose: () => void
}

export type DeskHooks = {
  fail: () => void
  release: (desk: Desk) => void
  disposed: (desk: Desk) => void
}
