import { act, fireEvent, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

import type { AdminSong } from '@/api/songs'
import { stubLocalAudio } from '@/test/audio'
import { axeViolations, json, mockApi, renderRoute } from '@/test/render'
import { Upload } from './upload'

type SongState = AdminSong['status']
type User = ReturnType<typeof userEvent.setup>

const uploaded = (status: SongState): AdminSong => ({
  id: 'song-1',
  title: 'First Light',
  artist: 'Ana',
  genre: 'Pop',
  status,
  processingError: status === 'FAILED' ? 'The file could not be decoded.' : null,
  attempts: 1,
  createdAt: '2026-12-09T10:00:00Z',
})

function setup(waiting: AdminSong[] = []) {
  const server = { status: null as SongState | null }
  const fetch = mockApi({
    'GET /admin/songs': () =>
      json({
        songs: server.status === 'PROCESSING' ? [...waiting, uploaded('PROCESSING')] : waiting,
        nextCursor: null,
      }),
    'POST /songs': () => {
      server.status = 'PROCESSING'
      return json({ id: 'song-1', status: 'PROCESSING' }, 202)
    },
    'GET /songs/song-1/status': () => json(uploaded(server.status ?? 'PROCESSING')),
  })
  const audio = stubLocalAudio()
  return { fetch, server, audio, ...renderRoute(<Upload />) }
}

const mp3 = (name: string) => new File([new Uint8Array(3_565_159)], name, { type: 'audio/mpeg' })

const setClipStart = (seconds: string) =>
  fireEvent.change(screen.getByLabelText('Clip start (seconds)'), { target: { value: seconds } })

async function chooseFile(clipStart = '0', user = userEvent.setup()) {
  const view = setup()
  await user.upload(screen.getByLabelText('MP3 file'), mp3('first.mp3'))
  view.audio.loadMetadata(211)
  setClipStart(clipStart)
  return { ...view, preview: view.audio.elementFor('first.mp3') }
}

async function fillDetails(user: User) {
  await user.type(screen.getByLabelText('Title'), 'First Light')
  await user.type(screen.getByLabelText('Artist'), 'Ana')
  await user.type(screen.getByLabelText('Genre'), 'Pop')
}

async function uploadFirstLight() {
  vi.useFakeTimers({ shouldAdvanceTime: true })
  const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime })
  const view = await chooseFile('42', user)
  await fillDetails(user)
  await user.click(screen.getByRole('button', { name: 'Upload' }))
  return view
}

async function finishProcessing(server: { status: SongState | null }, status: SongState) {
  server.status = status
  await act(() => vi.advanceTimersByTimeAsync(5000))
}

const well = () => screen.getByRole('group', { name: 'Drop an MP3 file' })

const dropOnWell = (...files: File[]) =>
  fireEvent.drop(well(), { dataTransfer: { files, types: ['Files'] } })

const posted = (fetch: ReturnType<typeof mockApi>) =>
  fetch.mock.calls.find(([, init]) => init?.method === 'POST')?.[1]?.body as FormData | undefined

const playClip = () => screen.getByRole('button', { name: 'Play clip' })

const row = async (title: string) => (await screen.findByText(title)).closest('li')!

describe('Upload', () => {
  it('has no detectable accessibility violations', async () => {
    const { container } = setup()
    await screen.findByText('Nothing processing')
    expect(await axeViolations(container)).toEqual([])
  })

  it('links validation errors to their fields without calling the API', async () => {
    const { fetch } = setup()

    await userEvent.click(screen.getByRole('button', { name: 'Upload' }))

    expect(screen.getByLabelText('MP3 file')).toHaveAccessibleDescription(/Choose an MP3 file$/)
    expect(screen.getByLabelText('Title')).toHaveAttribute('aria-invalid', 'true')
    expect(posted(fetch)).toBeUndefined()
  })

  it('sends the chosen file and details, then lists the song as processing until it is ready', async () => {
    const { fetch, server } = await uploadFirstLight()

    expect(await row('First Light')).toHaveTextContent('Processing')
    expect(screen.queryByText('Nothing processing')).not.toBeInTheDocument()
    expect(Object.fromEntries(posted(fetch)!)).toEqual({
      song: expect.objectContaining({ name: 'first.mp3' }),
      title: 'First Light',
      artist: 'Ana',
      genre: 'Pop',
      clipStartSeconds: '42',
    })

    await finishProcessing(server, 'READY')

    expect(await row('First Light')).toHaveTextContent('Ready')
  })

  it('lists songs already processing on the server when the page opens', async () => {
    const { fetch } = setup([
      { ...uploaded('PROCESSING'), id: 'song-2', title: 'Second Wind', artist: 'Bea' },
    ])

    expect(await row('Second Wind')).toHaveTextContent(/Bea.*Processing/)
    expect(String(fetch.mock.calls[0]![0])).toMatch(/^\/api\/admin\/songs\?.*status=PROCESSING/)
  })

  it('shows why an upload failed and links to Songs', async () => {
    const { server } = await uploadFirstLight()

    await finishProcessing(server, 'FAILED')

    const failed = await row('First Light')
    expect(failed).toHaveTextContent('Failed')
    expect(failed).toHaveTextContent('The file could not be decoded.')
    const link = within(failed).getByRole('link', { name: 'Manage it in Songs' })
    expect(link).toHaveAttribute('href', '/admin/songs')
  })

  it('shows the chosen file with its size and length and a key to change it', async () => {
    await chooseFile()
    const pick = vi.spyOn(HTMLInputElement.prototype, 'click')

    expect(well()).toHaveTextContent(/first\.mp3.*3\.4 MB.*3:31/)
    await userEvent.click(within(well()).getByRole('button', { name: 'Change file' }))
    expect(pick.mock.contexts).toContain(screen.getByLabelText('MP3 file'))
  })

  it('chooses one MP3 dropped on the file well', () => {
    setup()

    dropOnWell(mp3('dropped.mp3'))

    expect(well()).toHaveTextContent('dropped.mp3')
  })

  it.each([
    ['a file that is not an MP3', [new File(['PNG'], 'cover.png', { type: 'image/png' })]],
    ['two files', [mp3('first.mp3'), mp3('second.mp3')]],
  ])('refuses %s dropped on the file well', (_, files) => {
    setup()

    dropOnWell(...files)

    expect(screen.getByLabelText('MP3 file')).toHaveAccessibleDescription(/Choose one MP3 file/)
    expect(screen.queryByRole('button', { name: 'Change file' })).not.toBeInTheDocument()
  })

  it('plays the clip from its start, restarts from a new start and stops twelve seconds later', async () => {
    const { audio, preview } = await chooseFile('42')

    await userEvent.click(playClip())

    expect(preview.currentTime).toBe(42)
    expect(audio.play.mock.contexts).toContain(preview)
    expect(playClip()).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByText('0:42–0:54 of 3:31')).toBeVisible()

    setClipStart('100')

    expect(preview.currentTime).toBe(100)
    expect(playClip()).toHaveAttribute('aria-pressed', 'true')

    audio.playTo('first.mp3', 112)

    expect(audio.pause.mock.contexts).toContain(preview)
    expect(playClip()).toHaveAttribute('aria-pressed', 'false')
  })

  it('refuses a clip that ends after the song', async () => {
    const { fetch } = await chooseFile('200')
    await fillDetails(userEvent.setup())

    await userEvent.click(screen.getByRole('button', { name: 'Upload' }))

    expect(screen.getByLabelText('Clip start (seconds)')).toHaveAccessibleDescription(
      /The clip must end before the song does/,
    )
    expect(posted(fetch)).toBeUndefined()
  })
})
