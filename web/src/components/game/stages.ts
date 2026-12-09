import type { Stage } from '@/api/battles'

type StageInfo = { id: Stage; label: string; points: number }

export const stages = [
  { id: 'DRUM', label: 'Drums', points: 100 },
  { id: 'BASS', label: 'Bass', points: 75 },
  { id: 'MELODY', label: 'Melody', points: 50 },
  { id: 'FULL', label: 'Full', points: 20 },
] as const satisfies readonly StageInfo[]

export const stageOf = (id: Stage | undefined): StageInfo | undefined =>
  stages.find((s) => s.id === id)

export const streakBonus = { step: 10, max: 20 }

export const maxPoints = (rounds: number) =>
  Array.from(
    { length: rounds },
    (_, i) => stages[0].points + Math.min(streakBonus.step * i, streakBonus.max),
  ).reduce((total, points) => total + points, 0)
