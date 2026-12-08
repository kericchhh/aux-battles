import { SignalLost } from '@/components/signal-lost'

export function NotFound() {
  return (
    <SignalLost
      label="No signal"
      title="Dead air"
      detail="Nothing plays at this address."
      action="Back to battles"
    />
  )
}
