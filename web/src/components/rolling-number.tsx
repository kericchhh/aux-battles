import type { CSSProperties } from 'react'

const DIGITS = Array.from({ length: 10 }, (_, i) => i)

export function RollingNumber({ value, className }: { value: number; className?: string }) {
  const chars = String(value).split('')

  return (
    <span className={className}>
      <span className="sr-only">{value}</span>
      <span className="roll-digits" aria-hidden>
        {chars.map((char, i) => {
          const key = chars.length - i
          if (!/\d/.test(char)) return <span key={key}>{char}</span>
          return (
            <span key={key} className="roll-col">
              <span className="roll-strip" style={{ '--digit': char } as CSSProperties}>
                {DIGITS.map((digit) => (
                  <span key={digit}>{digit}</span>
                ))}
              </span>
            </span>
          )
        })}
      </span>
    </span>
  )
}
