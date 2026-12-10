import type { ReactNode } from 'react'

export type Tone = 'amber' | 'green' | 'red' | 'gray'

export function Badge({ tone = 'gray', children }: { tone?: Tone; children: ReactNode }) {
  return (
    <span className="badge" data-tone={tone}>
      {children}
    </span>
  )
}
