export function PageLoader({ label = 'Loading' }: { label?: string }) {
  return (
    <div role="status" className="grid min-h-[50dvh] place-items-center">
      <span className="pending">
        <span className="led" data-pulse aria-hidden />
        {label}…
      </span>
    </div>
  )
}
