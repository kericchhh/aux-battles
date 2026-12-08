import { useSyncExternalStore } from 'react'

const QUERY = '(prefers-reduced-motion: reduce)'

function subscribe(onChange: () => void) {
  const query = window.matchMedia?.(QUERY)
  query?.addEventListener('change', onChange)
  return () => query?.removeEventListener('change', onChange)
}

const snapshot = () => window.matchMedia?.(QUERY).matches ?? false

export function useReducedMotion() {
  return useSyncExternalStore(subscribe, snapshot)
}
