import { isActive, type BattleStatus, type Outcome } from '@/api/battles'
import { statusLabel } from '@/components/game/status-label'
import { Badge } from '@/components/ui/badge'

function toneOf(status: BattleStatus, outcome: Outcome | null) {
  if (outcome === 'WIN') return 'win'
  return isActive(status) ? 'live' : 'idle'
}

export function StatusBadge({
  status,
  outcome,
}: {
  status: BattleStatus
  outcome: Outcome | null
}) {
  return <Badge tone={toneOf(status, outcome)}>{statusLabel(status, outcome)}</Badge>
}
