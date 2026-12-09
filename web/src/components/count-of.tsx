type CountOfProps = { label: string; count: number; total: number }

export function CountOf({ label, count, total }: CountOfProps) {
  return (
    <>
      {label} <span className="font-mono tabular">{count}</span> of{' '}
      <span className="font-mono tabular">{total}</span>
    </>
  )
}
