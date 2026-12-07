export function FormError({ message }: { message?: string | null }) {
  return (
    <div role="alert" className="live">
      {message && <p className="form-error">{message}</p>}
    </div>
  )
}
