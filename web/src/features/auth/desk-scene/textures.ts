import { CanvasTexture, MathUtils, NoColorSpace, SRGBColorSpace, type Texture } from 'three'

import { seeded } from './geometry'
import { CHANNELS, DIAL_MARKS, FONT, LOOK, MONO } from './look'

export type Paint = (
  width: number,
  height: number,
  draw: (g: CanvasRenderingContext2D) => void,
  color?: boolean,
) => Texture

export function paintTexture(
  width: number,
  height: number,
  draw: (context: CanvasRenderingContext2D) => void,
  color = true,
) {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const context = canvas.getContext('2d')
  if (!context) throw new Error('2D canvas is unavailable')
  draw(context)
  const texture = new CanvasTexture(canvas)
  texture.colorSpace = color ? SRGBColorSpace : NoColorSpace
  return texture
}

export function grime(g: CanvasRenderingContext2D, seed: number) {
  const { width, height } = g.canvas
  const random = seeded(seed)
  for (let k = 0; k < width * height * 0.004; k += 1) {
    const light = random() > 0.6
    g.fillStyle = light ? 'rgb(255 255 255 / 0.05)' : 'rgb(0 0 0 / 0.12)'
    const size = 1 + random() * 2.5
    g.fillRect(random() * width, random() * height, size, size)
  }
  for (let k = 0; k < 40; k += 1) {
    const x = random() * width
    const y = random() * height
    g.strokeStyle = `rgb(255 255 255 / ${0.03 + random() * 0.04})`
    g.lineWidth = 1
    g.beginPath()
    g.moveTo(x, y)
    g.lineTo(x + (random() - 0.5) * width * 0.08, y + (random() - 0.5) * height * 0.04)
    g.stroke()
  }
}

export function printer(
  g: CanvasRenderingContext2D,
  s: number,
  toX: (x: number) => number,
  toY: (y: number) => number,
  wear?: () => number,
) {
  const stroke = (color: string, width: number) => {
    g.strokeStyle = color
    g.lineWidth = width * s
    g.lineCap = 'round'
  }
  const worn = (draw: () => void) => {
    g.globalAlpha = wear ? 0.72 + wear() * 0.28 : 1
    draw()
    g.globalAlpha = 1
  }
  return {
    text(
      value: string,
      x: number,
      y: number,
      size: number,
      color: string,
      align: CanvasTextAlign = 'center',
      weight = 700,
    ) {
      worn(() => {
        g.fillStyle = color
        g.font = `${weight} ${size * s}px ${FONT}`
        g.letterSpacing = `${size * s * 0.06}px`
        g.textAlign = align
        g.textBaseline = 'middle'
        g.fillText(value, toX(x), toY(y))
      })
    },
    line(x1: number, y1: number, x2: number, y2: number, width: number, color: string) {
      worn(() => {
        stroke(color, width)
        g.beginPath()
        g.moveTo(toX(x1), toY(y1))
        g.lineTo(toX(x2), toY(y2))
        g.stroke()
      })
    },
    ring(x: number, y: number, radius: number, color: string, ticks = 11) {
      stroke(color, 0.0045)
      for (let k = 0; k < ticks; k += 1) {
        const a = MathUtils.degToRad(-135 + (k * 270) / (ticks - 1))
        const reach = radius + (k % 5 === 0 ? 0.022 : 0.013)
        g.beginPath()
        g.moveTo(toX(x) + Math.sin(a) * radius * s, toY(y) - Math.cos(a) * radius * s)
        g.lineTo(toX(x) + Math.sin(a) * reach * s, toY(y) - Math.cos(a) * reach * s)
        g.stroke()
      }
    },
    halo(x: number, y: number, radius: number, alpha: number) {
      const cx = toX(x)
      const cy = toY(y)
      const r = radius * s
      const dirt = g.createRadialGradient(cx, cy, r * 0.55, cx, cy, r)
      dirt.addColorStop(0, `rgb(0 0 0 / ${alpha})`)
      dirt.addColorStop(1, 'rgb(0 0 0 / 0)')
      g.fillStyle = dirt
      g.fillRect(cx - r, cy - r, r * 2, r * 2)
    },
  }
}

export function drawSoftDot(g: CanvasRenderingContext2D, size: number, stops: [number, string][]) {
  const fill = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2)
  for (const [at, color] of stops) fill.addColorStop(at, color)
  g.fillStyle = fill
  g.fillRect(0, 0, size, size)
}

