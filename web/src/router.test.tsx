import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, render, screen } from '@testing-library/react'
import { createMemoryRouter, RouterProvider, type RouteObject } from 'react-router'

import { json, mockFetch } from '@/test/render'
import { router, routes } from './router'

const pending = vi.hoisted(() => {
  let resolve!: () => void
  const promise = new Promise<void>((done) => {
    resolve = done
  })
  return { promise, resolve }
})

vi.mock('@/routes/home', async () => {
  await pending.promise
  return { Home: () => <h1>Home route loaded</h1> }
})

it('shows the existing loader until the initial route module has loaded', async () => {
  mockFetch(() => json({ id: 'u1', username: 'ana', email: 'ana@test' }))
  const warning = vi.spyOn(console, 'warn')
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  render(
    <QueryClientProvider client={client}>
      <RouterProvider router={router} />
    </QueryClientProvider>,
  )
  expect(screen.getByRole('status')).toHaveTextContent('Loading…')
  expect(screen.queryByText('Home route loaded')).not.toBeInTheDocument()
  await act(() => {
    pending.resolve()
  })
  expect(await screen.findByRole('heading', { name: 'Home route loaded' })).toBeInTheDocument()
  expect(
    warning.mock.calls.flat().some((message) => String(message).includes('HydrateFallback')),
  ).toBe(false)
  warning.mockRestore()
  client.clear()
  router.dispose()
})

function renderAt(path: string, tree: RouteObject[] = routes) {
  const fetch = mockFetch(() => json({ id: 'u1', username: 'ana', email: 'ana@test' }))
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  render(
    <QueryClientProvider client={client}>
      <RouterProvider router={createMemoryRouter(tree, { initialEntries: [path] })} />
    </QueryClientProvider>,
  )
  return fetch
}

it('shows dead air for an unknown address', async () => {
  renderAt('/nowhere')

  expect(await screen.findByRole('heading', { level: 1, name: 'Dead air' })).toBeInTheDocument()
  expect(screen.getByText('No signal')).toBeInTheDocument()
  expect(screen.getByText(/Nothing plays at this address/)).toBeInTheDocument()
  expect(screen.getByRole('link', { name: 'Back to battles' })).toHaveAttribute('href', '/')
})

it('shows the fault page without calling the API when a route throws', async () => {
  const Broken = () => {
    throw new Error('Mixer melted')
  }
  const fetch = renderAt('/broken', [
    { errorElement: routes[0]?.errorElement, children: [{ path: '/broken', Component: Broken }] },
  ])

  expect(
    await screen.findByRole('heading', { level: 1, name: 'Something broke' }),
  ).toBeInTheDocument()
  expect(screen.getByText('Fault')).toBeInTheDocument()
  expect(screen.getByText('Mixer melted')).toBeInTheDocument()
  expect(screen.getByRole('link', { name: 'Reload' })).toHaveAttribute('href', '/')
  expect(fetch).not.toHaveBeenCalled()
})
