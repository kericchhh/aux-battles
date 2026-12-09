import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { z } from 'zod/mini'
import { battleKeys, guessKey, submitGuess, type RoundView } from '@/api/battles'
import { isApiError } from '@/api/client'
import { Field } from '@/components/field'
import { FormFooter } from '@/components/form-footer'
import { guessFeedback, rejectedFeedback, type Feedback } from './feedback'

const maxGuess = 255

const schema = z.object({
  guess: z
    .string()
    .check(
      z.trim(),
      z.minLength(1, 'Type a song title to guess'),
      z.maxLength(maxGuess, `At most ${maxGuess} characters`),
    ),
})
type GuessFormProps = {
  battleId: string
  round: RoundView
  onFeedback: (feedback: Feedback) => void
}
export function GuessForm({ battleId, round, onFeedback }: GuessFormProps) {
  const queryClient = useQueryClient()
  const form = useForm({ resolver: zodResolver(schema), defaultValues: { guess: '' } })
  const [lastAttempt, setLastAttempt] = useState(0)
  const attempt = Math.max(round.myAttempts, lastAttempt) + 1
  const send = useMutation({
    mutationKey: guessKey(round.id),
    mutationFn: (title: string) => submitGuess(round.id, title, attempt),
    onSuccess: (result) => {
      setLastAttempt(result.attempt)
      onFeedback(guessFeedback(result))
      form.reset(undefined, { keepFieldsRef: true })
      form.setFocus('guess')
    },
    onError: (error) => {
      if (isApiError(error, 409)) onFeedback(rejectedFeedback(attempt - 1, error.message))
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: battleKeys.detail(battleId) }),
  })
  return (
    <form
      noValidate
      onSubmit={form.handleSubmit(({ guess }) => {
        if (!send.isPending) send.mutate(guess)
      })}
      className="guess-bar"
    >
      <fieldset className="grid min-w-0 gap-4">
        <legend className="sr-only">Your guess</legend>
        <Field
          label="Song title"
          {...form.register('guess')}
          maxLength={maxGuess}
          autoComplete="off"
          spellCheck={false}
          error={form.formState.errors.guess?.message}
        />
        <FormFooter
          error={send.error && !isApiError(send.error, 409) ? send.error.message : null}
          pending={send.isPending}
          pendingLabel="Checking…"
        >
          Guess
        </FormFooter>
      </fieldset>
    </form>
  )
}
