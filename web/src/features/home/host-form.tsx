import { useMutation } from '@tanstack/react-query'
import { useState } from 'react'
import { useNavigate } from 'react-router'

import { createBattle, maxRounds, timerOptions, type GuessSeconds } from '@/api/battles'
import { FormFooter } from '@/components/form-footer'
import { maxPoints } from '@/components/game/stages'
import { RollingNumber } from '@/components/rolling-number'
import { Segmented } from '@/components/ui/segmented'
import { Stepper } from '@/components/ui/stepper'

const timers = timerOptions.map((value) => ({
  value,
  label: value === null ? 'Off' : `${value}s`,
}))

export function HostForm() {
  const navigate = useNavigate()
  const [roundCount, setRoundCount] = useState(5)
  const [guessSeconds, setGuessSeconds] = useState<GuessSeconds>(null)
  const create = useMutation({
    mutationFn: createBattle,
    onSuccess: (battle) => navigate(`/battles/${battle.id}`),
  })

  return (
    <form
      className="grid gap-5"
      onSubmit={(event) => {
        event.preventDefault()
        create.mutate({ rounds: roundCount, guessSeconds })
      }}
    >
      <Stepper
        label="Rounds"
        value={roundCount}
        min={1}
        max={maxRounds}
        onChange={setRoundCount}
        decreaseLabel="Fewer rounds"
        increaseLabel="More rounds"
        hint={
          <>
            Up to <RollingNumber value={maxPoints(roundCount)} className="text-ink" /> points
          </>
        }
      />
      <Segmented
        legend="Time per stem"
        name="guessSeconds"
        options={timers}
        value={guessSeconds}
        onChange={setGuessSeconds}
        hint="Running out of time counts as a wrong guess."
      />
      <FormFooter error={create.error?.message} pending={create.isPending} pendingLabel="Creating…">
        Create battle
      </FormFooter>
    </form>
  )
}
