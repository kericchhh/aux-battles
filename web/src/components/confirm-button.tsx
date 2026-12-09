import type { ReactNode } from 'react'
import { AlertDialog } from 'radix-ui'

import { Button } from '@/components/ui/button'
import { ModalSurface } from '@/components/ui/modal-surface'

export type ConfirmCopy = { title: string; description: string; confirm: string; cancel: string }

type ConfirmContentProps = ConfirmCopy & { onConfirm: () => void }

function ConfirmContent({ title, description, confirm, cancel, onConfirm }: ConfirmContentProps) {
  return (
    <AlertDialog.Portal>
      <AlertDialog.Overlay className="dialog-overlay" />
      <AlertDialog.Content asChild>
        <ModalSurface>
          <AlertDialog.Title className="confirm-title">{title}</AlertDialog.Title>
          <AlertDialog.Description className="text-muted">{description}</AlertDialog.Description>
          <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
            <Button variant="secondary" asChild>
              <AlertDialog.Cancel>{cancel}</AlertDialog.Cancel>
            </Button>
            <Button variant="destructive" asChild>
              <AlertDialog.Action onClick={onConfirm}>{confirm}</AlertDialog.Action>
            </Button>
          </div>
        </ModalSurface>
      </AlertDialog.Content>
    </AlertDialog.Portal>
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
    <AlertDialog.Root>
      <AlertDialog.Trigger asChild>
        <Button variant="destructive" disabled={disabled} aria-describedby={describedBy}>
          {children}
        </Button>
      </AlertDialog.Trigger>
      <ConfirmContent {...content} />
    </AlertDialog.Root>
  )
}

type ConfirmDialogProps = ConfirmContentProps & {
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function ConfirmDialog({ open, onOpenChange, ...content }: ConfirmDialogProps) {
  return (
    <AlertDialog.Root open={open} onOpenChange={onOpenChange}>
      <ConfirmContent {...content} />
    </AlertDialog.Root>
  )
}
