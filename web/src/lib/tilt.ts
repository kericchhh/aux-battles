import type { PointerEvent } from 'react'

const MAX_TILT = { x: 2.5, y: 3.5 }

function reset(node: HTMLElement) {
  delete node.dataset.tilting
  node.style.setProperty('--rx', '0deg')
  node.style.setProperty('--ry', '0deg')
}

export function tiltHandlers(enabled: boolean) {
  return {
    onPointerMove(event: PointerEvent<HTMLElement>) {
      const node = event.currentTarget
      if (!enabled || event.pointerType !== 'mouse') return reset(node)
      const box = node.getBoundingClientRect()
      const x = (event.clientX - box.left) / box.width
      const y = (event.clientY - box.top) / box.height
      node.dataset.tilting = ''
      node.style.setProperty('--ry', `${((x - 0.5) * 2 * MAX_TILT.y).toFixed(2)}deg`)
      node.style.setProperty('--rx', `${((0.5 - y) * 2 * MAX_TILT.x).toFixed(2)}deg`)
      node.style.setProperty('--px', x.toFixed(3))
      node.style.setProperty('--py', y.toFixed(3))
    },
    onPointerLeave(event: PointerEvent<HTMLElement>) {
      reset(event.currentTarget)
    },
  }
}
