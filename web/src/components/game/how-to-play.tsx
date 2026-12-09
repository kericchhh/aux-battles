import { CircleHelp } from 'lucide-react'

import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { InfoCards } from '@/components/game/info/info-cards'
import { InfoHeading } from '@/components/game/info/info-heading'
import { PauseKey } from '@/components/pause-key'
import { usePause } from '@/hooks/use-pause'

function HowToPlayBody() {
  const pause = usePause()

  return (
    <>
      <div className="flex items-start justify-between gap-2">
        <DialogDescription>
          Name your opponent’s song from as few stems as you can.
        </DialogDescription>
        <PauseKey pause={pause} />
      </div>
      <InfoHeading value="h3">
        <InfoCards moving={pause.moving} />
      </InfoHeading>
    </>
  )
}

function HowToPlayContent() {
  return (
    <DialogContent className="max-w-3xl">
      <DialogTitle>How to play</DialogTitle>
      <HowToPlayBody />
    </DialogContent>
  )
}

export function HowToPlay() {
  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button variant="ghost" size="icon" aria-label="How to play" title="How to play">
          <CircleHelp aria-hidden />
        </Button>
      </DialogTrigger>
      <HowToPlayContent />
    </Dialog>
  )
}

type HowToPlayDialogProps = { open: boolean; onOpenChange: (open: boolean) => void }

export function HowToPlayDialog({ open, onOpenChange }: HowToPlayDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <HowToPlayContent />
    </Dialog>
  )
}
