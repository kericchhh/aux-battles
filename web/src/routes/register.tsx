import { Link } from 'react-router'
import { AuthPanel } from '@/features/auth/auth-layout'
import { RegisterForm } from '@/features/auth/register-form'

export function Register() {
  return (
    <AuthPanel title="Create an account" description="Pick a username to start battling.">
      <RegisterForm />
      <p className="text-muted">
        Have an account?{' '}
        <Link to="/sign-in" className="link inline-flex min-h-11 items-center">
          Sign in
        </Link>
      </p>
    </AuthPanel>
  )
}
