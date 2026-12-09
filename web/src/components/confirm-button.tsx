import type { ReactNode } from 'react'

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog'
import { Button } from '@/components/ui/button'

export type ConfirmCopy = { title: string; description: string; confirm: string; cancel: string }

type ConfirmContentProps = ConfirmCopy & { onConfirm: () => void }

function ConfirmContent({ title, description, confirm, cancel, onConfirm }: ConfirmContentProps) {
  return (
    <AlertDialogContent>
      <AlertDialogTitle>{title}</AlertDialogTitle>
      <AlertDialogDescription>{description}</AlertDialogDescription>
      <AlertDialogFooter>
        <AlertDialogCancel>{cancel}</AlertDialogCancel>
        <AlertDialogAction variant="destructive" onClick={onConfirm}>
          {confirm}
        </AlertDialogAction>
      </AlertDialogFooter>
    </AlertDialogContent>
  )
}

type ConfirmButtonProps = ConfirmContentProps & {
  children: ReactNode
  disabled?: boolean
  'aria-describedby'?: string
}

export function ConfirmButton({
  children,
  disabled,
  'aria-describedby': describedBy,
  ...content
}: ConfirmButtonProps) {
  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        <Button variant="destructive" disabled={disabled} aria-describedby={describedBy}>
          {children}
        </Button>
      </AlertDialogTrigger>
      <ConfirmContent {...content} />
    </AlertDialog>
  )
}

type ConfirmDialogProps = ConfirmContentProps & {
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function ConfirmDialog({ open, onOpenChange, ...content }: ConfirmDialogProps) {
  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <ConfirmContent {...content} />
    </AlertDialog>
  )
}
