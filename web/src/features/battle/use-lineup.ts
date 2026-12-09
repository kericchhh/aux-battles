import { useLayoutEffect, useRef, useState } from 'react'

import type { Song } from '@/api/songs'

function swap(lineup: Song[], index: number, other: number) {
  const a = lineup[index]
  const b = lineup[other]
  if (!a || !b) return lineup
  const next = [...lineup]
  next[index] = b
  next[other] = a
  return next
}

export function useLineup() {
  const [lineup, setLineup] = useState<Song[]>([])
  const [announcement, setAnnouncement] = useState('')
  const slots = useRef<HTMLOListElement>(null)
  const movedButton = useRef<HTMLButtonElement | null>(null)

  useLayoutEffect(() => {
    movedButton.current?.focus()
    movedButton.current = null
  })

  function add(song: Song) {
    setLineup([...lineup, song])
    setAnnouncement(`${song.title} added as round ${lineup.length + 1}`)
  }
  function remove(index: number) {
    setLineup(lineup.filter((_, i) => i !== index))
    setAnnouncement(`${lineup[index]?.title} removed`)
    slots.current?.focus()
  }
  function move(index: number, by: number, button: HTMLButtonElement) {
    movedButton.current = button
    setLineup(swap(lineup, index, index + by))
    setAnnouncement(`${lineup[index]?.title} moved to round ${index + by + 1}`)
  }

  return { lineup, announcement, slots, add, remove, move }
}

export type Lineup = ReturnType<typeof useLineup>
