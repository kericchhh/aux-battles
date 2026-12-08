import type { GuessResult, RoundView, Stage } from '@/api/battles'

import { stageOf } from '@/components/game/stages'

export type Feedback = { attempts: number; tone: 'good' | 'bad'; text: string; id?: string }

function missText(lead: string, finished: boolean, stage: Stage, finishedText: string) {
  if (finished) return `${lead} ${finishedText}`
  const next = stageOf(stage)
  return next ? `${lead} ${next.label} unlocked.` : lead
}

export function guessFeedback(result: GuessResult): Feedback {
  if (result.correct) {
    const bonus = result.streakBonus ? `, including a ${result.streakBonus}-point streak bonus` : ''
    return {
      attempts: result.attempt,
      tone: 'good',
      text: `Correct! +${result.pointsAwarded} points${bonus}.`,
    }
  }
  const text = missText(
    'Not it.',
    result.playerFinished,
    result.stage,
    'No guesses left, so 0 points this round.',
  )
  return { attempts: result.attempt, tone: 'bad', text }
}

export function timeoutFeedback(round: RoundView): Feedback {
  const text = missText(
    'Time ran out.',
    round.myFinished,
    round.myStage,
    'No guesses left this round.',
  )
  return { attempts: round.myAttempts, tone: 'bad', text, id: `timeout-${round.myAttempts}` }
}

export function rejectedFeedback(attempts: number, message: string): Feedback {
  const text = message || 'Your guess could not be accepted. Refresh the battle and try again.'
  return { attempts, tone: 'bad', text }
}
