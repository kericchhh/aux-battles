import type { ReactNode } from 'react'

type PageHeaderProps = {
  title: ReactNode
  description?: ReactNode
  action?: ReactNode
}

export function PageHeader({ title, description, action }: PageHeaderProps) {
  return (
    <div className="page-header">
      <div className="grid gap-4">
        <h1 className="page-title">{title}</h1>
        {description && <p className="lede">{description}</p>}
      </div>
      {action}
    </div>
  )
}
