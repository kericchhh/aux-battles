import { Toaster as Sonner, type ToasterProps } from 'sonner'

const icons = {
  success: <span className="led" data-tone="green" data-lit aria-hidden />,
  error: <span className="led" data-tone="red" data-lit aria-hidden />,
}

export function Toaster(props: ToasterProps) {
  return (
    <Sonner
      theme="dark"
      icons={icons}
      toastOptions={{ unstyled: true, className: 'toast' }}
      {...props}
    />
  )
}
