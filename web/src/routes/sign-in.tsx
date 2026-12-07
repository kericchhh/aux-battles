import { Link } from 'react-router'
import { AuthPanel } from '@/features/auth/auth-layout'
import { SignInForm } from '@/features/auth/sign-in-form'

export function SignIn() {
  return (
    <AuthPanel title="Sign in" description="Welcome back to aux/battles.">
      <SignInForm />
      <p className="text-muted">
        New here?{' '}
        <Link to="/register" className="link">
          Create an account
        </Link>
      </p>
    </AuthPanel>
  )
}
