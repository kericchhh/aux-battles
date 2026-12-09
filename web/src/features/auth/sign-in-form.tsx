import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { useLocation } from 'react-router'
import { z } from 'zod/mini'

import { signIn } from '@/api/auth'
import { errorText } from '@/api/client'
import { Field } from '@/components/field'
import { FormFooter } from '@/components/form-footer'
import { returnPath } from './return-path'
import { useSessionMutation } from './use-session-mutation'

const schema = z.object({
  identifier: z.string().check(z.trim(), z.minLength(1, 'Enter your username or email')),
  password: z.string().check(z.minLength(1, 'Enter your password')),
})

export function SignInForm() {
  const from = returnPath(useLocation().state)
  const form = useForm({ resolver: zodResolver(schema) })
  const { errors } = form.formState

  const login = useSessionMutation(signIn, from)

  return (
    <form
      noValidate
      onSubmit={form.handleSubmit((values) => login.mutate(values))}
      className="grid gap-5"
    >
      <Field
        label="Username or email"
        autoComplete="username"
        error={errors.identifier?.message}
        {...form.register('identifier')}
      />
      <Field
        label="Password"
        type="password"
        autoComplete="current-password"
        error={errors.password?.message}
        {...form.register('password')}
      />
      <FormFooter
        error={errorText(login.error, { 401: 'Wrong username, email or password.' })}
        pending={login.isPending}
        pendingLabel="Signing in…"
      >
        Sign in
      </FormFooter>
    </form>
  )
}
