import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { z } from 'zod/mini'

import { register, signIn } from '@/api/auth'
import { errorText } from '@/api/client'
import { Field } from '@/components/field'
import { FormFooter } from '@/components/form-footer'
import { useSessionMutation } from './use-session-mutation'

const schema = z.object({
  username: z
    .string()
    .check(
      z.trim(),
      z.toLowerCase(),
      z.regex(/^[a-z0-9_]{3,30}$/, '3–30 letters, numbers or underscores'),
    ),
  email: z.pipe(
    z.string().check(z.trim(), z.toLowerCase(), z.maxLength(255, 'At most 255 characters')),
    z.email('Enter a valid email'),
  ),
  password: z.string().check(
    z.minLength(8, 'At least 8 characters'),
    z.refine((value) => new TextEncoder().encode(value).length <= 1024, 'Too long'),
  ),
})

export function RegisterForm() {
  const form = useForm({ resolver: zodResolver(schema) })
  const { errors } = form.formState

  const create = useSessionMutation(async (values: z.output<typeof schema>) => {
    await register(values)
    return signIn({ identifier: values.username, password: values.password })
  }, '/')

  return (
    <form
      noValidate
      onSubmit={form.handleSubmit((values) => create.mutate(values))}
      className="grid gap-5"
    >
      <Field
        label="Username"
        autoComplete="username"
        autoCapitalize="none"
        spellCheck={false}
        hint="Lowercase letters, numbers and underscores."
        error={errors.username?.message}
        {...form.register('username')}
      />
      <Field
        label="Email"
        type="email"
        autoComplete="email"
        error={errors.email?.message}
        {...form.register('email')}
      />
      <Field
        label="Password"
        type="password"
        autoComplete="new-password"
        hint="At least 8 characters."
        error={errors.password?.message}
        {...form.register('password')}
      />
      <FormFooter
        error={errorText(create.error, { 409: 'That username or email is taken.' })}
        pending={create.isPending}
        pendingLabel="Creating account…"
      >
        Create account
      </FormFooter>
    </form>
  )
}
