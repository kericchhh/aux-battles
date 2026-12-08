import { createElement, type ReactNode, use, useRef } from 'react'

import { useInView } from '@/hooks/use-in-view'
import { tiltHandlers } from '@/lib/tilt'
import { InfoHeading } from './info-heading'

type InfoCardProps = {
  title: string
  moving: boolean
  tone?: 'amber'
  wide?: boolean
  children: (live: boolean) => ReactNode
}

export function InfoCard({ title, moving, tone, wide, children }: InfoCardProps) {
  const ref = useRef<HTMLElement>(null)
  const live = useInView(ref) && moving
  const heading = use(InfoHeading)

  return (
    <article
      ref={ref}
      className="card info"
      data-tone={tone}
      data-wide={wide || undefined}
      data-live={live || undefined}
      {...tiltHandlers(moving)}
    >
      {createElement(heading, { className: 'info-title' }, title)}
      {children(live)}
    </article>
  )
}
