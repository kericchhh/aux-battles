import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useNavigate } from 'react-router'

import { acceptSession } from '@/api/auth'

export function useSessionMutation<Values>(
  start: (values: Values) => Promise<unknown>,
  to: string,
) {
  const queryClient = useQueryClient()
  const navigate = useNavigate()

  return useMutation({
    meta: { requiresAuth: false },
    mutationFn: start,
    onSuccess: async () => {
      await acceptSession(queryClient)
      navigate(to, { replace: true })
    },
  })
}
