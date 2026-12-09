import { isRouteErrorResponse, useRouteError } from 'react-router'

import { SignalLost } from '@/components/signal-lost'

function errorMessage(error: unknown) {
  if (isRouteErrorResponse(error)) return `${error.status} ${error.statusText}`
  return error instanceof Error ? error.message : 'Unknown error'
}

export function ErrorPage() {
  const error = useRouteError()
  const message = errorMessage(error)

  return (
    <main id="main" className="shell grid min-h-dvh content-center">
      <SignalLost label="Fault" title="Something broke" detail={message} action="Reload" reload />
    </main>
  )
}
