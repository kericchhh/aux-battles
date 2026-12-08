import { Minus, Plus } from 'lucide-react'
import { useId, useState, type ReactNode } from 'react'

import { FieldNotes } from '@/components/field-notes'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { describedBy } from '@/lib/described-by'

type StepperProps = {
  label: string
  value: number
  min: number
  max: number
  onChange: (value: number) => void
  decreaseLabel: string
  increaseLabel: string
  hint?: ReactNode
}

export function Stepper({
  label,
  value,
  min,
  max,
  onChange,
  decreaseLabel,
  increaseLabel,
  hint,
}: StepperProps) {
  const id = useId()
  const set = (next: number) => onChange(Math.min(max, Math.max(min, next)))

  return (
    <div className="grid content-start gap-2">
      <Label htmlFor={id}>{label}</Label>
      <div className="stepper">
        <StepButton
          label={decreaseLabel}
          controls={id}
          disabled={value <= min}
          onStep={() => set(value - 1)}
        >
          <Minus aria-hidden />
        </StepButton>
        <StepInput
          id={id}
          value={value}
          min={min}
          max={max}
          notes={describedBy(id, { hint })}
          onValue={set}
        />
        <StepButton
          label={increaseLabel}
          controls={id}
          disabled={value >= max}
          onStep={() => set(value + 1)}
        >
          <Plus aria-hidden />
        </StepButton>
        <StepLeds value={value} max={max} />
      </div>
      <FieldNotes id={id} hint={hint} />
    </div>
  )
}

type StepButtonProps = {
  label: string
  controls: string
  disabled: boolean
  onStep: () => void
  children: ReactNode
}

function StepButton({ label, controls, disabled, onStep, children }: StepButtonProps) {
  return (
    <Button
      type="button"
      variant="secondary"
      size="icon"
      aria-label={label}
      aria-controls={controls}
      aria-disabled={disabled || undefined}
      onClick={onStep}
    >
      {children}
    </Button>
  )
}

function StepLeds({ value, max }: { value: number; max: number }) {
  return (
    <span className="stepper-leds" aria-hidden>
      {Array.from({ length: max }, (_, step) => (
        <span key={`step-${step + 1}`} className="led" data-lit={step < value || undefined} />
      ))}
    </span>
  )
}

type StepInputProps = {
  id: string
  value: number
  min: number
  max: number
  notes?: string
  onValue: (value: number) => void
}

function StepInput({ id, value, min, max, notes, onValue }: StepInputProps) {
  const [cleared, setCleared] = useState(false)

  return (
    <input
      id={id}
      className="input stepper-input"
      type="number"
      inputMode="numeric"
      min={min}
      max={max}
      value={cleared ? '' : value}
      aria-describedby={notes}
      onChange={(event) => {
        const next = event.target.valueAsNumber
        setCleared(!Number.isFinite(next))
        if (Number.isFinite(next)) onValue(Math.round(next))
      }}
      onBlur={() => setCleared(false)}
    />
  )
}
