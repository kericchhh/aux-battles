import type { ComponentProps } from 'react'

import { LiveMessage } from '@/components/live-message'
import { Button } from '@/components/ui/button'

type FormFooterProps = Omit<ComponentProps<typeof Button>, 'type' | 'disabled'> & {
  error?: string | null
  pending: boolean
  pendingLabel: string
}

export function FormFooter({ error, pending, pendingLabel, children, ...props }: FormFooterProps) {
  return (
    <>
      <LiveMessage kind="alert">{error}</LiveMessage>
      <Button type="submit" disabled={pending} {...props}>
        {pending ? pendingLabel : children}
      </Button>
    </>
  )
}
