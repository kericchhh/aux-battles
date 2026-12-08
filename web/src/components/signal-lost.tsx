import { useId } from 'react'
import { Link } from 'react-router'

import { Button } from '@/components/ui/button'
import { VuMeter } from '@/components/vu-meter'

type SignalLostProps = {
  label: string
  title: string
  detail: string
  action: string
  reload?: boolean
}

export function SignalLost({ label, title, detail, action, reload }: SignalLostProps) {
  const titleId = useId()
  return (
    <section aria-labelledby={titleId} className="card-pop signal-lost">
      <div className="signal-lost-strip">
        <span className="tape">{label}</span>
        <span className="led" aria-hidden />
        <span className="legend">Solo</span>
      </div>
      <h1 id={titleId} className="page-title" data-size="result">
        {title}
      </h1>
      <p className="lede">{detail}</p>
      <VuMeter label="Signal" value={0} readout="0%" />
      <Button asChild className="w-fit">
        <Link to="/" reloadDocument={reload}>
          {action}
        </Link>
      </Button>
    </section>
  )
}
