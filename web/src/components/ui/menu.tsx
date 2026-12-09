import type { ComponentProps } from 'react'
import { DropdownMenu as Primitive } from 'radix-ui'

import { cn } from '@/lib/utils'

export const Menu = Primitive.Root
export const MenuTrigger = Primitive.Trigger

export function MenuContent({
  className,
  sideOffset = 8,
  align = 'end',
  ...props
}: ComponentProps<typeof Primitive.Content>) {
  return (
    <Primitive.Portal>
      <Primitive.Content
        sideOffset={sideOffset}
        align={align}
        className={cn('menu', className)}
        {...props}
      />
    </Primitive.Portal>
  )
}

export function MenuItem({ className, ...props }: ComponentProps<typeof Primitive.Item>) {
  return <Primitive.Item className={cn('menu-item', className)} {...props} />
}
