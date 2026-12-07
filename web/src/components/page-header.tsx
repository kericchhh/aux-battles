import type { ReactNode } from 'react'

type PageHeaderProps = {
  title: ReactNode
  description?: ReactNode
  badge?: ReactNode
  action?: ReactNode
}

export function PageHeader({ title, description, badge, action }: PageHeaderProps) {
  return (
    <div className="page-header">
      <div className="grid gap-4">
        <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
          <h1 className="page-title">{title}</h1>
          {badge}
        </div>
        {description && <p className="lede">{description}</p>}
      </div>
      {action}
    </div>
  )
}
