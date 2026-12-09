import { RollingNumber } from '@/components/rolling-number'

type Readout = { key: string; label: string; value: number; side?: 'me' | 'opponent' }

export function ReadoutBridge({ items, size }: { items: Readout[]; size?: 'sm' }) {
  return (
    <dl className="bridge" data-cols={items.length} data-size={size}>
      {items.map((item) => (
        <div key={item.key} data-side={item.side}>
          <dt className="legend" data-name={item.side ? true : undefined}>
            {item.label}
          </dt>
          <dd>
            <RollingNumber value={item.value} />
          </dd>
        </div>
      ))}
    </dl>
  )
}
