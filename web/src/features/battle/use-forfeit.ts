import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'

import { battleKeys, forfeitBattle, type Battle } from '@/api/battles'
import type { ConfirmCopy } from '@/components/confirm-button'

export function useForfeit(battle: Battle) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: () => forfeitBattle(battle.id),
    onSuccess: (updated) => queryClient.setQueryData(battleKeys.detail(battle.id), updated),
    onError: (error) => {
      toast.error(error.message)
      void queryClient.invalidateQueries({ queryKey: battleKeys.detail(battle.id) })
    },
  })
}

export const forfeitCopy: ConfirmCopy = {
  title: 'Forfeit this battle?',
  description: 'Your opponent wins the battle. This cannot be undone.',
  confirm: 'Forfeit',
  cancel: 'Keep playing',
}

export const cancelCopy: ConfirmCopy = {
  title: 'Cancel this lobby?',
  description: 'The invite code stops working and the battle is cancelled.',
  confirm: 'Cancel lobby',
  cancel: 'Keep lobby',
}