export function drawConcrete(g: CanvasRenderingContext2D) {
  const { width, height } = g.canvas
  const random = seeded(11)
  const { base, light, seam, pore } = LOOK.concrete
  g.fillStyle = base
  g.fillRect(0, 0, width, height)
  g.fillStyle = light
  for (let k = 0; k < 900; k += 1) {
    g.globalAlpha = 0.08 + random() * 0.12
    g.fillRect(random() * width, random() * height, 2 + random() * 18, 1 + random() * 6)
  }
  g.globalAlpha = 1
  g.fillStyle = pore
  for (let k = 0; k < 500; k += 1) {
    const r = 0.6 + random() * 1.8
    g.beginPath()
    g.arc(random() * width, random() * height, r, 0, Math.PI * 2)
    g.fill()
  }
  g.strokeStyle = seam
  g.lineWidth = 2
  for (let y = height / 4; y < height; y += height / 4) {
    g.beginPath()
    g.moveTo(0, y)
    g.lineTo(width, y)
    g.stroke()
  }
}

export const TAPE_ROWS = CHANNELS.length + 1

export function drawTapes(g: CanvasRenderingContext2D) {
  const names = [...CHANNELS.map((channel) => channel.name), 'Master']
  names.forEach((name, row) => {
    const top = row * 128
    const random = seeded(7 + row * 13)
    g.fillStyle = LOOK.tape.paper
    g.fillRect(0, top, 384, 128)
    g.fillStyle = LOOK.tape.fibre
    for (let i = 0; i < 60; i += 1) {
      g.fillRect(random() * 384, top + random() * 126, 10 + random() * 44, 2)
    }
    g.font = `condensed 800 66px ${FONT}`
    g.letterSpacing = '4px'
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    const label = name.toUpperCase()
    const half = Math.min(g.measureText(label).width, 280) / 2 + 30
    g.fillStyle = LOOK.tape.ink
    g.fillText(label, 192, top + 68, 280)
    g.font = `500 60px ${MONO}`
    g.fillStyle = LOOK.tape.bracket
    g.fillText('[', 192 - half, top + 66)
    g.fillText(']', 192 + half, top + 66)
  })
}

function drawDial(g: CanvasRenderingContext2D, label: string) {
  const w = 512
  const h = 320
  const [hi, lo] = LOOK.dial.paper
  const paper = g.createRadialGradient(w / 2, h * 1.15, 30, w / 2, h * 0.75, w * 0.72)
  paper.addColorStop(0, hi)
  paper.addColorStop(1, lo)
  g.fillStyle = paper
  g.fillRect(0, 0, w, h)
  const cx = w / 2
  const cy = h * 1.02
  const r = h * 0.78
  const angle = (p: number) => -0.85 + 1.7 * p - Math.PI / 2
  g.lineCap = 'round'
  g.lineWidth = 2.5
  g.strokeStyle = LOOK.dial.ink
  g.beginPath()
  g.arc(cx, cy, r, angle(0), angle(0.8))
  g.stroke()
  g.lineWidth = 9
  g.strokeStyle = LOOK.dial.red
  g.beginPath()
  g.arc(cx, cy, r + 4, angle(0.8), angle(1))
  g.stroke()
  g.font = `600 21px ${FONT}`
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  DIAL_MARKS.forEach(([value, p], i) => {
    const a = angle(p)
    const ink = i > 7 ? LOOK.dial.red : LOOK.dial.ink
    g.strokeStyle = ink
    g.lineWidth = 2.5
    g.beginPath()
    g.moveTo(cx + Math.cos(a) * (r - 2), cy + Math.sin(a) * (r - 2))
    g.lineTo(cx + Math.cos(a) * (r + 16), cy + Math.sin(a) * (r + 16))
    g.stroke()
    g.fillStyle = ink
    g.fillText(String(value), cx + Math.cos(a) * (r + 36), cy + Math.sin(a) * (r + 36))
  })
  g.fillStyle = LOOK.dial.ink
  g.font = `800 44px ${FONT}`
  g.fillText('VU', cx, h * 0.62)
  g.font = `700 22px ${FONT}`
  g.fillText(label, cx, h * 0.82)
}

export function drawDials(g: CanvasRenderingContext2D) {
  ;['L', 'R'].forEach((label, row) => {
    g.save()
    g.translate(0, row * 320)
    g.beginPath()
    g.rect(0, 0, 512, 320)
    g.clip()
    drawDial(g, label)
    g.restore()
  })
}

let fonts: Promise<unknown> | undefined

export function fontsReady() {
  fonts ??= Promise.race([
    Promise.all([
      document.fonts.load(`condensed 800 66px ${FONT}`),
      document.fonts.load(`500 60px ${MONO}`),
      document.fonts.load(`700 20px ${FONT}`),
      document.fonts.load(`500 22px ${MONO}`),
    ]),
    new Promise((resolve) => {
      setTimeout(resolve, 2500)
    }),
  ]).catch(() => undefined)
  return fonts
}
