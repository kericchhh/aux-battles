import { Link } from 'react-router'

export function Brand() {
  return (
    <Link to="/" className="lockup">
      <svg className="mark" viewBox="0 0 32 32" aria-hidden>
        <rect x="10" y="4" width="2" height="24" rx="1" />
        <rect x="20" y="4" width="2" height="24" rx="1" />
        <rect data-cap="solo" x="5.5" y="7" width="11" height="5.5" rx="1.5" />
        <rect data-cap="rest" x="15.5" y="17.5" width="11" height="5.5" rx="1.5" />
      </svg>
      <span className="wordmark">
        aux<span>/</span>battles
      </span>
    </Link>
  )
}
