import type { ComponentProps } from 'react'

import { cn } from '@/lib/utils'

export type Tone = 'idle' | 'live' | 'win' | 'alarm'

type BadgeProps = ComponentProps<'span'> & { tone?: Tone }

const leds = { idle: 'gray', live: 'amber', win: 'green', alarm: 'red' } as const

export function Badge({ tone = 'idle', className, children, ...props }: BadgeProps) {
  return (
    <span className={cn('badge', className)} {...props}>
      <Led tone={tone} />
      {children}
    </span>
  )
}

export function Led({ tone }: { tone: Tone }) {
  return (
    <span
      className="led"
      data-tone={leds[tone]}
      data-lit={tone === 'win' || tone === 'alarm' || undefined}
      data-pulse={tone === 'live' || undefined}
      aria-hidden
    />
  )
}
