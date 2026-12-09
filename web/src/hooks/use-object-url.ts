import { useCallback, useEffect, useRef, useState } from 'react'

type Entry = { file: File; url: string }

export function useObjectUrl() {
  const current = useRef<Entry | null>(null)
  const [entry, setEntry] = useState<Entry | null>(null)

  const open = useCallback((file: File | undefined) => {
    if (current.current) URL.revokeObjectURL(current.current.url)
    current.current = file ? { file, url: URL.createObjectURL(file) } : null
    setEntry(current.current)
  }, [])

  useEffect(
    () => () => {
      if (current.current) URL.revokeObjectURL(current.current.url)
    },
    [],
  )

  const urlFor = (file: File | undefined) => (file && entry?.file === file ? entry.url : null)

  return { open, urlFor }
}
