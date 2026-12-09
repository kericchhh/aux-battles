import { Flag } from 'lucide-react'

import type { Battle } from '@/api/battles'
import { ConfirmButton } from '@/components/confirm-button'
import { cancelCopy, useForfeit } from './use-forfeit'

export function CancelLobbyButton({ battle }: { battle: Battle }) {
  const forfeit = useForfeit(battle)

  return (
    <ConfirmButton {...cancelCopy} disabled={forfeit.isPending} onConfirm={() => forfeit.mutate()}>
      <Flag aria-hidden />
      {cancelCopy.confirm}
    </ConfirmButton>
  )
}
