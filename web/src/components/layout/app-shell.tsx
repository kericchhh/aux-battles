import { useMutation, useQueryClient } from '@tanstack/react-query'
import { LogOut } from 'lucide-react'
import { lazy, Suspense, ViewTransition, type ReactNode } from 'react'
import { NavLink, Outlet, useMatch, useNavigate } from 'react-router'
import { toast } from 'sonner'

import { signOut, type User } from '@/api/auth'
import { HowToPlay } from '@/components/game/how-to-play'
import { Brand } from '@/components/layout/brand'
import { Button } from '@/components/ui/button'

const AdminMenu = lazy(() =>
  import('@/components/layout/admin-menu').then((mod) => ({ default: mod.AdminMenu })),
)

const links = [
  { to: '/', label: 'Play', admin: false },
  { to: '/admin/songs', label: 'Songs', admin: true },
  { to: '/upload', label: 'Upload', admin: true },
]

function useSignOut() {
  const queryClient = useQueryClient()
  const navigate = useNavigate()
  return useMutation({
    mutationFn: signOut,
    onSuccess: () => {
      queryClient.clear()
      navigate('/sign-in', { replace: true })
    },
    onError: () => toast.error('Could not sign out. Try again.'),
  })
}

function UserControls({ user }: { user: User }) {
  const logout = useSignOut()
  return (
    <>
      <span className="avatar" aria-hidden>
        {user.username.slice(0, 1)}
      </span>
      <span className="appbar-user">{user.username}</span>
      <Button
        variant="ghost"
        size="icon"
        aria-label="Sign out"
        title="Sign out"
        data-nudge
        onClick={() => logout.mutate()}
        disabled={logout.isPending}
      >
        <LogOut aria-hidden />
      </Button>
    </>
  )
}

export function PageMain({ children }: { children: ReactNode }) {
  return (
    <main id="main" tabIndex={-1} className="page shell flex-1">
      {children}
    </main>
  )
}

function AppBar({ user }: { user: User }) {
  const admin = user.role === 'ADMIN'
  const visible = links.filter((link) => admin || !link.admin)

  return (
    <header className="appbar" data-admin={admin || undefined}>
      <div className="shell flex min-h-16 items-center gap-1">
        <Brand />
        <nav aria-label="Main" className="nav">
          {visible.map((link) => (
            <NavLink key={link.to} to={link.to} end className="nav-link">
              {link.label}
            </NavLink>
          ))}
        </nav>
        <div className="ml-auto flex min-w-0 items-center gap-1">
          {admin && (
            <Suspense>
              <AdminMenu links={visible} />
            </Suspense>
          )}
          <HowToPlay />
          <UserControls user={user} />
        </div>
      </div>
    </header>
  )
}

export function AppShell({ user }: { user: User }) {
  const ownBar = useMatch('/battles/:battleId') !== null
  const page = (
    <ViewTransition>
      <Outlet />
    </ViewTransition>
  )

  return (
    <div className="flex min-h-dvh flex-col">
      <a href="#main" className="skip-link">
        Skip to content
      </a>
      {ownBar ? (
        page
      ) : (
        <>
          <AppBar user={user} />
          <PageMain>{page}</PageMain>
        </>
      )}
    </div>
  )
}
