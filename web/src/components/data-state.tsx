import type { ReactNode } from 'react'

import { ErrorText } from '@/components/error-text'
import { Pending } from '@/components/pending'

type DataStateProps = {
  query: { isPending: boolean; isError: boolean; data?: unknown }
  loading: string
  error: string
  empty?: ReactNode
  children?: ReactNode
}

export function DataState({ query, loading, error, empty, children }: DataStateProps) {
  if (query.isPending) return <Pending>{loading}</Pending>
  if (query.isError && query.data === undefined) {
    return <ErrorText>{error}</ErrorText>
  }
  return empty || children
}
