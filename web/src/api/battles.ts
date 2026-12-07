import { queryOptions } from '@tanstack/react-query'

import { api, apiUrl } from './client'
import type {
  Battle,
  BattleRef,
  BattleStatus,
  BattleSummary,
  GuessResult,
  LineupResult,
  Player,
  Stage,
  Stats,
} from './types.gen'

export type {
  Battle,
  BattleStatus,
  BattleSummary,
  CompletedRound,
  EndReason,
  GuessResult,
  Outcome,
  Player,
  RoundView,
  SongInfo,
  Stage,
  Stats,
} from './types.gen'

export const maxRounds = 7
export const timerOptions = [null, 30, 15] as const
export type GuessSeconds = (typeof timerOptions)[number]

export const isActive = (status: BattleStatus) =>
  status === 'PENDING' || status === 'SELECTING' || status === 'ONGOING'

export const battleKeys = {
  list: ['battles', 'list'] as const,
  detail: (id: string) => ['battles', 'detail', id] as const,
  stats: ['stats'] as const,
}

export const battleQuery = (id: string) =>
  queryOptions({
    queryKey: battleKeys.detail(id),
    queryFn: () => api<Battle>(`/battles/${encodeURIComponent(id)}`),
  })

export const battlesQuery = queryOptions({
  queryKey: battleKeys.list,
  queryFn: () => api<BattleSummary[]>('/battles'),
  refetchInterval: 15_000,
})

export const statsQuery = queryOptions({
  queryKey: battleKeys.stats,
  queryFn: () => api<Stats>('/users/me/stats'),
})

export const createBattle = (body: { rounds: number; guessSeconds: GuessSeconds }) =>
  api<BattleRef>('/battles', {
    method: 'POST',
    body: JSON.stringify(body),
  })

export const joinBattle = (inviteCode: string) =>
  api<BattleRef>('/battles/join', {
    method: 'POST',
    body: JSON.stringify({ inviteCode }),
  })

export const lockLineup = (battleId: string, songIds: string[]) =>
  api<LineupResult>(`/battles/${encodeURIComponent(battleId)}/lineup`, {
    method: 'PUT',
    body: JSON.stringify({ songIds }),
  })

export const forfeitBattle = (battleId: string) =>
  api<Battle>(`/battles/${encodeURIComponent(battleId)}/forfeit`, { method: 'POST' })

export const guessKey = (roundId: string) => ['rounds', roundId, 'guess'] as const

export const submitGuess = (roundId: string, guess: string, expectedAttempt: number) =>
  api<GuessResult>(`/rounds/${encodeURIComponent(roundId)}/guess`, {
    method: 'POST',
    body: JSON.stringify({ guess, expectedAttempt }),
  })

export const battleEventsUrl = (battleId: string) =>
  apiUrl(`/battles/${encodeURIComponent(battleId)}/events`)

export const roundAudioUrl = (roundId: string, stage: Stage) =>
  apiUrl(`/rounds/${encodeURIComponent(roundId)}/audio?v=${stage}`)

export function opponentName(battle: { opponent: Player | null }, fallback = 'your opponent') {
  return battle.opponent?.username ?? fallback
}
