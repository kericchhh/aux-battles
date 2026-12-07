import type { ReactNode } from 'react'

type SegmentedProps<T> = {
  legend: string
  name: string
  options: readonly { value: T; label: string }[]
  value: T
  onChange: (value: T) => void
  hint?: ReactNode
}

export function Segmented<T>({ legend, name, options, value, onChange, hint }: SegmentedProps<T>) {
  return (
    <fieldset className="grid gap-2">
      <legend className="label mb-2">{legend}</legend>
      <div className="segmented">
        {options.map((option) => (
          <label key={option.label} className="latch">
            <input
              type="radio"
              name={name}
              value={option.label}
              checked={option.value === value}
              onChange={() => onChange(option.value)}
              className="sr-only"
            />
            <span className="latch-face">
              <span className="led" aria-hidden />
              {option.label}
            </span>
          </label>
        ))}
      </div>
      {hint && <p className="field-hint">{hint}</p>}
    </fieldset>
  )
}
