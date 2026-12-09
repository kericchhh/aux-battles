import type { ReactNode } from 'react'

export function describedBy(id: string, { hint, error }: { hint?: ReactNode; error?: string }) {
  return [hint && `${id}-hint`, error && `${id}-error`].filter(Boolean).join(' ') || undefined
}
