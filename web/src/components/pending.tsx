import type { ReactNode } from 'react'

export function Pending({ children }: { children: ReactNode }) {
  return (
    <p role="status" className="pending">
      <span className="led" data-lit aria-hidden />
      <span>{children}</span>
    </p>
  )
}
