import { type RefObject, useEffect, useState } from 'react'

export function watchInView(node: Element, onChange: (inView: boolean) => void) {
  if (typeof IntersectionObserver === 'undefined') {
    onChange(true)
    return () => {}
  }
  const observer = new IntersectionObserver(([entry]) => onChange(entry?.isIntersecting ?? false))
  observer.observe(node)
  return () => observer.disconnect()
}

export function useInView(ref: RefObject<Element | null>) {
  const [inView, setInView] = useState(false)

  useEffect(() => {
    const node = ref.current
    if (!node) return
    return watchInView(node, setInView)
  }, [ref])

  return inView
}
