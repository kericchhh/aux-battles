import type { Spring } from './build'
import { FRAME } from './look'

export type View = {
  yaw: Spring
  pitch: Spring
  parallax: { x: number; y: number; tx: number; ty: number }
}

const unit = (value: number) => Math.max(-1, Math.min(1, value))

export function createInput(
  view: View,
  host: () => HTMLElement | undefined,
  canDrag: () => boolean,
) {
  const drag = { id: -1, x: 0, y: 0 }

  function endDrag() {
    drag.id = -1
    view.yaw.t = 0
    view.pitch.t = 0
    host()?.removeAttribute('data-drag')
  }

  function release(event: PointerEvent) {
    if (event.pointerId === drag.id) endDrag()
  }

  const handlers: Record<string, (event: PointerEvent) => void> = {
    pointerdown(event) {
      const target = host()
      if (!target || !canDrag() || drag.id !== -1) return
      if (event.pointerType === 'mouse' && event.button !== 0) return
      drag.id = event.pointerId
      drag.x = event.clientX
      drag.y = event.clientY
      target.setPointerCapture(event.pointerId)
      target.toggleAttribute('data-drag', true)
    },
    pointermove(event) {
      const target = host()
      if (!target) return
      if (event.pointerId === drag.id) {
        const dx = (event.clientX - drag.x) / target.clientWidth
        view.yaw.t = -FRAME.turn * Math.tanh(dx * 2.4)
        if (event.pointerType !== 'touch') {
          const dy = (event.clientY - drag.y) / target.clientHeight
          view.pitch.t = FRAME.tilt * Math.tanh(dy * 2.4)
        }
      }
      if (event.pointerType === 'mouse') {
        const box = target.getBoundingClientRect()
        view.parallax.tx = unit(((event.clientX - box.left) / box.width) * 2 - 1)
        view.parallax.ty = unit(((event.clientY - box.top) / box.height) * 2 - 1)
      }
    },
    pointerup: release,
    pointercancel: release,
    lostpointercapture: release,
    pointerleave() {
      view.parallax.tx = 0
      view.parallax.ty = 0
    },
  }

  return {
    listen(target: HTMLElement) {
      for (const [type, handler] of Object.entries(handlers)) {
        target.addEventListener(type, handler as EventListener)
      }
    },
    unlisten(target: HTMLElement) {
      for (const [type, handler] of Object.entries(handlers)) {
        target.removeEventListener(type, handler as EventListener)
      }
      endDrag()
      view.parallax.tx = 0
      view.parallax.ty = 0
    },
  }
}
