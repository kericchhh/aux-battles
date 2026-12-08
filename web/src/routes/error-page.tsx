import { isRouteErrorResponse, Link, useRouteError } from 'react-router'

import { ErrorText } from '@/components/error-text'

function errorMessage(error: unknown) {
  if (isRouteErrorResponse(error)) return `${error.status} ${error.statusText}`
  return error instanceof Error ? error.message : 'Unknown error'
}

export function ErrorPage() {
  const error = useRouteError()
  const message = errorMessage(error)

  return (
    <main id="main" className="shell grid min-h-dvh content-center gap-4">
      <h1 className="text-2xl">Something broke</h1>
      <ErrorText>{message}</ErrorText>
      <Link to="/" reloadDocument className="link w-fit">
        Reload
      </Link>
    </main>
  )
}
