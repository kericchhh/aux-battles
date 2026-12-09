export function ScoreLine({ mine, theirs }: { mine: number; theirs: number }) {
  return (
    <span className="score-line">
      <span aria-hidden>
        <b>{mine}</b>–<em>{theirs}</em>
      </span>
      <span className="sr-only">
        You {mine}, them {theirs}
      </span>
    </span>
  )
}
