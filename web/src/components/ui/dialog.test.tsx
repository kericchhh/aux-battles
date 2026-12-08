import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { HowToPlay } from '@/components/game/how-to-play'
import { axeViolations, renderRoute } from '@/test/render'

it('traps focus in the help dialog and restores it on Escape', async () => {
  const { container } = renderRoute(<HowToPlay />)
  const trigger = screen.getByRole('button', { name: 'How to play' })
  const user = userEvent.setup()
  await user.click(trigger)
  const dialog = await screen.findByRole('dialog', { name: 'How to play' })
  const pause = within(dialog).getByRole('button', { name: 'Pause animation' })
  expect(pause).toHaveFocus()
  await user.keyboard('{Tab}')
  expect(within(dialog).getByRole('button', { name: 'Close' })).toHaveFocus()
  await user.keyboard('{Tab}')
  expect(pause).toHaveFocus()
  expect(within(dialog).getByRole('heading', { name: 'Scoring' })).toHaveProperty('tagName', 'H3')
  expect(await axeViolations(dialog)).toEqual([])
  await user.keyboard('{Escape}')
  expect(trigger).toHaveFocus()
  expect(container.querySelector('[role="dialog"]')).not.toBeInTheDocument()
})

it('hides the pause key and starts on Close when motion is reduced', async () => {
  vi.stubGlobal('matchMedia', (query: string) => ({
    matches: query.includes('reduce'),
    addEventListener: () => {},
    removeEventListener: () => {},
  }))
  renderRoute(<HowToPlay />)
  await userEvent.click(screen.getByRole('button', { name: 'How to play' }))
  const dialog = await screen.findByRole('dialog', { name: 'How to play' })

  expect(within(dialog).queryByRole('button', { name: 'Pause animation' })).not.toBeInTheDocument()
  expect(within(dialog).getByRole('button', { name: 'Close' })).toHaveFocus()
  vi.unstubAllGlobals()
})
