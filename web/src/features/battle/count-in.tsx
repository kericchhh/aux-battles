import { type CSSProperties, useEffect, useState } from 'react'

import { Announce } from '@/components/live-message'

import { FROM, TICK } from './use-count-in'

const tick = { '--tick': `${TICK}ms` } as CSSProperties

function useAfterMount() {
  const [mounted, setMounted] = useState(false)
  useEffect(() => {
    const timer = window.setTimeout(() => setMounted(true))
    return () => window.clearTimeout(timer)
  }, [])
  return mounted
}

export function CountIn({ number, count }: { number: number; count: number }) {
  const mounted = useAfterMount()

  return (
    <>
      <Announce>{mounted && count > 0 && `Round ${number} starts in ${FROM}`}</Announce>
      {count > 0 && (
        <span key={count} className="count-in" style={tick} aria-hidden>
          {count}
        </span>
      )}
    </>
  )
}
