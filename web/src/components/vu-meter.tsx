import { useId, type CSSProperties } from 'react'

const CX = 100
const CY = 118
const RADIUS = 84
const SWEEP = 50
const TICKS = Array.from({ length: 11 }, (_, i) => i)

function at(deg: number, radius: number) {
  const rad = ((deg - 90) * Math.PI) / 180
  return [CX + radius * Math.cos(rad), CY + radius * Math.sin(rad)] as const
}

const [arcStartX, arcStartY] = at(-SWEEP, RADIUS)
const [arcEndX, arcEndY] = at(SWEEP, RADIUS)
const [redX, redY] = at(SWEEP * 0.6, RADIUS)
const scale = `M ${arcStartX} ${arcStartY} A ${RADIUS} ${RADIUS} 0 0 1 ${arcEndX} ${arcEndY}`
const redZone = `M ${redX} ${redY} A ${RADIUS} ${RADIUS} 0 0 1 ${arcEndX} ${arcEndY}`

type VuMeterProps = {
  label: string
  value: number
  readout: string
}

export function VuMeter({ label, value, readout }: VuMeterProps) {
  const level = Math.min(1, Math.max(0, value))
  const captionId = useId()

  return (
    <figure
      className="vu"
      aria-labelledby={captionId}
      style={{ '--level': level } as CSSProperties}
    >
      <svg viewBox="0 0 200 124" aria-hidden>
        <rect className="vu-face" width="200" height="124" rx="5" />
        <g className="vu-scale">
          <path d={scale} />
          <path d={redZone} className="vu-red" />
          {TICKS.map((i) => {
            const deg = -SWEEP + i * 10
            const major = i % 5 === 0
            const [x1, y1] = at(deg, RADIUS)
            const [x2, y2] = at(deg, RADIUS + (major ? 12 : 7))
            return <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} data-major={major || undefined} />
          })}
        </g>
        <line className="vu-needle" x1={CX} y1={CY} x2={CX} y2={22} />
        <circle className="vu-hub" cx={CX} cy={CY} r="7" />
      </svg>
      <figcaption id={captionId}>
        <span className="legend">{label}</span> <span className="vu-readout">{readout}</span>
      </figcaption>
    </figure>
  )
}
