import { RollingNumber } from '@/components/rolling-number'

type Readout = { key: string; label: string; value: number }

export function ReadoutBridge({ items, size }: { items: Readout[]; size?: 'sm' }) {
  return (
    <dl className="bridge" data-cols={items.length} data-size={size}>
      {items.map((item) => (
        <div key={item.key}>
          <dt className="legend">{item.label}</dt>
          <dd>
            <RollingNumber value={item.value} />
          </dd>
        </div>
      ))}
    </dl>
  )
}
