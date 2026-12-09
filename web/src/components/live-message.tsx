import type { ReactNode } from 'react'

const kinds = {
  alert: { role: 'alert', className: 'form-error' },
  status: { role: 'status', className: 'feedback' },
} as const

type LiveMessageProps = {
  kind: keyof typeof kinds
  tone?: 'good' | 'bad'
  children?: string | false | null
}

export function LiveMessage({ kind, tone, children }: LiveMessageProps) {
  const { role, className } = kinds[kind]

  return (
    <div role={role} className="live">
      {children && (
        <p className={className} data-tone={tone}>
          {children}
        </p>
      )}
    </div>
  )
}

export function Announce({ children }: { children: ReactNode }) {
  return (
    <p role="status" className="sr-only">
      {children}
    </p>
  )
}
