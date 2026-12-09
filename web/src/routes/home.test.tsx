import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

import type { BattleSummary, Stats } from '@/api/battles'
import { axeViolations, json, mockApi, renderRoute } from '@/test/render'
import { Home } from './home'

const stats: Stats = { played: 4, wins: 2, losses: 1, draws: 1, bestScore: 330, averageScore: 210 }

const summary: BattleSummary = {
  id: 'b2',
  status: 'ONGOING',
  rounds: 3,
  currentRound: 2,
  opponent: { username: 'bea' },
  inviteCode: null,
  myScore: 100,
  opponentScore: 75,
  outcome: null,
  endReason: null,
  lastActivityAt: '2026-11-11T10:00:00Z',
}

const waiting: BattleSummary = {
  ...summary,
  id: 'b3',
  status: 'PENDING',
  currentRound: 0,
  opponent: null,
  inviteCode: 'K7Q2M9',
}

const finished: BattleSummary = {
  ...summary,
  id: 'b4',
  status: 'FINISHED',
  opponent: { username: 'cal' },
  outcome: 'WIN',
  endReason: 'COMPLETED',
}

function homeApi(battles: BattleSummary[] = [], extra = {}) {
  return mockApi({
    'GET /battles': () => json(battles),
    'GET /users/me/stats': () => json(stats),
    ...extra,
  })
}

