import type { Battle, CompletedRound, GuessResult, RoundView } from '@/api/battles'

export const round: RoundView = {
  id: 'r1',
  number: 1,
  status: 'GUESSING',
  myStage: 'DRUM',
  myPoints: 0,
  myFinished: false,
  opponentFinished: false,
  myAttempts: 0,
  stageEndsAt: null,
}

export function battle(overrides: Partial<Battle> = {}): Battle {
  return {
    id: 'b1',
    status: 'ONGOING',
    inviteCode: 'ABC123',
    currentRound: 1,
    rounds: 2,
    guessSeconds: null,
    me: { username: 'ana' },
    opponent: { username: 'bea' },
    opponentJoined: true,
    myLineupLocked: true,
    opponentLineupLocked: true,
    outcome: null,
    endReason: null,
    myScore: 0,
    opponentScore: 0,
    round,
    completedRounds: [],
    serverTime: new Date().toISOString(),
    ...overrides,
  }
}

export const playedRound: CompletedRound = {
  number: 1,
  myPoints: 100,
  opponentPoints: 50,
  mySong: { title: 'First Light', artist: 'Ana' },
  opponentSong: { title: 'Second Wind', artist: 'Bea' },
}

export const miss: GuessResult = {
  battleId: 'b1',
  roundId: 'r1',
  attempt: 1,
  correct: false,
  result: 'INCORRECT',
  basePoints: 0,
  streakBonus: 0,
  pointsAwarded: 0,
  stage: 'BASS',
  playerFinished: false,
  roundFinished: false,
  battleStatus: 'ONGOING',
}

export const songs = [
  { id: 's1', title: 'First Light', artist: 'Ana' },
  { id: 's2', title: 'Second Wind', artist: 'Bea' },
  { id: 's3', title: 'Third Rail', artist: 'Cy' },
]
