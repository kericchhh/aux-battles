import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

import {
  preferReducedMotion,
  renderBattle,
  renderBattleInApp,
  renderBattlePage,
  requestBody,
} from '@/test/battle'
import { battle, playedRound, songs } from '@/test/fixtures'
import { axeViolations, json, mockApi } from '@/test/render'

describe('BattlePage', () => {
  it('shows the invite code while waiting for an opponent', async () => {
    const { container } = renderBattle(
      battle({ status: 'PENDING', opponent: null, opponentJoined: false, round: null }),
    )

    expect(await screen.findByLabelText('Invite code')).toHaveTextContent('ABC123')
    expect(screen.getByRole('button', { name: 'Cancel lobby' })).toBeInTheDocument()
    expect(await axeViolations(container)).toEqual([])
  })

  it('locks an ordered lineup from the catalog', async () => {
    const { fetch, container } = renderBattle(
      battle({
        status: 'SELECTING',
        myLineupLocked: false,
        opponentLineupLocked: false,
        round: null,
      }),
      {
        'GET /songs': () => json({ songs, nextCursor: null }),
        'PUT /battles/b1/lineup': () => json({ battleId: 'b1', status: 'WAITING_ON_OPPONENT' }),
      },
    )

    await userEvent.click(await screen.findByRole('button', { name: 'Add Second Wind' }))
    await userEvent.click(screen.getByRole('button', { name: 'Add First Light' }))
    expect(screen.getByRole('button', { name: 'Add Third Rail' })).toHaveAttribute(
      'aria-disabled',
      'true',
    )
    await userEvent.click(screen.getByRole('button', { name: 'Move First Light up' }))
    expect(await axeViolations(container)).toEqual([])
    await userEvent.click(screen.getByRole('button', { name: 'Lock lineup' }))

    await waitFor(() =>
      expect(requestBody(fetch, 'PUT', '/lineup')).toEqual({ songIds: ['s1', 's2'] }),
    )
  })

  it('searches the catalog', async () => {
    const { fetch } = renderBattle(
      battle({ status: 'SELECTING', myLineupLocked: false, round: null }),
      { 'GET /songs': () => json({ songs: [], nextCursor: null }) },
    )

    await userEvent.type(await screen.findByLabelText('Search songs'), 'wind')

    expect(await screen.findByText('No songs match “wind”.')).toBeInTheDocument()
    expect(fetch.mock.calls.some(([url]) => String(url).includes('q=wind'))).toBe(true)
  })

  it('moves focus and announces the locked lineup after its controls disappear', async () => {
    let view = battle({ status: 'SELECTING', rounds: 1, myLineupLocked: false, round: null })
    mockApi({
      'GET /battles/b1': () => json(view),
      'GET /songs': () => json({ songs, nextCursor: null }),
      'PUT /battles/b1/lineup': () => {
        view = { ...view, myLineupLocked: true }
        return json({ status: 'WAITING_ON_OPPONENT' })
      },
    })
    renderBattlePage()
    await userEvent.click(await screen.findByRole('button', { name: 'Add First Light' }))
    await userEvent.click(screen.getByRole('button', { name: 'Lock lineup' }))
    const region = await screen.findByRole('region', {
      name: 'Lineup locked. Waiting for the first round.',
    })
    expect(region).toHaveFocus()
    expect(within(region).getByText('Lineup locked. Waiting for the first round.')).toHaveAttribute(
      'role',
      'status',
    )
  })

  it('shows the opponent name as text outside the heading', async () => {
    renderBattle(battle({ status: 'SELECTING', round: null }))

    expect(await screen.findByText(/\bbea\b/)).toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: /\bbea\b/ })).not.toBeInTheDocument()
  })

  it.each([
    { motion: 'full', prefer: () => {} },
    { motion: 'reduced', prefer: preferReducedMotion },
  ])('shows the result of a finished battle with $motion motion', async ({ prefer }) => {
    prefer()
    const { container } = renderBattle(
      battle({
        status: 'FINISHED',
        outcome: 'WIN',
        endReason: 'FORFEIT',
        myScore: 280,
        opponentScore: 130,
        round: null,
        completedRounds: [playedRound],
      }),
    )

    expect(await screen.findByRole('heading', { level: 2, name: 'You won' })).toBeInTheDocument()
    expect(screen.getByText('bea forfeited.')).toBeInTheDocument()
    expect(screen.queryByRole('region', { name: 'Score' })).not.toBeInTheDocument()
    expect(screen.getByText('280')).toBeInTheDocument()
    expect(screen.getByText('130')).toBeInTheDocument()
    expect(screen.getByRole('listitem')).toHaveTextContent(/100.*50/)
    expect(screen.getByRole('link')).toHaveAccessibleName('Play again')
    expect(screen.getByRole('link')).toHaveAttribute('href', '/')
    expect(screen.queryByRole('button', { name: 'Forfeit' })).not.toBeInTheDocument()
    expect(await axeViolations(container)).toEqual([])
  })

  it.each([
    { status: 'FINISHED', outcome: 'LOSS', headline: 'You lost' },
    { status: 'FINISHED', outcome: 'DRAW', headline: 'It’s a draw' },
    { status: 'CANCELLED', outcome: null, headline: 'Battle cancelled' },
  ] as const)('headlines the result as $headline', async ({ status, outcome, headline }) => {
    renderBattle(battle({ status, outcome, endReason: 'TIMEOUT', round: null }))

    expect(await screen.findByRole('heading', { level: 2, name: headline })).toBeInTheDocument()
  })

  it('replaces the app bar with a game bar during a round', async () => {
    renderBattleInApp(battle({ myScore: 120, opponentScore: 45 }))

    await screen.findByRole('region', { name: 'Score' })
    const bar = screen.getByRole('banner')
    expect(bar).toHaveTextContent('Round 1 of 2')
    expect(bar).toHaveTextContent(/ana\s*120/)
    expect(bar).toHaveTextContent(/bea\s*45/)
    expect(screen.queryByRole('navigation', { name: 'Main' })).not.toBeInTheDocument()
  })

  it('forfeits from the game bar menu after confirmation', async () => {
    const ended = battle({ status: 'FINISHED', outcome: 'LOSS', endReason: 'FORFEIT', round: null })
    const { fetch } = renderBattleInApp(battle(), {
      'POST /battles/b1/forfeit': () => json(ended),
    })

    await userEvent.click(await screen.findByRole('button', { name: 'Battle menu' }))
    await userEvent.click(await screen.findByRole('menuitem', { name: 'Forfeit' }))
    const dialog = await screen.findByRole('alertdialog', { name: 'Forfeit this battle?' })
    await userEvent.click(within(dialog).getByRole('button', { name: 'Forfeit' }))

    expect(await screen.findByRole('heading', { name: 'You lost' })).toBeInTheDocument()
    expect(fetch.mock.calls.some(([url]) => String(url).endsWith('/forfeit'))).toBe(true)
  })

  it('sums up a one-round battle and names who picked each song', async () => {
    renderBattle(
      battle({
        status: 'FINISHED',
        outcome: 'WIN',
        endReason: 'COMPLETED',
        rounds: 1,
        round: null,
        completedRounds: [playedRound],
      }),
    )

    expect(await screen.findByText('1 round played')).toBeInTheDocument()
    expect(screen.getByRole('listitem')).toHaveTextContent(/Picked by bea\s*Second Wind/)
    expect(screen.getByRole('listitem')).toHaveTextContent(/Picked by ana\s*First Light/)
  })

  it('explains a missing battle', async () => {
    mockApi({})
    renderBattlePage()

    expect(await screen.findByRole('heading', { name: 'Battle not found' })).toBeInTheDocument()
  })

  it('explains a battle that cannot be loaded', async () => {
    mockApi({ 'GET /battles/b1': () => json({ message: 'boom' }, 500) })
    renderBattlePage()

    expect(await screen.findByRole('heading', { name: 'Can’t load battle' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Back to battles' })).toHaveAttribute('href', '/')
  })
})
