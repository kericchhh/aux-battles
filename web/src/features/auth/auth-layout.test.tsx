import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter, RouterProvider } from 'react-router'

import { routes } from '@/router'
import { axeViolations, json, mockFetch } from '@/test/render'

function renderGuest(path: string) {
  mockFetch(() => json({ message: 'not authenticated' }, 401))
  const router = createMemoryRouter(routes, { initialEntries: [path] })
  return render(
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
    >
      <RouterProvider router={router} />
    </QueryClientProvider>,
  )
}

const heading = (name: string) => screen.findByRole('heading', { level: 1, name })

describe('auth layout route', () => {
  it('keeps the same desk while moving between sign-in and register', async () => {
    const { container } = renderGuest('/sign-in')
    await heading('Sign in')
    const desk = container.querySelector('.desk-stage')
    expect(desk).toBeInTheDocument()

    await userEvent.click(screen.getByRole('link', { name: 'Create an account' }))
    await heading('Create an account')
    expect(container.querySelector('.desk-stage')).toBe(desk)

    await userEvent.click(screen.getByRole('link', { name: 'Sign in' }))
    await heading('Sign in')
    expect(container.querySelector('.desk-stage')).toBe(desk)
  })

  it('offers a skip link to the form as the first stop', async () => {
    renderGuest('/sign-in')
    await heading('Sign in')
    await userEvent.tab()

    const skip = screen.getByRole('link', { name: 'Skip to content' })
    expect(skip).toHaveFocus()
    expect(skip).toHaveAttribute('href', '#main')
    expect(screen.getByRole('main')).toHaveAttribute('id', 'main')
  })

  it('has no detectable accessibility violations with the desk and a page together', async () => {
    const { container } = renderGuest('/register')
    await heading('Create an account')
    expect(await axeViolations(container)).toEqual([])
  })
})
