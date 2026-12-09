import type { SongState } from '@/api/types.gen'
import type { Tone } from '@/components/ui/badge'

export const songStatus = {
  PROCESSING: { label: 'Processing', tone: 'live' },
  READY: { label: 'Ready', tone: 'win' },
  FAILED: { label: 'Failed', tone: 'alarm' },
} as const satisfies Record<SongState, { label: string; tone: Tone }>
