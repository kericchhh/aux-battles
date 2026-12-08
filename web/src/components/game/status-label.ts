import type { BattleStatus, Outcome } from '@/api/battles'

const labels: Record<BattleStatus, string> = {
  PENDING: 'Lobby',
  SELECTING: 'Picking songs',
  ONGOING: 'Playing',
  FINISHED: 'Finished',
  CANCELLED: 'Cancelled',
}

const outcomeLabels: Record<Outcome, string> = { WIN: 'Won', LOSS: 'Lost', DRAW: 'Draw' }

export const statusLabel = (status: BattleStatus, outcome: Outcome | null) =>
  outcome ? outcomeLabels[outcome] : labels[status]
