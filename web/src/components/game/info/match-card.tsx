import { useCycle } from '@/hooks/use-cycle'
import { InfoCard } from './info-card'
import { Led } from '@/components/ui/led'

const TYPE_MS = 70
const HOLD_FRAMES = 26

const examples = [
  { typed: 'dont stop me now', title: 'Don’t Stop Me Now', rule: 'punctuation ignored' },
  { typed: 'hey ya', title: 'Hey Ya! (Radio Mix)', rule: 'brackets ignored' },
  { typed: 'bohemian rhapsdy', title: 'Bohemian Rhapsody', rule: 'small typo forgiven' },
  {
    typed: 'under pressure',
    title: 'Under Pressure - Remastered 2011',
    rule: 'the part before “ - ” counts',
  },
] as const

const frames = examples.flatMap((example) =>
  Array.from({ length: example.typed.length + HOLD_FRAMES }, (_, frame) => ({
    example,
    chars: Math.min(frame + 1, example.typed.length),
  })),
)

const still = { example: examples[0], chars: examples[0].typed.length }

const rules = [
  'Capitals, accents and punctuation don’t matter.',
  '“&” and “and” are the same.',
  'Anything in brackets is ignored.',
  '“feat.” credits are ignored.',
  'Either side of a “ / ” counts.',
  'The part before “ - ” or “: ” is enough.',
  'A leading “The” is optional.',
  'Small typos are fine in longer titles.',
]

function MatchDemo({ live }: { live: boolean }) {
  const tick = useCycle(frames.length, TYPE_MS, live)
  const frame = (live || tick > 0 ? frames[tick] : undefined) ?? still
  const { example } = frame
  const matched = frame.chars === example.typed.length

  return (
    <div className="typebox" aria-hidden>
      <span className="legend">You type</span>
      <span className="typed" data-live={live || undefined}>
        {example.typed.slice(0, frame.chars)}
      </span>
      <span className="match" data-show={matched || undefined}>
        <Led tone="green" lit />
        <span>
          <b>{example.title}</b> <span className="text-muted">{example.rule}</span>
        </span>
      </span>
    </div>
  )
}

export function MatchCard({ moving, wide }: { moving: boolean; wide?: boolean }) {
  return (
    <InfoCard title="What counts as correct" moving={moving} wide={wide}>
      {(live) => (
        <>
          <MatchDemo live={live} />
          <ul className="rules">
            {rules.map((rule) => (
              <li key={rule}>{rule}</li>
            ))}
          </ul>
        </>
      )}
    </InfoCard>
  )
}
