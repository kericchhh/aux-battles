import type { ReactNode } from 'react'
import { Led } from '@/components/ui/led'

export function Pending({ children }: { children: ReactNode }) {
  return (
    <p role="status" className="pending">
      <Led lit />
      <span>{children}</span>
    </p>
  )
}
