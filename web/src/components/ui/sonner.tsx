import { Toaster as Sonner, type ToasterProps } from 'sonner'
import { Led } from '@/components/ui/led'

const icons = {
  success: <Led tone="green" lit />,
  error: <Led tone="red" lit />,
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
