import { Pending } from '@/components/pending'

export function PageLoader({ label = 'Loading' }: { label?: string }) {
  return (
    <div className="grid min-h-[50dvh] place-items-center">
      <Pending>{label}…</Pending>
    </div>
  )
}
