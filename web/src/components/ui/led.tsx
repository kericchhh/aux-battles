export type LedTone = 'amber' | 'green' | 'red' | 'gray'

export function Led({ tone, lit }: { tone?: LedTone; lit?: boolean }) {
  return <span className="led" data-tone={tone} data-lit={lit || undefined} aria-hidden />
}
