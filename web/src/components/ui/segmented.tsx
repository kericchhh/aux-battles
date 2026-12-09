import { useId, type ReactNode } from 'react'

import { FieldNotes } from '@/components/field-notes'
import { describedBy } from '@/lib/described-by'
import { Led } from '@/components/ui/led'

type SegmentedProps<T> = {
  legend: string
  name: string
  options: readonly { value: T; label: string }[]
  value: T
  onChange: (value: T) => void
  hint?: ReactNode
}

export function Segmented<T>({ legend, name, options, value, onChange, hint }: SegmentedProps<T>) {
  const id = useId()

  return (
    <fieldset className="grid gap-2" aria-describedby={describedBy(id, { hint })}>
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
              <Led />
              {option.label}
            </span>
          </label>
        ))}
      </div>
      <FieldNotes id={id} hint={hint} />
    </fieldset>
  )
}
