import type { ReactNode } from 'react'
import { Outlet } from 'react-router'

import { DeskStage } from './desk-stage'

export function AuthLayout() {
  return (
    <div className="auth">
      <a href="#main" className="skip-link">
        Skip to content
      </a>
      <div className="auth-split">
        <DeskStage />
        <Outlet />
      </div>
    </div>
  )
}

type AuthPanelProps = {
  title: string
  description: string
  children: ReactNode
}

export function AuthPanel({ title, description, children }: AuthPanelProps) {
  return (
    <main id="main" tabIndex={-1} className="auth-panel">
      <div className="grid gap-3">
        <h1 className="page-title">{title}</h1>
        <p className="lede">{description}</p>
      </div>
      {children}
    </main>
  )
}
