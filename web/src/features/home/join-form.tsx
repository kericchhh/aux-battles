import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation } from '@tanstack/react-query'
import { useForm } from 'react-hook-form'
import { useNavigate } from 'react-router'
import { z } from 'zod/mini'
import { joinBattle } from '@/api/battles'
import { errorText } from '@/api/client'
import { Field } from '@/components/field'
import { FormFooter } from '@/components/form-footer'

const codeLength = 6

const schema = z.object({
  code: z
    .string()
    .check(
      z.trim(),
      z.toUpperCase(),
      z.regex(
        new RegExp(`^[A-Z0-9]{${codeLength}}$`),
        `Codes are ${codeLength} letters or numbers`,
      ),
    ),
})
const joinErrors = {
  404: 'No battle uses that code.',
  409: 'That battle is full, or it is your own.',
}
export function JoinForm() {
  const navigate = useNavigate()
  const form = useForm({ resolver: zodResolver(schema) })
  const join = useMutation({
    mutationFn: joinBattle,
    onSuccess: (battle) => navigate(`/battles/${battle.id}`),
  })
  return (
    <form
      className="grid gap-5"
      noValidate
      onSubmit={form.handleSubmit(({ code }) => {
        if (!join.isPending) join.mutate(code)
      })}
    >
      <Field
        label="Invite code"
        {...form.register('code')}
        maxLength={codeLength}
        autoComplete="off"
        autoCapitalize="characters"
        spellCheck={false}
        placeholder="ABC123"
        className="font-mono tracking-widest uppercase"
        hint={`Ask the host for their ${codeLength}-character code.`}
        error={form.formState.errors.code?.message}
      />
      <FormFooter
        error={errorText(join.error, joinErrors)}
        pending={join.isPending}
        pendingLabel="Joining…"
      >
        Join battle
      </FormFooter>
    </form>
  )
}
