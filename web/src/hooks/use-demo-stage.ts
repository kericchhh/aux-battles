import { stages } from '@/components/game/stages'
import { useCycle } from '@/hooks/use-cycle'

const STAGE_MS = 3000

export const useDemoStage = (running: boolean) => useCycle(stages.length, STAGE_MS, running)
