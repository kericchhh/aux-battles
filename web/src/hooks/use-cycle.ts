import { useEffect, useState } from 'react'

export function useCycle(length: number, ms: number, running: boolean) {
  const [index, setIndex] = useState(0)

  useEffect(() => {
    if (!running) return
    const id = setInterval(() => {
      if (!document.hidden) setIndex((current) => (current + 1) % length)
    }, ms)
    return () => clearInterval(id)
  }, [length, ms, running])

  return index % length
}
