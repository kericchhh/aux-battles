import { useIsMutating } from '@tanstack/react-query'
import { useCallback, useState } from 'react'

import { guessKey, opponentName, roundAudioUrl, type Battle, type RoundView } from '@/api/battles'
import { AudioPlayer } from '@/components/audio-player'
import { Desk } from '@/components/desk/desk'
import { stageOf, stages } from '@/components/game/stages'
import { Pending } from '@/components/pending'
import { Card } from '@/components/ui/card'
import { useAudio } from '@/hooks/use-audio'
import { useReducedMotion } from '@/hooks/use-reduced-motion'

import { CountIn } from './count-in'
import { Countdown } from './countdown'
import { timeoutFeedback, type Feedback } from './feedback'
import { GuessForm } from './guess-form'
import { GuessMoment } from './guess-moment'
import { RoundReveal } from './round-reveal'
import { useCountIn } from './use-count-in'
import { usePlayOnCue } from './use-play-on-cue'

type RoundPlayProps = { battle: Battle; receivedAt: number }

export function RoundPlay({ battle, receivedAt }: RoundPlayProps) {
  if (!battle.round) return <Pending>Loading the next round…</Pending>
  return (
    <div className="grid items-start gap-5 lg:grid-cols-12">
      <RoundCard
        key={battle.round.id}
        battle={battle}
        round={battle.round}
        receivedAt={receivedAt}
      />
      <RoundReveal battle={battle} className="lg:col-span-5" />
    </div>
  )
}

function useRoundFeedback(battle: Battle, round: RoundView) {
  const [seen] = useState(round.myAttempts)
  const [given, setGiven] = useState<Feedback | null>(null)
  const give = useCallback(
    (next: Feedback) =>
      setGiven((previous) => ({ ...next, id: String(Number(previous?.id ?? 0) + 1) })),
    [],
  )
  const guessing = useIsMutating({ mutationKey: guessKey(round.id) }) > 0
  const timedOut =
    Boolean(battle.guessSeconds) &&
    !guessing &&
    round.myPoints === 0 &&
    round.myAttempts > Math.max(seen, given?.attempts ?? 0)
  return { feedback: timedOut ? timeoutFeedback(round) : given, give }
}

function RoundCard({ battle, round, receivedAt }: RoundPlayProps & { round: RoundView }) {
  const { feedback, give } = useRoundFeedback(battle, round)
  const countIn = useCountIn(round)
  const audio = useAudio(
    roundAudioUrl(round.id, round.myStage),
    !round.myFinished && (round.myAttempts > 0 || !countIn.countIn),
  )
  usePlayOnCue(countIn.power === 'on', audio)
  const stem = stageOf(round.myStage)?.label.toLowerCase() ?? 'current'

  return (
    <Card
      title={`Round ${round.number}`}
      action={
        <p className="text-muted">
          {round.myFinished ? 'Done' : `Guess ${round.myAttempts + 1} of 4`}
        </p>
      }
      className="lg:col-span-7"
    >
      <RoundDesk round={round} playing={audio.playing} countIn={countIn} moment={feedback?.tone} />
      <AudioPlayer
        label={`${round.myFinished ? 'Replay' : 'Listen to'} the ${stem} stem`}
        audio={audio}
      />
      <RoundTimer battle={battle} round={round} receivedAt={receivedAt} />
      <GuessMoment feedback={feedback} />
      {round.myFinished ? (
        <RoundDone battle={battle} round={round} />
      ) : (
        <GuessForm battleId={battle.id} round={round} onFeedback={give} />
      )}
    </Card>
  )
}

type RoundDeskProps = {
  round: RoundView
  playing: boolean
  countIn: ReturnType<typeof useCountIn>
  moment?: Feedback['tone']
}

function RoundDesk({ round, playing, countIn, moment }: RoundDeskProps) {
  const reduced = useReducedMotion()
  const stage = stages.findIndex((s) => s.id === round.myStage)
  return (
    <div className="round-desk" data-power={countIn.power} data-moment={moment}>
      <Desk stage={stage} done={round.myFinished} motion={playing && !reduced ? 'live' : 'still'} />
      <CountIn number={round.number} count={countIn.count} />
    </div>
  )
}

function RoundTimer({ battle, round, receivedAt }: RoundPlayProps & { round: RoundView }) {
  if (!battle.guessSeconds || !round.stageEndsAt || round.myFinished) return null
  return (
    <Countdown
      battle={battle}
      endsAt={round.stageEndsAt}
      seconds={battle.guessSeconds}
      receivedAt={receivedAt}
    />
  )
}

function RoundDone({ battle, round }: { battle: Battle; round: RoundView }) {
  return (
    <Pending>
      You scored <span className="font-mono text-ink tabular">{round.myPoints}</span> this round.{' '}
      {round.opponentFinished
        ? 'Starting the next round…'
        : `Waiting for ${opponentName(battle)} to finish…`}
    </Pending>
  )
}
