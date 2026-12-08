import { act, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

import {
  announced,
  preferReducedMotion,
  renderBattle,
  renderBattlePage,
  requestBody,
} from '@/test/battle'
import { battle, miss, playedRound, round } from '@/test/fixtures'
import { axeViolations, json, mockApi } from '@/test/render'

async function guess(title: string) {
  await userEvent.type(await screen.findByLabelText('Song title'), title)
  await userEvent.click(screen.getByRole('button', { name: 'Guess' }))
}

describe('BattlePage round', () => {
  it('announces a wrong guess and sends the expected attempt', async () => {
    const { fetch, container } = renderBattle(battle(), {
      'POST /rounds/r1/guess': () => json(miss),
    })

    expect(await axeViolations(container)).toEqual([])
    await guess('Wrong song')

    expect((await screen.findByText('Not it. Bass unlocked.')).parentElement).toHaveAttribute(
      'role',
      'status',
    )
    expect(announced('Not it.')).toHaveLength(1)
    expect(requestBody(fetch, 'POST', '/guess')).toEqual({
      guess: 'Wrong song',
      expectedAttempt: 1,
    })
    const field = screen.getByLabelText('Song title')
    expect(field).toHaveValue('')
    expect(field).toBeEnabled()
    expect(field).toHaveFocus()
  })

  it('replaces stale feedback when a stem times out', async () => {
    let view = battle({ guessSeconds: 15 })
    mockApi({
      'GET /battles/b1': () => json(view),
      'POST /rounds/r1/guess': () => {
        view = battle({ guessSeconds: 15, round: { ...round, myAttempts: 1, myStage: 'BASS' } })
        return json(miss)
      },
    })
    const { queryClient } = renderBattlePage()

    await guess('Wrong song')
    expect(await screen.findByText('Not it. Bass unlocked.')).toBeInTheDocument()

    view = battle({ guessSeconds: 15, round: { ...round, myAttempts: 2, myStage: 'MELODY' } })
    await queryClient.invalidateQueries()

    expect(await screen.findByText('Time ran out. Melody unlocked.')).toBeInTheDocument()
  })

  it('scores a correct guess at once and moves focus to the stage', async () => {
    let view = battle()
    mockApi({
      'GET /battles/b1': () => json(view),
      'POST /rounds/r1/guess': () => {
        view = battle({
          myScore: 100,
          round: { ...round, myFinished: true, myPoints: 100, myAttempts: 1 },
        })
        return json({
          ...miss,
          correct: true,
          stage: 'DRUM',
          pointsAwarded: 100,
          playerFinished: true,
        })
      },
    })
    renderBattlePage()
    await guess('Correct title')
    const region = await screen.findByRole('region', {
      name: 'Round 1 complete for you. Waiting for your opponent.',
    })
    expect(region).toHaveFocus()
    expect(screen.queryByLabelText('Song title')).not.toBeInTheDocument()
    expect(within(screen.getByRole('region', { name: 'Score' })).getByText('100')).toBeVisible()
    expect(announced('Correct! +100 points.')).toHaveLength(1)
  })

  it('groups the song title and its submit key as your guess', async () => {
    renderBattle(battle())

    const bar = await screen.findByRole('group', { name: 'Your guess' })
    expect(within(bar).getByLabelText('Song title')).toBeInTheDocument()
    expect(within(bar).getByRole('button', { name: 'Guess' })).toHaveAttribute('type', 'submit')
  })

  it('explains a guess that arrived after the time ran out', async () => {
    renderBattle(battle(), {
      'POST /rounds/r1/guess': () =>
        json({ message: 'time ran out on this stem; refresh the battle' }, 409),
    })

    await guess('Late')

    expect(
      await screen.findByText('time ran out on this stem; refresh the battle'),
    ).toBeInTheDocument()
  })

  it('shows the actual rejection reason for unavailable audio', async () => {
    renderBattle(battle(), {
      'POST /rounds/r1/guess': () => json({ message: 'round audio is unavailable' }, 409),
    })

    await guess('Title')

    expect(await screen.findByText('round audio is unavailable')).toBeInTheDocument()
    expect(screen.queryByText(/out of date/)).not.toBeInTheDocument()
  })

  it('counts down using the server clock', async () => {
    const serverNow = Date.now() - 60_000
    renderBattle(
      battle({
        guessSeconds: 30,
        serverTime: new Date(serverNow).toISOString(),
        round: { ...round, stageEndsAt: new Date(serverNow + 20_000).toISOString() },
      }),
    )

    const timer = await screen.findByRole('timer')
    expect(timer.textContent).toMatch(/^0:(19|20)$/)
  })

  it('reveals the previous round', async () => {
    renderBattle(
      battle({
        currentRound: 2,
        myScore: 100,
        opponentScore: 50,
        round: { ...round, id: 'r2', number: 2 },
        completedRounds: [playedRound],
      }),
    )

    const reveal = await screen.findByRole('complementary', { name: 'Round 1 reveal' })
    expect(reveal).toHaveTextContent('Second Wind')
    expect(
      within(screen.getByRole('region', { name: 'Score' })).getByText('100'),
    ).toBeInTheDocument()
  })

  it('keeps the game on screen when a refresh fails', async () => {
    let down = false
    mockApi({ 'GET /battles/b1': () => (down ? json({ message: 'boom' }, 500) : json(battle())) })
    const { queryClient } = renderBattlePage()
    await screen.findByLabelText('Song title')

    down = true
    await queryClient.invalidateQueries()

    expect(await screen.findByText('Could not refresh the battle. Retrying…')).toBeInTheDocument()
    expect(screen.getByLabelText('Song title')).toBeInTheDocument()
  })

  it('does not blame the timer for a guess scored elsewhere', async () => {
    let view = battle({ guessSeconds: 15 })
    mockApi({ 'GET /battles/b1': () => json(view) })
    const { queryClient } = renderBattlePage()
    await screen.findByLabelText('Song title')

    view = battle({
      guessSeconds: 15,
      myScore: 100,
      round: { ...round, myAttempts: 1, myPoints: 100, myFinished: true },
    })
    await queryClient.invalidateQueries()

    expect(await screen.findByText(/You scored/)).toBeInTheDocument()
    expect(screen.queryByText(/Time ran out/)).not.toBeInTheDocument()
  })

  it('shows each channel with its points and marks the current stem', async () => {
    renderBattle(battle({ round: { ...round, myStage: 'BASS', myAttempts: 1 } }))

    const current = await screen.findByRole('listitem', { current: 'step' })
    expect(current).toHaveTextContent(/Bass.*75/)
    expect(screen.getByRole('list')).toHaveTextContent(
      /Drums.*100.*Bass.*75.*Melody.*50.*Full mix.*20/,
    )
  })

  it('marks no channel once your round is finished', async () => {
    renderBattle(
      battle({
        round: { ...round, myStage: 'BASS', myAttempts: 2, myFinished: true, myPoints: 75 },
      }),
    )

    await screen.findByRole('list')
    expect(screen.queryByRole('listitem', { current: 'step' })).not.toBeInTheDocument()
  })

  it('counts a new round in and starts the stem when the count ends', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true })
    const play = vi.spyOn(HTMLMediaElement.prototype, 'play')
    renderBattle(battle())

    const announcement = (await screen.findByText(/Round 1 starts in 3/)).closest('[role="status"]')
    expect(announcement).toHaveTextContent(/^Round 1 starts in 3$/)
    expect(screen.getByLabelText('Song title')).toBeEnabled()
    expect(play).not.toHaveBeenCalled()

    await act(() => vi.advanceTimersByTimeAsync(1000))
    expect(announcement).toHaveTextContent(/^Round 1 starts in 3$/)
    expect(announced('starts in')).toHaveLength(1)
    await act(() => vi.advanceTimersByTimeAsync(1500))
    expect(play).toHaveBeenCalled()
  })

  it('starts the stem at once when motion is reduced', async () => {
    preferReducedMotion()
    const play = vi.spyOn(HTMLMediaElement.prototype, 'play')
    renderBattle(battle())

    await screen.findByLabelText('Song title')
    expect(play).toHaveBeenCalled()
  })

  it('plays each later stem on its own after the count-in', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true })
    const play = vi.spyOn(HTMLMediaElement.prototype, 'play')
    let view = battle()
    mockApi({
      'GET /battles/b1': () => json(view),
      'POST /rounds/r1/guess': () => {
        view = battle({ round: { ...round, myAttempts: 1, myStage: 'BASS' } })
        return json(miss)
      },
    })
    renderBattlePage()
    await screen.findByText(/Round 1 starts in 3/)
    await act(() => vi.advanceTimersByTimeAsync(2500))
    vi.useRealTimers()
    play.mockClear()

    await guess('Wrong song')

    await screen.findByRole('group', { name: 'Listen to the bass stem' })
    expect(play).toHaveBeenCalled()
  })

  it('does not count in again after a refresh during the first stem', async () => {
    sessionStorage.setItem('counted-in:r1', '1')
    const play = vi.spyOn(HTMLMediaElement.prototype, 'play')
    renderBattle(battle())

    await screen.findByLabelText('Song title')
    expect(screen.queryByText(/starts in/)).not.toBeInTheDocument()
    expect(play).toHaveBeenCalled()
  })

  it('does not count in again partway through a round', async () => {
    renderBattle(battle({ round: { ...round, myStage: 'BASS', myAttempts: 1 } }))

    await screen.findByLabelText('Song title')
    expect(screen.queryByText(/starts in/)).not.toBeInTheDocument()
  })

  it('says when the stem audio cannot be loaded', async () => {
    const created: HTMLAudioElement[] = []
    const RealAudio = globalThis.Audio
    vi.stubGlobal(
      'Audio',
      class extends RealAudio {
        constructor(src?: string) {
          super(src)
          created.push(this)
        }
      },
    )
    renderBattle(battle())
    await screen.findByRole('group', { name: 'Listen to the drums stem' })

    const audio = created.at(-1)!
    Object.defineProperty(audio, 'error', { value: { code: 4 } })
    act(() => void audio.dispatchEvent(new Event('error')))

    expect(await screen.findByText('This audio could not be loaded.')).toBeInTheDocument()
  })

  it('presses the play key while the stem plays', async () => {
    const RealAudio = globalThis.Audio
    vi.stubGlobal(
      'Audio',
      class extends RealAudio {
        constructor(src?: string) {
          super(src)
          this.play = () => {
            Object.defineProperties(this, { paused: { value: false }, error: { value: null } })
            this.dispatchEvent(new Event('play'))
            return Promise.resolve()
          }
        }
      },
    )
    renderBattle(battle())

    const key = await screen.findByRole('button', { name: 'Play' })
    expect(key).toHaveAttribute('aria-pressed', 'false')
    await userEvent.click(key)
    expect(screen.getByRole('button', { name: 'Play' })).toHaveAttribute('aria-pressed', 'true')
  })
})