describe('Home', () => {
  it('has no detectable accessibility violations', async () => {
    homeApi([summary])
    const { container } = renderRoute(<Home />)
    await screen.findByRole('link', { name: /vs bea/ })
    expect(await axeViolations(container)).toEqual([])
  })

  it('creates a battle with the chosen round count and timer', async () => {
    const fetch = homeApi([], {
      'POST /battles': () => json({ id: 'b1', inviteCode: 'ABC123' }, 201),
    })
    const { router } = renderRoute(<Home />)

    await userEvent.click(screen.getByRole('button', { name: 'Fewer rounds' }))
    await userEvent.click(screen.getByRole('button', { name: 'Fewer rounds' }))
    await userEvent.click(screen.getByRole('radio', { name: '15s' }))
    await userEvent.click(screen.getByRole('button', { name: 'Create battle' }))

    await waitFor(() => expect(router.state.location.pathname).toBe('/battles/b1'))
    const create = fetch.mock.calls.find(([, init]) => init?.method === 'POST')!
    expect(JSON.parse(String(create[1]?.body))).toEqual({ rounds: 3, guessSeconds: 15 })
  })

  it('creates untimed battles by default', async () => {
    const fetch = homeApi([], {
      'POST /battles': () => json({ id: 'b1', inviteCode: 'ABC123' }, 201),
    })
    renderRoute(<Home />)

    expect(screen.getByRole('radio', { name: 'Off' })).toBeChecked()
    await userEvent.click(screen.getByRole('button', { name: 'Create battle' }))

    await waitFor(() =>
      expect(fetch.mock.calls.some(([, init]) => init?.method === 'POST')).toBe(true),
    )
    const create = fetch.mock.calls.find(([, init]) => init?.method === 'POST')!
    expect(JSON.parse(String(create[1]?.body))).toEqual({ rounds: 5, guessSeconds: null })
  })

  it('shows the most points the chosen round count allows', async () => {
    homeApi()
    renderRoute(<Home />)

    await userEvent.type(screen.getByLabelText('Rounds'), '{Backspace}3')

    expect(screen.getByLabelText('Rounds')).toHaveAccessibleDescription('Up to 330 points')
  })

  it('keeps the round count between 1 and the maximum', async () => {
    homeApi()
    renderRoute(<Home />)

    const more = screen.getByRole('button', { name: 'More rounds' })
    await userEvent.click(more)
    await userEvent.click(more)

    expect(screen.getByLabelText('Rounds')).toHaveValue(7)
    expect(more).toHaveAttribute('aria-disabled', 'true')
    expect(more).toHaveFocus()

    await userEvent.click(more)
    expect(screen.getByLabelText('Rounds')).toHaveValue(7)
  })

  it('clamps a typed round count and restores a cleared one', async () => {
    homeApi()
    renderRoute(<Home />)
    const rounds = screen.getByLabelText('Rounds')

    await userEvent.type(rounds, '{Backspace}9')
    expect(rounds).toHaveValue(7)

    await userEvent.clear(rounds)
    expect(rounds).toHaveValue(null)
    await userEvent.tab()
    expect(rounds).toHaveValue(7)
  })

  it('pauses the info card demos and waiting lights', async () => {
    homeApi([waiting])
    const { container } = renderRoute(<Home />)
    const pause = screen.getByRole('button', { name: 'Pause animation' })

    await userEvent.click(pause)

    expect(pause).toHaveAttribute('aria-pressed', 'true')
    expect(container.querySelector('.lobby')).toHaveAttribute('data-paused')
  })

  it('shows player stats next to the finished battles', async () => {
    homeApi([finished])
    renderRoute(<Home />)

    const card = await screen.findByRole('region', { name: 'Your stats' })
    const value = (label: string) =>
      within(within(card).getByText(label).nextElementSibling as HTMLElement).getByText(/\d/, {
        selector: '.sr-only',
      })
    await waitFor(() => expect(value('Best')).toHaveTextContent('330'))
    expect(value('Wins')).toHaveTextContent('2')
    expect(within(card).getByRole('figure', { name: 'Win rate 50%' })).toBeInTheDocument()
    const finishedCard = screen.getByRole('region', { name: 'Finished' })
    expect(within(finishedCard).getByRole('link', { name: /vs cal/ })).toHaveTextContent('Won')
  })

  it('reports stats that could not be loaded', async () => {
    mockApi({ 'GET /battles': () => json([finished]) })
    renderRoute(<Home />)

    expect(await screen.findByText('Could not load your stats.')).toBeInTheDocument()
  })

  it('splits ongoing battles from the five latest finished ones', async () => {
    const history = Array.from({ length: 6 }, (_, i) => ({ ...finished, id: `f${i}` }))
    homeApi([summary, waiting, ...history])
    renderRoute(<Home />)

    const ongoing = await screen.findByRole('region', { name: 'Ongoing' })
    expect(within(ongoing).getAllByRole('link')).toHaveLength(2)
    expect(within(ongoing).getByRole('link', { name: /Waiting for a player/ })).toHaveTextContent(
      'Invite code K7Q2M9',
    )
    expect(
      within(screen.getByRole('region', { name: 'Finished' })).getAllByRole('link'),
    ).toHaveLength(5)
  })

  it('lists battles with their progress', async () => {
    homeApi([summary])
    renderRoute(<Home />)

    const link = await screen.findByRole('link', { name: /vs bea/ })
    expect(link).toHaveAttribute('href', '/battles/b2')
    expect(link).toHaveTextContent('Round 2 of 3')
    expect(within(link).getByText('You 100, them 75')).toBeInTheDocument()
  })

  it('keeps the battle list when a refresh fails', async () => {
    let down = false
    mockApi({
      'GET /battles': () => (down ? json({ message: 'boom' }, 500) : json([summary])),
      'GET /users/me/stats': () => (down ? json({ message: 'boom' }, 500) : json(stats)),
    })
    const { queryClient } = renderRoute(<Home />)
    await screen.findByRole('link', { name: /vs bea/ })

    down = true
    await queryClient.invalidateQueries()

    expect(screen.getByRole('link', { name: /vs bea/ })).toBeInTheDocument()
    expect(screen.queryByText('Could not load your battles.')).not.toBeInTheDocument()
    expect(screen.queryByText('Could not load your stats.')).not.toBeInTheDocument()
  })

  it('reports battles that could not be loaded', async () => {
    mockApi({ 'GET /users/me/stats': () => json(stats) })
    renderRoute(<Home />)

    expect(await screen.findByText('Could not load your battles.')).toBeInTheDocument()
  })

  it('explains the game when there are no battles yet', async () => {
    homeApi()
    renderRoute(<Home />)

    expect(await screen.findByRole('heading', { name: 'Scoring' })).toBeInTheDocument()
    expect(screen.getAllByRole('heading', { name: 'Scoring' })).toHaveLength(1)
    expect(screen.getByRole('heading', { name: 'How a battle runs' })).toBeInTheDocument()
    expect(screen.queryByRole('region', { name: 'Your stats' })).not.toBeInTheDocument()
  })

  it('rejects malformed invite codes without calling the API', async () => {
    const fetch = homeApi()
    renderRoute(<Home />)

    await userEvent.click(screen.getByRole('tab', { name: 'Join' }))
    await userEvent.type(screen.getByLabelText('Invite code'), 'ab1')
    await userEvent.click(screen.getByRole('button', { name: 'Join battle' }))

    expect(screen.getByLabelText('Invite code')).toHaveAccessibleDescription(
      'Ask the host for their 6-character code. Codes are 6 letters or numbers',
    )
    expect(fetch.mock.calls.some(([url]) => String(url).includes('/join'))).toBe(false)
  })

  it.each([
    [404, 'No battle uses that code.'],
    [409, 'That battle is full, or it is your own.'],
  ])('explains a %i when joining', async (status, message) => {
    homeApi([], { 'POST /battles/join': () => json({ message: 'rejected' }, status) })
    renderRoute(<Home />)

    await userEvent.click(screen.getByRole('tab', { name: 'Join' }))
    await userEvent.type(screen.getByLabelText('Invite code'), 'zzz999')
    await userEvent.click(screen.getByRole('button', { name: 'Join battle' }))

    expect(await screen.findByText(message)).toBeInTheDocument()
  })

  it('links the timer hint to its choices', () => {
    homeApi([])
    renderRoute(<Home />)

    expect(screen.getByRole('group', { name: 'Time per stem' })).toHaveAccessibleDescription(
      'Running out of time counts as a wrong guess.',
    )
  })
})
