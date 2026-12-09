import { Link } from 'react-router'
import { AuthPanel } from '@/features/auth/auth-layout'
import { SignInForm } from '@/features/auth/sign-in-form'

export function SignIn() {
  return (
    <AuthPanel title="Sign in" description="Sign in to host or join a battle">
      <SignInForm />
      <p className="text-muted">
        New here?{' '}
        <Link to="/register" className="link inline-flex min-h-11 items-center">
          Create an account
        </Link>
      </p>
    </AuthPanel>
  )
}
