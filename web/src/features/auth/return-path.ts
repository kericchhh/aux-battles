function stateFrom(state: unknown) {
  return state && typeof state === 'object' && 'from' in state ? state.from : null
}

function isLocalPath(from: unknown): from is string {
  return (
    typeof from === 'string' &&
    from.startsWith('/') &&
    !from.startsWith('//') &&
    !from.includes('\\') &&
    [...from].every((character) => character.charCodeAt(0) >= 32)
  )
}

export function returnPath(state: unknown): string {
  const from = stateFrom(state)
  if (!isLocalPath(from)) return '/'
  const pathname = from.split(/[?#]/)[0]
  return pathname === '/sign-in' || pathname === '/register' ? '/' : from
}
