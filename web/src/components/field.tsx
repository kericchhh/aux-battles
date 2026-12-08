import { useId, type ComponentProps } from 'react'

import { FieldNotes } from '@/components/field-notes'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { describedBy } from '@/lib/described-by'

type FieldProps = ComponentProps<typeof Input> & {
  label: string
  error?: string
  hint?: string
}

export function Field({ label, error, hint, ...props }: FieldProps) {
  const id = useId()

  return (
    <div className="grid content-start gap-2">
      <Label htmlFor={id}>{label}</Label>
      <Input
        id={id}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(id, { hint, error })}
        {...props}
      />
      <FieldNotes id={id} hint={hint} error={error} />
    </div>
  )
}
