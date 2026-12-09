import { useId, type ComponentProps, type ReactNode } from 'react'

import { FieldNotes } from '@/components/field-notes'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { describedBy } from '@/lib/described-by'

type Notes = { hint?: ReactNode; error?: string }

type FieldShellProps = Notes & { id: string; label: string; children: ReactNode }

export function FieldShell({ id, label, hint, error, children }: FieldShellProps) {
  return (
    <div className="grid content-start gap-2">
      <Label htmlFor={id}>{label}</Label>
      {children}
      <FieldNotes id={id} hint={hint} error={error} />
    </div>
  )
}

type FieldProps = ComponentProps<typeof Input> & Notes & { label: string }

export function Field({ label, error, hint, ...props }: FieldProps) {
  const id = useId()

  return (
    <FieldShell id={id} label={label} hint={hint} error={error}>
      <Input
        id={id}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(id, { hint, error })}
        {...props}
      />
    </FieldShell>
  )
}
