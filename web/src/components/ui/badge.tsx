import type { ReactNode } from 'react'

import { Led, type LedTone } from './led'

export function Badge({ tone = 'gray', children }: { tone?: LedTone; children: ReactNode }) {
  return (
    <span className="badge">
      <Led tone={tone} lit={tone !== 'gray'} />
      {children}
    </span>
  )
}
