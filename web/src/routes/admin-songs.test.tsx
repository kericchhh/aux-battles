import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

import type { AdminSong } from '@/api/songs'
import { axeViolations, json, mockApi, renderRoute } from '@/test/render'
import { AdminSongs } from './admin-songs'

const song = (id: string, title: string, status: AdminSong['status']): AdminSong => ({
  id,
  title,
  artist: 'Ana',
  genre: 'Pop',
  status,
  processingError: status === 'FAILED' ? 'Song processing failed.' : null,
  attempts: status === 'FAILED' ? 3 : 1,
  createdAt: '2026-12-01T10:00:00Z',
})

const songs = [
  song('ready', 'First Light', 'READY'),
  song('failed', 'Broken Tape', 'FAILED'),
  song('second', 'Second Wind', 'READY'),
  song('fresh', 'Fresh Cut', 'PROCESSING'),
]

function setup(overrides: Parameters<typeof mockApi>[0] = {}) {
  const fetch = mockApi({
    'GET /admin/songs': () => json({ songs, nextCursor: null }),
    ...overrides,
  })
  const view = renderRoute(<AdminSongs />)
  return { fetch, ...view }
}

const row = async (title: string) => (await screen.findAllByText(title))[0]!.closest('li')!

const playKey = (title: string) => screen.getByRole('button', { name: `Play ${title}` })

describe('AdminSongs', () => {
  it('has no detectable accessibility violations', async () => {
    const { container } = setup()
    await row('Broken Tape')
    expect(await axeViolations(container)).toEqual([])
  })

  it('shows failure details', async () => {
    setup()
    const failed = await row('Broken Tape')

    expect(within(failed).getByText('Song processing failed.')).toBeVisible()
    expect(failed).toHaveTextContent('after 3 attempts')
    expect(screen.queryByRole('button', { name: 'Retry First Light' })).toBeNull()
  })

  it('asks the server for processing songs only', async () => {
    const { fetch } = setup()
    await row('First Light')

    await userEvent.click(screen.getByRole('radio', { name: 'Processing' }))

    expect(screen.getByRole('radio', { name: 'Processing' })).toBeChecked()
    await waitFor(() =>
      expect(fetch.mock.calls.some(([url]) => String(url).includes('status=PROCESSING'))).toBe(
        true,
      ),
    )
  })

  it("shows each song's genre and the day it was added", async () => {
    setup()

    const ready = await row('First Light')

    expect(within(ready).getByText('Pop')).toBeVisible()
    expect(within(ready).getByText('1 Dec 2026')).toBeVisible()
  })

  it('offers play only on ready songs and holds delete while processing', async () => {
    setup()
    const processing = await row('Fresh Cut')

    expect(playKey('First Light')).toHaveAttribute('aria-pressed', 'false')
    expect(within(await row('Broken Tape')).queryByRole('button', { name: /^Play/ })).toBeNull()
    expect(within(processing).queryByRole('button', { name: /^Play/ })).toBeNull()
    const remove = within(processing).getByRole('button', { name: 'Delete Fresh Cut' })
    expect(remove).toBeDisabled()
    expect(remove).toHaveAccessibleDescription('Can’t delete while processing.')
  })

  it('plays one song at a time', async () => {
    const play = vi.spyOn(HTMLMediaElement.prototype, 'play')
    setup()
    await row('First Light')

    await userEvent.click(playKey('First Light'))
    expect(playKey('First Light')).toHaveAttribute('aria-pressed', 'true')
    expect((play.mock.contexts.at(-1) as HTMLMediaElement).src).toMatch(
      /\/api\/songs\/ready\/audio\/full$/,
    )

    await userEvent.click(playKey('Second Wind'))
    expect(playKey('Second Wind')).toHaveAttribute('aria-pressed', 'true')
    expect(playKey('First Light')).toHaveAttribute('aria-pressed', 'false')
    expect((play.mock.contexts.at(-1) as HTMLMediaElement).src).toMatch(
      /\/api\/songs\/second\/audio\/full$/,
    )
  })

  it('edits, retries and deletes songs and announces the result', async () => {
    const { fetch } = setup({
      'PATCH /admin/songs/ready': (init) =>
        json({ ...songs[0], ...JSON.parse(String(init?.body)) }),
      'POST /admin/songs/failed/retry': () => json({ ...songs[1], status: 'PROCESSING' }),
      'DELETE /admin/songs/ready': () =>
        json({ message: 'song is in an active battle, try again after it ends' }, 409),
    })

    await row('First Light')
    await userEvent.click(screen.getByRole('button', { name: 'Edit First Light' }))
    const dialog = screen.getByRole('dialog', { name: 'Edit song' })
    await userEvent.clear(within(dialog).getByLabelText('Title'))
    await userEvent.type(within(dialog).getByLabelText('Title'), 'First Light (Live)')
    await userEvent.click(within(dialog).getByRole('button', { name: 'Save' }))
    expect(await screen.findByText('Saved First Light (Live).')).toBeVisible()
    const patch = fetch.mock.calls.find(([, init]) => init?.method === 'PATCH')![1]!
    expect(JSON.parse(String(patch.body))).toMatchObject({ title: 'First Light (Live)' })

    await userEvent.click(screen.getByRole('button', { name: 'Retry Broken Tape' }))
    expect(await screen.findByText('Retrying Broken Tape.')).toBeVisible()

    await userEvent.click(screen.getByRole('button', { name: 'Delete First Light' }))
    await userEvent.click(screen.getByRole('button', { name: 'Delete' }))
    expect(
      await screen.findByText('song is in an active battle, try again after it ends'),
    ).toBeVisible()
  })
})
