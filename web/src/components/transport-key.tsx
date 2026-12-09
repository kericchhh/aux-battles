import { Pause, Play } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { Led } from '@/components/ui/led'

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
      <Led lit={playing} />
      {playing ? <Pause aria-hidden /> : <Play aria-hidden />}
    </Button>
  )
}
