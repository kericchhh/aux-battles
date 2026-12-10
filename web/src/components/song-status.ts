import type { SongState } from '@/api/types.gen'
import type { Tone } from '@/components/ui/badge'

export const songStatus = {
  PROCESSING: { label: 'Processing', tone: 'amber' },
  READY: { label: 'Ready', tone: 'green' },
  FAILED: { label: 'Failed', tone: 'red' },
} as const satisfies Record<SongState, { label: string; tone: Tone }>
