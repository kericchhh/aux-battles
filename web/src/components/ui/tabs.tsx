import type { ComponentProps } from 'react'
import { Tabs as Primitive } from 'radix-ui'

import { cn } from '@/lib/utils'
import { Led } from '@/components/ui/led'

export const Tabs = Primitive.Root
export const TabsContent = Primitive.Content

export function TabsList({ className, ...props }: ComponentProps<typeof Primitive.List>) {
  return <Primitive.List className={cn('tabs-list', className)} {...props} />
}

export function TabsTrigger({
  className,
  children,
  ...props
}: ComponentProps<typeof Primitive.Trigger>) {
  return (
    <Primitive.Trigger className={cn('latch', className)} {...props}>
      <span className="latch-face">
        <Led />
        {children}
      </span>
    </Primitive.Trigger>
  )
}
