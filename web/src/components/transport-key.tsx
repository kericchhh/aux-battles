import { Pause, Play } from 'lucide-react'

import { Button } from '@/components/ui/button'

type TransportKeyProps = { label: string; playing: boolean; onClick: () => void }

export function TransportKey({ label, playing, onClick }: TransportKeyProps) {
  return (
    <Button
      type="button"
      variant="secondary"
      aria-label={label}
      aria-pressed={playing}
      onClick={onClick}
      className="transport"
    >
      <span className="led" data-lit={playing || undefined} aria-hidden />
      {playing ? <Pause aria-hidden /> : <Play aria-hidden />}
    </Button>
  )
}
