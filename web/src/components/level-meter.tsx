import { useId, type CSSProperties } from 'react'

type LevelMeterProps = {
  label: string
  value: number
  readout: string
}

export function LevelMeter({ label, value, readout }: LevelMeterProps) {
  const level = Math.min(1, Math.max(0, value))
  const captionId = useId()

  return (
    <figure
      className="level-meter"
      aria-labelledby={captionId}
      style={{ '--level': level } as CSSProperties}
    >
      <figcaption id={captionId} className="level-caption">
        <span className="legend">{label}</span> <span className="level-readout">{readout}</span>
      </figcaption>
      <span className="level-bar" aria-hidden />
    </figure>
  )
}
